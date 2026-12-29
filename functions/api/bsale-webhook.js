// Cloudflare Pages Function · /api/bsale-webhook
// Bsale avisa aquí cada cambio de stock (cada venta). Se vuelve a consultar el dato en Bsale
// (nunca se confía en el aviso) y, si es de la sucursal principal, se guarda en Firestore:
// documentos stock/s0…s7 → d.{SKU} = 1 disponible / 0 no disponible (y stockq/s0…s7 con la cantidad).
// Variables en Cloudflare: BSALE_TOKEN y FIREBASE_SERVICE_ACCOUNT (secretos),
// BSALE_SUCURSAL (opcional, por defecto "TIENDAS PG"), BSALE_CPN_ID (opcional, tu cpnId de Bsale).

const BSALE = 'https://api.bsale.io';
let OFFICE = null, GTOK = null; const VAR = new Map();

export async function onRequestGet({ env }) {
  // Para comprobar la instalación (no muestra ningún secreto)
  return json({ ok: true, bsale: !!env.BSALE_TOKEN, firebase: !!env.FIREBASE_SERVICE_ACCOUNT, sucursal: env.BSALE_SUCURSAL || 'TIENDAS PG' });
}

export async function onRequestPost({ request, env, waitUntil }) {
  let body; try { body = await request.json() } catch (e) { return json({ ok: false, error: 'JSON no válido' }, 400) }
  if (String(body.topic || '').toLowerCase() !== 'stock') return json({ ok: true, ignored: body.topic || '' });
  if (env.BSALE_CPN_ID && String(body.cpnId) !== String(env.BSALE_CPN_ID)) return json({ ok: false, error: 'cpnId distinto' }, 403);
  if (!env.BSALE_TOKEN || !env.FIREBASE_SERVICE_ACCOUNT) return json({ ok: false, error: 'Faltan variables en Cloudflare' }, 500);
  // se responde al instante y el trabajo sigue en segundo plano
  waitUntil(process(body, env).catch(err => console.log('webhook stock:', err?.message || err)));
  return json({ ok: true });
}

async function process(body, env) {
  // Solo se consulta la API de Bsale: nunca se envía el token a otra dirección que venga en el aviso
  const bs = async path => {
    let u; try { u = new URL(path, BSALE) } catch (e) { throw new Error('Dirección no válida') }
    if (u.protocol !== 'https:' || !/^api\.bsale\.(io|cl|com\.pe)$/.test(u.hostname) || !/^\/v[12]\/(stocks|variants)\b/.test(u.pathname)) throw new Error('Dirección no permitida: ' + u.hostname + u.pathname);
    const r = await fetch(u.href, { headers: { access_token: env.BSALE_TOKEN, accept: 'application/json' } }); if (!r.ok) throw new Error(`Bsale ${r.status}`); return r.json();
  };
  const office = await officeId(env, bs);
  let path = String(body.resource || '');
  if (!path && body.resourceId) path = `/v1/stocks/${body.resourceId}.json`;
  if (!path) return;
  const j = await bs(path);
  const items = Array.isArray(j.items) ? j.items : [j];
  const upd = {}, qty = {};
  for (const it of items) {
    const oid = it.office?.id ?? it.officeId; if (oid != null && +oid !== +office.id) continue;
    // se reconoce por el SKU (código) y también por el código de barras
    const vid = it.variant?.id ?? it.variantId; let ids = idsOf(it.variant);
    if (!ids.length && vid) { ids = VAR.get(vid) || []; if (!ids.length) { const v = await bs(`/v1/variants/${vid}.json`); ids = idsOf(v); if (ids.length) VAR.set(vid, ids) } }
    if (!ids.length) continue;
    const q = Math.max(0, Math.floor(+it.quantityAvailable || 0));
    for (const k of ids) { upd[k] = q > 0 ? 1 : 0; qty[k] = q }
  }
  if (!Object.keys(upd).length) return;
  // Se guarda repartido en 8 documentos (stock/s0…s7 y stockq/s0…s7), igual que /api/stock-sync.
  // Cantidades para el equipo (documento privado): con tope, por ejemplo 6 = «6+»
  let tope = 6; try { tope = await getTope(env) } catch (e) { }
  const S = {}, Q = {};
  for (const k of Object.keys(upd)) { const i = shardOf(k); (S[i] ||= {})[k] = upd[k]; (Q[i] ||= {})[k] = Math.min(qty[k], tope) }
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT), base = `projects/${sa.project_id}/databases/(default)/documents/`;
  const fp = k => 'd.`' + k.replace(/[`\\]/g, '\\$&') + '`', I = v => ({ integerValue: String(v) });
  const w = (doc, m) => ({ update: { name: base + doc, fields: { d: { mapValue: { fields: Object.fromEntries(Object.entries(m).map(([k, v]) => [k, I(v)])) } }, updated: I(Date.now()) } }, updateMask: { fieldPaths: [...Object.keys(m).map(fp), 'updated'] } });
  const writes = []; for (const i of Object.keys(S)) writes.push(w('stock/s' + i, S[i]), w('stockq/s' + i, Q[i]));
  const tok = await gToken(sa);
  const r = await fetch(`https://firestore.googleapis.com/v1/${base.slice(0, -1)}:commit`, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ writes }) });
  if (!r.ok) throw new Error('Firestore ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
function idsOf(v) { return [...new Set([v?.code, v?.barCode].map(x => String(x || '').trim().toUpperCase()).filter(Boolean))] }
function shardOf(k) { let h = 0x811c9dc5; for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 } return h % 8 }
let TOPE = null, TOPE_AT = 0;
async function getTope(env) {
  if (TOPE && Date.now() - TOPE_AT < 10 * 60 * 1000) return TOPE;
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT), tok = await gToken(sa);
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/stockq/pg?mask.fieldPaths=tope`, { headers: { authorization: 'Bearer ' + tok } });
  const j = r.ok ? await r.json() : {}; TOPE = Math.max(1, +(j.fields?.tope?.integerValue || 6)); TOPE_AT = Date.now(); return TOPE;
}

async function officeId(env, bs) {
  if (OFFICE) return OFFICE;
  if (env.BSALE_SUCURSAL_ID) return OFFICE = { id: +env.BSALE_SUCURSAL_ID };
  const want = norm(env.BSALE_SUCURSAL || 'TIENDAS PG');
  const j = await bs('/v1/offices.json?limit=50&state=0');
  const o = (j.items || []).find(x => norm(x.name) === want) || (j.items || []).find(x => norm(x.name).includes(want));
  if (!o) throw new Error('Sucursal no encontrada: ' + want);
  return OFFICE = { id: o.id };
}

// ---- Firestore con la cuenta de servicio (no depende de las reglas) ----
async function saveStock(env, upd, doc = 'stock/pg') {
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT), tok = await gToken(sa);
  const fp = k => 'd.`' + k.replace(/[`\\]/g, '\\$&') + '`';
  const qs = [...Object.keys(upd).map(fp), 'updated'].map(f => 'updateMask.fieldPaths=' + encodeURIComponent(f)).join('&');
  const fields = { d: { mapValue: { fields: Object.fromEntries(Object.entries(upd).map(([k, v]) => [k, { integerValue: String(v) }])) } }, updated: { integerValue: String(Date.now()) } };
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/${doc}?${qs}`, { method: 'PATCH', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ fields }) });
  if (!r.ok) throw new Error('Firestore ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
const b64u = b => btoa(typeof b === 'string' ? unescape(encodeURIComponent(b)) : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function gToken(sa) {
  if (GTOK && GTOK.exp > Date.now() + 60000) return GTOK.t;
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64u(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const jwt = unsigned + '.' + b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned)));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + jwt });
  const j = await r.json(); if (!r.ok) throw new Error('Google token: ' + (j.error_description || j.error));
  GTOK = { t: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 }; return GTOK.t;
}
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
function json(o, status = 200) { return new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }) }

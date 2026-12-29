// Cloudflare Pages Function · /api/stock-live?skus=SKU1,SKU2,…
// Consulta en vivo: cuando alguien del equipo abre una prenda, se pregunta a Bsale el stock exacto
// de sus colores y tallas en ese momento (sin esperar la revisión de cada minuto) y se guarda.
// Solo para administradores (config.js) y equipo (ajustes/equipo) con sesión iniciada.
// Variables en Cloudflare: BSALE_TOKEN, FIREBASE_SERVICE_ACCOUNT, BSALE_SUCURSAL (opcional).

const BSALE = 'https://api.bsale.io';
const MAX = 40;   // SKU por consulta (Cloudflare gratis: 50 consultas por visita)
let OFFICE = null, GTOK = null, TOPE = null, TOPE_AT = 0, TEAM = null, TEAM_AT = 0;
const okTokens = new Map();

export async function onRequestGet({ request, env }) {
  try {
    if (!env.BSALE_TOKEN || !env.FIREBASE_SERVICE_ACCOUNT) return json({ ok: false, error: 'Faltan BSALE_TOKEN o FIREBASE_SERVICE_ACCOUNT en Cloudflare' }, 500);
    const why = await checkUser(request, env); if (why) return json({ ok: false, error: why }, 401);
    const url = new URL(request.url);
    const skus = [...new Set((url.searchParams.get('skus') || '').split(',').map(s => s.trim()).filter(Boolean))].slice(0, MAX);
    if (!skus.length) return json({ ok: false, error: 'Sin SKU' }, 400);
    let calls = 0;
    const bs = async path => { calls++; const r = await fetch(BSALE + path, { headers: { access_token: env.BSALE_TOKEN, accept: 'application/json' } }); if (!r.ok) throw new Error(`Bsale ${r.status}`); return r.json() };
    const office = await officeId(env, bs);
    const [tope, res] = await Promise.all([getTope(env), pool(skus, 8, async sku => {
      try { let j = await bs(`/v1/stocks.json?code=${encodeURIComponent(sku)}&officeid=${office.id}`); if (!(j.items || []).length && calls < 44) j = await bs(`/v1/stocks.json?barcode=${encodeURIComponent(sku)}&officeid=${office.id}`); const it = (j.items || [])[0]; return [sku.toUpperCase(), it ? Math.max(0, Math.floor(+it.quantityAvailable || 0)) : null] }
      catch (e) { return [sku.toUpperCase(), null] }
    })]);
    const items = Object.fromEntries(res.filter(([, q]) => q !== null));
    if (Object.keys(items).length) {
      const S = {}, Q = {};
      for (const [k, q] of Object.entries(items)) { const i = shardOf(k); (S[i] ||= {})[k] = q > 0 ? 1 : 0; (Q[i] ||= {})[k] = Math.min(q, tope) }
      const writes = []; for (const i of Object.keys(S)) writes.push(mapWrite(env, 'stock/s' + i, S[i]), mapWrite(env, 'stockq/s' + i, Q[i]));
      await commit(env, writes);
    }
    return json({ ok: true, items: Object.fromEntries(Object.entries(items).map(([k, q]) => [k, Math.min(q, tope)])), tope, at: Date.now() });
  } catch (err) { return json({ ok: false, error: String(err?.message || err) }, 502) }
}

async function pool(list, n, fn) { const out = new Array(list.length); let i = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; out[k] = await fn(list[k]) } })); return out }
function shardOf(k) { let h = 0x811c9dc5; for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 } return h % 8 }

// administrador (config.js) o equipo (ajustes/equipo)
async function checkUser(request, env) {
  const tok = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!tok) return 'Inicia sesión';
  const hit = okTokens.get(tok); if (hit && hit > Date.now()) return '';
  const cfg = await (await env.ASSETS.fetch(new URL('/config.js', request.url))).text();
  const apiKey = cfg.match(/apiKey\s*:\s*["']([^"']+)["']/)?.[1];
  const admins = (cfg.match(/admins\s*:\s*\[([^\]]*)\]/)?.[1] || '').match(/["']([^"']+)["']/g)?.map(x => x.slice(1, -1).toLowerCase()) || [];
  if (!apiKey) return 'Falta la configuración de Firebase';
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: tok }) });
  const usr = (await r.json().catch(() => ({}))).users?.[0];
  if (!r.ok || !usr || !usr.emailVerified) return 'Sesión vencida: vuelve a entrar';
  const mail = String(usr.email).toLowerCase();
  if (!admins.includes(mail) && !(await teamList(env)).includes(mail)) return 'Tu correo no es del equipo';
  okTokens.set(tok, Date.now() + 10 * 60 * 1000); return '';
}
async function teamList(env) {
  if (TEAM && Date.now() - TEAM_AT < 5 * 60 * 1000) return TEAM;
  const t = await gToken(saOf(env));
  const r = await fetch(FSURL(env) + 'ajustes/equipo', { headers: { authorization: 'Bearer ' + t } });
  const j = r.ok ? await r.json() : {};
  TEAM = (j.fields?.correos?.arrayValue?.values || []).map(v => String(v.stringValue || '').toLowerCase()); TEAM_AT = Date.now(); return TEAM;
}

async function officeId(env, bs) {
  if (OFFICE) return OFFICE;
  if (env.BSALE_SUCURSAL_ID) return OFFICE = { id: +env.BSALE_SUCURSAL_ID, name: env.BSALE_SUCURSAL || 'sucursal ' + env.BSALE_SUCURSAL_ID };
  const want = norm(env.BSALE_SUCURSAL || 'TIENDAS PG');
  const j = await bs('/v1/offices.json?limit=50&state=0');
  const o = (j.items || []).find(x => norm(x.name) === want) || (j.items || []).find(x => norm(x.name).includes(want));
  if (!o) throw new Error('Sucursal no encontrada: ' + want);
  return OFFICE = { id: o.id, name: o.name };
}

// ---------- Firestore con la cuenta de servicio ----------
let SA = null;
const saOf = env => SA ||= JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
const DOCS = env => `projects/${saOf(env).project_id}/databases/(default)/documents/`;
const FSURL = env => 'https://firestore.googleapis.com/v1/' + DOCS(env);
const I = v => ({ integerValue: String(Math.floor(+v || 0)) });
const fp = k => 'd.`' + k.replace(/[`\\]/g, '\\$&') + '`';
const mapWrite = (env, doc, m) => ({ update: { name: DOCS(env) + doc, fields: { d: { mapValue: { fields: Object.fromEntries(Object.entries(m).map(([k, v]) => [k, I(v)])) } }, updated: I(Date.now()) } }, updateMask: { fieldPaths: [...Object.keys(m).map(fp), 'updated'] } });
const plainWrite = (env, doc, o) => ({ update: { name: DOCS(env) + doc, fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, I(v)])) }, updateMask: { fieldPaths: Object.keys(o) } });
const delField = (env, doc, f) => ({ update: { name: DOCS(env) + doc, fields: {} }, updateMask: { fieldPaths: [f] } });
async function commit(env, writes) {
  if (!writes.length) return;
  const tok = await gToken(saOf(env));
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${saOf(env).project_id}/databases/(default)/documents:commit`, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ writes }) });
  if (!r.ok) throw new Error('Firestore ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
async function getTope(env) {
  if (TOPE && Date.now() - TOPE_AT < 2 * 60 * 1000) return TOPE;
  const tok = await gToken(saOf(env));
  const r = await fetch(FSURL(env) + 'stockq/pg?mask.fieldPaths=tope', { headers: { authorization: 'Bearer ' + tok } });
  const j = r.ok ? await r.json() : {}; TOPE = Math.max(1, +(j.fields?.tope?.integerValue || 6)); TOPE_AT = Date.now(); return TOPE;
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

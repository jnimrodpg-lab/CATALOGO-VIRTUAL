// Cloudflare Pages Function · /api/stock-sync?key=TU_CLAVE
// Mantiene el stock al día sin depender del webhook de Bsale. Pensada para que un servicio
// externo (cron-job.org) la visite cada minuto:
//  · Revisión rápida (cada visita): busca en Bsale las ventas y devoluciones nuevas de la
//    sucursal y actualiza solo esas prendas (pocas consultas).
//  · Sincronización completa (cada 30 min, en tandas): recorre todo el stock de la sucursal
//    y corrige recepciones, traslados y ajustes.
// Variables en Cloudflare: SYNC_KEY (secreto nuevo), BSALE_TOKEN y FIREBASE_SERVICE_ACCOUNT
// (los mismos del webhook), BSALE_SUCURSAL (opcional, por defecto "TIENDAS PG").
// Parámetros opcionales: mode=quick (solo ventas) · mode=full (forzar completa) · mode=auto (por defecto).

const BSALE = 'https://api.bsale.io';
const FULL_EVERY = 30 * 60 * 1000;   // cada cuánto se repite la completa
const BS_BUDGET = 38;                // consultas a Bsale por visita (Cloudflare gratis: 50 en total)
let OFFICE = null, GTOK = null, TOPE = null, TOPE_AT = 0;
const VAR = new Map();

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  if (!env.SYNC_KEY) return json({ ok: false, error: 'Falta la variable SYNC_KEY en Cloudflare' }, 500);
  if (!safeEq(url.searchParams.get('key') || '', env.SYNC_KEY)) return json({ ok: false, error: 'Clave incorrecta' }, 401);
  if (!env.BSALE_TOKEN || !env.FIREBASE_SERVICE_ACCOUNT) return json({ ok: false, error: 'Faltan BSALE_TOKEN o FIREBASE_SERVICE_ACCOUNT en Cloudflare' }, 500);
  const mode = url.searchParams.get('mode') || 'auto';
  const t0 = Date.now();
  try {
    let calls = 0;
    const bs = async path => { calls++; const r = await fetch(BSALE + path, { headers: { access_token: env.BSALE_TOKEN, accept: 'application/json' } }); if (!r.ok) throw new Error(`Bsale ${r.status} en ${path.split('?')[0]}`); return r.json() };
    const left = () => BS_BUDGET - calls;
    const office = await officeId(env, bs);
    const st = await getState(env);
    const out = { ok: true, sucursal: office.name };
    const upd = {}, qty = {};
    const put = (code, q) => { const k = String(code).trim().toUpperCase(); if (!k) return; q = Math.max(0, Math.floor(+q || 0)); upd[k] = q > 0 ? 1 : 0; qty[k] = q };

    const fullDue = mode === 'full' || (mode !== 'quick' && (st.fullOff > 0 || Date.now() - (st.fullAt || 0) > FULL_EVERY));
    if (fullDue) {
      // ---- tanda de la sincronización completa ----
      let off = mode === 'full' && !st.fullOff ? 0 : st.fullOff || 0, total = null, done = false;
      while (left() > 1) {
        const j = await bs(`/v1/stocks.json?officeid=${office.id}&limit=50&offset=${off}&expand=[variant]`);
        total = j.count ?? total;
        for (const it of j.items || []) { const v = it.variant || {}; const code = v.code || v.barCode; if (code) { put(code, it.quantityAvailable); if (v.id) VAR.set(v.id, code) } }
        off += 50;
        if (!j.items?.length || off >= (j.count ?? 0)) { done = true; break }
      }
      st.fullOff = done ? 0 : off; if (done) st.fullAt = Date.now();
      out.completa = done ? `terminada (${total ?? '?'} registros)` : `en curso: ${off} de ${total ?? '?'}`;
    } else {
      // ---- revisión rápida: documentos nuevos (ventas, devoluciones, notas de crédito) ----
      const day = 86400, now = Math.floor(Date.now() / 1000), range = `[${now - 2 * day},${now + day}]`;
      const base = `/v1/documents.json?officeid=${office.id}&emissiondaterange=${range}&expand=[details]`;
      const first = await bs(base + '&limit=50&offset=0');
      let docs = [...(first.items || [])];
      const count = first.count ?? docs.length;
      if (count > 50) { const last = await bs(base + `&limit=50&offset=${Math.max(0, count - 50)}`); docs.push(...(last.items || [])) }
      const seen = new Set(); docs = docs.filter(d => d?.id && !seen.has(d.id) && seen.add(d.id)).sort((a, b) => a.id - b.id);
      const maxId = docs.reduce((m, d) => Math.max(m, d.id), 0);
      let pend = st.pend || [];
      if (!st.lastId) { st.lastId = maxId; out.rapida = 'primera visita: se marcó el punto de partida' }
      else {
        const nuevos = docs.filter(d => d.id > st.lastId);
        for (const d of nuevos) for (const x of d.details?.items || []) { const vid = x.variant?.id ?? x.variantId; if (vid && !pend.includes(vid)) pend.push(vid) }
        if (nuevos.length) st.lastId = Math.max(st.lastId, ...nuevos.map(d => d.id));
        let hechos = 0;
        while (pend.length && left() > 1) {
          const vid = pend[0];
          const j = await bs(`/v1/stocks.json?variantid=${vid}&officeid=${office.id}&expand=[variant]`);
          const it = (j.items || [])[0];
          let code = it?.variant?.code || it?.variant?.barCode || VAR.get(vid);
          if (!code && left() > 1) { const v = await bs(`/v1/variants/${vid}.json`); code = v.code || v.barCode }
          if (code) { VAR.set(vid, code); put(code, it ? it.quantityAvailable : 0) }
          pend.shift(); hechos++;
        }
        out.rapida = `${nuevos.length} documento(s) nuevo(s), ${hechos} prenda(s) actualizada(s)${pend.length ? `, ${pend.length} quedan para el próximo minuto` : ''}`;
      }
      st.pend = pend.slice(0, 500);
    }

    if (Object.keys(upd).length) {
      await saveStock(env, upd, 'stock/pg');
      try { const tope = await getTope(env); await saveStock(env, Object.fromEntries(Object.entries(qty).map(([k, q]) => [k, Math.min(q, tope)])), 'stockq/pg') } catch (e) { out.aviso = 'cantidades: ' + e.message }
    }
    st.chk = Date.now();
    await setState(env, st);
    await touchCheck(env, st);
    return json({ ...out, cambios: Object.keys(upd).length, consultasBsale: calls, ms: Date.now() - t0 });
  } catch (err) { return json({ ok: false, error: String(err?.message || err) }, 502) }
}

// ---------- Bsale ----------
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
const FSURL = sa => `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/`;
async function fsAuth(env) { const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT); return { sa, tok: await gToken(sa) } }
// estado interno (solo lo lee esta función; las reglas no lo exponen)
async function getState(env) {
  const { sa, tok } = await fsAuth(env);
  const r = await fetch(FSURL(sa) + 'stocksync/pg', { headers: { authorization: 'Bearer ' + tok } });
  if (r.status === 404) return {};
  if (!r.ok) throw new Error('Firestore ' + r.status);
  const f = (await r.json()).fields || {};
  const n = k => +(f[k]?.integerValue || 0);
  let pend = []; try { pend = JSON.parse(f.pend?.stringValue || '[]') } catch (e) { }
  return { lastId: n('lastId'), fullOff: n('fullOff'), fullAt: n('fullAt'), chk: n('chk'), pend };
}
async function setState(env, st) {
  const { sa, tok } = await fsAuth(env);
  const I = v => ({ integerValue: String(Math.floor(+v || 0)) });
  const fields = { lastId: I(st.lastId), fullOff: I(st.fullOff), fullAt: I(st.fullAt), chk: I(st.chk), pend: { stringValue: JSON.stringify(st.pend || []) } };
  const r = await fetch(FSURL(sa) + 'stocksync/pg', { method: 'PATCH', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ fields }) });
  if (!r.ok) throw new Error('Firestore ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
// marca pública «revisado hace X» en stock/pg (sin cambiar los datos)
async function touchCheck(env, st) {
  const { sa, tok } = await fsAuth(env);
  const I = v => ({ integerValue: String(Math.floor(+v || 0)) });
  const qs = ['chk', 'fullAt'].map(f => 'updateMask.fieldPaths=' + f).join('&');
  await fetch(FSURL(sa) + 'stock/pg?' + qs, { method: 'PATCH', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ fields: { chk: I(st.chk), fullAt: I(st.fullAt) } }) });
}
async function saveStock(env, upd, doc) {
  const { sa, tok } = await fsAuth(env);
  const fp = k => 'd.`' + k.replace(/[`\\]/g, '\\$&') + '`';
  const qs = [...Object.keys(upd).map(fp), 'updated'].map(f => 'updateMask.fieldPaths=' + encodeURIComponent(f)).join('&');
  const fields = { d: { mapValue: { fields: Object.fromEntries(Object.entries(upd).map(([k, v]) => [k, { integerValue: String(v) }])) } }, updated: { integerValue: String(Date.now()) } };
  const r = await fetch(FSURL(sa) + doc + '?' + qs, { method: 'PATCH', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ fields }) });
  if (!r.ok) throw new Error('Firestore ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
async function getTope(env) {
  if (TOPE && Date.now() - TOPE_AT < 10 * 60 * 1000) return TOPE;
  const { sa, tok } = await fsAuth(env);
  const r = await fetch(FSURL(sa) + 'stockq/pg?mask.fieldPaths=tope', { headers: { authorization: 'Bearer ' + tok } });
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
function safeEq(a, b) { a = String(a); b = String(b); let r = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return r === 0 }
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
function json(o, status = 200) { return new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }) }

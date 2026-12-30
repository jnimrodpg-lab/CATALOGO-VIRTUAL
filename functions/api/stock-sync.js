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
// También la usa el botón «Sincronizar todo el stock ahora» del panel (con la sesión del administrador).
//
// Pensado para más de 10 000 SKU: el stock se reparte en 8 documentos (stock/s0…s7 y stockq/s0…s7),
// así cada venta solo cambia un documento pequeño y los dispositivos no descargan todo de nuevo.
// Solo se escriben los SKU que cambiaron respecto de la última vez (se recuerda en stocksync/pg).

const BSALE = 'https://api.bsale.io';
const FULL_EVERY = 30 * 60 * 1000;   // cada cuánto se repite la completa
const PRICE_EVERY = 6 * 60 * 60 * 1000;   // precios de Bsale: cada 6 horas (cambian poco)
const BS_BUDGET = 40;                // consultas a Bsale por visita (Cloudflare gratis: 50 en total)
let OFFICE = null, GTOK = null, TOPE = null, TOPE_AT = 0;
const VAR = new Map();

const NSH = 8;
// SKU (código) y código de barras: el catálogo puede vincular cualquiera de los dos
function idsOf(v) { return [...new Set([v?.code, v?.barCode].map(x => String(x || '').trim().toUpperCase()).filter(Boolean))] }
function shardOf(k) { let h = 0x811c9dc5; for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 } return h % NSH }

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const key = request.headers.get('x-sync-key') || url.searchParams.get('key') || '';   // mejor en el encabezado x-sync-key (no queda en registros)
  let admin = false;
  if (key) { if (!env.SYNC_KEY) return json({ ok: false, error: 'Falta la variable SYNC_KEY en Cloudflare' }, 500); if (!safeEq(key, env.SYNC_KEY)) return json({ ok: false, error: 'Clave incorrecta' }, 401) }
  else { const why = await checkAdmin(request, env); if (why) return json({ ok: false, error: why }, 401); admin = true }
  if (!env.BSALE_TOKEN || !env.FIREBASE_SERVICE_ACCOUNT) return json({ ok: false, error: 'Faltan BSALE_TOKEN o FIREBASE_SERVICE_ACCOUNT en Cloudflare' }, 500);
  const mode = url.searchParams.get('mode') || 'auto';
  const t0 = Date.now();
  try {
    let calls = 0; const budget = BS_BUDGET - (admin ? 3 : 0);
    const bs = async path => { calls++; const r = await fetch(BSALE + path, { headers: { access_token: env.BSALE_TOKEN, accept: 'application/json' }, signal: AbortSignal.timeout(9000) }); if (r.status === 401 || r.status === 403) throw new Error('Bsale rechazó el token (revisa BSALE_TOKEN)'); if (!r.ok) throw new Error(`Bsale ${r.status} en ${path.split('?')[0]}`); return r.json() };
    // cron-job.org corta a los 30 s: dejamos de pedir a Bsale a los ~18 s y guardamos el avance; lo demás sigue en la próxima visita
    const DEADLINE = t0 + 18000, late = () => Date.now() > DEADLINE;
    const left = () => late() ? 0 : budget - calls;
    const office = await officeId(env, bs);
    const [st, tope] = await Promise.all([getState(env), getTope(env)]);
    const out = { ok: true, sucursal: office.name };
    const vals = {};
    // el primer identificador (SKU) es el principal; el código de barras va como alias y no ocupa memoria de comparación
    const alias = {};
    const put = (code, q) => { const k = String(code).trim().toUpperCase(); if (k) vals[k] = Math.min(999, Math.max(0, Math.floor(+q || 0))) };
    const putIds = (ids, q) => { ids.forEach((k, i) => { put(k, q); if (i) alias[k] = ids[0] }) };
    const fullDue = mode === 'full' || (mode !== 'quick' && (st.fullOff > 0 || Date.now() - (st.fullAt || 0) > FULL_EVERY));

    // ---- 1) revisión rápida: ventas, devoluciones y notas de crédito nuevas ----
    if (mode !== 'full' || st.lastId) {
      const cap = fullDue ? 12 : budget;    // si toca la completa, la rápida usa poco
      const day = 86400, now = Math.floor(Date.now() / 1000), range = `[${now - day},${now + day}]`;
      // lista liviana (sin detalle); el detalle se pide solo para los documentos nuevos
      const base = `/v1/documents.json?officeid=${office.id}&emissiondaterange=${range}&fields=[id]`;
      const first = await bs(base + '&limit=50&offset=0');
      let docs = [...(first.items || [])];
      const count = first.count ?? docs.length;
      if (count > 50) { const last = await bs(base + `&limit=50&offset=${Math.max(0, count - 50)}`); docs.push(...(last.items || [])) }
      const seen = new Set(); docs = docs.filter(d => d?.id && !seen.has(d.id) && seen.add(d.id));
      const maxId = docs.reduce((m, d) => Math.max(m, d.id), 0);
      const pend = st.pend || [];
      if (!st.lastId) { st.lastId = maxId; out.rapida = 'primera visita: se marcó el punto de partida' }
      else {
        const nuevos = docs.filter(d => d.id > st.lastId);
        nuevos.sort((a, b) => a.id - b.id);
        for (const d of nuevos) {
          if (left() < 3 || calls >= cap - 1) break;          // el resto, en la próxima visita
          const det = await bs(`/v1/documents/${d.id}/details.json?limit=100`);
          for (const x of det.items || []) { const vid = x.variant?.id ?? x.variantId; if (vid && !pend.includes(vid)) pend.push(vid) }
          st.lastId = Math.max(st.lastId, d.id);
        }
        let hechos = 0;
        while (pend.length && left() > 1 && calls < cap) {
          const vid = pend[0];
          const j = await bs(`/v1/stocks.json?variantid=${vid}&officeid=${office.id}&expand=[variant]`);
          const it = (j.items || [])[0];
          let ids = idsOf(it?.variant); if (!ids.length) ids = VAR.get(vid) || [];
          if (!ids.length && left() > 1) ids = idsOf(await bs(`/v1/variants/${vid}.json`));
          if (ids.length) { VAR.set(vid, ids); putIds(ids, it ? it.quantityAvailable : 0) }
          pend.shift(); hechos++;
        }
        out.rapida = `${nuevos.length} documento(s) nuevo(s), ${hechos} prenda(s) revisada(s)${pend.length ? `, ${pend.length} quedan para el próximo minuto` : ''}`;
      }
      st.pend = pend.slice(0, 1000);
    }

    // ---- 2) tanda de la sincronización completa (con lo que quede de consultas) ----
    let fullDone = false, total = null, off = st.fullOff || 0;
    if (fullDue) {
      if (off === 0) st.fullTope = tope;     // una pasada completa nueva
      while (left() > 1 && !fullDone) {
        const n = Math.max(1, Math.min(4, left() - 1, total != null ? Math.ceil((total - off) / 50) : 1));   // la primera tanda averigua el total
        const pages = await Promise.all(Array.from({ length: n }, (_, i) => bs(`/v1/stocks.json?officeid=${office.id}&limit=50&offset=${off + i * 50}&expand=[variant]`)));
        for (const j of pages) {
          total = j.count ?? total;
          for (const it of j.items || []) { const v = it.variant || {}, ids = idsOf(v); putIds(ids, it.quantityAvailable); if (v.id && ids.length) VAR.set(v.id, ids) }
          off += 50;
          if (!j.items?.length || off >= (j.count ?? 0)) { fullDone = true; break }
        }
      }
      st.fullOff = fullDone ? 0 : off; if (fullDone) st.fullAt = Date.now();
      st.fullTotal = total ?? st.fullTotal;
      out.completa = fullDone ? `terminada (${total ?? '?'} registros)` : `en curso: ${off} de ${total ?? '?'}`;
    }

    // ---- 2b) precios de la lista de Bsale (en tandas, cuando no corre la completa de stock) ----
    const prices = {};
    const priceDue = !fullDue && mode !== 'quick' && (mode === 'prices' || st.prOff > 0 || Date.now() - (st.prAt || 0) > PRICE_EVERY);
    if (priceDue && left() > 2) {
      try {
        if (!st.prList) st.prList = await priceListId(env, bs);
        let po = st.prOff || 0, ptot = null, pdone = false;
        while (left() > 1 && !pdone) {
          const n = Math.max(1, Math.min(4, left() - 1, ptot != null ? Math.ceil((ptot - po) / 50) : 1));
          const pages = await Promise.all(Array.from({ length: n }, (_, i) => bs(`/v1/price_lists/${st.prList}/details.json?limit=50&offset=${po + i * 50}&expand=[variant]`)));
          for (const j of pages) {
            ptot = j.count ?? ptot;
            for (const it of j.items || []) { const v = +(it.variantValueWithTaxes ?? it.variantValue); if (v > 0) for (const k of idsOf(it.variant)) prices[k] = Math.round(v * 100) / 100 }
            po += 50; if (!j.items?.length || po >= (j.count ?? 0)) { pdone = true; break }
          }
        }
        st.prOff = pdone ? 0 : po; if (pdone) st.prAt = Date.now();
        out.precios = pdone ? `terminado (${ptot ?? '?'} precios, lista ${st.prList})` : `en curso: ${po} de ${ptot ?? '?'}`;
      } catch (e) { out.precios = 'no se pudieron leer: ' + e.message; st.prOff = 0; st.prAt = Date.now() - PRICE_EVERY + 30 * 60 * 1000 }
    }

    // ---- 3) guardar solo lo que cambió ----
    const retope = st.tope !== tope;             // cambió el tope «6+»: se reescriben las cantidades
    if (Object.keys(vals).length) await loadLast(env, st);
    const prim = Object.keys(vals).filter(k => !alias[k]), chP = new Set(prim.filter(k => retope || st.last[k] !== vals[k]));
    const changed = [...chP, ...Object.keys(alias).filter(k => chP.has(alias[k]))];
    const writes = [];
    if (changed.length) {
      const S = Array.from({ length: NSH }, () => ({})), Q = Array.from({ length: NSH }, () => ({}));
      for (const k of changed) { const i = shardOf(k); S[i][k] = vals[k] > 0 ? 1 : 0; Q[i][k] = Math.min(vals[k], tope); if (!alias[k]) st.last[k] = vals[k] }
      st.lastDirty = true;
      for (let i = 0; i < NSH; i++) if (Object.keys(S[i]).length) { writes.push(mapWrite(env, 'stock/s' + i, S[i]), mapWrite(env, 'stockq/s' + i, Q[i])) }
    }
    if (Object.keys(prices).length) { const P = Array.from({ length: NSH }, () => ({})); for (const [k, v] of Object.entries(prices)) P[shardOf(k)][k] = v; for (let i = 0; i < NSH; i++) if (Object.keys(P[i]).length) writes.push(numWrite(env, 'precio/s' + i, P[i])) }
    if (fullDone && retope && st.fullTope === tope) st.tope = tope;
    // al terminar la primera pasada completa se vacían los documentos viejos (stock/pg y stockq/pg)
    if (fullDone && !st.mig) { writes.push(delField(env, 'stock/pg', 'd'), delField(env, 'stockq/pg', 'd')); st.mig = 1 }
    st.chk = Date.now();
    if (st.lastLoaded) st.lastN = Object.keys(st.last).length;
    writes.push(plainWrite(env, 'stock/estado', { chk: st.chk, fullAt: st.fullAt || 0, skus: st.lastN || 0 }));
    await commit(env, writes);
    await setState(env, st);
    return json({ ...out, cambios: changed.length, fullDone, fullOff: st.fullOff, fullTotal: st.fullTotal || null, skus: st.lastN, consultasBsale: calls, ms: Date.now() - t0 });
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

// lista de precios: BSALE_LISTA_ID, o la que se llame como BSALE_LISTA, o la primera activa
async function priceListId(env, bs) {
  if (env.BSALE_LISTA_ID) return +env.BSALE_LISTA_ID;
  const j = await bs('/v1/price_lists.json?limit=50&state=0'); const L = j.items || [];
  const want = norm(env.BSALE_LISTA || ''); const hit = (want && L.find(x => norm(x.name).includes(want))) || L[0];
  if (!hit) throw new Error('No hay listas de precios activas en Bsale'); return hit.id;
}
// ---------- Firestore con la cuenta de servicio ----------
let SA = null;
const saOf = env => SA ||= JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
const DOCS = env => `projects/${saOf(env).project_id}/databases/(default)/documents/`;
const FSURL = env => 'https://firestore.googleapis.com/v1/' + DOCS(env);
const I = v => ({ integerValue: String(Math.floor(+v || 0)) });
const fp = k => 'd.`' + k.replace(/[`\\]/g, '\\$&') + '`';
const mapWrite = (env, doc, m) => ({ update: { name: DOCS(env) + doc, fields: { d: { mapValue: { fields: Object.fromEntries(Object.entries(m).map(([k, v]) => [k, I(v)])) } }, updated: I(Date.now()) } }, updateMask: { fieldPaths: [...Object.keys(m).map(fp), 'updated'] } });
const numWrite = (env, doc, m) => ({ update: { name: DOCS(env) + doc, fields: { d: { mapValue: { fields: Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { doubleValue: v }])) } }, updated: I(Date.now()) } }, updateMask: { fieldPaths: [...Object.keys(m).map(fp), 'updated'] } });
const plainWrite = (env, doc, o) => ({ update: { name: DOCS(env) + doc, fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, I(v)])) }, updateMask: { fieldPaths: Object.keys(o) } });
const delField = (env, doc, f) => ({ update: { name: DOCS(env) + doc, fields: {} }, updateMask: { fieldPaths: [f] } });
async function commit(env, writes) {
  if (!writes.length) return;
  const tok = await gToken(saOf(env));
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${saOf(env).project_id}/databases/(default)/documents:commit`, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ writes }) });
  if (!r.ok) throw new Error('Firestore ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
// estado interno (solo lo lee esta función; las reglas no lo exponen)
const SF = ['lastId', 'fullOff', 'fullAt', 'fullTotal', 'chk', 'tope', 'fullTope', 'mig', 'lastN', 'prOff', 'prAt', 'prList'];
async function getState(env) {
  const tok = await gToken(saOf(env));
  // sin «last» (puede pesar cientos de KB): se lee aparte solo cuando hay algo que comparar
  const r = await fetch(FSURL(env) + 'stocksync/pg?' + [...SF, 'pend'].map(f => 'mask.fieldPaths=' + f).join('&'), { headers: { authorization: 'Bearer ' + tok } });
  const st = { pend: [], last: {}, lastLoaded: false }; for (const k of SF) st[k] = 0;
  if (r.status === 404) { st.lastLoaded = true; return st }
  if (!r.ok) throw new Error('Firestore ' + r.status);
  const f = (await r.json()).fields || {};
  for (const k of SF) st[k] = +(f[k]?.integerValue || 0);
  try { st.pend = JSON.parse(f.pend?.stringValue || '[]') } catch (e) { }
  return st;
}
async function loadLast(env, st) {
  if (st.lastLoaded) return; st.lastLoaded = true;
  const tok = await gToken(saOf(env));
  const r = await fetch(FSURL(env) + 'stocksync/pg?mask.fieldPaths=last', { headers: { authorization: 'Bearer ' + tok } });
  if (!r.ok) return;
  try { st.last = JSON.parse((await r.json()).fields?.last?.stringValue || '{}') } catch (e) { st.last = {} }
}
async function setState(env, st) {
  const tok = await gToken(saOf(env));
  const fields = { pend: { stringValue: JSON.stringify(st.pend || []) } };
  for (const k of SF) fields[k] = I(st[k]);
  const mask = [...SF, 'pend'];
  if (st.lastLoaded && st.lastDirty) { let last = JSON.stringify(st.last || {}); if (last.length > 950000) last = '{}'; fields.last = { stringValue: last }; mask.push('last') }
  const r = await fetch(FSURL(env) + 'stocksync/pg?' + mask.map(f => 'updateMask.fieldPaths=' + f).join('&'), { method: 'PATCH', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ fields }) });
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
// sesión de administrador (para el botón del panel), igual que /api/stock
const okTokens = new Map();
async function checkAdmin(request, env) {
  const tok = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!tok) return 'Falta la clave (?key=…) o iniciar sesión como administrador';
  if ((okTokens.get(tok) || 0) > Date.now()) return '';
  const cfg = await (await env.ASSETS.fetch(new URL('/config.js', request.url))).text();
  const apiKey = cfg.match(/apiKey\s*:\s*["']([^"']+)["']/)?.[1];
  const admins = (cfg.match(/admins\s*:\s*\[([^\]]*)\]/)?.[1] || '').match(/["']([^"']+)["']/g)?.map(x => x.slice(1, -1).toLowerCase()) || [];
  if (!apiKey) return 'Falta la configuración de Firebase';
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: tok }) });
  const usr = (await r.json().catch(() => ({}))).users?.[0];
  if (!r.ok || !usr) return 'Sesión vencida: vuelve a entrar';
  if (!usr.emailVerified || !admins.includes(String(usr.email).toLowerCase())) return 'Tu correo no es administrador';
  okTokens.set(tok, Date.now() + 10 * 60 * 1000); return '';
}
function safeEq(a, b) { a = String(a); b = String(b); let r = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return r === 0 }
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
function json(o, status = 200) { return new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }) }

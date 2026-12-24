// Cloudflare Pages Function · /api/stock?offset=0
// Lee de Bsale el stock de la sucursal principal (TIENDAS PG) por SKU, en tandas.
// Devuelve también la cantidad (qty); el panel la guarda con tope (ej. 6+) en un documento privado para el equipo.
// Solo responde a los administradores del catálogo (correo en config.js) con sesión iniciada.
// Variables en Cloudflare: BSALE_TOKEN (secreto), BSALE_SUCURSAL (opcional, por defecto "TIENDAS PG").

const BSALE = 'https://api.bsale.io';
const okTokens = new Map();
let OFFICE = null;

export async function onRequestGet({ request, env }) {
  try {
    if (!env.BSALE_TOKEN) return json({ error: 'Falta la variable BSALE_TOKEN en Cloudflare (mira la guía, sección Stock de Bsale).' }, 500);
    const auth = await checkAdmin(request, env); if (auth) return json({ error: auth }, 401);
    const url = new URL(request.url), offset = Math.max(0, +url.searchParams.get('offset') || 0);
    let calls = 0; const bs = async path => { calls++; const r = await fetch(BSALE + path, { headers: { access_token: env.BSALE_TOKEN, accept: 'application/json' } }); if (r.status === 401 || r.status === 403) throw new Error('Bsale rechazó el token: revisa BSALE_TOKEN.'); if (!r.ok) throw new Error(`Bsale respondió ${r.status} en ${path.split('?')[0]}`); return r.json() };
    const office = await officeId(env, bs);
    const items = []; let off = offset, next = null, total = null;
    while (calls < 40) {
      const j = await bs(`/v1/stocks.json?officeid=${office.id}&limit=50&offset=${off}&expand=[variant]`);
      total = j.count ?? total;
      for (const it of j.items || []) {
        let v = it.variant || {};
        if (!v.code && !v.barCode && v.id && calls < 45) { try { v = await bs(`/v1/variants/${v.id}.json`) } catch (e) { } }
        const sku = String(v.code || v.barCode || '').trim(); if (!sku) continue;
        const q = Math.max(0, Math.floor(+it.quantityAvailable || 0));
        items.push({ sku, disp: q > 0, qty: q });
      }
      off += 50;
      if (!j.items?.length || off >= (j.count ?? 0)) { next = null; break }
      next = off;
    }
    return json({ items, next, total, sucursal: office.name });
  } catch (err) { return json({ error: String(err?.message || err) }, 502) }
}

async function officeId(env, bs) {
  if (OFFICE) return OFFICE;
  if (env.BSALE_SUCURSAL_ID) return OFFICE = { id: +env.BSALE_SUCURSAL_ID, name: env.BSALE_SUCURSAL || 'sucursal ' + env.BSALE_SUCURSAL_ID };
  const want = norm(env.BSALE_SUCURSAL || 'TIENDAS PG');
  const j = await bs('/v1/offices.json?limit=50&state=0');
  const o = (j.items || []).find(x => norm(x.name) === want) || (j.items || []).find(x => norm(x.name).includes(want));
  if (!o) throw new Error(`No encontré la sucursal «${env.BSALE_SUCURSAL || 'TIENDAS PG'}» en Bsale. Sucursales: ${(j.items || []).map(x => x.name).join(', ')}`);
  return OFFICE = { id: o.id, name: o.name };
}
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
function json(o, status = 200) { return new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }) }

async function checkAdmin(request, env) {
  const tok = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!tok) return 'Inicia sesión como administrador';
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

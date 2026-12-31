// Catálogo multimarca 2026 — lógica de la página
// Datos: Firebase Firestore (colección "marcas", un documento por marca)
// Fotos: Cloudinary (subida directa desde el navegador, ya optimizadas)
const C = window.CATALOGO_CONFIG || {};
const FB_VER = '10.12.2';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Texto sin tildes y en minúsculas; se guarda en memoria porque se usa miles de veces por segundo al filtrar
const _nc = new Map();
const norm = s => { s = String(s ?? ''); let r = _nc.get(s); if (r === undefined) { r = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); if (_nc.size > 40000) _nc.clear(); _nc.set(s, r) } return r };
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const docId = (m, c) => slug(m) + '--' + slug(c);
const cldAuto = v => /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/(v\d+\/|[^/]*\.[a-z]{3,4}$)/.test(v) ? v.replace('/image/upload/', '/image/upload/f_auto,q_auto/') : v;
const imgUrl = v => !v ? '' : /^https:\/\//.test(v) ? cldAuto(v) : /^blob:/.test(v) || /^(fotos|paginas)\//.test(v) ? v : '';
const filled = o => o && Object.values(o).every(v => v && !/PEGA_AQUI/.test(v));
const CONFIG_OK = filled(C.firebase);
const CLD_OK = C.cloudinary && filled({ a: C.cloudinary.cloudName, b: C.cloudinary.uploadPreset });
const ADMINS = (C.admins || []).map(e => String(e).trim().toLowerCase());

const FAM = [['Blanco', /^blanco|perla|marfil|crudo/i, '#f7f5f2'], ['Negro', /^negro/i, '#111'], ['Arena y nude', /arena|beige|nude|piel|melón|camel|champ/i, '#ecd2b4'], ['Vino', /^vino|conche|guinda|burdeo/i, '#6d1f2e'], ['Rosa', /rosa|rosado|azalea|fucsia/i, '#ecb3c8'], ['Rojo y coral', /rojo|coral|naranja|carm[ií]n|cereza|escarlata|hot red/i, '#d83a3a'], ['Azul y celeste', /azul|celeste|turquesa|marino/i, '#3d5d9a'], ['Verde', /verde|v\. ?pino|v\. ?botella|botella|esmeralda|aqua|\bpera\b|menta|olivo|oliva|jade|militar|lima\b/i, '#2f6b5c'], ['Marrón', /mocca|cocoa|marr|chocolate|café/i, '#7b5444'], ['Gris y melange', /plomo|melange|gris/i, '#a9a8a6'], ['Lila', /lila|morado|lavanda|violeta/i, '#9b7fc4'], ['Amarillo', /amarill|mostaza|dorado|limón|limon|canario|oro\b|ámbar|ambar|crema pollito/i, '#f2c230']];
const NAMED = { blanco: '#f4f2ef', negro: '#111111', arena: '#f1dcc0', beige: '#dcb99d', nude: '#e7c3a8', piel: '#e9c4a6', 'vino oscuro': '#5c1d2a', vino: '#6d1f2e', rojo: '#d32f2f', 'palo rosa': '#e6b3c3', rosado: '#f2b8cf', rosa: '#f0a6c0', 'azul marino': '#1f2f55', azul: '#2f56a6', celeste: '#9ccbe8', verde: '#2f7a5c', 'v. pino': '#1f4d45', 'verde pino': '#1f4d45', mocca: '#8a6a58', cocoa: '#6b4a3a', plomo: '#8d8d8d', gris: '#9a9a9a', melange: '#bdbcb8', perla: '#f2ece2', lila: '#b89ad8', morado: '#6b3d9a', coral: '#f07a63', 'pasión coral': '#ef6f5e', turquesa: '#33b5b0', fucsia: '#d6247a', naranja: '#f08a2b', amarillo: '#f3cf3f', mostaza: '#d9a520', canario: '#ffe14d', limón: '#e8e35a', dorado: '#c9a14a', melón: '#f6b48a' };
const colHex = n => { const k = norm(n).trim(); for (const [a, b] of Object.entries(NAMED)) if (norm(a) === k) return b; for (const [a, b] of Object.entries(NAMED)) if (k.startsWith(norm(a))) return b; return '#c9bfc2' };
const SZO = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
// Solo valores que parecen tallas (S, XL, 34, 36B, 6, ÚNICA…): así un dato mal leído de la hoja no llena los filtros de basura
const SZ_OK = /^(XXS|XS|S|M|L|XL|XXL|XXXL|[2-6]XL|\d{1,3}(\.5)?[A-H]{0,2}|U|UNICA|ÚNICA|STD|ESTANDAR|ESTÁNDAR|TU|T\.U\.?)$/;
// Catálogo interno: los precios solo se muestran si config.js tiene precios: true
const SHOWP = !!(window.CATALOGO_CONFIG || {}).precios;
const ofL = p => p.oferta ? (typeof p.oferta === 'string' && p.oferta.trim() ? p.oferta.trim() : 'Oferta') : '';
// ---------- estado de la web: temporada (ej. Año Nuevo) ----------
const TDEF = { activa: false, nombre: 'Año Nuevo', clave: 'año nuevo', amarillos: true, fija: true, cuenta: true, fecha: '' };
const tcfg = () => ({ ...TDEF, ...(WEB.temporada || {}) });
// ¿por qué entra un modelo? 'manual' | 'etiqueta' | 'amarillo' | ''
function tempWhy(p, t = tcfg()) {
  if (p.temp === true) return 'manual'; if (p.temp === false) return '';
  const k = norm(t.clave || '').trim(); if (k && norm(p.estado || '').includes(k)) return 'etiqueta';
  if (t.amarillos && (p.colores || []).some(c => FAM.find(f => f[1].test(c.n))?.[0] === 'Amarillo')) return 'amarillo';
  return '';
}
const inTemp = p => tcfg().activa && !!tempWhy(p);
const codeL = p => p.sinCodigo ? '' : String(p.codigo);
const sizes = p => String(p.tallas || '').split(/[-–,;/ ]+/).map(s => s.trim().toUpperCase()).filter(s => SZ_OK.test(s));
const _fc = new Map(); const famC = n => { let r = _fc.get(n); if (!r) { r = FAM.filter(f => f[1].test(n)).map(f => f[0]); _fc.set(n, r) } return r };
const fams = p => { const o = new Set(); for (const c of p.colores || []) for (const f of famC(c.n)) o.add(f); return FAM.map(f => f[0]).filter(f => o.has(f)) };
// Categoría (tipo de prenda) automática según el nombre: gana la palabra que aparece primero
const CAT_KW = [['semi hilo', 'Semi hilo'], ['strapless', 'Strapless'], ['bralette', 'Bralette'], ['bustier', 'Bustier'], ['brasier', 'Brasier'], ['sosten', 'Brasier'], ['sujetador', 'Brasier'], ['bra ', 'Brasier'], ['body', 'Body'], ['faja', 'Faja'], ['cinturilla', 'Faja'], ['short', 'Short'], ['levantacola', 'Short'], ['hilo', 'Hilo'], ['tanga', 'Tanga'], ['cachetero', 'Cachetero'], ['culotte', 'Culotte'], ['trusita', 'Trusa'], ['trusa', 'Trusa'], ['bikini', 'Bikini'], ['boxer', 'Boxer'], ['slip', 'Slip'], ['calzon', 'Calzón'], ['calzoncillo', 'Calzoncillo'], ['brief', 'Slip'], ['camiseta', 'Camiseta'], ['bividi', 'Camiseta'], ['media', 'Medias'], ['calcetin', 'Medias'], ['legging', 'Legging'], ['enterizo', 'Enterizo'], ['vestido de bano', 'Ropa de baño'], ['banador', 'Ropa de baño'], ['ropa de bano', 'Ropa de baño'], ['panty', 'Panty'], ['top', 'Top'], ['camisola', 'Camisola'], ['pijama', 'Pijama'], ['bata', 'Bata']];
const CATS_BASE = [...new Set(CAT_KW.map(k => k[1]))];
let CAT_RX = null; const _kc = new Map();
function kwCat(t) { t = String(t ?? ''); const hit = _kc.get(t); if (hit !== undefined) return hit; const r = kwCat0(t); if (_kc.size > 20000) _kc.clear(); _kc.set(t, r); return r }
function kwCat0(t) { CAT_RX ??= CAT_KW.map(([k]) => new RegExp('[^a-z]' + k.trim() + '[^a-z]')); const n = ' ' + norm(t) + ' '; let best = null, bi = 1e9; for (let j = 0; j < CAT_KW.length; j++) { const [k, c] = CAT_KW[j]; const i = n.search(CAT_RX[j]); if (i >= 0 && (i < bi || (i === bi && k.length > best[0].length))) { bi = i; best = [k, c] } } return best ? best[1] : '' }
// Si el nombre no dice el tipo, se usa la categoría que venía en la hoja (sin «Mujer», «Niña»…)
const GEN_WORDS = /\b(mujer(es)?|damas?|hombres?|varon(es)?|caballeros?|ninas?|ninos?|kids|infantil|unisex)\b/g;
function autoCat(p) { const a = kwCat(p.nombre) || kwCat(p.tipoHoja || ''); if (a) return a; const t = String(p.tipoHoja || '').split(/\s+/).filter(w => !norm(w).match(GEN_WORDS)).join(' ').trim().toLowerCase(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Otros' }
const TAG_RX = [['Encaje', /encaje|blonda/], ['Algodón', /algod/], ['Sin realce', /sin realce/], ['Con realce', /(?<!sin )realce (alto|medio|extra|natural)|copa de realce|con realce/], ['Sin aro', /sin aro/], ['Con aro', /con aro/], ['Varillas', /varilla/], ['Tirantes removibles', /tirantes? (removible|regulables y removible)/], ['Control', /control|powernet|modela/], ['Levanta glúteos', /levanta|realza el derrier/], ['Maternal', /maternal|amamantar/], ['Estampado', /estampad/], ['Tiro alto', /tiro alto/], ['Sin costuras', /termofusion|sin costura/], ['Silicona antideslizante', /silicon/], ['Niñas', /teens|nina/]];
const _tc = new Map();
function autoTags(p) { const key = [p.nombre, (p.desc || []).join(' '), p.linea].join(' '); const hit = _tc.get(key); if (hit) return hit; const r = autoTags0(key); if (_tc.size > 20000) _tc.clear(); _tc.set(key, r); return r }
function autoTags0(key) { const t = norm(key); const out = TAG_RX.filter(([, r]) => r.test(t)).map(x => x[0]); if (out.includes('Con realce') && out.includes('Sin realce')) out.splice(out.indexOf('Con realce'), 1); return out }
const catOf = p => p.categoria || autoCat(p);
// Público (género): Mujer, Varón, Niña, Niño. Automático por el nombre y la categoría de la hoja; editable en el panel
// colores de la temporada: los únicos que se ofrecen como filtro en esa pestaña (incluyen sus variantes: rojo hot, verde botella, verde pino…)
const SEASON_FAM = () => ['Amarillo', 'Rojo y coral', 'Verde'];
const famLabel = v => (st.tp && v === 'Rojo y coral') ? 'Rojo' : v;
// en la temporada cada color cuenta si su nombre lo dice: «rojo…», «verde…» (o «V. Pino»), «amarillo…»
const SRX = { 'Amarillo': /amarill/i, 'Rojo y coral': /rojo/i, 'Verde': /verde|\bv\. ?(pino|botella|militar|limón|limon|agua|menta|oliva)/i };
const _fs = new Map(); const famS = n => { let r = _fs.get(n); if (!r) { r = Object.keys(SRX).filter(k => SRX[k].test(n)); _fs.set(n, r) } return r };
const famX = n => st.tp ? famS(n) : famC(n);
const famsS = p => { const o = new Set(); for (const c of p.colores || []) for (const f of famS(c.n)) o.add(f); return [...o] };
const GENS = [['Mujer', 'Mujer'], ['Varón', 'Varón'], ['Niña', 'Niñas'], ['Niño', 'Niños']];
function normGen(v) { const n = norm(v).trim(); if (!n) return ''; if (/nina|girl/.test(n)) return 'Niña'; if (/nino|boy|infantil|kids/.test(n)) return 'Niño'; if (/hombre|varon|caballero|masculin|\bmen\b|\bman\b/.test(n)) return 'Varón'; if (/mujer|dama|femenin|women|woman/.test(n)) return 'Mujer'; return '' }
function autoGen(p) { const t = ' ' + norm([p.nombre, p.tipoHoja, p.linea].join(' ')) + ' '; if (/\b(ninas?|girls?|teens?)\b/.test(t)) return 'Niña'; if (/\b(ninos?|boys?)\b/.test(t)) return 'Niño'; if (/\b(hombres?|caballeros?|varon(es)?|masculino)\b/.test(t)) return 'Varón'; return 'Mujer' }
const genOf = p => p.genero || autoGen(p);
const dscC = (p, c) => (p.descColores || []).some(x => norm(x) === norm(c));
const dscS = (p, s) => (p.descTallas || []).some(x => String(x).toUpperCase() === String(s).toUpperCase());
const tagsOf = p => Array.isArray(p.etiquetas) ? p.etiquetas : autoTags(p);
const MON = C.moneda || 'S/';
const money = n => (n || n === 0) && !isNaN(+n) ? `${MON} ${(+n).toFixed(2)}` : '';
// ---------- stock de Bsale (sucursal principal): cada SKU = color + talla, 1 disponible / 0 no disponible ----------
let STK = null; // { SKU: 0|1 } ; null = aún sin datos de Bsale
// Cantidades para el equipo (documento privado stockq/pg, con tope: TOPE = «TOPE+»). null = sin acceso o sin datos
let STQ = null, TOPE = 6, STQ_AT = 0, TEAM = false, stqUnsub = null;
const skN = v => String(v || '').trim().toUpperCase();
// colores de la hoja y de los SKU pueden venir escritos distinto («Vino Osc.», «VINO OSCURO», «Vino-Oscuro»)
const cK = v => norm(String(v || '')).replace(/[^a-z0-9]/g, '');
const cEq = (a, b) => { const x = cK(a), y = cK(b); if (!x || !y) return false; return x === y || (Math.min(x.length, y.length) >= 3 && (x.startsWith(y) || y.startsWith(x))) };
const skuLC = new WeakMap();
const skuL = p => { let l = skuLC.get(p); if (!l || l.src !== p.skus) { l = Object.entries(p.skus || {}).map(([k, [c, t]]) => ({ k: skN(k), c: String(c || ''), t: String(t || '').toUpperCase() })); l.src = p.skus; skuLC.set(p, l) } return l };
// true = disponible, false = no disponible, null = sin datos
// SKU de una combinación color + talla (el de Bsale), si la hoja lo trae
function skuOf(p, c, t) { if (!p?.skus || !c) return ''; const nt = String(t || '').toUpperCase(); let hit = ''; for (const [k, v] of Object.entries(p.skus)) if (cEq(v[0], c) && (!t || String(v[1]).toUpperCase() === nt)) { if (cK(v[0]) === cK(c)) return k; hit ||= k } return hit }
// ---------- cantidades (solo equipo) ----------
function qtyOf(p, c, t) { if (!TEAM || !STQ) return undefined; const k = skuOf(p, c, t); if (!k) return undefined; const v = STQ[skN(k)]; return v === undefined ? undefined : +v }
const plural2 = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const agoTxt = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d` };
const qLbl = n => n >= TOPE ? `${TOPE}+` : n <= 0 ? 'agotado' : `${n} unid.`;
const qCls = n => n >= TOPE ? 'q-hi' : n <= 0 ? 'q-out' : n === 1 ? 'q-lo' : 'q-mid';
function qtyTotal(p) { if (!TEAM || !STQ || !p?.skus) return undefined; let t = 0, any = false; for (const k of Object.keys(p.skus)) { const v = STQ[skN(k)]; if (v !== undefined) { any = true; t += +v } } return any ? t : undefined }
// precios de Bsale (privados: solo equipo y administrador, documentos precio/s0…s7)
let PRC = null, PRC_AT = 0;
function prOf(p, c, t) { if (!TEAM || !PRC || !p?.skus) return null; const nt = t ? String(t).toUpperCase() : ''; let m = Infinity; for (const x of skuL(p)) { if (c && !cEq(x.c, c)) continue; if (nt && x.t !== nt) continue; const v = PRC[x.k]; if (v > 0 && v < m) m = v } return isFinite(m) ? m : null }
function prRange(p) { if (!TEAM || !PRC || !p?.skus) return null; let lo = Infinity, hi = 0; for (const x of skuL(p)) { const v = PRC[x.k]; if (v > 0) { lo = Math.min(lo, v); hi = Math.max(hi, v) } } return isFinite(lo) ? [lo, hi] : null }
// precio a mostrar de un grupo: el de Bsale si hay sesión del equipo; si no, el de la hoja solo cuando config.js lo permite
// conjunto: precio de cada prenda (exacto si ya eligió talla y color) + suma + suma con descuento
const CJ_DESC = () => { const t = (WEB.desc || {}).cj ?? (WEB.tienda || {}).cjDesc, v = t == null || t === "" ? 10 : +t; return v >= 0 && v < 90 ? v : 10 };
function cjParts(g, sel) { return g.items.map(p => { const S = sel?.[p._id] || {}, ex = S.c && S.s ? prOf(p, S.c, S.s) : null, gp = gPrice({ items: [{ ...p, oferta: false }], price: p.price ?? p.precio }); return ex != null ? { v: ex, from: false, team: !!gp?.team } : gp }) }
function cjPriceOk(g) { return cjParts(g).every(Boolean) }
function cjPriceH(g, sel) {
  const ps = cjParts(g, sel); if (!ps.every(Boolean)) return '';
  const sum = Math.round(ps.reduce((a, x) => a + x.v, 0) * 100) / 100, d = CJ_DESC(), fin = Math.round(sum * (100 - d)) / 100, from = ps.some(x => x.from), team = ps.some(x => x.team);
  return `<div class="pcjp${team ? ' tpr' : ''}"><p class="pcjsum">${ps.map(x => `<span>${money(x.v)}</span>`).join('<i>+</i>')}<i>=</i><b>${money(sum)}</b></p>${d ? `<p class="pcjdesc"><span class="pcjtag" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>−${d}%</span><span class="pcjfin">${from ? '<small class="pfrom">desde </small>' : ''}${money(fin)}</span></p>` : ''}<small class="pcjnote">${d ? `Precio del conjunto con ${d}% de descuento` : 'Precio del conjunto'}${from ? ' · el precio exacto depende de la talla y el color' : ''}${team ? ' · solo lo ve el equipo' : ''}</small></div>`;
}
// oferta de un modelo: precio final fijo (ofFin) o porcentaje (ofPct) sobre el precio que se muestra
function dealOf(p, v) { if (!p?.oferta || !(v > 0)) return null; const fin = +p.ofFin, pct = +p.ofPct; if (fin > 0 && fin < v) return { v: fin, was: v, pct: Math.round((1 - fin / v) * 100) }; if (pct > 0 && pct < 100) return { v: Math.round(v * (100 - pct)) / 100, was: v, pct }; return null }
function gPrice(g) {
  const pick = arr => { let best = null; for (const x of arr) if (!best || x.v < best.v) best = x; return best };
  const b = g.items.map(p => { const v = prOf(p); if (v == null) return null; const d = dealOf(p, v); return d || { v } }).filter(Boolean);
  if (b.length) { const m = pick(b); return { v: m.v, was: m.was, pct: m.pct, from: g.items.length > 1 || g.items.some(p => { const r = prRange(p); return r && r[0] !== r[1] }), team: true } }
  if (SHOWP && isFinite(g.price)) { const d = g.items.length === 1 ? dealOf(g.items[0], g.price) : null; return { v: d ? d.v : g.price, was: d?.was, pct: d?.pct, from: g.items.length > 1, team: false } }
  return null;
}
// suma de cantidades (equipo) para un color y/o talla; undefined = sin datos
function qtySum(p, c, t) { if (!TEAM || !STQ || !p?.skus) return undefined; const nt = t ? String(t).toUpperCase() : ''; let n = 0, any = false; for (const x of skuL(p)) { if (c && !cEq(x.c, c)) continue; if (nt && x.t !== nt) continue; const q = STQ[x.k]; if (q !== undefined) { any = true; n += +q } } return any ? n : undefined }
// por qué no se ven cantidades (solo a quien inició sesión)
function qDiag(p) {
  if (!user && !isAdmin) return '';
  if (!TEAM) return isAdmin ? 'Cantidades no disponibles: falta publicar las reglas nuevas de Firestore (bloque «stockq») en Firebase.' : '';
  if (!p.skus || !Object.keys(p.skus).length) return 'Este modelo no tiene SKU vinculados. Vincúlalos en Panel → el modelo → «Disponibilidad y SKU», o sincroniza tu hoja con la columna SKU.';
  if (!STQ || !Object.keys(STQ).length) return 'Aún no hay cantidades guardadas. Ve a Panel → Inicio → Stock y presiona «Sincronizar todo el stock ahora».';
  if (qtySum(p) === undefined) return 'Los SKU de este modelo no aparecen en Bsale. Revisa que coincidan con los de Bsale.';
  if ((p.colores || []).length > 1 && (p.colores || []).every(c => qtySum(p, c.n) === undefined)) return 'Los SKU de este modelo no indican el color (o usan otro nombre de color). Revísalos en Panel → el modelo → «Disponibilidad y SKU».';
  return '';
}
const mqFull = matchMedia('(pointer:coarse), (max-width:1400px)'), mqLand = matchMedia('(orientation:landscape)');
for (const m of [mqFull, mqLand]) m.addEventListener?.('change', () => { if (document.querySelector('#dlg')?.open && cur) drawP() });
document.addEventListener('toggle', e => { if (e.target.classList?.contains('qmx')) { mxOpen = e.target.open; try { localStorage.setItem('cat-mx', mxOpen ? '1' : '0') } catch (x) { } } }, true);
// consulta en vivo: al abrir una prenda, el equipo pide a Bsale el stock exacto de sus SKU
let LIVE = { id: '', at: 0, busy: false, err: '' };
async function liveCheck(g) {
  if (!TEAM || !user || window.__FAKE_FB) return;
  const skus = [...new Set(g.items.flatMap(p => Object.keys(p.skus || {})))].slice(0, 40); if (!skus.length) return;
  if (LIVE.id === g.id && (LIVE.busy || Date.now() - LIVE.at < 15000)) return;
  LIVE = { id: g.id, at: 0, busy: true, err: '' }; if (cur === g) drawP();
  try {
    const tok = await user.getIdToken();
    const r = await fetch('/api/stock-live?skus=' + encodeURIComponent(skus.join(',')), { headers: { authorization: 'Bearer ' + tok } });
    const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || 'sin respuesta');
    for (const [k0, q] of Object.entries(j.items || {})) { const k = skN(k0); if (STQ) STQ[k] = +q; if (STK) STK[k] = q > 0 ? 1 : 0 }
    if (Object.keys(j.items || {}).length) applyStock();
    LIVE = { id: g.id, at: Date.now(), busy: false, err: '' };
  } catch (e) { LIVE = { id: g.id, at: 0, busy: false, err: String(e.message || e) } }
  if (cur?.id === g.id && $('#dlg').open) soon();
}
const liveTxt = g => LIVE.id !== g.id ? (STQ_AT ? 'Bsale ' + agoTxt(STQ_AT) : '') : LIVE.busy ? '<span class="lvb">Consultando Bsale…</span>' : LIVE.at ? '<span class="lvok">● En vivo</span> · consultado ' + (Date.now() - LIVE.at < 60000 ? 'recién' : agoTxt(LIVE.at)) : LIVE.err ? 'No se pudo consultar en vivo · Bsale ' + (STQ_AT ? agoTxt(STQ_AT) : '') : '';
let mxOpen = (() => { try { return localStorage.getItem('cat-mx') !== '0' } catch (e) { return true } })();
function setTeam(on) { TEAM = !!on; document.body.classList.toggle('team', TEAM); const b = $('#teamb'); if (b) { b.hidden = !TEAM; } const f = $('#teamIn'); if (f) f.hidden = !!user; const o = $('#teamOut'); if (o) { o.hidden = !user; o.dataset.arm = ''; o.textContent = user ? `Cerrar sesión · ${user.email}` : '' } }
function stockOf(p, c, t) {
  if (!STK) return null; let l = skuL(p); if (!l.length) return null;
  if (c) l = l.filter(x => !x.c || cEq(x.c, c)); if (t) l = l.filter(x => !x.t || x.t === String(t).toUpperCase());
  const known = l.filter(x => STK[x.k] !== undefined); if (!l.length || !known.length) return null;
  return known.some(x => STK[x.k] > 0) || known.length < l.length;
}
const cShort = n => { const w = String(n).trim().split(/\s+/); return w.length > 1 && n.length > 10 ? [...w.slice(0, -1), w.at(-1).slice(0, 3) + '.'].join(' ') : n };
const outC = (p, c) => p.agotado || (p.agotadoColores || []).some(x => norm(x) === norm(c)) || stockOf(p, c) === false;
const outS = (p, s, c) => p.agotado || (p.agotadoTallas || []).some(x => String(x).toUpperCase() === String(s).toUpperCase()) || stockOf(p, c, s) === false;
const noDisp = p => p.agotado || stockOf(p) === false || (p.colores?.length > 0 && p.colores.every(c => outC(p, c.n)));
function applyStock() { for (const g of G) { for (const p of g.items) p._out = noDisp(p); g.out = g.items.every(p => p._out) } }
// Configuración «Solo modelos con stock»: encendido = se ocultan los modelos sin stock (los que no tienen datos de stock se muestran)
const soloStock = () => WEB.soloStock === true;

let WEB = {}, WEB_ERR = '', STOCK_AT = 0, STOCK_CHK = 0;
const NSH = 8, SHID = Array.from({ length: NSH }, (_, i) => 's' + i);
const normSh = v => { const m = {}; let n = 0; if (v?.d) for (const [k, x] of Object.entries(v.d)) { m[skN(k)] = +x; n++ } return { m, n, at: +v?.updated || 0 } };
let ALL = [], P = [], G = [], CJ = [], CJV = [], V = [], GV = [], SP = {}, PG = [], SEED = [], BR = {}, st = { cj: false, tp: false, of: false, gen: (() => { try { return localStorage.getItem('cat-gen') || '' } catch (e) { return '' } })(), q: '', sort: 'cat' }, F = newF(), shown = 36;
function newF() { return { gen: new Set(), marca: new Set(), tipo: new Set(), talla: new Set(), color: new Set(), tag: new Set(), linea: new Set() } }
let FS = null, user = null, isAdmin = false;
let cart = []; try { cart = JSON.parse(localStorage.getItem('jf-cart') || '[]') } catch (e) { }
const save = () => { try { localStorage.setItem('jf-cart', JSON.stringify(cart)) } catch (e) { } };

// ---------- datos ----------
// ---------- conjuntos ----------
// Salen de: (1) la columna «conjunto» de la hoja (puede tener varios valores: «10307-10314; 10306-10307»),
// (2) los conjuntos creados en el panel (marca.conjuntos), (3) las fotos nombradas «cod1-cod2».
function buildSets() {
  const out = [], seen = new Set();
  const byBrand = {}; for (const p of P) (byBrand[p.marca] ??= []).push(p);
  for (const [marca, list] of Object.entries(byBrand)) {
    const byCode = new Map(list.map(p => [norm(String(p.codigo)).replace(/[^a-z0-9]/g, ''), p]));
    const sets = new Map(); // clave → { codes:Set, nombre, imgs }
    const off = new Set(Object.values(BR).find(b => b.nombre === marca)?.cjOff || []); // conjuntos eliminados en el panel
    const add = (key, codes, extra = {}) => { const o = sets.get(key) || { codes: new Set(), ...extra }; codes.forEach(c => o.codes.add(c)); Object.assign(o, extra); sets.set(key, o) };
    for (const p of list) for (const v of String(p.conjunto || '').split(/\s*[;,|]\s*/).filter(Boolean)) {
      const parts = v.split(/\s*[-+/&]\s*|\s+y\s+/i).map(x => norm(x).replace(/[^a-z0-9]/g, '')).filter(x => byCode.has(x));
      add('h:' + norm(v), [String(p.codigo), ...parts.map(x => String(byCode.get(x).codigo))]);
    }
    for (const c of Object.values(BR).find(b => b.nombre === marca)?.conjuntos || []) add('p:' + c.id, (c.codigos || []).map(String), { nombre: c.nombre || '', imgs: c.imgs || [], pid: c.id });
    for (const [key, o] of sets) {
      const items = [...o.codes].map(c => list.find(p => String(p.codigo) === c)).filter(Boolean);
      if (items.length < 2) continue;
      items.sort((a, b) => (famOf(a._cat) === 'Brasieres' ? 0 : 1) - (famOf(b._cat) === 'Brasieres' ? 0 : 1) || String(a.codigo).localeCompare(String(b.codigo)));
      const csig = items.map(p => String(p.codigo)).sort().join('+'); if (off.has(csig)) continue;
      const sig = marca + '|' + csig; if (seen.has(sig)) { const ex = out.find(x => x.sig === sig); if (o.pid && !ex.pid) { ex.pid = o.pid; ex.setImgs = o.imgs || [] } else if (o.imgs?.length && !ex.pid) ex.setImgs = [...(ex.setImgs || []), ...o.imgs]; if (o.nombre) ex.nombre = o.nombre; continue }
      seen.add(sig);
      out.push({ k: 'cj|' + sig, sig, csig, set: true, items, marca, cat: '', nombre: o.nombre || '', setImgs: o.imgs || [], pid: o.pid || '' });
    }
  }
  return out;
}
const setsOf = p => CJ.filter(g => g.items.includes(p));
function setProducts(list) {
  const FERR = /#(REF!|N\/A|VALUE!|DIV\/0!|NAME\?|ERROR!|NUM!|NULL!|SPILL!|CALC!)/gi;
  const fix = p => { if (!FERR.test(p.nombre || '')) return p; FERR.lastIndex = 0; const n = String(p.nombre).replace(FERR, '').trim(); return { ...p, nombre: n || `${autoCat({ nombre: '', tipoHoja: p.tipoHoja })} ${p.sinCodigo ? '' : p.codigo}`.trim() } };
  ALL = list.map(fix).map(p => ({ ...p, _id: docId(p.marca, p.codigo), colores: p.colores || [], desc: p.desc || [], imgs: (p.imgs || []).filter(i => imgUrl(i.t)) }));
  for (const p of ALL) { p._cat = catOf(p); p._cats = [...new Set([p._cat, ...(Array.isArray(p.cats2) ? p.cats2 : [])].filter(Boolean))]; p._tags = tagsOf(p); p._gen = genOf(p); p._sz = sizes(p); p._fam = fams(p); p._famS = famsS(p) }
  const bo = Object.fromEntries(Object.values(BR).map(b => [b.nombre, b.orden ?? 999]));
  ALL.sort((a, b) => (bo[a.marca] ?? 999) - (bo[b.marca] ?? 999) || a.marca.localeCompare(b.marca, 'es') || (a.orden ?? 1e9) - (b.orden ?? 1e9) || String(a.codigo).localeCompare(String(b.codigo)));
  P = ALL.filter(p => !p.oculto);
  for (const p of P) p._s = norm([p.marca, p.codigo, p.nombre, p.linea, p._cats.join(' '), p._tags.join(' '), GENS.find(g => g[0] === p._gen)?.[1] || '', p.desc.join(' '), p.colores.map(c => c.n).join(' '), Object.keys(p.skus || {}).join(' ')].join(' '));
  // cada modelo es su propia tarjeta; los conjuntos (un código puede estar en varios) van aparte
  G = P.map(p => ({ k: p.marca + '|' + p.codigo, items: [p], marca: p.marca, cat: p.linea || '' }));
  CJ = buildSets();
  for (const g of [...G, ...CJ]) { g.title = g.items.map(p => p.nombre).join(' + '); g.img = (g.items.find(p => p.imgs.length) || {}).imgs?.[0] || null; g.id = g.items[0]._id; g.price = Math.min(...g.items.map(p => +p.precio || Infinity)); for (const p of g.items) p._out = noDisp(p); g.out = g.items.every(p => p._out); g.disc = g.items.every(p => p.descontinuado); const all = g.items.flatMap(p => p.imgs); g.img2 = all.find(i => i.t !== g.img?.t) || null; g.of = g.items.map(ofL).find(Boolean) || ''; g.cimg = {}; for (const i of all) if (i.c && !g.cimg[norm(i.c)]) g.cimg[norm(i.c)] = i }
  for (const g of CJ) { g.id = 'cj-' + docId(g.marca, g.items.map(p => p.codigo).join('-')); if (g.setImgs.length) { g.img = g.setImgs[0]; g.img2 = g.setImgs[1] || g.img2 } if (g.nombre) g.title = g.nombre }
  $('#fbrands').textContent = [...new Set(P.map(p => p.marca))].join(' · ');
  $('#openBook').hidden = !(PG.length && P.some(p => p.marca === 'Jacky Form' && p.pag));
  regen(); drawCart(); if (cur) reopen(); ADM?.refresh();
}
// Filtro de público (barra superior): todo lo demás trabaja sobre V (modelos) y GV (tarjetas)
// varias novedades seguidas (stock, cantidades, ajustes) → un solo redibujo
// … pero nunca mientras el dedo está sobre la pantalla o recién se deslizó: rehacer la grilla en ese
// momento cortaba el scroll en la tablet («se presiona una imagen y no sube»)
let soonT = 0, touching = 0, lastInt = 0;
const markInt = () => { lastInt = Date.now() };
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') touching++; markInt() }, { capture: true, passive: true });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerType !== 'mouse') touching = Math.max(0, touching - 1); markInt() }, { capture: true, passive: true });
addEventListener('touchend', () => { touching = 0; markInt() }, { capture: true, passive: true });
addEventListener('scroll', markInt, { capture: true, passive: true });
addEventListener('wheel', markInt, { capture: true, passive: true });
function soon() {
  if (soonT) return;
  const run = () => {
    if (touching || Date.now() - lastInt < 900) { soonT = setTimeout(run, 350); return }
    soonT = 0; if (!P.length) return; render(true); if ($('#dlg').open && cur) drawP(); drawCart(); ADM?.refresh();
  };
  soonT = setTimeout(run, 16);
}
// ---------- Mi tienda: nombre, logo, portada, contacto y color (publico/web → tienda) ----------
const SDEF = { aviso: 'Catálogo interno 2026 · Arma tu selección y envíala por WhatsApp', nombre: 'Catálogo 2026', sub: 'Multimarca · lencería y ropa interior', portLogo: 'si', portNombre: 'no', portTexto: '', kicker: 'Colección multimarca', titulo: 'Catálogo 2026', texto: 'Todas nuestras marcas en un solo lugar. Elige una marca, explora cada modelo con sus tallas y colores, y arma tu selección para el pedido.' };
const tienda = () => ({ ...SDEF, ...(WEB.tienda || {}) });
const safeUrl = u => /^(https:\/\/|data:image\/(png|jpeg|webp|svg\+xml);base64,)/i.test(String(u || '').trim()) ? String(u).trim() : '';
const socialUrl = (k, v) => { v = String(v || '').trim(); if (!v) return ''; if (/^https:\/\//i.test(v)) return v; const h = v.replace(/^@/, ''); return { instagram: 'https://instagram.com/', facebook: 'https://facebook.com/', tiktok: 'https://www.tiktok.com/@' }[k] + encodeURIComponent(h) };
let WEBOK = false, TCACHE = null;
try { TCACHE = JSON.parse(localStorage.getItem('cat-tienda') || 'null') } catch (e) { }
function applyStore(t0) {
  document.querySelector('#tstyle')?.remove(); document.querySelector('#tfonts')?.remove();
  const t = t0 || (WEBOK ? tienda() : { ...SDEF, ...(TCACHE || {}) }), logo = safeUrl(t.logo), modo = logo ? (t.modo || 'ambos') : 'texto';
  if (WEBOK && !t0) try { localStorage.setItem('cat-tienda', JSON.stringify(WEB.tienda || {})) } catch (e) { }
  const lg = document.querySelector('header .logo');
  if (lg) lg.innerHTML = `${modo !== 'texto' ? `<img class="logoimg" src="${esc(logo)}" alt="${esc(t.nombre)}">` : ''}${modo !== 'logo' ? `<span class="lname">${esc(t.nombre)}${t.sub ? `<small>${esc(t.sub)}</small>` : ''}</span>` : ''}`;
  const pr = document.querySelector('.promo'); if (pr) { pr.hidden = !String(t.aviso || '').trim(); const pw = pr.querySelector('.wrap'); if (pw) pw.innerHTML = String(t.aviso || '').split(/\s+·\s+/).map(x => `<span>${esc(x)}</span>`).join('<span class="sep">·</span>') }
  if (!/ · /.test(document.title) || t0) document.title = t.nombre; document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', t.nombre);
  const h = document.querySelector('.hero'); if (h) {
    const k = h.querySelector('.kicker'); if (k) k.textContent = t.kicker || '';
// emblema de la portada: flor y nombre, cada uno se enciende o apaga en Administrar → Tienda
    let hb = h.querySelector('.hbrand'); const verFlor = t.portLogo !== 'no', verNom = t.portNombre === 'si', nom = String(t.portTexto || '').trim() || t.nombre;
    if (k && !hb) { hb = document.createElement('div'); hb.className = 'hbrand'; hb.style.cssText = 'align-items:center;gap:clamp(12px,1.6vw,20px);margin:0 0 18px'; k.before(hb) }
    if (hb) { hb.style.display = verFlor || verNom ? 'flex' : 'none'; hb.innerHTML = (verFlor ? '<img class="hflor" src="icons/flor.png" alt="" width="104" height="104" style="display:block;flex:none;width:clamp(76px,9vw,104px);height:auto">' : '') + (verNom ? `<span class="hnom" style="font:500 clamp(22px,2.7vw,34px)/1.15 Jost,sans-serif;letter-spacing:.04em;overflow-wrap:anywhere">${esc(nom)}</span>` : '') }
    const w = String(t.titulo || t.nombre).trim().split(/\s+/), h1 = h.querySelector('h1'); if (h1) h1.innerHTML = w.length > 1 ? `${esc(w.slice(0, -1).join(' '))} <i>${esc(w.at(-1))}</i>` : esc(w[0] || '');
    const p = h.querySelector('h1 + p'); if (p) p.textContent = t.texto || '';
  }
  const fb0 = document.querySelector('footer .wrap > b'); if (fb0) fb0.textContent = t.nombre;
  let fc = document.querySelector('#fcontact'); if (!fc) { fc = document.createElement('div'); fc.id = 'fcontact'; document.querySelector('footer .wrap')?.append(fc) }
  const wa = waNum(), links = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok']].map(([k, l]) => { const u = socialUrl(k, t[k]); return u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${l}</a>` : '' }).filter(Boolean);
  if (wa) links.unshift(`<a href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a>`);
  fc.innerHTML = [t.direccion && `<span>${esc(t.direccion)}</span>`, t.horario && `<span>${esc(t.horario)}</span>`, links.length && `<span class="flinks">${links.join('')}</span>`].filter(Boolean).join('');
  const col = /^#[0-9a-f]{6}$/i.test(t.color || '') ? t.color : '';
  const root = document.documentElement.style; if (col) { root.setProperty('--rose', col); root.setProperty('--gold', col) } else { root.removeProperty('--rose'); root.removeProperty('--gold') }
  let ic = document.querySelector('link[rel="icon"]#ticon'); if (logo) { if (!ic) { ic = document.createElement('link'); ic.rel = 'icon'; ic.id = 'ticon'; document.head.append(ic) } ic.href = logo } else ic?.remove();
}
const waNum = () => String((WEB.tienda || {}).whatsapp || C.whatsapp || '').replace(/\D/g, '');
if (TCACHE && Object.keys(TCACHE).length) queueMicrotask(() => applyStore({ ...SDEF, ...TCACHE }));
const cartOn = () => WEB.carrito !== false;
function applyCart() { applyStore(); const on = cartOn(); document.body.classList.toggle('nocart', !on); if (!on && document.body.classList.contains('cartdock')) { document.body.classList.remove('cartdock'); $('#cart')?.close?.() } }
function regen() {
  applyCart();
  const have = GENS.filter(g => P.some(p => p._gen === g[0]));
  if (st.gen && !have.some(g => g[0] === st.gen)) st.gen = '';
  const nOf = P.filter(p => p.oferta).length; if (!nOf) st.of = false;
  const t = tcfg(), nTp = t.activa ? P.filter(inTemp).length : 0; if (!nTp) st.tp = false;
  $('#gbar').hidden = have.length < 2 && !nOf && !nTp && !CJ.length;
  const tb = $('#tband'); tb.hidden = !nTp || st.tp; queueMicrotask(tCount); tb.classList.toggle('fija', t.fija !== false); if (nTp) tb.innerHTML = `<div class="wrap"><span class="tsp">✦</span><b>Especial ${esc(t.nombre)}</b><span class="tsub">${t.amarillos ? 'Prendas amarillas y más para recibir el año' : 'Selección de temporada'}</span>${tDate(t) ? `<span class="tcount" data-t="${tDate(t).getTime()}" data-n="${esc(t.nombre)}"></span>` : ''}<button data-temp>Ver ${nTp} ${nTp === 1 ? 'modelo' : 'modelos'} →</button></div>`;
  $('#gbar .wrap').innerHTML = `<button data-gen="" aria-pressed="${!st.gen && !st.of && !st.tp && !st.cj}">Todo</button>` + have.map(([k, l]) => `<button data-gen="${esc(k)}" aria-pressed="${st.gen === k && !st.of && !st.tp && !st.cj}">${esc(l)}</button>`).join('') + (CJ.length ? `<button data-cjs aria-pressed="${st.cj}">Conjuntos</button>` : '') + (nTp ? `<button data-temp class="gtp" aria-pressed="${st.tp}">✦ ${esc(t.nombre)}</button>` : '') + (nOf ? `<button data-ofertas class="gof" aria-pressed="${st.of}">Ofertas</button>` : '');
  V = st.gen ? P.filter(p => p._gen === st.gen) : P;
  GV = st.gen ? G.filter(g => g.items.some(p => p._gen === st.gen)) : G;
  CJV = st.gen ? CJ.filter(g => g.items.some(p => p._gen === st.gen)) : CJ;
  const brands = [...new Set(V.map(p => p.marca))];
  for (const b of [...F.marca]) if (!brands.includes(b)) F.marca.delete(b);
  $('#sB').textContent = brands.length; $('#sN').textContent = V.length; $('#sL').textContent = new Set(V.flatMap(p => p._cats)).size;
  tiles(); render();
}
function tiles() {
  const all = [...new Set(V.map(p => p.marca))], cnt = b => V.filter(p => p.marca === b).length;
  const withImg = all.filter(b => GV.some(g => g.marca === b && g.img));
  // Sin fotos suficientes: muro de marcas compacto en vez de tarjetas grandes vacías
  if (withImg.length < Math.min(2, all.length)) {
    $('#tiles').className = 'bwall';
    $('#tiles').innerHTML = all.slice(0, 12).map(b => `<button class="bw" data-brand="${esc(b)}"><b>${esc(b)}</b><small>${cnt(b)} modelos</small></button>`).join('') + (all.length > 12 ? `<a class="bw more" href="#modelos"><b>+${all.length - 12} marcas</b><small>Ver todas</small></a>` : '');
    return;
  }
  const bs = withImg.slice(0, 4);
  $('#tiles').className = 'brandtiles' + (bs.length === 1 ? ' one' : '');
  $('#tiles').innerHTML = bs.map(b => { const g = GV.find(g => g.marca === b && g.img); const n = cnt(b); return `<button class="bt" data-brand="${esc(b)}">${g ? `<img src="${esc(imgUrl(g.img.t))}" alt="" decoding="async">` : ''}<span>${esc(b)}<small>${n} modelos</small></span></button>` }).join('');
}
// ---------- filtros (columna lateral con conteos) ----------
// Familias de prenda para el menú y los títulos
const FAMT = [['Brasieres', ['Brasier', 'Bralette', 'Strapless', 'Bustier', 'Top', 'Camisola']], ['Calzones', ['Tanga', 'Hilo', 'Semi hilo', 'Trusa', 'Cachetero', 'Culotte', 'Bikini', 'Panty', 'Calzón', 'Boxer', 'Slip', 'Calzoncillo']], ['Fajas y bodies', ['Faja', 'Short', 'Body', 'Enterizo']], ['Ropa y más', ['Camiseta', 'Pijama', 'Bata', 'Legging', 'Medias', 'Ropa de baño']]];
const famOf = c => FAMT.find(f => f[1].includes(c))?.[0] || 'Ropa y más';
const PLU = { Brasier: 'Brasieres', Calzón: 'Calzones', Body: 'Bodies', Strapless: 'Strapless', Short: 'Shorts', 'Ropa de baño': 'Ropa de baño', Medias: 'Medias' };
const plu = c => PLU[c] || (/[sx]$/i.test(c) ? c : /[aeiouáéó]$/i.test(c) ? c + 's' : c + 's');
// «Público» (Mujer, Varón, Niñas, Niños) aparece primero solo en Año Nuevo, Ofertas y Conjuntos, donde no hay barra de género arriba
const GROUPS = [['gen', 'Público'], ['marca', 'Marca'], ['tipo', 'Tipo de prenda'], ['talla', 'Talla'], ['color', 'Color'], ['tag', 'Características'], ['linea', 'Línea']];
const genL = v => GENS.find(g => g[0] === v)?.[1] || v;
const valsOf = { gen: p => p._gen ? [p._gen] : [], marca: p => [p.marca], tipo: p => p._cats, talla: p => p._sz || sizes(p), color: p => st.tp ? (p._famS || famsS(p)) : (p._fam || fams(p)), tag: p => p._tags, linea: p => p.linea ? [p.linea] : [] };
const szKind = z => /^\d{2,3}[A-H]{1,2}$/i.test(z) ? 'Copas' : /^\d+([.,]\d)?$/.test(z) ? 'Números' : 'Letras';
const szSort = (a, b) => { const ia = SZO.indexOf(a), ib = SZO.indexOf(b), na = parseFloat(a), nb = parseFloat(b); if (!isNaN(na) && !isNaN(nb)) return na - nb || a.localeCompare(b); if (!isNaN(na)) return 1; if (!isNaN(nb)) return -1; return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b) };
const nF = () => Object.values(F).reduce((a, x) => a + x.size, 0);
function okBase(p, q) {
  if (st.gen && p._gen !== st.gen) return false;
  if (st.of && !p.oferta) return false;
  if (st.tp && !inTemp(p)) return false;
  if (q) { const w = qWords(q); for (let i = 0; i < w.length; i++) if (!p._s.includes(w[i])) return false }
  return true;
}
const qWords = q => qWords.k === q ? qWords.v : (qWords.k = q, qWords.v = q.split(/\s+/).filter(Boolean));
function okP(p, except, q = norm(st.q.trim())) {
  if (!okBase(p, q)) return false;
  if (soloStock() && (p._out ?? noDisp(p))) return false;
  for (const [k] of GROUPS) { if (k === except || !F[k].size) continue; if (!valsOf[k](p).some(v => F[k].has(v))) return false }
  return availP(p, except);
}
// con filtro de talla y/o color, solo quedan los modelos que aún tienen stock en esa talla / ese color (o en la combinación)
function availP(p, ex) {
  const fT = ex !== 'talla' && F.talla.size, fC = ex !== 'color' && F.color.size; if (!fT && !fC) return true;
  if (p.agotado) return false;
  const T = fT ? (p._sz || sizes(p)).filter(t => F.talla.has(t)) : [null];
  const C = fC ? (p.colores || []).map(c => c.n).filter(n => famX(n).some(f => F.color.has(f))) : [null];
  if (!T.length || !C.length) return true;
  for (const c of C) { if (c && outC(p, c)) continue; for (const t of T) if (!t || !outS(p, t, c || undefined)) return true }
  return false;
}
const facetOpen = {};
function facets() {
  const q = norm(st.q.trim()), html = [];
  // Una sola pasada: cada modelo suma en los grupos donde «pasaría» si se quitara el filtro de ese grupo
  const cnts = Object.fromEntries(GROUPS.map(([k]) => [k, new Map()])), act = GROUPS.map(([k]) => k).filter(k => F[k].size);
  for (const p of V) {
    if (!okBase(p, q)) continue;
    let fail = null, nf = 0;
    for (const k of act) if (!valsOf[k](p).some(v => F[k].has(v))) { fail = k; if (++nf > 1) break }
    if (nf > 1) continue;
    for (const [k] of GROUPS) { if (nf && k !== fail) continue; const m = cnts[k]; for (const v of new Set(valsOf[k](p))) m.set(v, (m.get(v) || 0) + 1) }
  }
  for (const [k, label] of GROUPS) {
    if (k === 'gen' && !(st.tp || st.of || st.cj)) continue;
    const cnt = cnts[k];
    for (const v of F[k]) if (!cnt.has(v)) cnt.set(v, 0);
    let vals = [...cnt.keys()];
    if (vals.length < (k === 'marca' || k === 'linea' ? 2 : 1) && !F[k].size) continue;
    if (k === 'tipo') vals.sort((a, b) => (CATS_BASE.indexOf(a) + 1 || 99) - (CATS_BASE.indexOf(b) + 1 || 99) || a.localeCompare(b, 'es'));
    else if (k === 'talla') vals.sort(szSort);
    else if (k === 'color') { if (st.tp) { const sf = SEASON_FAM(); vals = sf.filter(v => cnt.has(v) || F.color.has(v)); for (const v of sf) if (!cnt.has(v)) cnt.set(v, 0) } vals.sort((a, b) => FAM.findIndex(f => f[0] === a) - FAM.findIndex(f => f[0] === b)) }
    else if (k === 'tag') vals.sort((a, b) => cnt.get(b) - cnt.get(a));
    else if (k === 'gen') vals.sort((a, b) => GENS.findIndex(g => g[0] === a) - GENS.findIndex(g => g[0] === b));
    else if (k === 'marca') { const order = [...new Set(P.map(p => p.marca))]; vals.sort((a, b) => order.indexOf(a) - order.indexOf(b)) }
    const row = v => `<label class="fopt${cnt.get(v) ? '' : ' zero'}"><input type="checkbox" data-f="${k}" value="${esc(v)}" ${F[k].has(v) ? 'checked' : ''}>${k === 'color' ? `<span class="dot" style="background:${FAM.find(f => f[0] === v)?.[2] || '#ccc'}"></span>` : ''}<span class="fl">${esc(k === 'gen' ? genL(v) : k === 'color' ? famLabel(v) : v)}</span><em>${cnt.get(v)}</em></label>`;
    let body;
    if (k === 'talla') { const by = {}; vals.forEach(v => (by[szKind(v)] ??= []).push(v)); const kinds = ['Letras', 'Copas', 'Números'].filter(x => by[x]); body = kinds.map(x => `${kinds.length > 1 ? `<p class="fsub">${x}</p>` : ''}<div class="fgrid">${by[x].map(v => `<label class="fsz${F.talla.has(v) ? ' on' : ''}${cnt.get(v) ? '' : ' zero'}"><input type="checkbox" data-f="talla" value="${esc(v)}" ${F.talla.has(v) ? 'checked' : ''}>${esc(v)}<em>${cnt.get(v)}</em></label>`).join('')}</div>`).join('') }
    else if (k === 'tipo') { const by = {}; vals.forEach(v => (by[famOf(v)] ??= []).push(v)); const fs = FAMT.map(f => f[0]).filter(f => by[f]); body = fs.map(f => `${fs.length > 1 ? `<p class="fsub">${f}</p>` : ''}${by[f].map(row).join('')}`).join('') }
    else { const many = vals.length > 8 && !facetOpen[k]; body = (many ? vals.slice(0, 8) : vals).map(row).join('') + (vals.length > 8 ? `<button class="fmore" data-fmore="${k}">${many ? `Ver ${vals.length - 8} más` : 'Ver menos'}</button>` : '') }
    html.push(`<details class="fgrp" ${F[k].size || k !== 'linea' ? 'open' : ''}><summary>${label}${F[k].size ? ` <b class="fn">${F[k].size}</b>` : ''}</summary><div class="fbody">${body}</div></details>`);
  }
  $('#facets').innerHTML = html.join('') || '<p class="note">No hay filtros para estos modelos.</p>';
}
function list() {
  const q = st.q.trim();
  let r = st.cj ? CJV.filter(g => g.items.some(p => okP(p))) : GV.filter(g => g.items.some(p => okP(p)));
  // al buscar un código o nombre también aparecen los conjuntos donde está
  if (!st.cj && q) { const hit = new Set(r.flatMap(g => g.items)); r = [...r, ...CJV.filter(g => g.items.some(p => hit.has(p)))] }
  if (st.sort === 'name') r = [...r].sort((a, b) => a.title.localeCompare(b.title, 'es'));
  if (st.sort === 'price') r = [...r].sort((a, b) => a.price - b.price);
  if (st.sort === 'code') r = [...r].sort((a, b) => String(a.items[0].codigo).localeCompare(String(b.items[0].codigo)));
  return [...r.filter(g => !g.disc), ...r.filter(g => g.disc)];
}
// ---------- ruta, título e introducción ----------
function heading(n, nb, lbl) {
  const genL = GENS.find(g => g[0] === st.gen)?.[1] || '';
  const tipos = [...F.tipo], fam = tipos.length > 1 && FAMT.find(f => tipos.every(t => f[1].includes(t)) && V.filter(p => f[1].includes(p._cat)).every(p => F.tipo.has(p._cat)))?.[0];
  const tipoL = fam || (tipos.length === 1 ? plu(tipos[0]) : tipos.length ? 'Varios tipos' : '');
  const marca = F.marca.size === 1 ? [...F.marca][0] : '';
  const crumbs = [['Inicio', 'home']]; if (st.cj) crumbs.push(['Conjuntos', 'gen']); if (st.tp) crumbs.push([tcfg().nombre, 'gen']); if (st.of) crumbs.push(['Ofertas', 'gen']); if (genL) crumbs.push([genL, 'gen']); if (tipoL) crumbs.push([tipoL, 'tipo']); if (marca) crumbs.push([marca, 'marca']);
  $('#crumbs').innerHTML = crumbs.map(([l, k], i) => i === crumbs.length - 1 && crumbs.length > 1 ? `<span aria-current="page">${esc(l)}</span>` : `<button data-crumb="${k}">${esc(l)}</button>`).join('<i>/</i>');
  const gWord = { Mujer: 'de mujer', Varón: 'de varón', Niñas: 'para niñas', Niños: 'para niños' }[genL] || '';
  let title = tipoL ? `${tipoL}${gWord ? ' ' + gWord : ''}` : genL ? (genL === 'Mujer' ? 'Todo para mujer' : genL === 'Varón' ? 'Todo para varón' : `Todo ${gWord}`) : 'Todos los modelos';
  if (marca) title = tipoL || genL ? `${title} · ${marca}` : marca;
  if (st.cj) title = marca ? `Conjuntos · ${marca}` : 'Conjuntos';
  else if (st.tp) title = tipoL || marca ? `${tcfg().nombre} · ${[tipoL, marca].filter(Boolean).join(' · ')}` : `Especial ${tcfg().nombre}`;
  else if (st.of) title = tipoL || marca ? `Ofertas · ${[tipoL, marca].filter(Boolean).join(' · ')}` : 'Ofertas';
  if (st.q.trim()) title = `Resultados para «${st.q.trim()}»`;
  $('#ctitle').textContent = title;
  const bdoc = marca && Object.values(BR).find(b => b.nombre === marca);
  $('#cintro').textContent = bdoc?.desc || (lbl ? `${lbl}${st.cj ? '. Toca un conjunto para ver sus prendas, colores y tallas.' : '. Usa los filtros para encontrar tu talla, color y tipo de prenda.'}` : n ? `${n} ${n === 1 ? 'modelo' : 'modelos'}${nb > 1 ? ` de ${nb} marcas` : ''}. Usa los filtros para encontrar tu talla, color y tipo de prenda.` : '');
  document.title = (title === 'Todos los modelos' ? '' : title + ' · ') + (WEBOK ? tienda() : { ...SDEF, ...(TCACHE || {}) }).nombre;
}
// ---------- menú desplegable por público ----------
function megaHTML(gen) {
  const L = gen ? P.filter(p => p._gen === gen) : P; if (!L.length) return '';
  const cats = {}; L.forEach(p => p._cats.forEach(c => cats[c] = (cats[c] || 0) + 1));
  const cols = FAMT.map(([f, ts]) => [f, Object.keys(cats).filter(c => famOf(c) === f).sort((a, b) => cats[b] - cats[a])]).filter(x => x[1].length);
  const tg = {}; L.forEach(p => p._tags.forEach(t => tg[t] = (tg[t] || 0) + 1));
  const bc = {}; L.forEach(p => bc[p.marca] = (bc[p.marca] || 0) + 1); const bs = Object.keys(bc).sort((a, b) => bc[b] - bc[a]);
  const lbl = GENS.find(g => g[0] === gen)?.[1] || 'todo';
  return `<div class="mcols">${cols.map(([f, ts]) => `<div><button class="mh" data-mfam="${esc(f)}" data-mgen="${esc(gen)}">${esc(f)}</button>${ts.slice(0, 8).map(c => `<button data-mtipo="${esc(c)}" data-mgen="${esc(gen)}">${esc(plu(c))}</button>`).join('')}</div>`).join('')}
    ${Object.keys(tg).length ? `<div><span class="mh">Características</span>${Object.entries(tg).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t]) => `<button data-mtag="${esc(t)}" data-mgen="${esc(gen)}">${esc(t)}</button>`).join('')}</div>` : ''}
    <div><span class="mh">Marcas</span>${bs.slice(0, 8).map(b => `<button data-mbrand="${esc(b)}" data-mgen="${esc(gen)}">${esc(b)}</button>`).join('')}${bs.length > 8 ? `<button class="mall" data-mall="${esc(gen)}">Ver las ${bs.length} marcas →</button>` : ''}</div></div>
    <button class="mall" data-mall="${esc(gen)}">Ver ${gen ? 'todo ' + esc(lbl) : 'todos los modelos'} →</button>`;
}
function openMega(gen, el) { const m = $('#mega'); const h = megaHTML(gen); if (!h) return closeMega(); m.innerHTML = `<div class="wrap">${h}</div>`; m.hidden = false; m.dataset.gen = gen; document.querySelectorAll('#gbar [data-gen]').forEach(b => b.classList.toggle('hov', b === el)) }
function closeMega() { $('#mega').hidden = true; document.querySelectorAll('#gbar .hov').forEach(b => b.classList.remove('hov')) }
function goShop(gen, fn) { closeMega(); st.of = false; st.tp = false; st.cj = false; st.gen = gen; try { localStorage.setItem('cat-gen', gen) } catch (e) { } F = newF(); st.q = ''; $('#q').value = ''; fn?.(); regen(); $('#modelos').scrollIntoView({ behavior: 'smooth' }) }
const uniqC = g => { const m = new Map(); g.items.forEach(p => p.colores.forEach(c => { if (!m.has(norm(c.n))) m.set(norm(c.n), c) })); return [...m.values()] };
const safeHex = h => /^#[0-9a-f]{3,8}$/i.test(h || '') ? h : '';
// En pantallas nítidas (tablet, laptop con zoom) la tarjeta pide una versión de 900 px hecha por Cloudinary a partir de la foto grande
const cldW = (v, w) => /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(v) ? v.replace('/image/upload/', `/image/upload/c_limit,w_${w},f_auto,q_auto/`) : '';
const srcSet = im => { const big = im.f && im.f !== im.t && cldW(im.f, 900); return big ? `srcset="${esc(imgUrl(im.t))} 560w, ${esc(big)} 900w" sizes="auto, (max-width:600px) 50vw, (max-width:1100px) 34vw, 25vw"` : '' };
const imgTag = (im, alt) => im ? `<img loading="lazy" decoding="async" src="${esc(imgUrl(im.t))}" ${srcSet(im)} ${im.w ? `width="${+im.w}" height="${+im.h}"` : ''} alt="${esc(alt)}" onload="this.classList.add('in')">` : '';
// Fotos de la tarjeta: la principal (o la de temporada) y hasta 3 más para deslizar con el dedo
// fila rápida (Año Nuevo, Ofertas, Conjuntos): público y, en la temporada, sus colores
function drawQrow() {
  const q = $('#qrow'); if (!q) return; const on = st.tp || st.of || st.cj; q.hidden = !on; if (!on) { q.innerHTML = ''; return }
  const baseOf = k => { const keep = F[k]; F[k] = new Set(); try { return (st.cj ? CJV : GV).filter(g => g.items.some(p => okP(p))) } finally { F[k] = keep } };
  const bG = baseOf('gen'), bC = st.tp ? baseOf('color') : [], cnt = (k, v) => (k === 'gen' ? bG : bC).filter(g => g.items.some(p => valsOf[k](p).includes(v))).length;
  const gens = [['Varón', 'Varón'], ['Mujer', 'Mujer'], ['Niño', 'Niño'], ['Niña', 'Niña']].filter(([v]) => GENS.some(g => g[0] === v)).map(([v, l]) => [v, l, cnt('gen', v)]).filter(([v, , n]) => n || F.gen.has(v));
  const keepC = F.color, cntC = v => { F.color = new Set([v]); try { return (st.cj ? CJV : GV).filter(g => g.items.some(p => okP(p))).length } finally { F.color = keepC } };
  const cols = st.tp ? SEASON_FAM().map(v => [v, famLabel(v), cntC(v)]).filter(([v, , n]) => n || F.color.has(v)) : [];
  const keepT = F.talla, cntT = v => { F.talla = new Set([v]); try { return (st.cj ? CJV : GV).filter(g => g.items.some(p => okP(p))).length } finally { F.talla = keepT } };
  const tabSz = new Set(); for (const g of (st.cj ? CJV : GV)) for (const p of g.items) if (okBase(p, norm(st.q.trim()))) for (const t of (p._sz || sizes(p))) tabSz.add(t);
  const tals = ['S', 'M', 'L', 'XL'].filter(v => tabSz.has(v) || F.talla.has(v)).map(v => [v, cntT(v)]);
  if (gens.length < 2 && !cols.length && !tals.length) { q.hidden = true; q.innerHTML = ''; return }
  q.innerHTML = `${gens.length > 1 ? `<div class="qg" role="group" aria-label="Público">${gens.map(([v, l, n]) => `<button data-qf="gen" data-v="${esc(v)}" aria-pressed="${F.gen.has(v)}">${esc(l)} <em>${n}</em></button>`).join('')}</div>` : ''}${cols.length ? `${gens.length > 1 ? '<span class="qsep" aria-hidden="true"></span>' : ''}<div class="qg" role="group" aria-label="Colores de la temporada">${cols.map(([v, l, n]) => `<button data-qf="color" data-v="${esc(v)}" aria-pressed="${F.color.has(v)}"><span class="dot" style="background:${FAM.find(f => f[0] === v)?.[2] || '#ccc'}"></span>${esc(l)} <em>${n}</em></button>`).join('')}</div>` : ''}${tals.length ? `${gens.length > 1 || cols.length ? '<span class="qsep" aria-hidden="true"></span>' : ''}<div class="qg qt" role="group" aria-label="Talla"><span class="qlb">Talla</span>${tals.map(([v, n]) => `<button data-qf="talla" data-v="${esc(v)}" aria-pressed="${F.talla.has(v)}"${!n && !F.talla.has(v) ? ' disabled title="Sin stock con los filtros elegidos"' : ''}>${esc(v)} <em>${n}</em></button>`).join('')}</div>` : ''}`;
}
function mainImg(g) {
  if (!(g.img || g.items.some(p => p.imgsT?.length))) return null;
  if (F.color.size) {
    const okC = c => c && famX(c).some(f => F.color.has(f));
    if (st.tp) { for (const p of g.items) { const t = (p.imgsT || []).find(im => okC(im.c)); if (t) return t } }
    const hit = Object.entries(g.cimg || {}).find(([k]) => okC(k)); if (hit) return hit[1];
  }
  const t0 = g.items.find(p => p.imgsT?.length)?.imgsT[0];
  return st.tp ? (t0 || Object.entries(g.cimg).find(([k]) => /amarill|mostaza|dorado|canario/.test(k))?.[1] || g.img) : (g.img || t0);
}
function cardImgs(g) {
  const m = mainImg(g); if (!m) return [];
  const out = [m], seen = new Set([m.f || m.t]);
  for (const im of [g.img2, g.img, ...(g.setImgs || []), ...g.items.flatMap(p => p.imgs || [])]) { if (out.length >= 4) break; const k = im && (im.f || im.t); if (k && !seen.has(k)) { seen.add(k); out.push(im) } }
  return out;
}
function card(g, idx = 99) {
  const multi = new Set(V.map(p => p.marca)).size > 1;
  const L = cardImgs(g);
  const qT = g.items.length === 1 ? qtyTotal(g.items[0]) : undefined, qBadge = qT !== undefined && qT > 0 && qT < Math.min(TOPE, 6) ? `<span class="qbadge${qT === 1 ? ' lo' : ''}">${qT === 1 ? 'Queda 1' : 'Quedan ' + qT}</span>` : '';
  return `<article class="card" data-g="${esc(g.id)}" tabindex="0" role="link" aria-label="${esc(g.title)}"><div class="ph" style="${safeHex(g.img?.bg) ? `background:${g.img.bg}` : ''}">${L.length ? `<div class="trk">${L.map((im, i) => i ? `<img class="${i === 1 ? 'alt' : 'x'}" decoding="async" data-src="${esc(imgUrl(im.t))}" alt="" aria-hidden="true">` : (idx < 6 ? imgTag(im, g.title).replace('loading="lazy"', 'fetchpriority="high"') : imgTag(im, g.title)).replace('<img ', '<img class="m" ')).join('')}</div>${L.length > 1 ? `<span class="pdots" aria-hidden="true">${L.map((x, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</span>` : ''}` : '<span class="noimg">Foto pendiente</span>'}${qBadge}<span class="tag">${g.set ? 'Conjunto<span class="tb"> · ' + esc(g.marca) + '</span>' : esc(multi ? g.marca : g.cat)}</span>${g.out ? '<span class="tag out">No disponible</span>' : g.disc ? '<span class="tag out dsc">Descontinuado</span>' : ''}${g.of && !g.out ? `<span class="tag of">${esc(g.of)}</span>` : ''}</div><div class="bd"><span class="cd">${[...g.items.map(codeL).filter(Boolean), multi ? g.cat : ''].filter(Boolean).map(esc).join(' · ')}</span><h3>${g.items.map(p => esc(p.nombre)).join(' <span style="color:var(--gold)">+</span> ')}</h3>${!g.set && setsOf(g.items[0]).length ? `<span class="cjn">◇ En ${setsOf(g.items[0]).length === 1 ? '1 conjunto' : setsOf(g.items[0]).length + ' conjuntos'}</span>` : ''}${g.items.some(p => sizes(p).length) ? `<span class="sz">Tallas ${[...new Set(g.items.map(p => sizes(p).join('-')).filter(Boolean))].map(esc).join(' / ')}</span>` : ''}${(() => { if (!F.color.size) return ''; const hs = uniqC(g).filter(c => famX(c.n).some(f => F.color.has(f))).map(c => c.n); return hs.length ? `<span class="chit">${esc(hs.slice(0, 3).join(', '))}${hs.length > 3 ? ' +' + (hs.length - 3) : ''}</span>` : '' })()}<div class="sw">${(F.color.size ? (cs => [...cs.filter(c => famX(c.n).some(f => F.color.has(f))), ...cs.filter(c => !famX(c.n).some(f => F.color.has(f)))])(uniqC(g)) : st.tp ? [...uniqC(g).filter(c => isYellow(c.n)), ...uniqC(g).filter(c => !isYellow(c.n))] : uniqC(g)).map(c => { const im = g.cimg[norm(c.n)], hit = F.color.size && famX(c.n).some(f => F.color.has(f)) ? ' hit' : ''; return im ? `<span class="dot pick${hit}" role="button" tabindex="0" data-gc="${esc(imgUrl(im.t))}" title="Ver ${esc(c.n)}" aria-label="Ver color ${esc(c.n)}" style="background:${safeHex(c.h) || colHex(c.n)}"></span>` : `<span class="dot${hit}" title="${esc(c.n)}" style="background:${safeHex(c.h) || colHex(c.n)}"></span>` }).join('')}</div>${(gp => gp ? `<span class="price${gp.team ? ' tpr' : ''}${gp.was ? ' deal' : ''}">${gp.from ? '<small class="pfrom">desde </small>' : ''}${money(gp.v)}${gp.was ? `<s>${money(gp.was)}</s><em class="dpct">−${gp.pct}%</em>` : ''}</span>` : '')(gPrice(g))}</div></article>`;
}
function render(keep) {
  facets(); const r = list(), n = r.reduce((a, g) => a + g.items.filter(p => okP(p)).length, 0);
  if (!keep) shown = 36;
  const ns = r.filter(g => g.set).length, nm = st.cj ? 0 : r.length - ns;
  $('#count').textContent = st.cj ? `${ns} ${ns === 1 ? 'conjunto' : 'conjuntos'}` : `${nm} ${nm === 1 ? 'modelo' : 'modelos'}${ns ? ` · ${ns} ${ns === 1 ? 'conjunto' : 'conjuntos'}` : ''}`;
  $('#fapply').textContent = `Ver ${n} ${n === 1 ? 'modelo' : 'modelos'}`;
  const k = nF(); $('#fopen').innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filtrar${k ? ` <b class="fn">${k}</b>` : ''}`;
  $('#reset').hidden = !(k || st.q);
  drawQrow();
  const qOn = !$('#qrow').hidden;
  const chH = GROUPS.filter(([g]) => !(qOn && (g === 'gen' || (st.tp && g === 'color') || (g === 'talla' && [...F.talla].every(v => ['S', 'M', 'L', 'XL'].includes(v)))))).flatMap(([g]) => [...F[g]].map(v => `<button class="achip" data-unf="${g}" data-v="${esc(v)}">${esc(g === 'gen' ? genL(v) : g === 'color' ? famLabel(v) : v)} <span aria-hidden="true">✕</span></button>`)).join('');
  $('#actv').innerHTML = chH + (chH && k > 1 ? '<button class="clear" data-reset>Quitar todo</button>' : '');
  heading(n, new Set(r.map(g => g.marca)).size, (st.cj || st.q.trim()) && $('#count').textContent);
  $('#grid').innerHTML = r.length ? r.slice(0, shown).map((g, i) => card(g, i)).join('') : (V.length ? `<p class="empty">No hay modelos con esos filtros. <button class="clear" data-reset>Quitar filtros</button></p>` : `<p class="empty">Aún no hay productos.${isAdmin ? ' Usa «Administrar» para cargar tu primera hoja.' : ''}</p>`);
  $('#more').dataset.left = Math.max(0, r.length - shown);
}
new IntersectionObserver(es => { if (es[0].isIntersecting && +$('#more').dataset.left > 0) { shown += 36; render(true) } }, { rootMargin: '800px' }).observe($('#more'));

// ---------- ficha ----------
let cur = null, sel = {}, view = 0;
// En la pestaña de temporada: fotos de temporada primero y el amarillo primero entre los colores
let curTp = false;
const isYellow = n => FAM.find(f => f[1].test(n))?.[0] === 'Amarillo';
const gImgs = g => (curTp ? [...g.items.flatMap(p => p.imgsT || []), ...g.items.flatMap(p => p.imgs)] : g.items.flatMap(p => p.imgs)).filter((v, i, a) => a.findIndex(x => x.f === v.f) === i);
const cOrder = p => curTp ? [...p.colores.filter(c => isYellow(c.n)), ...p.colores.filter(c => !isYellow(c.n))] : p.colores;
let navL = [];
function openG(id, keepNav) {
  const g = CJ.find(g => g.id === id) || G.find(g => g.id === id || g.items.some(p => p._id === id)); if (!g) return;
  // anterior / siguiente recorren lo que se ve ahora en la grilla (con los filtros y la búsqueda aplicados)
  if (!keepNav || !navL.includes(g.id)) { const L = list().map(x => x.id); navL = L.includes(g.id) ? L : [g.id] }
  cur = g; sel = {}; view = 0; curTp = st.tp && g.items.some(inTemp);
  for (const x of g.items) { const av = cOrder(x).filter(c => !outC(x, c.n)); sel[x._id] = { c: av.length === 1 ? av[0].n : '', s: '', n: 1 } }
  drawP(); liveCheck(g); const d = $('#dlg'), was = d.open; if (!was) d.showModal(); d.scrollTop = 0; fitSheet(); const inf = d.querySelector('.info'); if (inf) inf.scrollTop = 0;
  if (was && location.hash !== '#p-' + g.id) history.replaceState(history.state, '', '#p-' + g.id);
}
function reopen() { if (!$('#dlg').open) return; const g = [...G, ...CJ].find(g => g.id === cur.id); if (!g) { $('#dlg').close(); return } const old = sel; cur = g; sel = {}; for (const x of g.items) sel[x._id] = old[x._id] || { c: x.colores[0]?.n || '', s: '', n: 1 }; drawP() }
// ---------- ficha de la prenda (diseño inmersivo) ----------
const colOf = (g, n) => { for (const p of g.items) { const c = (p.colores || []).find(c => norm(c.n) === norm(n)); if (c) return safeHex(c.h) || colHex(c.n) } return colHex(n) };
let ptab = 'd';
const FAVK = 'cat-fav';
const favs = () => { try { return JSON.parse(localStorage.getItem(FAVK) || '[]') } catch (e) { return [] } };
const isFav = id => favs().includes(id);
function drawP() { drawP0(); if ($('#dlg').open) fitSheet(); const t = $('#pd .thumbs'), a = t?.querySelector('[aria-pressed=true]'); if (t && a && t.scrollWidth > t.clientWidth) t.scrollLeft = a.offsetLeft - (t.clientWidth - a.offsetWidth) / 2 }
// ficha vertical: la foto se achica lo justo para que talla y colores entren en la primera pantalla
function fitSheet() {
  const pd = $('#pd'), d = $('#dlg'); if (!pd || !pd.classList.contains('pfs') || pd.classList.contains('pfl')) return;
  const els = ['.pcj', '.copts', '.sopts'].map(q => pd.querySelector(q)).filter(Boolean); if (!els.length) return;
  pd.style.removeProperty('--mh');
  const m = pd.querySelector('.main'), base = m.getBoundingClientRect().height, dr = d.getBoundingClientRect();
  const bottom = Math.max(...els.map(x => x.getBoundingClientRect().bottom)) - dr.top + d.scrollTop, over = bottom + 18 - d.clientHeight;
  if (over > 0) pd.style.setProperty('--mh', Math.max(base - over, innerHeight * 0.42) + 'px');
}
function drawP0() {
  const g = cur, p0 = g.items[0], rel = similar(g), multi = g.items.length > 1;
  const imgs = gImgs(g);
  const pageV = view === 'page', im = imgs[view] || imgs[0], nI = imgs.length, vi = typeof view === 'number' ? view : 0;
  const mainSrc = pageV ? `paginas/${String(p0.pag).padStart(2, '0')}.jpg` : im ? imgUrl(im.f || im.t) : '';
  const ni = navL.indexOf(g.id), hasPg = p0.pag && PG.length;
  const SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const gen = GENS.find(x => x[0] === p0._gen)?.[1];
  const ref = g.items.map(codeL).filter(Boolean).join(' · ');
  const crumbs = [g.marca, p0.linea || g.cat || p0._cat].filter(Boolean);
  const badges = [
    multi ? '<span class="pbad set">Conjunto</span>' : '',
    g.items.some(ofL) ? (q => `<span class="pbad of">🏷 ${esc(typeof q.oferta === 'string' && q.oferta.trim() ? q.oferta.trim() : +q.ofPct > 0 && !(+q.ofFin > 0) ? `Oferta −${+q.ofPct}%` : 'Oferta')}</span>`)(g.items.find(ofL)) : '',
    tcfg().activa && g.items.some(inTemp) ? `<span class="pbad tp">✦ ${esc(tcfg().nombre)}</span>` : '',
    g.items.every(p => p.agotado) ? '<span class="pbad out">No disponible</span>' : g.items.every(p => p.descontinuado) ? '<span class="pbad out">Descontinuado</span>' : '<span class="pbad ok">Disponible</span>'
  ].join('');
  const descL = g.items.flatMap(p => (p.desc || []).length ? [multi ? `<li class="dh">${esc(p.nombre)}</li>` : '', ...p.desc.map(d => `<li>${esc(d)}</li>`)] : []).filter(Boolean);
  const tags = [...new Set(g.items.flatMap(p => [...p._cats, ...p._tags]))];
  const allSz = [...new Set(g.items.flatMap(sizes))];
  const sets = g.set ? CJ.filter(x => x !== g && x.items.some(p => g.items.includes(p))) : setsOf(p0);
  const fav = isFav(g.id);
  const side = (d, lbl) => { const id = navL[ni + d], x = id && (G.find(q => q.id === id) || CJ.find(q => q.id === id)); if (!x) return `<span class="pside ${d < 0 ? 'p' : 'n'} none"></span>`; const im2 = mainImg(x) || x.img; return `<button class="pside ${d < 0 ? 'p' : 'n'}" data-pn="${d}" aria-label="${lbl}: ${esc(x.title)}"><small>${d < 0 ? SVG('<path d="m15 6-6 6 6 6"/>') : ''}${lbl}${d > 0 ? SVG('<path d="m9 6 6 6-6 6"/>') : ''}</small>${im2 ? `<img src="${esc(imgUrl(im2.t))}" alt="" loading="lazy" decoding="async">` : '<span class="ph0"></span>'}<b>${esc(x.title)}</b><em>${esc(x.items.map(codeL).filter(Boolean).join(' · '))}</em></button>` };
  const fs = mqFull.matches, inl = fs && mqLand.matches;
  const navH = navL.length > 1 && ni >= 0 ? `<nav class="psides" aria-label="Otros modelos">${side(-1, 'Anterior')}${side(1, 'Siguiente')}</nav>` : '';
  $('#pd').className = 'pd pdx' + (fs ? ' pfs' : '') + (inl ? ' pfl' : '');
  $('#pd').innerHTML = `${fs ? '' : navH}<div class="media">${fs && !inl ? navH : ''}
  <div class="main${pageV ? ' page' : ''}" ${mainSrc && !pageV ? 'data-zoom' : ''} style="${safeHex(im?.bg) && !pageV ? `background:${im.bg}` : ''}">${mainSrc ? `<img src="${esc(!pageV && im?.t && im.f && im.f !== im.t ? imgUrl(im.t) : mainSrc)}" ${!pageV && im?.t && im.f && im.f !== im.t ? `data-full="${esc(mainSrc)}"` : ''} alt="${esc(g.title)}" decoding="async">` : '<span class="noimg">Foto pendiente</span>'}</div>
  ${nI > 1 && !pageV ? `<span class="pcnt">${vi + 1} / ${nI}</span>` : pageV ? '<span class="pcnt">Catálogo impreso</span>' : ''}
  <div class="ptools">${hasPg ? `<button class="ptool${pageV ? ' on' : ''}" data-view="${pageV ? 0 : 'page'}" title="Ver la página del catálogo impreso">${SVG('<path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z"/><path d="M8 7h6M8 11h6"/>')}<span>${pageV ? 'Fotos' : 'Pág. ' + +p0.pag}</span></button>` : ''}${mainSrc && !pageV ? `<button class="ptool" data-zoomb title="Ampliar la foto">${SVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>')}<span>Ampliar</span></button>` : ''}</div>
  ${nI > 1 && !pageV ? `<button class="pvw p" data-vw="-1" aria-label="Foto anterior">${SVG('<path d="m15 6-6 6 6 6"/>')}</button><button class="pvw n" data-vw="1" aria-label="Foto siguiente">${SVG('<path d="m9 6 6 6-6 6"/>')}</button>` : ''}
  ${nI > 1 ? `<div class="thumbs">${imgs.map((x, i) => `<button data-view="${i}" aria-pressed="${view === i}" aria-label="Foto ${i + 1}${x.c ? ' · ' + esc(x.c) : ''}"${x.c ? ` title="${esc(x.c)}"` : ''}><img src="${esc(imgUrl(x.t))}" alt="" loading="lazy">${x.c ? `<i class="tdot" style="background:${esc(colOf(g, x.c))}"></i>` : ''}</button>`).join('')}</div>` : ''}
  ${im?.c && !pageV ? `<span class="pcol"><i style="background:${esc(colOf(g, im.c))}"></i>${esc(im.c)}</span>` : ''}
 </div>
 <div class="info">
  <div class="phd"><span class="pcr">${crumbs.map(esc).join('<i>•</i>')}</span>${navL.length > 1 && ni >= 0 ? `<span class="pmn"><button data-pn="-1" aria-label="Modelo anterior" ${ni > 0 ? '' : 'disabled'}>${SVG('<path d="m15 6-6 6 6 6"/>')}</button><em>${ni + 1} de ${navL.length}</em><button data-pn="1" aria-label="Modelo siguiente" ${ni < navL.length - 1 ? '' : 'disabled'}>${SVG('<path d="m9 6 6 6-6 6"/>')}</button></span>` : ''}</div>
  ${inl ? navH : ''}
  <div class="ptlrow"><h2 class="ptl">${ref && !norm(g.title).startsWith(norm(ref)) ? `<span class="pcode">${esc(ref)}</span> - ` : ''}${esc(g.title)}</h2>${fs ? `<div class="pbads">${badges}</div>` : ''}</div>
  ${(multi || g.set) && g.items.length > 1 ? cjPriceH(g, sel) : ''}${(() => { if ((multi || g.set) && g.items.length > 1 && cjPriceOk(g)) return ''; const gp = gPrice(g); if (!gp) return ''; const p0 = g.items[0], S0 = sel[p0._id] || {}, ex0 = !multi && gp.team && (S0.c || S0.s) ? prOf(p0, S0.c, S0.s) : null, dx = ex0 != null ? dealOf(p0, ex0) : null, ex = dx ? dx.v : ex0, was = ex0 != null ? dx?.was : gp.was, pct = ex0 != null ? dx?.pct : gp.pct; return `<p class="pprice${gp.team ? ' tpr' : ''}${was ? ' deal' : ''}">${ex != null ? money(ex) : (gp.from ? 'desde ' : '') + money(gp.v)}${was ? `<s>${money(was)}</s><em class="dpct">−${pct}%</em>` : ''}${gp.team ? `<small>Precio Bsale · solo lo ve el equipo${ex != null && (S0.c && S0.s) ? '' : ex != null ? ' · elige talla y color para el precio exacto' : ''}</small>` : ''}</p>` })()}
  ${fs ? '' : `<div class="pbads">${badges}</div>`}
  ${g.items.map(p => {
    const S = sel[p._id], sz = sizes(p);
    return `<section class="it2${multi ? ' sub' : ''}">${multi ? `<p class="psub"><b>${esc(p.nombre)}</b>${codeL(p) ? `<span>${esc(codeL(p))}</span>` : ''}</p>` : ''}
   ${p.agotado ? '<p class="outmsg">No disponible por ahora</p>' : p.descontinuado ? '<p class="outmsg dsc">Modelo descontinuado</p>' : ''}
   <div class="pszrow${!multi && !g.set && sets.length ? ' hascj' : ''}">
   ${sz.length ? `<div class="pblk"><p class="lbl lblrow"><span>${S.s ? `Talla: <b>${esc(S.s)}</b>` : 'Elige tu talla'}</span><button class="glink" data-guia="${esc(p._id)}">${SVG('<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>')}Guía de tallas</button></p><div class="opts sopts">${sz.map(s => { const q = qtySum(p, S.c, s), all = outS(p, s, ''), oc = !all && S.c && outS(p, s, S.c); return `<button class="opt sbox${all ? ' off' : ''}${oc ? ' soft' : ''}${q !== undefined ? ' hasq' : ''}" data-k="${esc(p._id)}" data-s="${esc(s)}" aria-pressed="${S.s === s}" ${all ? 'disabled title="No disponible"' : oc ? `title="No hay en ${esc(S.c)}: toca para ver qué colores hay"` : dscS(p, s) ? 'title="Talla descontinuada"' : ''}>${esc(s)}${q !== undefined ? `<small class="qn ${qCls(q)}"><i class="qd"></i>${qLbl(q)}</small>` : ''}</button>` }).join('')}</div></div>` : ''}
   ${!multi && !g.set && sets.length ? `<div class="pcj"><p class="lbl">Completa tu conjunto</p><div class="pcjs">${sets.map(x => { const parts = x.items.filter(q => q !== p0); const ph = (parts[0]?.imgs?.[0]) || x.img; return `<button class="pcjc" data-g="${esc(x.id)}" aria-label="Ver conjunto ${esc(x.nombre || parts.map(q => q.nombre).join(' + '))}">${ph ? `<img loading="lazy" src="${esc(imgUrl(ph.t))}" alt="">` : '<span class="ph0"></span>'}<span><b>${esc(x.nombre ? x.nombre : parts.map(q => q.nombre).join(' + '))}</b><em>${parts.map(q => esc(codeL(q))).filter(Boolean).join(' · ')} · Ver conjunto ›</em></span></button>` }).join('')}</div></div>` : ''}
   </div>
   ${p.colores.length ? (() => { const cs = cOrder(p), cOff = c => outC(p, c) || (S.s ? outS(p, S.s, c) : false), nOk = cs.filter(c => !cOff(c.n)).length; return `<div class="pblk"><p class="lbl">${S.c ? `Color: <b>${esc(S.c)}</b>` : S.s ? `Colores en talla <b>${esc(S.s)}</b>` : 'Color'}${S.s ? ` <span class="lcnt">· ${nOk ? plural2(nOk, 'disponible', 'disponibles') : 'ninguno disponible'}</span>` : ''}</p><div class="opts copts${cs.length > 5 ? ' many' : ''}">${cs.map(c => { const all = outC(p, c.n), os = !all && S.s && outS(p, S.s, c.n), q = qtySum(p, c.n, S.s); return `<button class="opt cpill${all ? ' off' : ''}${os ? ' soft' : ''}" data-k="${esc(p._id)}" data-c="${esc(c.n)}" aria-pressed="${S.c === c.n}" ${all ? 'disabled title="No disponible"' : os ? `title="No hay en talla ${esc(S.s)}"` : dscC(p, c.n) ? 'title="Color descontinuado"' : ''}><span class="dot" style="background:${safeHex(c.h) || colHex(c.n)}"></span>${esc(fs ? cShort(c.n) : c.n)}${os ? `<small class="nosz">sin ${esc(S.s)}</small>` : q !== undefined ? `<small class="qn ${qCls(q)}"><i class="qd"></i>${qLbl(q)}</small>` : ''}${dscC(p, c.n) && !p.descontinuado ? '<small class="dsct">descont.</small>' : ''}</button>` }).join('')}</div>${S.s && !nOk ? `<p class="note small">La talla ${esc(S.s)} no está disponible en ningún color por ahora.</p>` : ''}</div>` })() : ''}
   <div class="pbuy"><div class="qty"><button data-k="${esc(p._id)}" data-q="-1" aria-label="Menos">−</button><span>${S.n}</span><button data-k="${esc(p._id)}" data-q="1" aria-label="Más">+</button></div><button class="btn padd" data-k="${esc(p._id)}" data-add ${p.agotado ? 'disabled' : ''}>${SVG('<path d="M6 7h12l-1 13H7z"/><path d="M9 7a3 3 0 0 1 6 0"/>')}Agregar ${multi ? esc(String(p.nombre).split(' ')[0].toLowerCase()) : 'a mi selección'}</button>${multi ? '' : `<button class="pfav" data-fav="${esc(g.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}" title="${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${SVG('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>')}</button>`}</div>
   ${(() => { const k = skuOf(p, S.c, S.s); return k ? `<p class="psku">SKU <b>${esc(k)}</b><button class="lnkb" data-copysku="${esc(k)}">Copiar</button></p>` : p.skus && Object.keys(p.skus).length && (!S.c || (sz.length && !S.s)) ? '<p class="psku mute">Elige color y talla para ver el SKU</p>' : '' })()}
   ${(() => { if (!TEAM || !STQ || !p.skus || !sz.length || !p.colores.length || qtySum(p) === undefined) { const d = qDiag(p); return d ? `<p class="qdiag">🔒 ${esc(d)}</p>` : '' } const cs = cOrder(p); return `<details class="qmx" ${mxOpen ? 'open' : ''}><summary>🔒 Stock por talla y color <span>${liveTxt(cur)} · solo lo ve el equipo</span></summary><div class="qmxw"><table><thead><tr><th></th>${sz.map(s => `<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${cs.map(c => `<tr><th><i style="background:${safeHex(c.h) || colHex(c.n)}"></i>${esc(c.n)}</th>${sz.map(s => { const q = qtyOf(p, c.n, s); return `<td><button class="qc ${q === undefined ? 'q-na' : qCls(q)}" data-k="${esc(p._id)}" data-mx="${esc(c.n)}|${esc(s)}" aria-pressed="${S.c === c.n && S.s === s}" aria-label="${esc(c.n)} talla ${esc(s)}: ${q === undefined ? 'sin dato' : qLbl(q)}">${q === undefined ? '–' : q <= 0 ? '0' : q >= TOPE ? TOPE + '+' : q}</button></td>` }).join('')}</tr>`).join('')}</tbody></table></div><p class="qleg"><i class="q-hi"></i>${TOPE}+ <i class="q-mid"></i>2–${TOPE - 1} <i class="q-lo"></i>1 <i class="q-out"></i>agotado · toca una casilla para elegirla</p></details>` })()}
   <p class="msg">${S.m ? esc(S.m) : ''}</p></section>`
  }).join('')}
  ${multi ? `<div class="pbuy solo"><button class="pfav wide" data-fav="${esc(g.id)}" aria-pressed="${fav}">${SVG('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>')}${fav ? 'En favoritos' : 'Guardar conjunto en favoritos'}</button></div>` : ''}
  <div class="ptabs" role="tablist"><button role="tab" data-ptab="d" aria-selected="${ptab === 'd'}">Descripción</button><button role="tab" data-ptab="t" aria-selected="${ptab === 't'}">Detalles</button><button role="tab" data-ptab="a" aria-selected="${ptab === 'a'}">Ajuste</button></div>
  <div class="ppanel" data-pp="d" ${ptab === 'd' ? '' : 'hidden'}>${descL.length ? `<ul class="pdesc">${descL.join('')}</ul>` : '<p class="note">Sin descripción todavía.</p>'}</div>
  <div class="ppanel" data-pp="t" ${ptab === 't' ? '' : 'hidden'}><dl class="pdl">
   <div><dt>Marca</dt><dd>${esc(g.marca)}</dd></div>
   ${p0.linea ? `<div><dt>Línea</dt><dd>${esc(p0.linea)}</dd></div>` : ''}
   <div><dt>Tipo</dt><dd>${[...new Set(g.items.flatMap(p => p._cats))].map(esc).join(' · ')}</dd></div>
   ${gen ? `<div><dt>Público</dt><dd>${esc(gen)}</dd></div>` : ''}
   <div><dt>Colores</dt><dd>${[...new Set(g.items.flatMap(p => p.colores.map(c => c.n)))].length || '—'}</dd></div>
   ${allSz.length ? `<div><dt>Tallas</dt><dd>${allSz.map(esc).join(' · ')}</dd></div>` : ''}
  </dl>${tags.length ? `<div class="tagl">${tags.map(t => `<button class="tg" data-tipo-go="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}</div>
  <div class="ppanel" data-pp="a" ${ptab === 'a' ? '' : 'hidden'}>${allSz.length ? `<p class="note">Tallas de este modelo:</p><div class="pszl">${allSz.map(s => `<span>${esc(s)}</span>`).join('')}</div>` : '<p class="note">Talla única.</p>'}<button class="glink" data-guia="${esc(p0._id)}">${SVG('<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>')}Ver la guía de tallas de ${esc(g.marca)}</button></div>
  ${sets.length && (multi || g.set) ? `<div class="pcomp"><p class="lbl">${g.set ? 'Otros conjuntos con estas prendas' : 'Completa tu conjunto'}</p>${sets.map(x => { const parts = x.items.filter(p => g.set || p !== p0); const ph = (parts[0]?.imgs?.[0]) || x.img; return `<button class="pcrow" data-g="${esc(x.id)}">${ph ? `<img loading="lazy" src="${esc(imgUrl(ph.t))}" alt="">` : '<span class="ph0"></span>'}<span><b>${esc(x.nombre || parts.map(p => p.nombre).join(' + '))}</b><em>${x.items.map(p => esc(codeL(p))).filter(Boolean).join(' · ')}</em></span><i>Ver conjunto ${SVG('<path d="m9 6 6 6-6 6"/>')}</i></button>` }).join('')}</div>` : ''}
  ${rel.length ? `<div class="psim"><p class="lbl">Modelos similares</p><div class="rel">${rel.map(x => `<button data-g="${esc(x.id)}">${x.img ? `<img loading="lazy" src="${esc(imgUrl(x.img.t))}" alt="">` : '<span class="ph0"></span>'}<b>${x.items.map(p => esc(p.nombre)).join(' + ')}</b>${x.marca !== g.marca ? `<em>${esc(x.marca)}</em>` : ''}${SHOWP && isFinite(x.price) ? `<em>${money(x.price)}</em>` : ''}</button>`).join('')}</div></div>` : ''}
 </div>`;
}
const simC = new Map(); let simV = null;
function similar(g) { if (simV !== GV) { simC.clear(); simV = GV } let r = simC.get(g.id); if (!r) { r = similar0(g); simC.set(g.id, r) } return r }
function similar0(g) {
  const cats = new Set(g.items.flatMap(p => p._cats)), tags = new Set(g.items.flatMap(p => p._tags)), cols = new Set(g.items.flatMap(fams)), szs = new Set(g.items.flatMap(sizes)), lin = g.cat;
  return GV.filter(x => x !== g && !x.out).map(x => {
    const xc = x.items.flatMap(p => p._cats); if (!xc.some(c => cats.has(c))) return null;
    let s = 10; const xt = new Set(x.items.flatMap(p => p._tags)); for (const t of xt) if (tags.has(t)) s += 2;
    if (x.cat === lin) s += 1; for (const c of new Set(x.items.flatMap(fams))) if (cols.has(c)) s += .5; for (const z of new Set(x.items.flatMap(sizes))) if (szs.has(z)) s += .3;
    if (x.img) s += 1; if (x.items.length === g.items.length) s += 1; if (x.disc) s -= 4; if (!x.items.some(p => g.items.some(q => q._gen === p._gen))) s -= 3;
    return [s, x];
  }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1]);
}
document.addEventListener('pointerover', e => { const c = e.target.closest?.('.card'); if (!c || c._pre) return; c._pre = 1; const g = G.find(g => g.id === c.dataset.g); const im = g?.img; if (im && im.f && im.f !== im.t) { const i = new Image(); i.src = imgUrl(im.f) } });

// ---------- selección / pedido ----------
function drawCart() {
  $('#cartN').textContent = cart.reduce((a, i) => a + i.n, 0);
  $('#items').innerHTML = cart.length ? cart.map((i, k) => { const p = P.find(x => x._id === i.id); const im = p?.imgs?.[0]; return `<div class="it">${im ? `<img src="${esc(imgUrl(im.t))}" alt="">` : '<span class="ph0"></span>'}<div><b>${esc(i.code)} · ${esc(i.name)}</b><small>${esc(i.marca)} · ${esc(i.c || '—')} · Talla ${esc(i.s)}${i.pr ? ' · ' + money(i.pr) : ''}</small>${skuOf(p, i.c, i.s) ? `<small class="isku">SKU ${esc(skuOf(p, i.c, i.s))}</small>` : ''}${(q => q !== undefined && i.n > q && q < TOPE ? `<small class="qwarn">${q <= 0 ? '⚠ Agotado en Bsale' : `⚠ Solo ${q === 1 ? 'queda 1' : 'quedan ' + q}`}</small>` : q !== undefined ? `<small class="qok">${qLbl(q)} en tienda</small>` : '')(qtyOf(p, i.c, i.s))}<button class="rm" data-rm="${k}">Quitar</button></div><div class="qty"><button data-cq="${k}|-1" aria-label="Menos">−</button><span>${i.n}</span><button data-cq="${k}|1" aria-label="Más">+</button></div></div>` }).join('') : '<p class="empty" style="padding:40px 0">Aún no agregas productos. Abre un modelo, elige color y talla, y agrégalo aquí.</p>';
  const by = {}; cart.forEach(i => (by[i.marca || ''] ??= []).push(i));
  const tot = cart.reduce((a, i) => a + (i.pr ? i.pr * i.n : 0), 0), sinP = cart.some(i => !i.pr);
  const txt = cart.length ? 'Pedido\n' + Object.entries(by).map(([m, l]) => `\n${m}\n` + l.map(i => `• ${i.code ? i.code + ' ' : ''}${i.name} – ${i.c || '—'} – Talla ${i.s} – ${i.n} und.${(k => k ? ' – SKU ' + k : '')(skuOf(P.find(x => x._id === i.id), i.c, i.s))}${SHOWP && i.pr ? ' – ' + money(i.pr * i.n) : ''}`).join('\n')).join('\n') + `\n\nTotal: ${cart.reduce((a, i) => a + i.n, 0)} prendas${SHOWP && tot ? ' – ' + money(tot) + (sinP ? ' (+ modelos sin precio)' : '') : ''}` : '';
  $('#ctot').textContent = SHOWP && tot ? `Total: ${money(tot)}${sinP ? ' + modelos sin precio' : ''}` : '';
  $('#sum').value = txt;
  const wa = waNum();
  $('#wa').hidden = !(wa && txt); if (wa) $('#wa').href = `https://wa.me/${wa}?text=${encodeURIComponent(txt)}`;
}

// ---------- catálogo impreso (Jacky Form) ----------
let bkBuilt = false;
function buildBook() {
  if (bkBuilt) return; bkBuilt = true;
  $('#strip').innerHTML = PG.map((d, i) => `<div class="pg" data-i="${i + 1}"><div class="fr" style="aspect-ratio:${d[0]}/${d[1]};height:min(calc(100vh - 110px),calc((100vw - 120px)*${(d[1] / d[0]).toFixed(4)}))"><img loading="lazy" src="paginas/${String(i + 1).padStart(2, '0')}.jpg" alt="Página ${i + 1}">${(SP[i + 1] || []).map(s => `<button class="hs" data-g="${docId('Jacky Form', s.c)}" style="left:${s.x}%;top:${s.y}%">${s.c}</button>`).join('')}</div></div>`).join('');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > .6) { const i = +e.target.dataset.i; $('#pgR').value = i; $('#pgL').textContent = `${i} / ${PG.length}` } }), { root: $('#strip'), threshold: .6 });
  document.querySelectorAll('.pg').forEach(el => io.observe(el));
}
function goPage(i, smooth) { i = Math.max(1, Math.min(PG.length, i)); const el = $(`.pg[data-i="${i}"]`); if (el) $('#strip').scrollTo({ left: el.offsetLeft, behavior: smooth ? 'smooth' : 'instant' }); $('#pgR').value = i; $('#pgL').textContent = `${i} / ${PG.length}` }
function openBook(i = 1) { buildBook(); const b = $('#book'); if (!b.open) b.showModal(); requestAnimationFrame(() => goPage(i, false)); history.replaceState(null, '', '#catalogo') }
const curPg = () => +$('#pgR').value;

// ---------- Firebase ----------
const fb = {};
async function initFirebase() {
  const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
  const [app, fsm, au] = await Promise.all(['firebase-app.js', 'firebase-firestore.js', 'firebase-auth.js'].map(f => import(base + f)));
  const a = app.initializeApp(C.firebase);
  FS = fsm;
  // caché en el dispositivo: la segunda visita muestra el catálogo al instante y solo baja lo que cambió
  try { fb.db = fsm.initializeFirestore(a, { localCache: fsm.persistentLocalCache({ tabManager: fsm.persistentMultipleTabManager() }) }) } catch (e) { fb.db = fsm.getFirestore(a) }
  fb.auth = au.getAuth(a); fb.au = au;
  const tm = setTimeout(() => $('#dbnote').textContent = ' · conexión lenta, mostrando lo último disponible', 10000);
  fsm.onSnapshot(fsm.collection(fb.db, 'marcas'), snap => {
    clearTimeout(tm); $('#dbnote').textContent = '';
    BR = {}; snap.forEach(d => { const v = d.data(); if (v && v.nombre) BR[d.id] = v });
    setProducts(Object.values(BR).flatMap(b => (b.productos || []).map(p => ({ ...p, marca: b.nombre }))));
    if (!routed) { routed = true; route() }
  }, err => { clearTimeout(tm); $('#dbnote').textContent = ' · no se pudo leer la base de datos (' + (err.code || 'error') + '). Revisa las reglas de Firestore.' });
  // stock repartido en 8 documentos (stock/s0…s7): cada venta solo cambia uno pequeño. stock/pg = formato anterior
  const shS = Array(NSH).fill(undefined); let legS;
  const pubS = () => { if (legS === undefined || shS.some(x => x === undefined)) return; const m = Object.assign({}, legS.m, ...shS.map(x => x.m)); const at = Math.max(legS.at, ...shS.map(x => x.at)); const any = legS.n || shS.some(x => x.n); STK = any ? m : null; STOCK_AT = at; applyStock(); soon() };
  fsm.onSnapshot(fsm.doc(fb.db, 'stock', 'pg'), d => { legS = normSh(d.exists() ? d.data() : null); pubS() }, () => { legS = normSh(null); pubS() });
  SHID.forEach((id, i) => fsm.onSnapshot(fsm.doc(fb.db, 'stock', id), d => { shS[i] = normSh(d.exists() ? d.data() : null); pubS() }, () => { shS[i] = normSh(null); pubS() }));
  fsm.onSnapshot(fsm.doc(fb.db, 'publico', 'web'), d => { WEB_ERR = ''; WEB = d.exists() ? d.data() || {} : {}; WEBOK = true; applyStore(); if (P.length) regen(); ADM?.refresh() }, err => { WEB_ERR = err.code || 'error'; ADM?.refresh() });
  au.onAuthStateChanged(fb.auth, u => {
    user = u; isAdmin = !!(u && u.emailVerified && ADMINS.includes(String(u.email).toLowerCase()));
    $('#login').hidden = !!u; $('#openAdmin').hidden = !isAdmin;
    { const w = $('#who'); if (w) w.textContent = u ? `Sesión: ${u.email}` : '' }
    stqUnsub?.(); stqUnsub = null; PRC = null; setTeam(false);
    if (u) {
      // cantidades del equipo: stockq/pg (tope) + stockq/s0…s7
      const shQ = Array(NSH).fill(undefined); let legQ, warned = false; const uns = [];
      const pubQ = () => { if (legQ === undefined || shQ.some(x => x === undefined)) return; STQ = Object.assign({}, legQ.m, ...shQ.map(x => x.m)); TOPE = Math.max(1, +legQ.tope || 6); STQ_AT = Math.max(legQ.at, ...shQ.map(x => x.at)); setTeam(true); soon() };
      const fail = () => { setTeam(false); if (!isAdmin && !warned) { warned = true; alertMsg(`La cuenta ${u.email} no tiene acceso al stock ni al panel. Pide que la agreguen en Panel → Inicio → Stock → Equipo.`) } };
      uns.push(fsm.onSnapshot(fsm.doc(fb.db, 'stockq', 'pg'), d => { const v = d.exists() ? d.data() : null; legQ = { ...normSh(v), tope: v?.tope }; pubQ() }, fail));
      SHID.forEach((id, i) => uns.push(fsm.onSnapshot(fsm.doc(fb.db, 'stockq', id), d => { shQ[i] = normSh(d.exists() ? d.data() : null); pubQ() }, fail)));
      // precios de Bsale: precio/s0…s7 (si las reglas aún no los permiten, simplemente no se muestran)
      const shP = Array(NSH).fill(undefined);
      const pubP = () => { if (shP.some(x => x === undefined)) return; const m = Object.assign({}, ...shP.map(x => x.m)); PRC = Object.keys(m).length ? m : null; PRC_AT = Math.max(...shP.map(x => x.at)); soon() };
      SHID.forEach((id, i) => uns.push(fsm.onSnapshot(fsm.doc(fb.db, 'precio', id), d => { shP[i] = normSh(d.exists() ? d.data() : null); pubP() }, () => { shP[i] = { m: {}, n: 0, at: 0 }; pubP() })));
      if (isAdmin) uns.push(fsm.onSnapshot(fsm.doc(fb.db, 'stock', 'estado'), d => { STOCK_CHK = d.exists() ? +d.data().chk || 0 : 0; ADM?.refresh() }, () => { }));
      stqUnsub = () => uns.forEach(f => f());
    }
    render(true); if (isAdmin && location.hash === '#admin') openAdmin();
  });
  au.getRedirectResult(fb.auth).catch(() => { });
}
const alertMsg = t => { $('#dbnote').textContent = ' · ' + t };
async function login() {
  const p = new fb.au.GoogleAuthProvider();
  try { await fb.au.signInWithPopup(fb.auth, p) } catch (e) { if (/popup/.test(e.code || '')) await fb.au.signInWithRedirect(fb.auth, p); else alertMsg('No se pudo ingresar: ' + (e.code || e.message)) }
}
async function saveBrand(nombre, productos, extra = {}) {
  const _chk = (d) => { const js = JSON.stringify(d), kb = (js.length < 240000 ? js.length : new TextEncoder().encode(js).length) / 1024; if (kb > 980) throw new Error(`La marca «${nombre}» ocupa ${Math.round(kb)} KB y Firestore admite hasta 1 024 KB por marca. Quita modelos que ya no uses o sincroniza la hoja agrupada por modelo.`); return js.length };
  const prev = BR[slug(nombre)];
  const data = { nombre, productos: productos.map(({ marca, _id, _s, _cat, _cats, _tags, _gen, ...p }) => p), updated: Date.now(), ...(prev?.desc ? { desc: prev.desc } : {}), ...(prev?.guia ? { guia: prev.guia } : {}), ...(prev?.conjuntos ? { conjuntos: prev.conjuntos } : {}), ...(prev?.cjOff?.length ? { cjOff: prev.cjOff } : {}), ...extra };
  if (_chk(data) > 950000) throw new Error(`La marca «${nombre}» tiene demasiados productos para una sola ficha (máx. ~1.500). Divide la marca en dos.`);
  await FS.setDoc(FS.doc(fb.db, 'marcas', slug(nombre)), data);
}
const errMsg = e => e?.code === 'permission-denied' ? 'Tu correo no está autorizado en las reglas de Firestore.' : (e?.message || 'Error');

// ---------- Administración (se carga solo para administradores) ----------
let ADM = null, ADMp = null;
const api = {
  get P() { return P }, get ALL() { return ALL }, get BR() { return BR }, get SEED() { return SEED }, get user() { return user },
  C, CLD_OK, esc, norm, skuOf, slug, docId, colHex, safeHex, imgUrl, sizes, autoCat, autoTags, catOf, tagsOf, CATS_BASE, GENS, genOf, autoGen, normGen, money, TAGS_BASE: TAG_RX.map(t => t[0]),
  saveBrand, errMsg,
  getWeb() { return WEB },
  get CJ() { return CJ }, setsOf: p => CJ.filter(g => g.items.some(x => x.marca === p.marca && String(x.codigo) === String(p.codigo))),
  async saveSets(marca, conjuntos, cjOff) { const cur = BR[slug(marca)]; if (!cur) throw new Error('Marca no encontrada'); await api.saveBrand(marca, cur.productos || [], { orden: cur.orden, conjuntos, ...(cjOff ? { cjOff } : {}) }) },
  stock() { return { map: STK, at: STOCK_AT, chk: STOCK_CHK } },
  get stockQ() { return { map: STQ, tope: TOPE, at: STQ_AT, team: TEAM } },
  qtyOf: (p, c, t) => qtyOf(p, c, t),
  setStockQ(v, ok) { STQ = v?.d ? Object.fromEntries(Object.entries(v.d).map(([k, x]) => [skN(k), +x])) : (ok ? {} : null); TOPE = Math.max(1, +v?.tope || 6); STQ_AT = v?.updated || 0; setTeam(!!ok); soon() },
  setPrecios(v) { PRC = v ? Object.fromEntries(Object.entries(v).map(([k, x]) => [skN(k), +x])) : null; PRC_AT = Date.now(); soon() },
  async saveStockQ(map, tope = TOPE) { const v = { d: map, tope, updated: Date.now() }; if (window.__FAKE_FB) { try { localStorage.setItem('catalogo-preview-stockq', JSON.stringify(v)) } catch (e) { } api.setStockQ(v, true); return } await FS.setDoc(FS.doc(fb.db, 'stockq', 'pg'), v) },
  async setTope(n) { n = Math.max(1, Math.min(99, Math.round(+n) || 6)); if (window.__FAKE_FB) { const v = { d: Object.fromEntries(Object.entries(STQ || {}).map(([k, q]) => [k, Math.min(q, n)])), tope: n, updated: STQ_AT || Date.now() }; return api.saveStockQ(v.d, n) } await FS.setDoc(FS.doc(fb.db, 'stockq', 'pg'), { tope: n }, { merge: true }) },
  async getEquipo() { if (window.__FAKE_FB) return JSON.parse(localStorage.getItem('catalogo-preview-equipo') || '[]'); const d = await FS.getDoc(FS.doc(fb.db, 'ajustes', 'equipo')); return d.exists() ? d.data().correos || [] : [] },
  async setEquipo(list) { const correos = [...new Set(list.map(x => String(x).trim().toLowerCase()).filter(x => /@/.test(x)))]; if (window.__FAKE_FB) { localStorage.setItem('catalogo-preview-equipo', JSON.stringify(correos)); return correos } await FS.setDoc(FS.doc(fb.db, 'ajustes', 'equipo'), { correos, updated: Date.now() }); return correos },
  setStockState(v) { STK = v?.d ? Object.fromEntries(Object.entries(v.d).map(([k, x]) => [skN(k), +x])) : null; STOCK_AT = v?.updated || 0; applyStock(); soon() },
  async saveStock(map) { const v = { d: map, updated: Date.now(), full: Date.now() }; if (window.__FAKE_STOCK) { window.__FAKE_STOCK.set(v); api.setStockState(v); ADM?.refresh(); return } await FS.setDoc(FS.doc(fb.db, 'stock', 'pg'), v) },
  stockOf, noDisp,
  webErr() { return WEB_ERR }, web() { return WEB }, sdef: SDEF, showP: SHOWP, priceOf: p => { const v = prOf(p); return v != null ? v : (SHOWP && +p.precio > 0 ? +p.precio : null) }, autoCat: p => autoCat(p),
  setWebState(v) { WEB = v || {}; WEBOK = true; applyCart() },
  async setWeb(v) { if (window.__FAKE_WEBST) { WEB = { ...WEB, ...v }; WEBOK = true; window.__FAKE_WEBST.set(WEB); regen(); ADM?.refresh(); return } await FS.setDoc(FS.doc(fb.db, 'publico', 'web'), v, { merge: true }) },
  tempWhy, tcfg, TDEF,
  // ---------- respaldos: copia de cada marca antes de sincronizar, para poder deshacer ----------
  async bkPut(id, v) { if (window.__FAKE_FB) { const all = JSON.parse(localStorage.getItem('catalogo-preview-respaldos') || '{}'); all[id] = JSON.parse(JSON.stringify(v)); try { localStorage.setItem('catalogo-preview-respaldos', JSON.stringify(all)) } catch (e) { throw new Error('El navegador no tiene espacio para el respaldo de la vista previa') } return } await FS.setDoc(FS.doc(fb.db, 'respaldos', id), v) },
  async bkGet(id) { if (window.__FAKE_FB) return JSON.parse(localStorage.getItem('catalogo-preview-respaldos') || '{}')[id] || null; const d = await FS.getDoc(FS.doc(fb.db, 'respaldos', id)); return d.exists() ? d.data() : null },
  async bkDel(id) { if (window.__FAKE_FB) { const all = JSON.parse(localStorage.getItem('catalogo-preview-respaldos') || '{}'); delete all[id]; localStorage.setItem('catalogo-preview-respaldos', JSON.stringify(all)); return } await FS.deleteDoc(FS.doc(fb.db, 'respaldos', id)) },
  async restoreDoc(sl, data) { if (window.__FAKE_FB) { if (data) await FS.setDoc(FS.doc(fb.db, 'marcas', sl), data); else await FS.deleteDoc(FS.doc(fb.db, 'marcas', sl)); return } if (data) await FS.setDoc(FS.doc(fb.db, 'marcas', sl), data); else await FS.deleteDoc(FS.doc(fb.db, 'marcas', sl)) },
  async getAjustes() { if (window.__FAKE_AJ) return window.__FAKE_AJ.get(); const s = await FS.getDoc(FS.doc(fb.db, 'ajustes', 'general')); return s.exists() ? s.data() : {} },
  async setAjustes(v) { if (window.__FAKE_AJ) return window.__FAKE_AJ.set(v); await FS.setDoc(FS.doc(fb.db, 'ajustes', 'general'), v, { merge: true }) },
  async deleteBrand(nombre) { await FS.deleteDoc(FS.doc(fb.db, 'marcas', slug(nombre))) },
  logout() { fb.au?.signOut(fb.auth) },
  closed() { if (location.hash === '#admin') history.replaceState(null, '', location.pathname + location.search) }
};
async function openAdmin() {
  if (!isAdmin) return;
  ADMp ??= import('./admin.js?v=81').then(m => { m.init(api); return m }); ADM = await ADMp;
  ADM.open();
}

// ---------- eventos ----------
document.addEventListener('click', e => {
  const dot = e.target.closest('[data-gc]');
  if (dot) { e.preventDefault(); e.stopPropagation(); pickColor(dot); return }
  if (!e.target.closest('#sugg,#q')) hideSugg();
  const t = e.target.closest('button,a,.card[data-g]'); if (!t) return; const D = t.dataset;
  if (D.cjs !== undefined) { closeMega(); st.cj = true; st.tp = false; st.of = false; st.gen = ''; F = newF(); st.q = ''; $('#q').value = ''; regen(); $('#modelos').scrollIntoView({ behavior: 'smooth' }); return }
  if (D.temp !== undefined) { closeMega(); st.tp = true; st.of = false; st.cj = false; st.gen = ''; F = newF(); st.q = ''; $('#q').value = ''; regen(); $('#modelos').scrollIntoView({ behavior: 'smooth' }); return }
  if (D.ofertas !== undefined) { closeMega(); st.of = true; st.tp = false; st.cj = false; st.gen = ''; F = newF(); st.q = ''; $('#q').value = ''; regen(); $('#modelos').scrollIntoView({ behavior: 'smooth' }); return }
  if (D.gen !== undefined) { if (matchMedia('(hover: none)').matches && ($('#mega').hidden || $('#mega').dataset.gen !== D.gen)) { openMega(D.gen, t); return } goShop(D.gen) }
  else if (D.brand !== undefined) { F.marca = new Set(D.brand ? [D.brand] : []); render(); $('#modelos').scrollIntoView({ behavior: 'smooth' }) }
  else if (D.tipoGo !== undefined) { const v = D.tipoGo; $('#dlg').close(); F = newF(); st.q = ''; $('#q').value = ''; (ALL.some(p => p._cats.includes(v)) ? F.tipo : F.tag).add(v); render(); $('#modelos').scrollIntoView({ behavior: 'smooth' }) }
  else if (D.fmore) { facetOpen[D.fmore] = !facetOpen[D.fmore]; facets() }
  else if (D.unf) { F[D.unf].delete(D.v); render(true) }
  else if (D.qf && F[D.qf]) { F[D.qf].has(D.v) ? F[D.qf].delete(D.v) : F[D.qf].add(D.v); render(true) }
  else if (D.crumb) { if (D.crumb === 'home') { F = newF(); st.q = ''; $('#q').value = ''; if (st.of || st.tp || st.cj) { st.of = false; st.tp = false; st.cj = false; regen(); return } if (st.gen) { st.gen = ''; try { localStorage.setItem('cat-gen', '') } catch (e) { } regen(); return } } else if (D.crumb === 'gen') F = newF(); else if (D.crumb === 'tipo') { F.marca.clear(); F.talla.clear(); F.color.clear(); F.tag.clear(); F.linea.clear() } render() }
  else if (D.mtipo) goShop(D.mgen, () => F.tipo.add(D.mtipo))
  else if (D.mfam) goShop(D.mgen, () => { const L = D.mgen ? P.filter(p => p._gen === D.mgen) : P; for (const p of L) if (famOf(p._cat) === D.mfam) F.tipo.add(p._cat) })
  else if (D.mtag) goShop(D.mgen, () => F.tag.add(D.mtag))
  else if (D.mbrand) goShop(D.mgen, () => F.marca.add(D.mbrand))
  else if (D.mall !== undefined) goShop(D.mall)
  else if (t.id === 'fopen') { $('#fside').classList.add('open'); document.body.classList.add('noscroll') }
  else if (t.id === 'fclose' || t.id === 'fapply' || t.id === 'fshade') { $('#fside').classList.remove('open'); document.body.classList.remove('noscroll') }
  else if (t.id === 'fclear') { F = newF(); render() }
  else if (D.reset !== undefined || t.id === 'reset') { F = newF(); st.q = ''; $('#q').value = ''; render() }
  else if (D.g) { if ($('#book').open && t.classList.contains('hs')) $('#book').close(); openG(D.g) }
  else if (D.close !== undefined) { t.closest('dialog').close() }
  else if (D.view !== undefined) { view = D.view === 'page' ? 'page' : +D.view; drawP() }
  else if (D.k && D.c !== undefined) { sel[D.k].m = ''; if (sel[D.k].c === D.c && cur.items.find(x => x._id === D.k)?.colores.length > 1) { sel[D.k].c = ''; drawP(); return } sel[D.k].c = D.c; { const p = P.find(x => x._id === D.k); if (p && sel[D.k].s && outS(p, sel[D.k].s, D.c)) sel[D.k].s = '' } const imgs = gImgs(cur); const j = imgs.findIndex(x => x.c && norm(x.c) === norm(D.c)); if (j >= 0) view = j; drawP() }
  else if (D.k && D.s !== undefined) { const S = sel[D.k], p = P.find(x => x._id === D.k); S.s = S.s === D.s ? '' : D.s; if (p && S.s && S.c && outS(p, S.s, S.c)) S.c = ''; S.m = ''; drawP() }
  else if (D.k && D.mx) { const [c, s2] = D.mx.split('|'), S = sel[D.k]; S.c = c; S.s = s2; S.m = ''; const imgs = gImgs(cur); const j = imgs.findIndex(x => x.c && norm(x.c) === norm(c)); if (j >= 0) view = j; drawP() }
  else if (D.k && D.q) { sel[D.k].n = Math.max(1, sel[D.k].n + +D.q); drawP() }
  else if (D.k && D.add !== undefined) {
    if (!cartOn()) return;
    const S = sel[D.k], p = P.find(x => x._id === D.k);
    if (noDisp(p)) return;
    if (sizes(p).length && !S.s) { S.m = 'Elige una talla para agregarlo.'; drawP(); return }
    if (p.colores.length > 1 && !S.c) { S.m = 'Elige un color para agregarlo.'; drawP(); return }
    if (S.c && outC(p, S.c)) { S.m = 'Ese color no está disponible.'; drawP(); return }
    if (S.s && outS(p, S.s, S.c)) { S.m = 'Esa talla no está disponible en este color.'; drawP(); return }
    const f = cart.find(i => i.id === p._id && i.c === S.c && i.s === S.s);
    if (f) f.n += S.n; else cart.push({ id: p._id, marca: p.marca, code: codeL(p), name: p.nombre, c: S.c, s: S.s || 'única', n: S.n, pr: +p.precio || 0 });
    S.m = `Agregado: ${S.n} × ${p.nombre} (${S.c || '—'}, ${S.s || 'única'}).`; save(); drawCart(); drawP();
  }
  else if (D.page) { $('#dlg').close(); openBook(+D.page) }
  else if (D.rm !== undefined) { cart.splice(+D.rm, 1); save(); drawCart() }
  else if (D.cq) { const [k, d] = D.cq.split('|'); cart[k].n = Math.max(1, cart[k].n + +d); save(); drawCart() }
  else if (t.id === 'openBook') openBook(1);
  else if (t.id === 'openCart') { drawCart(); $('#cart').showModal() }
  else if (t.id === 'openAdmin') openAdmin();
  else if (t.id === 'login') login();
  else if (t.id === 'bkP') goPage(curPg() - 1, true);
  else if (t.id === 'bkN') goPage(curPg() + 1, true);
  else if (t.id === 'empty') { cart = []; save(); drawCart(); $('#cmsg').textContent = '' }
  else if (t.id === 'copy') {
    const v = $('#sum').value; if (!v) { $('#cmsg').textContent = 'Tu selección está vacía.'; return }
    navigator.clipboard.writeText(v).then(() => $('#cmsg').textContent = 'Pedido copiado. Pégalo en tu mensaje.', () => { $('#sum').select(); $('#cmsg').textContent = 'Selecciona el texto y cópialo manualmente.' })
  }
});
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', e => { if (e.target === d && !(d.id === 'cart' && document.body.classList.contains('cartdock'))) d.close() });
  d.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) history.replaceState(null, '', location.pathname + location.search) });
}
let qT = 0; $('#q').addEventListener('input', e => { st.q = e.target.value; clearTimeout(qT); qT = setTimeout(render, st.q ? 140 : 0) });
if (!SHOWP) $('#sort option[value=price]')?.remove();
$('#sort').addEventListener('change', e => { st.sort = e.target.value; render() });
$('#pgR').addEventListener('input', e => goPage(+e.target.value, false));
addEventListener('keydown', e => { if (!$('#book').open) return; if (e.key === 'ArrowRight') { e.preventDefault(); goPage(curPg() + 1, true) } if (e.key === 'ArrowLeft') { e.preventDefault(); goPage(curPg() - 1, true) } });
let noRoute = false;
function route() { if (noRoute) return; const h = location.hash.slice(1); if (h.startsWith('p-')) openG(h.slice(2)); else if (h === 'catalogo' && PG.length) openBook(1); else if (h === 'admin') openAdmin() }
addEventListener('hashchange', route);

// ---------- arranque ----------
let routed = false;
try {
  const d = await (await fetch('data.json')).json();
  SP = d.spots || {}; PG = d.pages || []; SEED = d.seed || [];
} catch (e) { }
if (window.__FAKE_FB) { window.__catDbg = { setStockQ: v => api.setStockQ(v, true), stq: () => STQ }; await window.__FAKE_FB({ setStockState: v => api.setStockState(v), setWebState: v => { WEB = v || {}; WEBOK = true; applyCart() }, setBR: v => { BR = v; setProducts(Object.values(BR).flatMap(b => (b.productos || []).map(p => ({ ...p, marca: b.nombre })))) }, setFS: (f, db) => { FS = f; fb.db = db }, setAdmin: () => { isAdmin = true; $('#openAdmin').hidden = false; render(true); if (location.hash === '#admin') openAdmin() } }); try { const v = JSON.parse(localStorage.getItem('catalogo-preview-stockq') || 'null'); api.setStockQ(v || {}, true) } catch (e) { } try { const v = JSON.parse(localStorage.getItem('catalogo-preview-precio') || 'null'); if (v) api.setPrecios(v) } catch (e) { } }
else if (CONFIG_OK) {
  $('#login').hidden = false;
  initFirebase().catch(e => { $('#demo').hidden = false; $('#demo').textContent = 'No se pudo conectar con Firebase: ' + (e.message || e) + '. Mostrando la copia de Jacky Form.'; setProducts(SEED) });
} else { $('#demo').hidden = false; setProducts(SEED) }
if (!routed && P.length) { routed = true; route() }

// filtros: casillas
document.addEventListener('change', e => { const t = e.target; if (t.dataset?.f && F[t.dataset.f] && t.closest('#fside')) { t.checked ? F[t.dataset.f].add(t.value) : F[t.dataset.f].delete(t.value); render() } });
// menú desplegable al pasar el cursor (computadora)
{ let tm = null; const gb = $('#gbar'), mg = $('#mega');
  gb.addEventListener('mouseover', e => { const b = e.target.closest('[data-gen]'); if (!b || matchMedia('(hover: none)').matches) return; clearTimeout(tm); tm = setTimeout(() => openMega(b.dataset.gen, b), 120) });
  for (const el of [gb, mg]) { el.addEventListener('mouseleave', () => { clearTimeout(tm); tm = setTimeout(closeMega, 250) }); el.addEventListener('mouseenter', () => { if (el === mg) clearTimeout(tm) }) }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMega(); $('#fside').classList.remove('open'); document.body.classList.remove('noscroll') } });
  document.addEventListener('click', e => { if (!mg.hidden && !e.target.closest('#mega,#gbar')) closeMega() }) }

// ---------- tarjetas: tocar un color cambia la foto ----------
function pickColor(dot) {
  const card = dot.closest('.card'); const img = card?.querySelector('.trk img.m'); if (!img) return;
  img.src = dot.dataset.gc; card.classList.add('picked'); card.querySelector('.trk')?.scrollTo({ left: 0, behavior: 'smooth' });
  card.querySelectorAll('.dot.pick').forEach(d => d.classList.toggle('on', d === dot));
}
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.gc) { e.preventDefault(); pickColor(e.target) } else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.card[data-g]')) { e.preventDefault(); openG(e.target.dataset.g) } });
// ---------- buscador con sugerencias ----------
let sgI = -1;
function hideSugg() { const b = $('#sugg'); if (b) { b.hidden = true; sgI = -1 } }
function showSugg() {
  const box = $('#sugg'), q = norm(st.q.trim()); if (!box) return;
  if (q.length < 2) return hideSugg();
  const words = q.split(/\s+/);
  const hit = p => words.every(w => p._s.includes(w));
  const sc = p => { const n = norm(p.nombre), c = norm(codeL(p)); return (c.startsWith(q) ? 6 : 0) + (n.startsWith(q) ? 5 : 0) + (words.every(w => n.includes(w) || c.includes(w)) ? 4 : 0) + (norm(p.marca).includes(q) ? 1 : 0) };
  const L = V.filter(hit).sort((a, b) => sc(b) - sc(a));
  const gs = []; const seen = new Set();
  for (const p of L) { const g = GV.find(x => x.items.includes(p)); if (g && !seen.has(g.id)) { seen.add(g.id); gs.push(g) } if (gs.length >= 6) break }
  { const hitS = new Set(L.slice(0, 40)); for (const g of CJV) { if (gs.length >= 8) break; if (!seen.has(g.id) && g.items.some(p => hitS.has(p))) { seen.add(g.id); gs.push(g) } } }
  const bs = [...new Set(V.map(p => p.marca))].filter(b => norm(b).includes(q)).slice(0, 3);
  const ts = [...new Set(V.flatMap(p => p._cats))].filter(c => norm(c).includes(q) || norm(plu(c)).includes(q)).slice(0, 3);
  if (!gs.length && !bs.length && !ts.length) { box.innerHTML = `<p class="snone">Sin resultados para «${esc(st.q.trim())}»</p>`; box.hidden = false; return }
  box.innerHTML = (ts.length || bs.length ? `<div class="schips">${ts.map(c => `<button class="sopt" data-stipo="${esc(c)}">${esc(plu(c))}</button>`).join('')}${bs.map(b => `<button class="sopt" data-sbrand="${esc(b)}">${esc(b)}</button>`).join('')}</div>` : '')
    + gs.map(g => `<button class="sopt srow" data-g="${esc(g.id)}">${g.img ? `<img src="${esc(imgUrl(g.img.t))}" alt="" loading="lazy">` : '<span class="sph"></span>'}<span><b>${g.set ? '<em class="scj">Conjunto</em> ' : ''}${esc(g.title)}</b><small>${esc([g.items.map(codeL).filter(Boolean).join(' · '), g.marca].filter(Boolean).join(' · '))}</small></span></button>`).join('')
    + `<button class="sopt sall" data-sall>Ver todos los resultados →</button>`;
  box.hidden = false; sgI = -1;
}
{ const q = $('#q'); const box = document.createElement('div'); box.id = 'sugg'; box.className = 'sugg'; box.hidden = true; box.setAttribute('role', 'listbox'); q.closest('.search').append(box);
  q.addEventListener('input', showSugg); q.addEventListener('focus', showSugg);
  q.addEventListener('keydown', e => {
    const opts = [...box.querySelectorAll('.sopt')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (box.hidden || !opts.length) return; e.preventDefault(); sgI = (sgI + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; opts.forEach((o, i) => o.classList.toggle('act', i === sgI)); opts[sgI].scrollIntoView({ block: 'nearest' }) }
    else if (e.key === 'Enter') { e.preventDefault(); if (sgI >= 0 && opts[sgI]) opts[sgI].click(); else { hideSugg(); q.blur(); $('#modelos').scrollIntoView({ behavior: 'smooth' }) } }
    else if (e.key === 'Escape') hideSugg();
  });
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const D = b.dataset; if (D.g) { hideSugg(); return } e.preventDefault(); e.stopPropagation(); hideSugg();
    if (D.stipo || D.sbrand) { st.q = ''; q.value = ''; F = newF(); (D.stipo ? F.tipo : F.marca).add(D.stipo || D.sbrand); render() }
    $('#modelos').scrollIntoView({ behavior: 'smooth' }) });
}
// ---------- guía de tallas ----------
const GUIAS = {
  sup: ['Brasieres y tops', 'Mide el contorno justo debajo del busto (bajo busto) y la parte más llena del busto. La copa sale de la diferencia entre ambas.', ['Talla', 'Bajo busto (cm)'], [['32', '68 – 72'], ['34', '73 – 77'], ['36', '78 – 82'], ['38', '83 – 87'], ['40', '88 – 92'], ['42', '93 – 97']], ['Copa', 'Diferencia (cm)'], [['A', '12 – 13'], ['B', '14 – 15'], ['C', '16 – 17'], ['D', '18 – 19']]],
  inf: ['Calzones, fajas y bodies', 'Mide la cintura en su parte más angosta y la cadera en la parte más ancha.', ['Talla', 'Cintura (cm)', 'Cadera (cm)'], [['XS', '58 – 61', '84 – 88'], ['S', '62 – 66', '89 – 93'], ['M', '67 – 71', '94 – 98'], ['L', '72 – 76', '99 – 103'], ['XL', '77 – 81', '104 – 108'], ['XXL', '82 – 86', '109 – 113']]],
  var: ['Varón', 'Mide la cintura a la altura donde usas la prenda.', ['Talla', 'Cintura (cm)'], [['S', '70 – 76'], ['M', '77 – 83'], ['L', '84 – 90'], ['XL', '91 – 97'], ['XXL', '98 – 104']]],
  kid: ['Niñas y niños', 'La talla suele coincidir con la edad. Si está entre dos tallas, elige la mayor.', ['Talla', 'Edad aprox.', 'Estatura (cm)'], [['4', '3 – 4 años', '98 – 104'], ['6', '5 – 6 años', '110 – 116'], ['8', '7 – 8 años', '122 – 128'], ['10', '9 – 10 años', '134 – 140'], ['12', '11 – 12 años', '146 – 152'], ['14', '13 – 14 años', '158 – 164'], ['16', '15 – 16 años', '164 – 170']]]
};
const guiaKey = p => p._gen === 'Niña' || p._gen === 'Niño' ? 'kid' : p._gen === 'Varón' ? 'var' : famOf(p._cat) === 'Brasieres' ? 'sup' : 'inf';
function openGuia(code) {
  const p = ALL.find(x => x._id === code); if (!p) return;
  const k = guiaKey(p), [t, how, h1, r1, h2, r2] = GUIAS[k];
  const bimg = Object.values(BR).find(b => b.nombre === p.marca)?.guia;
  const tbl = (h, r) => `<table class="gt"><thead><tr>${h.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${r.map(x => `<tr${sizes(p).includes(x[0]) ? ' class="mine"' : ''}>${x.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  let d = $('#guia'); if (!d) { d = document.createElement('dialog'); d.id = 'guia'; d.className = 'gdlg'; document.body.append(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-gclose]')) d.close() }) }
  d.innerHTML = `<div class="gin"><div class="ghd"><h3>Guía de tallas</h3><button class="fx" data-gclose aria-label="Cerrar">✕</button></div>
    ${bimg ? `<p class="note">Tabla de <b>${esc(p.marca)}</b>:</p><img class="gimg" src="${esc(imgUrl(bimg))}" alt="Guía de tallas de ${esc(p.marca)}">` : ''}
    <h4>${esc(t)}</h4><p class="note">${esc(how)}</p>${tbl(h1, r1)}${h2 ? tbl(h2, r2) : ''}
    <p class="note small">Medidas referenciales${bimg ? '' : '; cada marca puede variar un poco'}. Resaltamos las tallas que tiene este modelo.</p></div>`;
  d.showModal();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-guia]'); if (b) openGuia(b.dataset.guia) });

// ======================= Tablet y táctil =======================
const LS = { get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch (e) { } } };
const tip = (html, ms = 0) => { const t = $('#tip'); t.innerHTML = '<span>' + html + '</span><button data-tipx>Entendido</button>'; t.hidden = false; clearTimeout(tip.tm); if (ms) tip.tm = setTimeout(() => t.hidden = true, ms) };
document.addEventListener('click', e => { if (e.target.closest('[data-tipx]')) $('#tip').hidden = true });

// --- altura del encabezado y del área visible (teclado abierto) ---
{ const hd = document.querySelector('header'); const setH = () => document.documentElement.style.setProperty('--hh', hd.getBoundingClientRect().height + 'px');
  new ResizeObserver(setH).observe(hd); setH();
  const vv = window.visualViewport; const setV = () => document.documentElement.style.setProperty('--vvh', (vv ? vv.height : innerHeight) + 'px');
  (vv || window).addEventListener('resize', setV); setV(); }

// --- puntitos del carrusel de cada tarjeta ---
document.addEventListener('scroll', e => { const t = e.target; if (!t.classList?.contains('trk')) return; const i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); t.parentNode.querySelectorAll('.pdots i').forEach((d, k) => d.classList.toggle('on', k === i)) }, { capture: true, passive: true });

// --- moverse entre modelos dentro de la ficha ---
function navP(d) { const i = navL.indexOf(cur?.id), id = navL[i + d]; if (i < 0 || !id) return; const dlg = $('#dlg'); dlg.classList.add('swap'); openG(id, true); requestAnimationFrame(() => dlg.classList.remove('swap')) }
document.addEventListener('click', e => {
  const pn = e.target.closest('[data-pn]'); if (pn) { navP(+pn.dataset.pn); return }
  const z = e.target.closest('#dlg [data-zoom]'); if (z && !swiped) openZoom(gImgs(cur), typeof view === 'number' ? view : 0);
});
addEventListener('keydown', e => {
  if (!$('#dlg').open || $('#zoomv').open || $('#guia')?.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); navP(1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); navP(-1) }
});

// --- gestos en la ficha: deslizar la foto, deslizar la info para cambiar de modelo, bajar para cerrar ---
let swiped = false;
{ const d = $('#dlg'); let sx = 0, sy = 0, st0 = 0, area = '', pull = false, one = false;
  d.addEventListener('touchstart', e => {
    swiped = false; one = e.touches.length === 1; if (!one) return;
    const t = e.touches[0]; sx = t.clientX; sy = t.clientY; pull = false;
    area = e.target.closest('.rel,.thumbs,.opts,.qty,.tagl') ? '' : e.target.closest('.main') ? 'photo' : e.target.closest('.info') ? 'info' : '';
    const inf = e.target.closest('.info'); st0 = Math.max(d.scrollTop, inf && getComputedStyle(inf).overflowY === 'auto' ? inf.scrollTop : 0);
  }, { passive: true });
  d.addEventListener('touchmove', e => {
    if (!one || e.touches.length !== 1) return; const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (st0 <= 0 && dy > 12 && Math.abs(dy) > Math.abs(dx) * 1.6 && (area === 'photo' || d.scrollTop <= 0)) { pull = true; d.style.transition = 'none'; d.style.transform = `translateY(${Math.min(dy * .55, 240)}px)`; d.style.opacity = String(1 - Math.min(dy / 900, .35)) }
  }, { passive: true });
  d.addEventListener('touchend', e => {
    if (!one) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    d.style.transition = 'transform .22s,opacity .22s'; d.style.transform = ''; d.style.opacity = '';
    if (pull) { if (dy > 130) { swiped = true; d.close() } return }
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      swiped = true;
      if (area === 'photo') { const n = gImgs(cur).length; if (n > 1 && typeof view === 'number') { view = (view + (dx < 0 ? 1 : -1) + n) % n; drawP() } }
      else if (area === 'info') navP(dx < 0 ? 1 : -1);
    }
    setTimeout(() => swiped = false, 50);
  }, { passive: true });
}

// --- foto ampliada: pellizcar, tocar dos veces, arrastrar y deslizar ---
const Z = { list: [], i: 0, s: 1, x: 0, y: 0 };
function openZoom(list, i) { if (!list.length) return; Z.list = list; Z.i = Math.max(0, Math.min(i, list.length - 1)); zShow(); const d = $('#zoomv'); if (!d.open) d.showModal() }
function zShow() { const im = Z.list[Z.i]; Z.s = 1; Z.x = 0; Z.y = 0; const el = $('#zimg'); el.style.transform = ''; el.src = imgUrl(im.f || im.t); $('#zcnt').textContent = Z.list.length > 1 ? `${Z.i + 1} / ${Z.list.length}` : ''; $('#zoomv').querySelectorAll('[data-zn]').forEach(b => b.disabled = Z.list.length < 2) }
function zApply() { const el = $('#zimg'); if (Z.s <= 1.01) { Z.s = 1; Z.x = 0; Z.y = 0 } el.style.transformOrigin = '50% 50%'; el.style.transform = `translate(${Z.x}px,${Z.y}px) scale(${Z.s})` }
function zGo(d) { Z.i = (Z.i + d + Z.list.length) % Z.list.length; zShow() }
{ const stg = $('#zst'), pts = new Map(); let st = null, lastTap = 0, moved = 0;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) };
  const mid = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  stg.addEventListener('pointerdown', e => { stg.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); stg.classList.add('drag'); moved = 0;
    st = pts.size === 2 ? { d: dist(), m: mid(), s: Z.s, x: Z.x, y: Z.y } : { px: e.clientX, py: e.clientY, x: Z.x, y: Z.y, s: Z.s } });
  stg.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && st.d) { const m = mid(); Z.s = Math.max(1, Math.min(5, st.s * dist() / st.d)); Z.x = st.x + (m.x - st.m.x); Z.y = st.y + (m.y - st.m.y); moved = 99; zApply() }
    else if (pts.size === 1 && st.px !== undefined) { const dx = e.clientX - st.px, dy = e.clientY - st.py; moved = Math.max(moved, Math.hypot(dx, dy)); if (Z.s > 1) { Z.x = st.x + dx; Z.y = st.y + dy; zApply() } else { $('#zimg').style.transform = `translateX(${dx}px)` } } });
  const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); stg.classList.remove('drag');
    if (pts.size === 0 && st && st.px !== undefined) { const dx = e.clientX - st.px;
      if (Z.s === 1 && Math.abs(dx) > 60 && Z.list.length > 1) { zGo(dx < 0 ? 1 : -1); return }
      if (moved < 10) { const now = Date.now(); if (now - lastTap < 320) { if (Z.s > 1) { Z.s = 1 } else { const r = stg.getBoundingClientRect(); Z.s = 2.5; Z.x = (r.width / 2 - (e.clientX - r.left)) * 1.5; Z.y = (r.height / 2 - (e.clientY - r.top)) * 1.5 } lastTap = 0 } else lastTap = now }
      zApply() }
    if (pts.size === 1) { const [p] = [...pts.values()]; st = { px: p.x, py: p.y, x: Z.x, y: Z.y, s: Z.s } } };
  stg.addEventListener('pointerup', up); stg.addEventListener('pointercancel', up);
  stg.addEventListener('wheel', e => { e.preventDefault(); Z.s = Math.max(1, Math.min(5, Z.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); zApply() }, { passive: false });
  $('#zoomv').addEventListener('click', e => { if (e.target.closest('[data-zclose]')) $('#zoomv').close(); const n = e.target.closest('[data-zn]'); if (n) zGo(+n.dataset.zn) });
  addEventListener('keydown', e => { if (!$('#zoomv').open) return; if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); zGo(1) } if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); zGo(-1) } }, true);
}

// --- filtros: ocultar/mostrar la barra lateral en pantallas anchas; deslizar para cerrar el panel ---
// tablet táctil (vertical u horizontal < 1200px): filtros ocultos por defecto para dar espacio a las fotos; si el usuario eligió, se respeta
if (/[?&]diag\b/.test(location.search)) { const d = document.createElement('div'); d.id = 'vdiag'; const up = () => { d.textContent = `Pantalla ${innerWidth}×${innerHeight} · ${devicePixelRatio}x · ${matchMedia('(pointer:coarse)').matches ? 'táctil' : 'mouse'}` }; up(); addEventListener('resize', up); d.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;background:#111;color:#fff;font:600 14px/1 Jost,sans-serif;padding:10px 12px;border-radius:10px;opacity:.9;pointer-events:none'; document.body.appendChild(d) }
const fsDef = () => { const v = LS.get('cat-fs'); return v != null ? v !== '0' : !matchMedia('(pointer:coarse) and (max-width:1199px)').matches };
function setFs(show) { document.body.classList.toggle('nofs', !show); const b = $('#ftog'); b.setAttribute('aria-pressed', String(show)); b.querySelector('span').textContent = show ? 'Ocultar filtros' : 'Mostrar filtros'; if (show) { $('#fside').classList.remove('open'); document.body.classList.remove('noscroll') } LS.set('cat-fs', show ? '1' : '0') }
setFs(fsDef());
$('#ftog').addEventListener('click', () => setFs(document.body.classList.contains('nofs')));
{ const f = $('#fside'); let sx = 0, sy = 0; f.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY }, { passive: true });
  f.addEventListener('touchend', e => { const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (f.classList.contains('open') && dx < -70 && Math.abs(dx) > Math.abs(dy) * 1.5) { f.classList.remove('open'); document.body.classList.remove('noscroll') } }, { passive: true }); }

// --- tamaño de las fotos: grandes, normal o compacta ---
function setDens(v) { document.body.classList.toggle('d-big', v === 'big'); document.body.classList.toggle('d-sm', v === 'sm'); document.querySelectorAll('[data-dens]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dens === v))); LS.set('cat-dens', v) }
setDens(LS.get('cat-dens') || '');
document.addEventListener('click', e => { const b = e.target.closest('[data-dens]'); if (b) setDens(b.dataset.dens) });

// --- selección fija al costado (pantallas anchas) ---
const canDock = () => matchMedia('(min-width:1024px)').matches;
function setDock(on) {
  const c = $('#cart'); on = on && canDock(); document.body.classList.toggle('cartdock', on); $('#cdock').setAttribute('aria-pressed', String(on)); $('#cdock span').textContent = on ? 'Fijada' : 'Fijar al costado';
  if (c.open) c.close(); if (on) { drawCart(); c.show(); document.body.classList.add('nofs'); $('#ftog').setAttribute('aria-pressed', 'false'); $('#ftog span').textContent = 'Mostrar filtros' } else setFs(fsDef()); LS.set('cat-dock', on ? '1' : '0')
}
$('#cdock').addEventListener('click', () => setDock(!document.body.classList.contains('cartdock')));
$('#cart').addEventListener('close', () => { if (document.body.classList.contains('cartdock') && !$('#cart').open) { document.body.classList.remove('cartdock'); setFs(fsDef()); $('#cdock').setAttribute('aria-pressed', 'false'); $('#cdock span').textContent = 'Fijar al costado'; LS.set('cat-dock', '0') } });
$('#openCart').addEventListener('click', e => { if (document.body.classList.contains('cartdock')) { e.stopImmediatePropagation(); $('#cart').querySelector('#items').scrollTop = 1e6 } }, true);
matchMedia('(min-width:1024px)').addEventListener('change', m => { if (!m.matches && document.body.classList.contains('cartdock')) { $('#cart').close() } });
if (LS.get('cat-dock') === '1' && cart.length && canDock()) setDock(true);
// aviso al agregar cuando la selección no está a la vista
{ const n0 = () => cart.reduce((a, i) => a + i.n, 0); let last = n0();
  new MutationObserver(() => { const n = n0(); if (n > last) { if (document.body.classList.contains('cartdock')) { const it = $('#items .it:last-child'); it?.classList.add('flash'); it?.scrollIntoView({ block: 'nearest' }) } else { const b = $('#openCart'); b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 400 }) } } last = n }).observe($('#cartN'), { childList: true, characterData: true, subtree: true }); }

// --- volver arriba ---
{ const b = $('#totop'); let tk = 0; addEventListener('scroll', () => { if (tk) return; tk = requestAnimationFrame(() => { tk = 0; b.hidden = scrollY < 1400 }) }, { passive: true }); b.addEventListener('click', () => $('#modelos').scrollIntoView({ behavior: 'smooth' })) }

// --- al girar la tablet se mantiene el modelo que estabas viendo ---
{ let anc = null, w = innerWidth, tk = 0;
  const mark = () => { const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 0) + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tbh')) || 0) + 90; const c = document.elementFromPoint(innerWidth / 2, top)?.closest?.('#grid .card') || document.elementFromPoint(innerWidth * .7, top)?.closest?.('#grid .card'); anc = c ? { id: c.dataset.g, off: c.getBoundingClientRect().top } : anc };
  addEventListener('scroll', () => { if (tk) return; tk = setTimeout(() => { tk = 0; mark() }, 150) }, { passive: true });
  const fix = () => { if (innerWidth === w) return; w = innerWidth; const a = anc; if (!a || scrollY < 200) return; setTimeout(() => { const c = document.querySelector(`#grid .card[data-g="${CSS.escape(a.id)}"]`); if (c) scrollTo({ top: scrollY + c.getBoundingClientRect().top - a.off }) }, 250) };
  addEventListener('resize', fix); addEventListener('orientationchange', fix); }

// --- modo mostrador: pantalla completa, fotos grandes, vuelve al inicio tras unos minutos sin uso ---
let kIdle = 0, densBefore = null;
const kReset = () => { clearTimeout(kIdle); if (!document.body.classList.contains('kiosk')) return; kIdle = setTimeout(() => { document.querySelectorAll('dialog[open]').forEach(d => { if (d.id !== 'cart' || !document.body.classList.contains('cartdock')) d.close() }); F = newF(); st.q = ''; $('#q').value = ''; st.of = st.tp = st.cj = false; regen(); scrollTo({ top: 0 }) }, 4 * 60 * 1000) };
function setKiosk(on) {
  document.body.classList.toggle('kiosk', on); $('#kiosk').setAttribute('aria-pressed', String(on)); $('#kexit').hidden = !on;
  if (on) { densBefore = LS.get('cat-dens') || ''; if (!densBefore) setDens('big'); document.documentElement.requestFullscreen?.().catch(() => { }); $('#modelos').scrollIntoView(); kReset() }
  else { if (densBefore !== null) setDens(densBefore); densBefore = null; if (document.fullscreenElement) document.exitFullscreen?.().catch(() => { }); clearTimeout(kIdle) }
  try { sessionStorage.setItem('cat-kiosk', on ? '1' : '') } catch (e) { }
}
$('#kiosk').addEventListener('click', () => setKiosk(!document.body.classList.contains('kiosk')));
$('#kexit').addEventListener('click', () => setKiosk(false));
for (const ev of ['pointerdown', 'keydown', 'scroll']) addEventListener(ev, kReset, { passive: true });
try { if (sessionStorage.getItem('cat-kiosk')) setKiosk(true) } catch (e) { }

// --- app instalable ---
let instEv = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instEv = e; $('#install').hidden = false });
$('#install').addEventListener('click', async () => { if (!instEv) return; instEv.prompt(); await instEv.userChoice.catch(() => { }); instEv = null; $('#install').hidden = true });
addEventListener('appinstalled', () => { $('#install').hidden = true });
if ('serviceWorker' in navigator && !window.__FAKE_FB && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
{ const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  // una sola vez, después de un rato de uso, y se va sola
  const dev = /iPhone|iPod/.test(navigator.userAgent) ? 'iPhone' : 'iPad';
  if (ios && !standalone && !LS.get('cat-iostip')) setTimeout(() => { if (document.querySelector('dialog[open]')) return; LS.set('cat-iostip', '1'); tip(`¿Lo usas seguido? Instálalo en tu ${dev}: <b>Compartir</b> <span aria-hidden="true">⬆︎</span> → <b>Agregar a inicio</b>.`, 12000) }, 45000); }

// ======================= Android y Windows =======================
// Botón «atrás» de Android (y gesto de deslizar desde el borde): cierra lo que esté abierto
// —foto ampliada, ficha, filtros, selección, editor, panel— en vez de salir del catálogo.
{ const OV = [
    ['zoomv', () => $('#zoomv'), el => el.open, el => el.close()],
    ['guia', () => $('#guia'), el => el.open, el => el.close()],
    ['book', () => $('#book'), el => el.open, el => el.close()],
    ['dlg', () => $('#dlg'), el => el.open, el => el.close()],
    ['cart', () => $('#cart'), el => el.open && !document.body.classList.contains('cartdock'), el => el.close()],
    ['fside', () => $('#fside'), el => el.classList.contains('open'), el => { el.classList.remove('open'); document.body.classList.remove('noscroll') }],
    ['adrawer', () => document.querySelector('#panel #drawer'), el => !el.hidden && !document.querySelector('#panel')?.hidden, el => el.querySelector('[data-dclose]')?.click()],
    ['admin', () => document.querySelector('#panel'), el => !el.hidden, () => ADM?.close?.()]
  ];
  const stack = [], pend = new Set(); let skip = 0, fromPop = false; const was = {};
  const url = id => id === 'dlg' && cur ? '#p-' + cur.id : id === 'admin' ? '#admin' : location.href;
  const check = () => { let back = 0;
    for (const [id, get, isOpen] of OV) {
      const el = get(); const o = !!(el && isOpen(el)); if (o === !!was[id]) continue; was[id] = o;
      // la entrada en el historial se agrega justo después de pintar, para que abrir se sienta instantáneo
      if (o) { if (!fromPop) { stack.push(id); const u = url(id); pend.add(id); requestAnimationFrame(() => setTimeout(() => { if (!pend.delete(id)) return; history.pushState({ ovl: id }, '', u) }, 0)) } }
      else { const i = stack.lastIndexOf(id); if (i >= 0) { stack.splice(i, 1); if (pend.delete(id)) continue; if (!fromPop) back++ } }
    }
    if (back) { skip++; history.go(-back) }
  };
  new MutationObserver(() => queueMicrotask(check)).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open', 'hidden', 'class'] });
  addEventListener('popstate', () => {
    if (skip) { skip--; noRoute = true; setTimeout(() => noRoute = false, 0); return }
    const id = stack.pop(); if (!id) return;
    const o = OV.find(x => x[0] === id), el = o?.[1](); if (!el || !o[2](el)) return;
    fromPop = true; try { o[3](el) } finally { queueMicrotask(() => { check(); fromPop = false }) }
  });
}
// Modo mostrador: la pantalla no se apaga sola (Android y Windows)
{ let lock = null; const want = () => document.body.classList.contains('kiosk') && document.visibilityState === 'visible';
  const sync = async () => { try { if (want() && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null) } else if (!want() && lock) { await lock.release(); lock = null } } catch (e) { lock = null } };
  document.addEventListener('visibilitychange', sync); new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] }); }
// Windows: «/» o Ctrl+K para buscar
addEventListener('keydown', e => {
  const pn = document.querySelector('#panel'); if (document.querySelector('dialog[open]:not(#cart)') || (pn && !pn.hidden)) return;
  if ((e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); const q = $('#q'); q.focus(); q.select() }
});

// ======================= Fotos más rápidas =======================
// Las fotos extra de cada tarjeta se descargan solo cuando se van a ver (al tocar, deslizar o pasar el mouse)
const loadExtras = card => { if (!card || card._ex) return; card._ex = 1; card.querySelectorAll('img[data-src]').forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src') }) };
document.addEventListener('pointerdown', e => loadExtras(e.target.closest?.('.card')), { capture: true, passive: true });
document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') loadExtras(e.target.closest?.('.card')) }, { passive: true });
document.addEventListener('scroll', e => { if (e.target.classList?.contains('trk')) loadExtras(e.target.closest('.card')) }, { capture: true, passive: true });
// Al tocar una tarjeta se adelanta la descarga de la foto grande
document.addEventListener('pointerdown', e => { const c = e.target.closest?.('.card'); if (!c || c._pf) return; c._pf = 1; const g = [...G, ...CJ].find(x => x.id === c.dataset.g); const im = g && mainImg(g); if (im?.f && im.f !== im.t) { const i = new Image(); i.src = imgUrl(im.f) } }, { capture: true, passive: true });
// Ficha: se ve la miniatura al instante y se cambia por la foto grande cuando termina de bajar
new MutationObserver(() => { const im = document.querySelector('#pd .main img[data-full]'); if (!im) return; const full = im.dataset.full; im.removeAttribute('data-full'); const pre = new Image(); pre.onload = () => { if (im.isConnected) im.src = full }; pre.src = full }).observe($('#pd'), { childList: true, subtree: true });

// ======================= Franja de temporada fija =======================
{ const tb = $('#tband'), root = document.documentElement;
  const setTb = () => root.style.setProperty('--tbh', !tb.hidden && tb.classList.contains('fija') && getComputedStyle(tb).position === 'sticky' ? tb.getBoundingClientRect().height + 'px' : '0px');
  new ResizeObserver(setTb).observe(tb); new MutationObserver(setTb).observe(tb, { attributes: true, attributeFilter: ['hidden', 'class'] }); setTb();
  let tk = 0; addEventListener('scroll', () => { if (tk) return; tk = requestAnimationFrame(() => { tk = 0; if (tb.hidden || !tb.classList.contains('fija')) return; const hh = parseFloat(getComputedStyle(root).getPropertyValue('--hh')) || 0; tb.classList.toggle('stuck', tb.getBoundingClientRect().top <= hh + 1 && scrollY > 10) }) }, { passive: true });
}

// ======================= Celular: el encabezado se esconde al bajar y vuelve al subir =======================
{ const mq = matchMedia('(max-width:760px)'); let lastY = scrollY, acc = 0, rk = 0;
  addEventListener('scroll', () => { if (rk) return; rk = requestAnimationFrame(() => { rk = 0;
    const y = scrollY, dy = y - lastY; lastY = y;
    if (!mq.matches || document.querySelector('dialog[open]') || document.activeElement?.id === 'q') { document.body.classList.remove('hdhide'); return }
    const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 120;
    acc = (dy > 0) === (acc > 0) ? acc + dy : dy;
    if (y < hh + 60 || acc < -24) document.body.classList.remove('hdhide'); else if (acc > 24) document.body.classList.add('hdhide');
  }) }, { passive: true });
  mq.addEventListener?.('change', () => document.body.classList.remove('hdhide'));
}

// ======================= Cuenta regresiva de temporada =======================
// Fecha de la celebración: la que se ponga en el panel; si no hay y es Año Nuevo, el próximo 1 de enero.
function tDate(t) {
  if (t.cuenta === false) return null;
  if (t.fecha && /^\d{4}-\d{2}-\d{2}$/.test(t.fecha)) { const [y, m, d] = t.fecha.split('-').map(Number); return new Date(y, m - 1, d) }
  if (/a[ñn]o\s*nuevo/i.test(t.nombre || '')) { const n = new Date(); if (n.getMonth() === 0 && n.getDate() === 1) return new Date(n.getFullYear(), 0, 1); if (n.getMonth() === 11) return new Date(n.getFullYear() + 1, 0, 1) }
  return null;
}
function tCount() {
  const el = document.querySelector('#tband .tcount'); if (!el) return;
  const T = +el.dataset.t, nom = el.dataset.n, now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), days = Math.round((T - today) / 864e5), ms = T - now;
  let txt = '', hot = false;
  if (days >= 2) txt = `Faltan <b>${days}</b> días para ${nom}`;
  else if (days === 1) { const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4); txt = h < 12 ? `¡Faltan <b>${h} h ${String(m).padStart(2, '0')} min</b>!` : `¡Mañana es ${nom}!`; hot = true }
  else if (days === 0) { txt = `¡Feliz ${nom}!`; hot = true }
  el.hidden = !txt; el.innerHTML = txt; el.classList.toggle('hot', hot);
}
setInterval(tCount, 30 * 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tCount() });

// ======================= Vistos recientemente y estado sin internet =======================
{ const KEY = 'cat-recent', get = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch (e) { return [] } };
  const box = document.createElement('div'); box.id = 'recent'; box.className = 'recent'; box.hidden = true; $('#grid').before(box);
  const draw = () => {
    const idle = !st.q.trim() && !nF() && !st.of && !st.tp && !st.cj, find = id => G.find(g => g.id === id) || CJ.find(g => g.id === id);
    const gs = idle ? get().map(find).filter(g => g && g.img).slice(0, 10) : [], fs = idle ? favs().map(find).filter(Boolean).slice(0, 20) : [];
    const row = l => `<div class="rrow">${l.map(g => `<button data-g="${esc(g.id)}" title="${esc(g.title)}">${g.img ? `<img loading="lazy" decoding="async" src="${esc(imgUrl(g.img.t))}" alt="">` : '<span class="ph0 rph"></span>'}<span>${esc(g.set ? g.items.map(codeL).join(' · ') : codeL(g.items[0]) || g.title)}</span></button>`).join('')}</div>`;
    box.hidden = gs.length < 2 && !fs.length; if (box.hidden) return;
    box.innerHTML = (fs.length ? `<div class="rhd"><b>♡ Favoritos (${fs.length})</b></div>${row(fs)}` : '') + (gs.length >= 2 ? `<div class="rhd"${fs.length ? ' style="margin-top:14px"' : ''}><b>Vistos recientemente</b><button class="lnkb" data-rclear>Borrar</button></div>${row(gs)}` : '');
  };
  new MutationObserver(draw).observe($('#grid'), { childList: true });
  new MutationObserver(() => { const d = $('#dlg'); if (!d.open) return draw(); if (!cur) return; const ids = [cur.id, ...get().filter(x => x !== cur.id)].slice(0, 20); LS.set(KEY, JSON.stringify(ids)) }).observe($('#dlg'), { attributes: true, attributeFilter: ['open'] });
  box.addEventListener('click', e => { if (e.target.closest('[data-rclear]')) { LS.set(KEY, '[]'); draw() } });
  document.addEventListener('favs', draw);
}
{ const el = document.createElement('div'); el.className = 'offl'; el.setAttribute('role', 'status'); el.hidden = navigator.onLine !== false; el.textContent = 'Sin internet: estás viendo lo último guardado. Los cambios del panel se guardarán al volver la conexión.'; document.body.append(el);
  addEventListener('online', () => el.hidden = true); addEventListener('offline', () => el.hidden = false); }

// ---------- ficha: flechas de foto, pestañas y favoritos ----------
document.addEventListener('click', e => {
  const t = e.target.closest('[data-vw],[data-ptab],[data-fav],[data-zoomb]'); if (!t || !cur) return;
  if (t.dataset.vw) { const n = gImgs(cur).length; if (n > 1) { view = ((typeof view === 'number' ? view : 0) + +t.dataset.vw + n) % n; drawP() } }
  else if (t.dataset.ptab) { ptab = t.dataset.ptab; const pd = $('#pd'); pd.querySelectorAll('[data-ptab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.ptab === ptab))); pd.querySelectorAll('[data-pp]').forEach(p => p.hidden = p.dataset.pp !== ptab) }
  else if (t.dataset.fav) { const id = t.dataset.fav, l = favs(), on = !l.includes(id); LS.set(FAVK, JSON.stringify(on ? [id, ...l].slice(0, 60) : l.filter(x => x !== id))); $('#pd').querySelectorAll('[data-fav]').forEach(b => { b.setAttribute('aria-pressed', String(on)); if (b.classList.contains('wide')) b.lastChild.textContent = on ? 'En favoritos' : 'Guardar conjunto en favoritos' }); document.dispatchEvent(new Event('favs')) }
  else if (t.hasAttribute('data-zoomb')) openZoom(gImgs(cur), typeof view === 'number' ? view : 0);
});

// Al ver una foto vinculada a un color, ese color queda elegido (si la prenda lo tiene y está disponible)
document.addEventListener('click', e => {
  const t = e.target.closest('[data-view],[data-vw]'); if (!t || !cur || !$('#dlg').open || view === 'page') return;
  const im = gImgs(cur)[view]; if (!im?.c) return;
  let ch = false; for (const p of cur.items) { const c = (p.colores || []).find(c => norm(c.n) === norm(im.c)); if (c && !outC(p, c.n) && sel[p._id] && sel[p._id].c !== c.n) { sel[p._id].c = c.n; if (sel[p._id].s && outS(p, sel[p._id].s, c.n)) sel[p._id].s = ''; ch = true } }
  if (ch) drawP();
});

// Copiar el SKU (para buscarlo en Bsale)
document.addEventListener('click', async e => { const b = e.target.closest('[data-copysku]'); if (!b) return; try { await navigator.clipboard.writeText(b.dataset.copysku); b.textContent = '✓ Copiado'; setTimeout(() => { if (b.isConnected) b.textContent = 'Copiar' }, 1500) } catch (err) { b.textContent = b.dataset.copysku } });

// ======================= acceso del equipo (ver cantidades) =======================
{ const f = document.querySelector('footer .wrap'); if (f && !$('#teamIn')) { const b = document.createElement('button'); b.id = 'teamIn'; b.className = 'teamin'; b.hidden = !!window.__FAKE_FB; b.textContent = 'Acceso del equipo'; b.addEventListener('click', () => login()); f.append(b) }
  if (f && !$('#teamOut')) { const o = document.createElement('button'); o.id = 'teamOut'; o.className = 'teamin'; o.hidden = true; o.addEventListener('click', async () => { if (o.dataset.arm !== '1') { o.dataset.arm = '1'; o.textContent = 'Toca otra vez para cerrar sesión'; setTimeout(() => { if (o.dataset.arm === '1') { o.dataset.arm = ''; o.textContent = user ? `Cerrar sesión · ${user.email}` : '' } }, 4000); return } try { await fb.au.signOut(fb.auth) } catch (e) { } }); f.append(o) }
  const h = document.querySelector('header .wrap'); if (h && !$('#teamb')) { const b = document.createElement('button'); b.id = 'teamb'; b.className = 'teamb'; b.hidden = true; b.title = 'Ves las cantidades de stock. Toca para cerrar sesión.'; b.innerHTML = '<span aria-hidden="true">🔒</span> Equipo'; b.addEventListener('click', async () => { if (!confirmTeamOut()) return; try { await fb.au.signOut(fb.auth) } catch (e) { } }); h.insertBefore(b, $('#openCart')) }
  if (location.hash === '#equipo' && !user) setTimeout(() => login(), 400);
}
function confirmTeamOut() { const b = $('#teamb'); if (b.dataset.arm === '1') return true; b.dataset.arm = '1'; const t = b.innerHTML; b.textContent = '¿Cerrar sesión?'; setTimeout(() => { b.dataset.arm = ''; b.innerHTML = t }, 3500); return false }

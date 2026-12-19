// Catálogo multimarca 2026 — lógica de la página
// Datos: Firebase Firestore (colección "marcas", un documento por marca)
// Fotos: Cloudinary (subida directa desde el navegador, ya optimizadas)
const C = window.CATALOGO_CONFIG || {};
const FB_VER = '10.12.2';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const docId = (m, c) => slug(m) + '--' + slug(c);
const imgUrl = v => !v ? '' : /^https:\/\//.test(v) || /^blob:/.test(v) || /^(fotos|paginas)\//.test(v) ? v : '';
const filled = o => o && Object.values(o).every(v => v && !/PEGA_AQUI/.test(v));
const CONFIG_OK = filled(C.firebase);
const CLD_OK = C.cloudinary && filled({ a: C.cloudinary.cloudName, b: C.cloudinary.uploadPreset });
const ADMINS = (C.admins || []).map(e => String(e).trim().toLowerCase());

const FAM = [['Blanco', /^blanco|perla|marfil|crudo/i, '#f7f5f2'], ['Negro', /^negro/i, '#111'], ['Arena y nude', /arena|beige|nude|piel|melón|camel|champ/i, '#ecd2b4'], ['Vino', /^vino|conche|guinda|burdeo/i, '#6d1f2e'], ['Rosa', /rosa|rosado|azalea|fucsia/i, '#ecb3c8'], ['Rojo y coral', /rojo|coral|naranja/i, '#d83a3a'], ['Azul y celeste', /azul|celeste|turquesa|marino/i, '#3d5d9a'], ['Verde', /verde|v\. ?pino|esmeralda|aqua|pera|menta/i, '#2f6b5c'], ['Marrón', /mocca|cocoa|marr|chocolate|café/i, '#7b5444'], ['Gris y melange', /plomo|melange|gris/i, '#a9a8a6'], ['Lila', /lila|morado|lavanda|violeta/i, '#9b7fc4']];
const NAMED = { blanco: '#f4f2ef', negro: '#111111', arena: '#f1dcc0', beige: '#dcb99d', nude: '#e7c3a8', piel: '#e9c4a6', 'vino oscuro': '#5c1d2a', vino: '#6d1f2e', rojo: '#d32f2f', 'palo rosa': '#e6b3c3', rosado: '#f2b8cf', rosa: '#f0a6c0', 'azul marino': '#1f2f55', azul: '#2f56a6', celeste: '#9ccbe8', verde: '#2f7a5c', 'v. pino': '#1f4d45', 'verde pino': '#1f4d45', mocca: '#8a6a58', cocoa: '#6b4a3a', plomo: '#8d8d8d', gris: '#9a9a9a', melange: '#bdbcb8', perla: '#f2ece2', lila: '#b89ad8', morado: '#6b3d9a', coral: '#f07a63', 'pasión coral': '#ef6f5e', turquesa: '#33b5b0', fucsia: '#d6247a', naranja: '#f08a2b', amarillo: '#f3cf3f', dorado: '#c9a14a', melón: '#f6b48a' };
const colHex = n => { const k = norm(n).trim(); for (const [a, b] of Object.entries(NAMED)) if (norm(a) === k) return b; for (const [a, b] of Object.entries(NAMED)) if (k.startsWith(norm(a))) return b; return '#c9bfc2' };
const SZO = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const sizes = p => String(p.tallas || '').split(/[-–,;/ ]+/).map(s => s.trim().toUpperCase()).filter(Boolean);
const fams = p => FAM.filter(f => (p.colores || []).some(c => f[1].test(c.n))).map(f => f[0]);
// Categoría (tipo de prenda) automática según el nombre: gana la palabra que aparece primero
const CAT_KW = [['semi hilo', 'Semi hilo'], ['strapless', 'Strapless'], ['bralette', 'Bralette'], ['bustier', 'Bustier'], ['brasier', 'Brasier'], ['sosten', 'Brasier'], ['sujetador', 'Brasier'], ['bra ', 'Brasier'], ['body', 'Body'], ['faja', 'Faja'], ['cinturilla', 'Faja'], ['short', 'Short'], ['levantacola', 'Short'], ['hilo', 'Hilo'], ['tanga', 'Tanga'], ['cachetero', 'Cachetero'], ['culotte', 'Culotte'], ['trusita', 'Trusa'], ['trusa', 'Trusa'], ['bikini', 'Bikini'], ['boxer', 'Boxer'], ['slip', 'Slip'], ['calzon', 'Calzón'], ['calzoncillo', 'Calzoncillo'], ['brief', 'Slip'], ['camiseta', 'Camiseta'], ['bividi', 'Camiseta'], ['media', 'Medias'], ['calcetin', 'Medias'], ['legging', 'Legging'], ['enterizo', 'Enterizo'], ['vestido de bano', 'Ropa de baño'], ['banador', 'Ropa de baño'], ['ropa de bano', 'Ropa de baño'], ['panty', 'Panty'], ['top', 'Top'], ['camisola', 'Camisola'], ['pijama', 'Pijama'], ['bata', 'Bata']];
const CATS_BASE = [...new Set(CAT_KW.map(k => k[1]))];
function kwCat(t) { const n = ' ' + norm(t) + ' '; let best = null, bi = 1e9; for (const [k, c] of CAT_KW) { const i = n.search(new RegExp('[^a-z]' + k.trim() + '[^a-z]')); if (i >= 0 && (i < bi || (i === bi && k.length > best[0].length))) { bi = i; best = [k, c] } } return best ? best[1] : '' }
// Si el nombre no dice el tipo, se usa la categoría que venía en la hoja (sin «Mujer», «Niña»…)
const GEN_WORDS = /\b(mujer(es)?|damas?|hombres?|varon(es)?|caballeros?|ninas?|ninos?|kids|infantil|unisex)\b/g;
function autoCat(p) { const a = kwCat(p.nombre) || kwCat(p.tipoHoja || ''); if (a) return a; const t = String(p.tipoHoja || '').split(/\s+/).filter(w => !norm(w).match(GEN_WORDS)).join(' ').trim().toLowerCase(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Otros' }
const TAG_RX = [['Encaje', /encaje|blonda/], ['Algodón', /algod/], ['Sin realce', /sin realce/], ['Con realce', /(?<!sin )realce (alto|medio|extra|natural)|copa de realce|con realce/], ['Sin aro', /sin aro/], ['Con aro', /con aro/], ['Varillas', /varilla/], ['Tirantes removibles', /tirantes? (removible|regulables y removible)/], ['Control', /control|powernet|modela/], ['Levanta glúteos', /levanta|realza el derrier/], ['Maternal', /maternal|amamantar/], ['Estampado', /estampad/], ['Tiro alto', /tiro alto/], ['Sin costuras', /termofusion|sin costura/], ['Silicona antideslizante', /silicon/], ['Niñas', /teens|nina/]];
function autoTags(p) { const t = norm([p.nombre, (p.desc || []).join(' '), p.linea].join(' ')); const out = TAG_RX.filter(([, r]) => r.test(t)).map(x => x[0]); if (out.includes('Con realce') && out.includes('Sin realce')) out.splice(out.indexOf('Con realce'), 1); return out }
const catOf = p => p.categoria || autoCat(p);
// Público (género): Mujer, Varón, Niña, Niño. Automático por el nombre y la categoría de la hoja; editable en el panel
const GENS = [['Mujer', 'Mujer'], ['Varón', 'Varón'], ['Niña', 'Niñas'], ['Niño', 'Niños']];
function normGen(v) { const n = norm(v).trim(); if (!n) return ''; if (/nina|girl/.test(n)) return 'Niña'; if (/nino|boy|infantil|kids/.test(n)) return 'Niño'; if (/hombre|varon|caballero|masculin|\bmen\b|\bman\b/.test(n)) return 'Varón'; if (/mujer|dama|femenin|women|woman/.test(n)) return 'Mujer'; return '' }
function autoGen(p) { const t = ' ' + norm([p.nombre, p.tipoHoja, p.linea].join(' ')) + ' '; if (/\b(ninas?|girls?|teens?)\b/.test(t)) return 'Niña'; if (/\b(ninos?|boys?)\b/.test(t)) return 'Niño'; if (/\b(hombres?|caballeros?|varon(es)?|masculino)\b/.test(t)) return 'Varón'; return 'Mujer' }
const genOf = p => p.genero || autoGen(p);
const dscC = (p, c) => (p.descColores || []).some(x => norm(x) === norm(c));
const dscS = (p, s) => (p.descTallas || []).some(x => String(x).toUpperCase() === String(s).toUpperCase());
const tagsOf = p => Array.isArray(p.etiquetas) ? p.etiquetas : autoTags(p);
const MON = C.moneda || 'S/';
const money = n => (n || n === 0) && !isNaN(+n) ? `${MON} ${(+n).toFixed(2)}` : '';
const outC = (p, c) => p.agotado || (p.agotadoColores || []).some(x => norm(x) === norm(c));
const outS = (p, s) => p.agotado || (p.agotadoTallas || []).some(x => String(x).toUpperCase() === String(s).toUpperCase());

let ALL = [], P = [], G = [], V = [], GV = [], SP = {}, PG = [], SEED = [], BR = {}, st = { gen: (() => { try { return localStorage.getItem('cat-gen') || '' } catch (e) { return '' } })(), brand: '', tipo: '', tag: '', cat: '', col: '', size: '', q: '', sort: 'cat' }, shown = 36;
let FS = null, user = null, isAdmin = false;
let cart = []; try { cart = JSON.parse(localStorage.getItem('jf-cart') || '[]') } catch (e) { }
const save = () => { try { localStorage.setItem('jf-cart', JSON.stringify(cart)) } catch (e) { } };

// ---------- datos ----------
function setProducts(list) {
  ALL = list.map(p => ({ ...p, _id: docId(p.marca, p.codigo), colores: p.colores || [], desc: p.desc || [], imgs: (p.imgs || []).filter(i => imgUrl(i.t)) }));
  for (const p of ALL) { p._cat = catOf(p); p._tags = tagsOf(p); p._gen = genOf(p) }
  const bo = Object.fromEntries(Object.values(BR).map(b => [b.nombre, b.orden ?? 999]));
  ALL.sort((a, b) => (bo[a.marca] ?? 999) - (bo[b.marca] ?? 999) || a.marca.localeCompare(b.marca, 'es') || (a.orden ?? 1e9) - (b.orden ?? 1e9) || String(a.codigo).localeCompare(String(b.codigo)));
  P = ALL.filter(p => !p.oculto);
  for (const p of P) p._s = norm([p.marca, p.codigo, p.nombre, p.linea, p._cat, p._tags.join(' '), GENS.find(g => g[0] === p._gen)?.[1] || '', p.desc.join(' '), p.colores.map(c => c.n).join(' ')].join(' '));
  const gm = new Map();
  for (const p of P) { const k = p.marca + '|' + (p.conjunto || p.codigo); if (!gm.has(k)) gm.set(k, { k, items: [], marca: p.marca, cat: p.linea || '' }); gm.get(k).items.push(p) }
  G = [...gm.values()];
  for (const g of G) { g.title = g.items.map(p => p.nombre).join(' + '); g.img = (g.items.find(p => p.imgs.length) || {}).imgs?.[0] || null; g.id = g.items[0]._id; g.price = Math.min(...g.items.map(p => +p.precio || Infinity)); g.out = g.items.every(p => p.agotado); g.disc = g.items.every(p => p.descontinuado) }
  $('#fbrands').textContent = [...new Set(P.map(p => p.marca))].join(' · ');
  $('#openBook').hidden = !(PG.length && P.some(p => p.marca === 'Jacky Form' && p.pag));
  regen(); drawCart(); if (cur) reopen(); ADM?.refresh();
}
// Filtro de público (barra superior): todo lo demás trabaja sobre V (modelos) y GV (tarjetas)
function regen() {
  const have = GENS.filter(g => P.some(p => p._gen === g[0]));
  if (st.gen && !have.some(g => g[0] === st.gen)) st.gen = '';
  $('#gbar').hidden = have.length < 2;
  $('#gbar .wrap').innerHTML = `<button data-gen="" aria-pressed="${!st.gen}">Todo</button>` + have.map(([k, l]) => `<button data-gen="${esc(k)}" aria-pressed="${st.gen === k}">${esc(l)}</button>`).join('');
  V = st.gen ? P.filter(p => p._gen === st.gen) : P;
  GV = st.gen ? G.filter(g => g.items.some(p => p._gen === st.gen)) : G;
  const brands = [...new Set(V.map(p => p.marca))];
  if (st.brand && !brands.includes(st.brand)) st.brand = '';
  $('#sB').textContent = brands.length; $('#sN').textContent = V.length; $('#sL').textContent = new Set(V.map(p => p._cat)).size;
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
function chips() {
  const inB = V.filter(p => !st.brand || p.marca === st.brand);
  const brands = [...new Set(V.map(p => p.marca))];
  $('#brands').innerHTML = `<button class="chip brand" data-brand="" aria-pressed="${!st.brand}">Todas <em>${V.length}</em></button>` + brands.map(b => `<button class="chip brand" data-brand="${esc(b)}" aria-pressed="${st.brand === b}">${esc(b)} <em>${V.filter(p => p.marca === b).length}</em></button>`).join('');
  const tipos = [...new Set(inB.map(p => p._cat))].sort((a, b) => (CATS_BASE.indexOf(a) + 1 || 99) - (CATS_BASE.indexOf(b) + 1 || 99) || a.localeCompare(b, 'es'));
  if (st.tipo && !tipos.includes(st.tipo)) st.tipo = '';
  $('#tipos').innerHTML = `<button class="chip" data-tipo="" aria-pressed="${!st.tipo}">Todos</button>` + tipos.map(c => `<button class="chip" data-tipo="${esc(c)}" aria-pressed="${st.tipo === c}">${esc(c)} <em>${inB.filter(p => p._cat === c).length}</em></button>`).join('');
  const tc = {}; inB.filter(p => !st.tipo || p._cat === st.tipo).forEach(p => p._tags.forEach(t => tc[t] = (tc[t] || 0) + 1));
  const tags = Object.entries(tc).sort((a, b) => b[1] - a[1]).slice(0, 14).map(x => x[0]);
  if (st.tag && !tags.includes(st.tag)) st.tag = '';
  $('#tagsRow').hidden = !tags.length;
  $('#tags').innerHTML = tags.map(t => `<button class="chip sm" data-tag="${esc(t)}" aria-pressed="${st.tag === t}">${esc(t)}</button>`).join('');
  const cats = [...new Set(inB.map(p => p.linea).filter(Boolean))];
  if (st.cat && !cats.includes(st.cat)) st.cat = '';
  $('#cats').innerHTML = `<button class="chip" data-cat="" aria-pressed="${!st.cat}">Todas</button>` + cats.map(c => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${st.cat === c}">${esc(c)} <em>${inB.filter(p => p.linea === c).length}</em></button>`).join('');
  const fs = FAM.filter(f => inB.some(p => fams(p).includes(f[0])));
  $('#cols').innerHTML = fs.map(f => `<button class="chip sm" data-col="${esc(f[0])}" aria-pressed="${st.col === f[0]}"><span class="dot" style="background:${f[2]}"></span>${esc(f[0])}</button>`).join('');
  const all = [...new Set(inB.flatMap(sizes))].sort((a, b) => { const ia = SZO.indexOf(a), ib = SZO.indexOf(b), na = +a, nb = +b; if (!isNaN(na) && !isNaN(nb)) return na - nb; if (!isNaN(na)) return 1; if (!isNaN(nb)) return -1; return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) });
  $('#sizes').innerHTML = all.map(s => `<button class="chip sm" data-size="${esc(s)}" aria-pressed="${st.size === s}">${esc(s)}</button>`).join('');
}
function list() {
  const q = norm(st.q.trim());
  const ok = p => (!st.gen || p._gen === st.gen) && (!st.brand || p.marca === st.brand) && (!st.tipo || p._cat === st.tipo) && (!st.tag || p._tags.includes(st.tag)) && (!st.cat || p.linea === st.cat) && (!st.col || fams(p).includes(st.col)) && (!st.size || sizes(p).includes(st.size)) && (!q || p._s.includes(q));
  let r = GV.filter(g => g.items.some(ok));
  if (st.sort === 'name') r = [...r].sort((a, b) => a.title.localeCompare(b.title, 'es'));
  if (st.sort === 'price') r = [...r].sort((a, b) => a.price - b.price);
  if (st.sort === 'code') r = [...r].sort((a, b) => String(a.items[0].codigo).localeCompare(String(b.items[0].codigo)));
  return [...r.filter(g => !g.disc), ...r.filter(g => g.disc)];
}
const uniqC = g => { const m = new Map(); g.items.forEach(p => p.colores.forEach(c => { if (!m.has(norm(c.n))) m.set(norm(c.n), c) })); return [...m.values()] };
const safeHex = h => /^#[0-9a-f]{3,8}$/i.test(h || '') ? h : '';
const imgTag = (im, alt) => im ? `<img loading="lazy" decoding="async" src="${esc(imgUrl(im.t))}" ${im.w ? `width="${+im.w}" height="${+im.h}"` : ''} alt="${esc(alt)}" onload="this.classList.add('in')">` : '';
function card(g) {
  const multi = new Set(V.map(p => p.marca)).size > 1;
  return `<button class="card" data-g="${esc(g.id)}"><div class="ph" style="${safeHex(g.img?.bg) ? `background:${g.img.bg}` : ''}">${g.img ? imgTag(g.img, g.title) : '<span class="noimg">Foto pendiente</span>'}<span class="tag">${g.items.length > 1 ? 'Conjunto · ' : ''}${esc(multi ? g.marca : g.cat)}</span>${g.out ? '<span class="tag out">Agotado</span>' : g.disc ? '<span class="tag out dsc">Descontinuado</span>' : ''}</div><div class="bd"><span class="cd">${g.items.map(p => esc(p.codigo)).join(' · ')}${multi && g.cat ? ' · ' + esc(g.cat) : ''}</span><h3>${g.items.map(p => esc(p.nombre)).join(' <span style="color:var(--gold)">+</span> ')}</h3>${g.items.some(p => p.tallas) ? `<span class="sz">Tallas ${[...new Set(g.items.map(p => p.tallas).filter(Boolean))].map(esc).join(' / ')}</span>` : ''}<div class="sw">${uniqC(g).map(c => `<span class="dot" title="${esc(c.n)}" style="background:${safeHex(c.h) || colHex(c.n)}"></span>`).join('')}</div>${isFinite(g.price) ? `<span class="price">${g.items.length > 1 ? 'desde ' : ''}${money(g.price)}</span>` : ''}</div></button>`;
}
function render(keep) {
  chips(); const r = list(), n = r.reduce((a, g) => a + g.items.length, 0);
  if (!keep) shown = 36;
  $('#count').textContent = `${n} ${n === 1 ? 'modelo' : 'modelos'}`;
  $('#reset').hidden = !(st.brand || st.tipo || st.tag || st.cat || st.col || st.size || st.q);
  $('#grid').innerHTML = r.length ? r.slice(0, shown).map(card).join('') : (V.length ? `<p class="empty">No hay modelos con esos filtros. <button class="clear" data-reset>Quitar filtros</button></p>` : `<p class="empty">Aún no hay productos.${isAdmin ? ' Usa «Administrar» para cargar tu primera hoja.' : ''}</p>`);
  $('#more').dataset.left = Math.max(0, r.length - shown);
}
new IntersectionObserver(es => { if (es[0].isIntersecting && +$('#more').dataset.left > 0) { shown += 36; render(true) } }, { rootMargin: '800px' }).observe($('#more'));

// ---------- ficha ----------
let cur = null, sel = {}, view = 0;
function openG(id) {
  const g = G.find(g => g.id === id || g.items.some(p => p._id === id)); if (!g) return; cur = g; sel = {}; view = 0;
  for (const x of g.items) sel[x._id] = { c: (x.colores.find(c => !outC(x, c.n)) || {}).n || '', s: '', n: 1 };
  drawP(); const d = $('#dlg'); if (!d.open) d.showModal(); d.scrollTop = 0;
  if (location.hash !== '#p-' + g.id) history.replaceState(null, '', '#p-' + g.id);
}
function reopen() { if (!$('#dlg').open) return; const g = G.find(g => g.id === cur.id); if (!g) { $('#dlg').close(); return } const old = sel; cur = g; sel = {}; for (const x of g.items) sel[x._id] = old[x._id] || { c: x.colores[0]?.n || '', s: '', n: 1 }; drawP() }
function drawP() {
  const g = cur, p0 = g.items[0], rel = similar(g);
  const imgs = g.items.flatMap(p => p.imgs).filter((v, i, a) => a.findIndex(x => x.f === v.f) === i);
  const pageV = view === 'page', im = imgs[view] || imgs[0];
  const mainSrc = pageV ? `paginas/${String(p0.pag).padStart(2, '0')}.jpg` : im ? imgUrl(im.f || im.t) : '';
  $('#pd').innerHTML = `<div class="media"><div class="main${pageV ? ' page' : ''}" style="${safeHex(im?.bg) && !pageV ? `background:${im.bg}` : ''}">${mainSrc ? `<img src="${esc(mainSrc)}" alt="${esc(g.title)}" decoding="async">` : '<span class="noimg" style="position:absolute;inset:0;display:grid;place-items:center;color:var(--mute)">Foto pendiente</span>'}</div>
 ${imgs.length > 1 || p0.pag && PG.length ? `<div class="thumbs">${imgs.map((x, i) => `<button data-view="${i}" aria-pressed="${view === i}" aria-label="Foto ${i + 1}"><img src="${esc(imgUrl(x.t))}" alt="" loading="lazy"></button>`).join('')}${p0.pag && PG.length ? `<button data-view="page" aria-pressed="${pageV}" aria-label="Página del catálogo" style="font-size:11px;color:var(--mute)">Página</button>` : ''}</div>` : ''}</div>
 <div class="info"><span class="cd">${esc(g.marca)}${g.cat ? ' · ' + esc(g.cat) : ''}${g.items.length > 1 ? ' · Conjunto' : ''}</span>
 <div class="tagl">${[...new Set(g.items.flatMap(p => [p._cat, ...p._tags]))].map(t => `<button class="tg" data-tipo-go="${esc(t)}">${esc(t)}</button>`).join('')}</div>
 ${g.items.map((p, i) => {
    const S = sel[p._id], sz = sizes(p); return `<section class="it2"${i ? ' style="border-top:1px solid var(--line);padding-top:18px"' : ''}><span class="cd">${esc(p.codigo)}</span><h2>${esc(p.nombre)}</h2>${p.precio ? `<p class="pprice">${money(p.precio)}${p.precioMay ? `<small>Por mayor: ${money(p.precioMay)}</small>` : ''}</p>` : ''}${p.agotado ? '<p class="outmsg">Agotado por ahora</p>' : p.descontinuado ? '<p class="outmsg dsc">Modelo descontinuado</p>' : ''}
 ${p.desc.length ? `<ul>${p.desc.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
 ${p.colores.length ? `<div><p class="lbl">Color${S.c ? ': <b>' + esc(S.c) + '</b>' : ''}</p><div class="opts">${p.colores.map(c => `<button class="opt${outC(p, c.n) ? ' off' : ''}" data-k="${esc(p._id)}" data-c="${esc(c.n)}" aria-pressed="${S.c === c.n}" ${outC(p, c.n) ? 'disabled title="Agotado"' : dscC(p, c.n) ? 'title="Color descontinuado"' : ''}><span class="dot" style="background:${safeHex(c.h) || colHex(c.n)}"></span>${esc(c.n)}${dscC(p, c.n) && !p.descontinuado ? '<small class="dsct">descont.</small>' : ''}</button>`).join('')}</div></div>` : ''}
 ${sz.length ? `<div><p class="lbl">Talla</p><div class="opts">${sz.map(s => `<button class="opt${outS(p, s) ? ' off' : ''}" data-k="${esc(p._id)}" data-s="${esc(s)}" aria-pressed="${S.s === s}" ${outS(p, s) ? 'disabled title="Agotado"' : dscS(p, s) ? 'title="Talla descontinuada"' : ''}>${esc(s)}${dscS(p, s) && !p.descontinuado ? '<small class="dsct">descont.</small>' : ''}</button>`).join('')}</div></div>` : ''}
 <div class="row"><div class="qty"><button data-k="${esc(p._id)}" data-q="-1" aria-label="Menos">−</button><span>${S.n}</span><button data-k="${esc(p._id)}" data-q="1" aria-label="Más">+</button></div><button class="btn" data-k="${esc(p._id)}" data-add ${p.agotado ? 'disabled' : ''}>Agregar ${g.items.length > 1 ? esc(String(p.nombre).split(' ')[0].toLowerCase()) : 'a mi selección'}</button></div>
 <p class="msg">${S.m ? esc(S.m) : ''}</p></section>`
  }).join('')}
 ${p0.pag && PG.length ? `<div class="row"><button class="btn ghost" data-page="${+p0.pag}">Ver en el catálogo impreso · pág. ${+p0.pag}</button></div>` : ''}
 ${rel.length ? `<div><p class="lbl">Modelos similares</p><div class="rel">${rel.map(x => `<button data-g="${esc(x.id)}">${x.img ? `<img loading="lazy" src="${esc(imgUrl(x.img.t))}" alt="">` : '<span class="ph0"></span>'}<b>${x.items.map(p => esc(p.nombre)).join(' + ')}</b>${x.marca !== g.marca ? `<em>${esc(x.marca)}</em>` : ''}${isFinite(x.price) ? `<em>${money(x.price)}</em>` : ''}</button>`).join('')}</div></div>` : ''}
 </div>`;
}
function similar(g) {
  const cats = new Set(g.items.map(p => p._cat)), tags = new Set(g.items.flatMap(p => p._tags)), cols = new Set(g.items.flatMap(fams)), szs = new Set(g.items.flatMap(sizes)), lin = g.cat;
  return GV.filter(x => x !== g && !x.out).map(x => {
    const xc = x.items.map(p => p._cat); if (!xc.some(c => cats.has(c))) return null;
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
  $('#items').innerHTML = cart.length ? cart.map((i, k) => { const p = P.find(x => x._id === i.id); const im = p?.imgs?.[0]; return `<div class="it">${im ? `<img src="${esc(imgUrl(im.t))}" alt="">` : '<span class="ph0"></span>'}<div><b>${esc(i.code)} · ${esc(i.name)}</b><small>${esc(i.marca)} · ${esc(i.c || '—')} · Talla ${esc(i.s)}${i.pr ? ' · ' + money(i.pr) : ''}</small><button class="rm" data-rm="${k}">Quitar</button></div><div class="qty"><button data-cq="${k}|-1" aria-label="Menos">−</button><span>${i.n}</span><button data-cq="${k}|1" aria-label="Más">+</button></div></div>` }).join('') : '<p class="empty" style="padding:40px 0">Aún no agregas productos. Abre un modelo, elige color y talla, y agrégalo aquí.</p>';
  const by = {}; cart.forEach(i => (by[i.marca || ''] ??= []).push(i));
  const tot = cart.reduce((a, i) => a + (i.pr ? i.pr * i.n : 0), 0), sinP = cart.some(i => !i.pr);
  const txt = cart.length ? 'Pedido\n' + Object.entries(by).map(([m, l]) => `\n${m}\n` + l.map(i => `• ${i.code} ${i.name} – ${i.c || '—'} – Talla ${i.s} – ${i.n} und.${i.pr ? ' – ' + money(i.pr * i.n) : ''}`).join('\n')).join('\n') + `\n\nTotal: ${cart.reduce((a, i) => a + i.n, 0)} prendas${tot ? ' – ' + money(tot) + (sinP ? ' (+ modelos sin precio)' : '') : ''}` : '';
  $('#ctot').textContent = tot ? `Total: ${money(tot)}${sinP ? ' + modelos sin precio' : ''}` : '';
  $('#sum').value = txt;
  const wa = String(C.whatsapp || '').replace(/\D/g, '');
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
  FS = fsm; fb.db = fsm.getFirestore(a); fb.auth = au.getAuth(a); fb.au = au;
  const tm = setTimeout(() => $('#dbnote').textContent = ' · conexión lenta, mostrando lo último disponible', 10000);
  fsm.onSnapshot(fsm.collection(fb.db, 'marcas'), snap => {
    clearTimeout(tm); $('#dbnote').textContent = '';
    BR = {}; snap.forEach(d => { const v = d.data(); if (v && v.nombre) BR[d.id] = v });
    setProducts(Object.values(BR).flatMap(b => (b.productos || []).map(p => ({ ...p, marca: b.nombre }))));
    if (!routed) { routed = true; route() }
  }, err => { clearTimeout(tm); $('#dbnote').textContent = ' · no se pudo leer la base de datos (' + (err.code || 'error') + '). Revisa las reglas de Firestore.' });
  au.onAuthStateChanged(fb.auth, u => {
    user = u; isAdmin = !!(u && u.emailVerified && ADMINS.includes(String(u.email).toLowerCase()));
    $('#login').hidden = !!u; $('#openAdmin').hidden = !isAdmin;
    $('#who').textContent = u ? `Sesión: ${u.email}` : '';
    if (u && !isAdmin) alertMsg(`La cuenta ${u.email} no está autorizada para administrar. Agrégala en config.js y en las reglas de Firestore.`);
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
  const data = { nombre, productos: productos.map(({ marca, _id, _s, ...p }) => p), updated: Date.now(), ...extra };
  if (JSON.stringify(data).length > 950000) throw new Error(`La marca «${nombre}» tiene demasiados productos para una sola ficha (máx. ~1.500). Divide la marca en dos.`);
  await FS.setDoc(FS.doc(fb.db, 'marcas', slug(nombre)), data);
}
const errMsg = e => e?.code === 'permission-denied' ? 'Tu correo no está autorizado en las reglas de Firestore.' : (e?.message || 'Error');

// ---------- Administración (se carga solo para administradores) ----------
let ADM = null, ADMp = null;
const api = {
  get P() { return P }, get ALL() { return ALL }, get BR() { return BR }, get SEED() { return SEED }, get user() { return user },
  C, CLD_OK, esc, norm, slug, docId, colHex, safeHex, imgUrl, sizes, autoCat, autoTags, catOf, tagsOf, CATS_BASE, GENS, genOf, autoGen, normGen, money, TAGS_BASE: TAG_RX.map(t => t[0]),
  saveBrand, errMsg,
  async getAjustes() { if (window.__FAKE_AJ) return window.__FAKE_AJ.get(); const s = await FS.getDoc(FS.doc(fb.db, 'ajustes', 'general')); return s.exists() ? s.data() : {} },
  async setAjustes(v) { if (window.__FAKE_AJ) return window.__FAKE_AJ.set(v); await FS.setDoc(FS.doc(fb.db, 'ajustes', 'general'), v, { merge: true }) },
  async deleteBrand(nombre) { await FS.deleteDoc(FS.doc(fb.db, 'marcas', slug(nombre))) },
  logout() { fb.au?.signOut(fb.auth) },
  closed() { if (location.hash === '#admin') history.replaceState(null, '', location.pathname + location.search) }
};
async function openAdmin() {
  if (!isAdmin) return;
  ADMp ??= import('./admin.js?v=5').then(m => { m.init(api); return m }); ADM = await ADMp;
  ADM.open(); if (location.hash !== '#admin') history.replaceState(null, '', '#admin');
}

// ---------- eventos ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return; const D = t.dataset;
  if (D.gen !== undefined) { st.gen = D.gen; try { localStorage.setItem('cat-gen', D.gen) } catch (e) { } regen(); if (scrollY > $('#modelos').offsetTop) $('#modelos').scrollIntoView() }
  else if (D.brand !== undefined) { st.brand = D.brand; st.cat = ''; render(); if (t.classList.contains('bt') || t.classList.contains('bw')) $('#modelos').scrollIntoView({ behavior: 'smooth' }) }
  else if (D.tipo !== undefined) { st.tipo = D.tipo; render() }
  else if (D.tag !== undefined) { st.tag = st.tag === D.tag ? '' : D.tag; render() }
  else if (D.tipoGo !== undefined) { const v = D.tipoGo; $('#dlg').close(); st = { ...st, brand: '', cat: '', col: '', size: '', q: '' }; $('#q').value = ''; if (CATS_BASE.includes(v) || ALL.some(p => p._cat === v)) { st.tipo = v; st.tag = '' } else { st.tipo = ''; st.tag = v } render(); $('#modelos').scrollIntoView({ behavior: 'smooth' }) }
  else if (D.cat !== undefined) { st.cat = D.cat; render() }
  else if (D.col !== undefined) { st.col = st.col === D.col ? '' : D.col; render() }
  else if (D.size !== undefined) { st.size = st.size === D.size ? '' : D.size; render() }
  else if (D.reset !== undefined || t.id === 'reset') { st = { ...st, brand: '', tipo: '', tag: '', cat: '', col: '', size: '', q: '' }; $('#q').value = ''; render() }
  else if (D.g) { if ($('#book').open && t.classList.contains('hs')) $('#book').close(); openG(D.g) }
  else if (D.close !== undefined) { t.closest('dialog').close() }
  else if (D.view !== undefined) { view = D.view === 'page' ? 'page' : +D.view; drawP() }
  else if (D.k && D.c !== undefined) { sel[D.k].c = D.c; drawP() }
  else if (D.k && D.s !== undefined) { sel[D.k].s = D.s; drawP() }
  else if (D.k && D.q) { sel[D.k].n = Math.max(1, sel[D.k].n + +D.q); drawP() }
  else if (D.k && D.add !== undefined) {
    const S = sel[D.k], p = P.find(x => x._id === D.k);
    if (p.agotado) return;
    if (sizes(p).length && !S.s) { S.m = 'Elige una talla para agregarlo.'; drawP(); return }
    if (S.c && outC(p, S.c)) { S.m = 'Ese color está agotado.'; drawP(); return }
    const f = cart.find(i => i.id === p._id && i.c === S.c && i.s === S.s);
    if (f) f.n += S.n; else cart.push({ id: p._id, marca: p.marca, code: p.codigo, name: p.nombre, c: S.c, s: S.s || 'única', n: S.n, pr: +p.precio || 0 });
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
  d.addEventListener('click', e => { if (e.target === d) d.close() });
  d.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) history.replaceState(null, '', location.pathname + location.search) });
}
$('#q').addEventListener('input', e => { st.q = e.target.value; render() });
$('#sort').addEventListener('change', e => { st.sort = e.target.value; render() });
$('#pgR').addEventListener('input', e => goPage(+e.target.value, false));
addEventListener('keydown', e => { if (!$('#book').open) return; if (e.key === 'ArrowRight') { e.preventDefault(); goPage(curPg() + 1, true) } if (e.key === 'ArrowLeft') { e.preventDefault(); goPage(curPg() - 1, true) } });
function route() { const h = location.hash.slice(1); if (h.startsWith('p-')) openG(h.slice(2)); else if (h === 'catalogo' && PG.length) openBook(1); else if (h === 'admin') openAdmin() }
addEventListener('hashchange', route);

// ---------- arranque ----------
let routed = false;
try {
  const d = await (await fetch('data.json')).json();
  SP = d.spots || {}; PG = d.pages || []; SEED = d.seed || [];
} catch (e) { }
if (window.__FAKE_FB) { await window.__FAKE_FB({ setBR: v => { BR = v; setProducts(Object.values(BR).flatMap(b => (b.productos || []).map(p => ({ ...p, marca: b.nombre })))) }, setFS: (f, db) => { FS = f; fb.db = db }, setAdmin: () => { isAdmin = true; $('#openAdmin').hidden = false; render(true); if (location.hash === '#admin') openAdmin() } }) }
else if (CONFIG_OK) {
  $('#login').hidden = false;
  initFirebase().catch(e => { $('#demo').hidden = false; $('#demo').textContent = 'No se pudo conectar con Firebase: ' + (e.message || e) + '. Mostrando la copia de Jacky Form.'; setProducts(SEED) });
} else { $('#demo').hidden = false; setProducts(SEED) }
if (!routed && P.length) { routed = true; route() }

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
const imgUrl = v => !v ? '' : /^https:\/\//.test(v) || /^(fotos|paginas)\//.test(v) ? v : '';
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

let P = [], G = [], SP = {}, PG = [], SEED = [], BR = {}, st = { brand: '', cat: '', col: '', size: '', q: '', sort: 'cat' }, shown = 36;
let FS = null, user = null, isAdmin = false;
let cart = []; try { cart = JSON.parse(localStorage.getItem('jf-cart') || '[]') } catch (e) { }
const save = () => { try { localStorage.setItem('jf-cart', JSON.stringify(cart)) } catch (e) { } };

// ---------- datos ----------
function setProducts(list) {
  P = list.map(p => ({ ...p, _id: docId(p.marca, p.codigo), colores: p.colores || [], desc: p.desc || [], imgs: (p.imgs || []).filter(i => imgUrl(i.t)) }));
  const bo = Object.fromEntries(Object.values(BR).map(b => [b.nombre, b.orden ?? 999]));
  P.sort((a, b) => (bo[a.marca] ?? 999) - (bo[b.marca] ?? 999) || a.marca.localeCompare(b.marca, 'es') || (a.orden ?? 1e9) - (b.orden ?? 1e9) || String(a.codigo).localeCompare(String(b.codigo)));
  for (const p of P) p._s = norm([p.marca, p.codigo, p.nombre, p.linea, p.desc.join(' '), p.colores.map(c => c.n).join(' ')].join(' '));
  const gm = new Map();
  for (const p of P) { const k = p.marca + '|' + (p.conjunto || p.codigo); if (!gm.has(k)) gm.set(k, { k, items: [], marca: p.marca, cat: p.linea || '' }); gm.get(k).items.push(p) }
  G = [...gm.values()];
  for (const g of G) { g.title = g.items.map(p => p.nombre).join(' + '); g.img = (g.items.find(p => p.imgs.length) || {}).imgs?.[0] || null; g.id = g.items[0]._id }
  const brands = [...new Set(P.map(p => p.marca))];
  if (st.brand && !brands.includes(st.brand)) st.brand = '';
  $('#sB').textContent = brands.length; $('#sN').textContent = P.length; $('#sL').textContent = new Set(P.map(p => p.linea).filter(Boolean)).size;
  $('#fbrands').textContent = brands.join(' · ');
  $('#openBook').hidden = !(PG.length && P.some(p => p.marca === 'Jacky Form' && p.pag));
  tiles(); render(); drawCart(); if (cur) reopen(); adminRefresh();
}
function tiles() {
  const bs = [...new Set(P.map(p => p.marca))].slice(0, 4);
  $('#tiles').className = 'brandtiles' + (bs.length === 1 ? ' one' : '');
  $('#tiles').innerHTML = bs.map(b => { const g = G.find(g => g.marca === b && g.img); const n = P.filter(p => p.marca === b).length; return `<button class="bt" data-brand="${esc(b)}">${g ? `<img src="${esc(imgUrl(g.img.t))}" alt="" decoding="async">` : ''}<span>${esc(b)}<small>${n} modelos</small></span></button>` }).join('');
}
function chips() {
  const inB = P.filter(p => !st.brand || p.marca === st.brand);
  const brands = [...new Set(P.map(p => p.marca))];
  $('#brands').innerHTML = `<button class="chip brand" data-brand="" aria-pressed="${!st.brand}">Todas <em>${P.length}</em></button>` + brands.map(b => `<button class="chip brand" data-brand="${esc(b)}" aria-pressed="${st.brand === b}">${esc(b)} <em>${P.filter(p => p.marca === b).length}</em></button>`).join('');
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
  const ok = p => (!st.brand || p.marca === st.brand) && (!st.cat || p.linea === st.cat) && (!st.col || fams(p).includes(st.col)) && (!st.size || sizes(p).includes(st.size)) && (!q || p._s.includes(q));
  let r = G.filter(g => g.items.some(ok));
  if (st.sort === 'name') r = [...r].sort((a, b) => a.title.localeCompare(b.title, 'es'));
  if (st.sort === 'code') r = [...r].sort((a, b) => String(a.items[0].codigo).localeCompare(String(b.items[0].codigo)));
  return r;
}
const uniqC = g => { const m = new Map(); g.items.forEach(p => p.colores.forEach(c => { if (!m.has(norm(c.n))) m.set(norm(c.n), c) })); return [...m.values()] };
const safeHex = h => /^#[0-9a-f]{3,8}$/i.test(h || '') ? h : '';
const imgTag = (im, alt) => im ? `<img loading="lazy" decoding="async" src="${esc(imgUrl(im.t))}" ${im.w ? `width="${+im.w}" height="${+im.h}"` : ''} alt="${esc(alt)}" onload="this.classList.add('in')">` : '';
function card(g) {
  const multi = new Set(P.map(p => p.marca)).size > 1;
  return `<button class="card" data-g="${esc(g.id)}"><div class="ph" style="${safeHex(g.img?.bg) ? `background:${g.img.bg}` : ''}">${g.img ? imgTag(g.img, g.title) : '<span class="noimg">Foto pendiente</span>'}<span class="tag">${g.items.length > 1 ? 'Conjunto · ' : ''}${esc(multi ? g.marca : g.cat)}</span></div><div class="bd"><span class="cd">${g.items.map(p => esc(p.codigo)).join(' · ')}${multi && g.cat ? ' · ' + esc(g.cat) : ''}</span><h3>${g.items.map(p => esc(p.nombre)).join(' <span style="color:var(--gold)">+</span> ')}</h3>${g.items.some(p => p.tallas) ? `<span class="sz">Tallas ${[...new Set(g.items.map(p => p.tallas).filter(Boolean))].map(esc).join(' / ')}</span>` : ''}<div class="sw">${uniqC(g).map(c => `<span class="dot" title="${esc(c.n)}" style="background:${safeHex(c.h) || colHex(c.n)}"></span>`).join('')}</div></div></button>`;
}
function render(keep) {
  chips(); const r = list(), n = r.reduce((a, g) => a + g.items.length, 0);
  if (!keep) shown = 36;
  $('#count').textContent = `${n} ${n === 1 ? 'modelo' : 'modelos'}`;
  $('#reset').hidden = !(st.brand || st.cat || st.col || st.size || st.q);
  $('#grid').innerHTML = r.length ? r.slice(0, shown).map(card).join('') : (P.length ? `<p class="empty">No hay modelos con esos filtros. <button class="clear" data-reset>Quitar filtros</button></p>` : `<p class="empty">Aún no hay productos.${isAdmin ? ' Usa «Administrar» para cargar tu primera hoja.' : ''}</p>`);
  $('#more').dataset.left = Math.max(0, r.length - shown);
}
new IntersectionObserver(es => { if (es[0].isIntersecting && +$('#more').dataset.left > 0) { shown += 36; render(true) } }, { rootMargin: '800px' }).observe($('#more'));

// ---------- ficha ----------
let cur = null, sel = {}, view = 0;
function openG(id) {
  const g = G.find(g => g.id === id || g.items.some(p => p._id === id)); if (!g) return; cur = g; sel = {}; view = 0;
  for (const x of g.items) sel[x._id] = { c: x.colores[0]?.n || '', s: '', n: 1 };
  drawP(); const d = $('#dlg'); if (!d.open) d.showModal(); d.scrollTop = 0;
  if (location.hash !== '#p-' + g.id) history.replaceState(null, '', '#p-' + g.id);
}
function reopen() { if (!$('#dlg').open) return; const g = G.find(g => g.id === cur.id); if (!g) { $('#dlg').close(); return } const old = sel; cur = g; sel = {}; for (const x of g.items) sel[x._id] = old[x._id] || { c: x.colores[0]?.n || '', s: '', n: 1 }; drawP() }
function drawP() {
  const g = cur, p0 = g.items[0], rel = G.filter(x => x.marca === g.marca && x.cat === g.cat && x !== g).slice(0, 10);
  const imgs = g.items.flatMap(p => p.imgs).filter((v, i, a) => a.findIndex(x => x.f === v.f) === i);
  const pageV = view === 'page', im = imgs[view] || imgs[0];
  const mainSrc = pageV ? `paginas/${String(p0.pag).padStart(2, '0')}.jpg` : im ? imgUrl(im.f || im.t) : '';
  $('#pd').innerHTML = `<div class="media"><div class="main${pageV ? ' page' : ''}" style="${safeHex(im?.bg) && !pageV ? `background:${im.bg}` : ''}">${mainSrc ? `<img src="${esc(mainSrc)}" alt="${esc(g.title)}" decoding="async">` : '<span class="noimg" style="position:absolute;inset:0;display:grid;place-items:center;color:var(--mute)">Foto pendiente</span>'}</div>
 ${imgs.length > 1 || p0.pag && PG.length ? `<div class="thumbs">${imgs.map((x, i) => `<button data-view="${i}" aria-pressed="${view === i}" aria-label="Foto ${i + 1}"><img src="${esc(imgUrl(x.t))}" alt="" loading="lazy"></button>`).join('')}${p0.pag && PG.length ? `<button data-view="page" aria-pressed="${pageV}" aria-label="Página del catálogo" style="font-size:11px;color:var(--mute)">Página</button>` : ''}</div>` : ''}</div>
 <div class="info"><span class="cd">${esc(g.marca)}${g.cat ? ' · ' + esc(g.cat) : ''}${g.items.length > 1 ? ' · Conjunto' : ''}</span>
 ${g.items.map((p, i) => {
    const S = sel[p._id], sz = sizes(p); return `<section class="it2"${i ? ' style="border-top:1px solid var(--line);padding-top:18px"' : ''}><span class="cd">${esc(p.codigo)}</span><h2>${esc(p.nombre)}</h2>
 ${p.desc.length ? `<ul>${p.desc.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
 ${p.colores.length ? `<div><p class="lbl">Color${S.c ? ': <b>' + esc(S.c) + '</b>' : ''}</p><div class="opts">${p.colores.map(c => `<button class="opt" data-k="${esc(p._id)}" data-c="${esc(c.n)}" aria-pressed="${S.c === c.n}"><span class="dot" style="background:${safeHex(c.h) || colHex(c.n)}"></span>${esc(c.n)}</button>`).join('')}</div></div>` : ''}
 ${sz.length ? `<div><p class="lbl">Talla</p><div class="opts">${sz.map(s => `<button class="opt" data-k="${esc(p._id)}" data-s="${esc(s)}" aria-pressed="${S.s === s}">${esc(s)}</button>`).join('')}</div></div>` : ''}
 <div class="row"><div class="qty"><button data-k="${esc(p._id)}" data-q="-1" aria-label="Menos">−</button><span>${S.n}</span><button data-k="${esc(p._id)}" data-q="1" aria-label="Más">+</button></div><button class="btn" data-k="${esc(p._id)}" data-add>Agregar ${g.items.length > 1 ? esc(String(p.nombre).split(' ')[0].toLowerCase()) : 'a mi selección'}</button></div>
 <p class="msg">${S.m ? esc(S.m) : ''}</p></section>`
  }).join('')}
 ${p0.pag && PG.length ? `<div class="row"><button class="btn ghost" data-page="${+p0.pag}">Ver en el catálogo impreso · pág. ${+p0.pag}</button></div>` : ''}
 ${rel.length ? `<div><p class="lbl">Más de ${esc(g.cat || g.marca)}</p><div class="rel">${rel.map(x => `<button data-g="${esc(x.id)}">${x.img ? `<img loading="lazy" src="${esc(imgUrl(x.img.t))}" alt="">` : '<span class="ph0"></span>'}${x.items.map(p => esc(p.nombre)).join(' + ')}</button>`).join('')}</div></div>` : ''}
 </div>`;
}
document.addEventListener('pointerover', e => { const c = e.target.closest?.('.card'); if (!c || c._pre) return; c._pre = 1; const g = G.find(g => g.id === c.dataset.g); const im = g?.img; if (im && im.f && im.f !== im.t) { const i = new Image(); i.src = imgUrl(im.f) } });

// ---------- selección / pedido ----------
function drawCart() {
  $('#cartN').textContent = cart.reduce((a, i) => a + i.n, 0);
  $('#items').innerHTML = cart.length ? cart.map((i, k) => { const p = P.find(x => x._id === i.id); const im = p?.imgs?.[0]; return `<div class="it">${im ? `<img src="${esc(imgUrl(im.t))}" alt="">` : '<span class="ph0"></span>'}<div><b>${esc(i.code)} · ${esc(i.name)}</b><small>${esc(i.marca)} · ${esc(i.c || '—')} · Talla ${esc(i.s)}</small><button class="rm" data-rm="${k}">Quitar</button></div><div class="qty"><button data-cq="${k}|-1" aria-label="Menos">−</button><span>${i.n}</span><button data-cq="${k}|1" aria-label="Más">+</button></div></div>` }).join('') : '<p class="empty" style="padding:40px 0">Aún no agregas productos. Abre un modelo, elige color y talla, y agrégalo aquí.</p>';
  const by = {}; cart.forEach(i => (by[i.marca || ''] ??= []).push(i));
  const txt = cart.length ? 'Pedido\n' + Object.entries(by).map(([m, l]) => `\n${m}\n` + l.map(i => `• ${i.code} ${i.name} – ${i.c || '—'} – Talla ${i.s} – ${i.n} und.`).join('\n')).join('\n') + `\n\nTotal: ${cart.reduce((a, i) => a + i.n, 0)} prendas` : '';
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
    render(true);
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

// ---------- Administración ----------
const COLS = ['marca', 'codigo', 'nombre', 'linea', 'conjunto', 'descripcion', 'tallas', 'colores', 'orden'];
const ALIAS = { marca: ['marca', 'brand'], codigo: ['codigo', 'cod', 'sku', 'code', 'referencia', 'ref'], nombre: ['nombre', 'modelo', 'producto', 'name'], linea: ['linea', 'categoria', 'coleccion', 'seccion', 'category'], conjunto: ['conjunto', 'set', 'grupo'], descripcion: ['descripcion', 'detalle', 'detalles', 'caracteristicas'], tallas: ['tallas', 'talla', 'sizes'], colores: ['colores', 'color', 'colors'], orden: ['orden', 'order', 'posicion'] };
let XLSX_P = null;
const loadX = () => XLSX_P ??= new Promise((ok, ko) => { if (window.XLSX) return ok(window.XLSX); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => ok(window.XLSX); s.onerror = () => { XLSX_P = null; ko(new Error('No se pudo cargar el lector de Excel')) }; document.head.append(s) });
function adminRefresh() {
  if (!isAdmin) return;
  const bs = [...new Set(P.map(p => p.marca))]; const v = $('#imgBrand').value;
  $('#imgBrand').innerHTML = bs.map(b => `<option${b === v ? ' selected' : ''}>${esc(b)}</option>`).join('') || '<option value="">Primero sube productos</option>';
  $('#brandList').innerHTML = bs.map(b => { const l = P.filter(p => p.marca === b); return `<div class="brow"><div><b>${esc(b)}</b><br><span class="note">${l.length} productos · ${l.filter(p => p.imgs.length).length} con foto · ${l.filter(p => !p.imgs.length).length} sin foto</span></div><div class="row"><button class="btn ghost" data-expb="${esc(b)}">Exportar</button><button class="btn danger" data-delb="${esc(b)}">Quitar marca</button></div></div>` }).join('') || '<p class="note">Sin marcas todavía.</p>';
  $('#seedRow').hidden = !!BR['jacky-form'];
}
function rowsFromAoa(aoa) {
  aoa = aoa.filter(r => r && r.some(c => String(c ?? '').trim()));
  if (aoa.length < 2) return { err: 'La hoja necesita una fila de títulos y al menos un producto.' };
  const head = aoa[0].map(h => norm(h).trim()); const idx = {};
  for (const k of COLS) { const i = head.findIndex(h => ALIAS[k].includes(h)); if (i >= 0) idx[k] = i }
  const miss = ['marca', 'codigo', 'nombre'].filter(k => idx[k] === undefined);
  if (miss.length) return { err: 'Faltan las columnas: ' + miss.join(', ') + '. Usa la plantilla.' };
  const out = [], bad = [];
  aoa.slice(1).forEach((r, i) => {
    const g = k => idx[k] === undefined ? '' : String(r[idx[k]] ?? '').trim();
    const p = {
      marca: g('marca'), codigo: g('codigo'), nombre: g('nombre'), linea: g('linea'), conjunto: g('conjunto'), tallas: g('tallas').replace(/\s*[,;/]\s*/g, '-').replace(/\s+/g, ''),
      desc: g('descripcion').split(/\r?\n|\s*\|\s*|\s*•\s*|\s*·\s*/).map(s => s.replace(/^[-.\s]+/, '').trim()).filter(Boolean),
      colores: g('colores').split(/\s*[;,\n]\s*/).filter(Boolean).map(c => { const m = c.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/i); const n = c.replace(/#[0-9a-f]{3,6}\b/i, '').trim(); return { n, h: m ? m[0] : colHex(n) } }).filter(c => c.n),
      orden: +g('orden') || i + 1
    };
    if (!p.marca || !p.codigo || !p.nombre) bad.push(i + 2); else out.push(p);
  });
  return { rows: out, bad };
}
function parseText(t) {
  const first = t.split('\n')[0];
  const d = t.includes('\t') ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++ } else if (c === '"') q = false; else f += c }
    else if (c === '"' && f === '') q = true; else if (c === d) { row.push(f); f = '' } else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = '' } else f += c
  }
  if (f || row.length) { row.push(f); rows.push(row) }
  return rows;
}
let pending = null;
async function readSheet(file) {
  $('#sheetPrev').innerHTML = '<p class="note">Leyendo hoja…</p>';
  try {
    let aoa;
    if (/\.(csv|tsv|txt)$/i.test(file.name)) aoa = parseText(await file.text());
    else { const X = await loadX(); const wb = X.read(await file.arrayBuffer()); aoa = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }) }
    preview(rowsFromAoa(aoa));
  } catch (e) { $('#sheetPrev').innerHTML = `<p class="badc">${esc(e.message || 'No se pudo leer el archivo.')}</p>` }
}
function preview(r) {
  if (r.err) { $('#sheetPrev').innerHTML = `<p class="badc">${esc(r.err)}</p>`; pending = null; return }
  pending = r.rows;
  const ex = new Set(P.map(p => p._id)); const nw = r.rows.filter(p => !ex.has(docId(p.marca, p.codigo))).length;
  const brands = [...new Set(r.rows.map(p => p.marca))];
  $('#sheetPrev').innerHTML = `<div class="row" style="gap:18px"><span><b>${r.rows.length}</b> productos</span><span class="okc"><b>${nw}</b> nuevos</span><span><b>${r.rows.length - nw}</b> se actualizan</span>${r.bad.length ? `<span class="badc"><b>${r.bad.length}</b> filas sin marca/código/nombre (filas ${r.bad.slice(0, 8).join(', ')}${r.bad.length > 8 ? '…' : ''}) se omiten</span>` : ''}</div>
 <div class="tbl"><table><thead><tr><th>Marca</th><th>Código</th><th>Nombre</th><th>Línea</th><th>Conjunto</th><th>Tallas</th><th>Colores</th></tr></thead><tbody>${r.rows.slice(0, 200).map(p => `<tr><td>${esc(p.marca)}</td><td>${esc(p.codigo)}</td><td>${esc(p.nombre)}</td><td>${esc(p.linea)}</td><td>${esc(p.conjunto)}</td><td>${esc(p.tallas)}</td><td>${p.colores.map(c => `<span class="dot" style="background:${safeHex(c.h)};width:12px;height:12px;vertical-align:-1px"></span> ${esc(c.n)}`).join(', ')}</td></tr>`).join('')}</tbody></table></div>
 <label class="chk"><input type="checkbox" id="prune">Quitar de ${brands.length === 1 ? '«' + esc(brands[0]) + '»' : 'estas marcas'} los productos que ya no estén en la hoja</label>
 <div class="row"><button class="btn" id="saveSheet">Guardar ${r.rows.length} productos</button><span class="note">Las fotos que ya tengan se conservan.</span></div>
 <p class="msg" id="smsg"></p>`;
}
async function saveSheet() {
  if (!pending) return; const rows = pending, btn = $('#saveSheet'); btn.disabled = true;
  const prune = $('#prune')?.checked; const by = {}; rows.forEach(p => (by[p.marca] ??= []).push(p));
  const done = [], errs = [];
  for (const [m, list] of Object.entries(by)) {
    $('#smsg').textContent = `Guardando ${m}…`;
    const old = (BR[slug(m)]?.productos || []); const om = new Map(old.map(p => [String(p.codigo), p]));
    const base = prune ? [] : old.filter(p => !list.some(x => String(x.codigo) === String(p.codigo)));
    const merged = [...base, ...list.map(p => { const o = om.get(String(p.codigo)); return { ...p, imgs: o?.imgs || [], pag: o?.pag || null } })];
    try { await saveBrand(m, merged, { orden: BR[slug(m)]?.orden ?? Object.keys(BR).length + 1 }); done.push(`${m} (${list.length})`) } catch (e) { errs.push(`${m}: ${errMsg(e)}`) }
  }
  $('#smsg').innerHTML = (done.length ? `<span class="okc">Guardado: ${esc(done.join(', '))}. Ahora sube las fotos en la pestaña 2.</span>` : '') + (errs.length ? `<br><span class="badc">${esc(errs.join(' · '))}</span>` : '');
  btn.disabled = false; pending = errs.length ? pending : null;
}
function dl(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
async function xlsxSave(name, aoa) {
  try {
    const X = await loadX(); const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = aoa[0].map((_, i) => ({ wch: [12, 10, 26, 14, 10, 50, 16, 34, 7][i] || 14 }));
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Productos');
    dl(name, new Blob([X.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (e) { $('#sheetPrev').innerHTML = `<p class="badc">${esc(e.message)}</p>` }
}
const toAoa = l => [COLS, ...l.map(p => [p.marca, p.codigo, p.nombre, p.linea || '', P.some(x => x !== p && x.marca === p.marca && x.conjunto && x.conjunto === p.conjunto) ? p.conjunto : '', p.desc.join(' | '), p.tallas || '', p.colores.map(c => c.n).join('; '), p.orden ?? ''])];

// fotos → WebP → Cloudinary
async function processImg(file) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw new Error('formato no soportado (usa JPG, PNG o WebP)');
  const enc = async (max, q) => {
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height)); const w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, w, h);
    let b = await new Promise(r => c.toBlob(r, 'image/webp', q)); let ext = 'webp';
    if (!b || b.type !== 'image/webp') { b = await new Promise(r => c.toBlob(r, 'image/jpeg', q + .04)); ext = 'jpg' }
    return { b, w, h, ext }
  };
  const f = await enc(1600, .82), t = await enc(560, .76);
  const c = document.createElement('canvas'); c.width = c.height = 1; c.getContext('2d').drawImage(bmp, 0, 0, 1, 1); const d = c.getContext('2d').getImageData(0, 0, 1, 1).data;
  bmp.close?.();
  return { f, t, bg: '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('') };
}
async function cld(blob, name) {
  if (window.__FAKE_CLD) return window.__FAKE_CLD(blob, name);
  const fd = new FormData(); fd.append('file', blob, name); fd.append('upload_preset', C.cloudinary.uploadPreset);
  if (C.cloudinary.folder) fd.append('folder', C.cloudinary.folder);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(C.cloudinary.cloudName)}/image/upload`, { method: 'POST', body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.secure_url) throw new Error(j.error?.message || 'Cloudinary rechazó la foto');
  return j.secure_url;
}
function matchFile(name, brand) {
  const base = name.replace(/\.[^.]+$/, ''); const toks = norm(base).split(/[^a-z0-9]+/).filter(Boolean); const flat = norm(base).replace(/[^a-z0-9]+/g, '');
  const hits = P.filter(p => p.marca === brand).filter(p => { const c = norm(p.codigo).replace(/[^a-z0-9]+/g, ''); return c && (toks.includes(c) || flat === c) });
  return { hits, n: +(base.match(/[_\-\s(]+(\d{1,2})\)?$/)?.[1] || 1) };
}
const mb = b => b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
async function pool(items, n, fn, onP) { let i = 0, done = 0; const errs = []; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const it = items[i++]; try { await fn(it) } catch (e) { errs.push([it, e]) } onP?.(++done, items.length) } })); return errs }
async function uploadImgs(files) {
  const brand = $('#imgBrand').value; if (!brand) return;
  if (!CLD_OK && !window.__FAKE_CLD) { $('#imgPrev').innerHTML = '<p class="badc">Falta configurar Cloudinary en config.js.</p>'; return }
  files = [...files].filter(f => /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }));
  const plan = files.map(f => ({ f, ...matchFile(f.name, brand) }));
  const ok = plan.filter(x => x.hits.length), no = plan.filter(x => !x.hits.length);
  const orig = ok.reduce((a, x) => a + x.f.size, 0); let out = 0;
  $('#imgPrev').innerHTML = `<p><b>${ok.length}</b> ${ok.length === 1 ? 'foto coincide' : 'fotos coinciden'} con productos de ${esc(brand)}${no.length ? ` · <span class="badc"><b>${no.length}</b> sin coincidencia</span>` : ''}</p>
 ${no.length ? `<details><summary class="note">Ver fotos sin coincidencia</summary><p class="note">${no.map(x => esc(x.f.name)).join(', ')}</p></details>` : ''}
 <div class="prog"><i id="iprog"></i></div><p class="msg" id="imsg">Optimizando…</p>`;
  const replace = $('#imgReplace').checked, add = new Map();
  const errs = await pool(ok, 3, async x => {
    const r = await processImg(x.f); const base = slug(brand) + '-' + slug(x.f.name.replace(/\.[^.]+$/, ''));
    const [uf, ut] = await Promise.all([cld(r.f.b, `${base}.${r.f.ext}`), cld(r.t.b, `${base}-mini.${r.t.ext}`)]);
    out += r.f.b.size + r.t.b.size;
    for (const p of x.hits) { if (!add.has(p.codigo)) add.set(p.codigo, []); add.get(p.codigo).push({ n: x.n, im: { f: uf, t: ut, w: r.t.w, h: r.t.h, bg: r.bg } }) }
  }, (d, t) => { $('#iprog').style.width = (d / t * 90) + '%'; $('#imsg').textContent = `Optimizando y subiendo ${d} de ${t} · ${mb(orig)} originales → ${mb(out)}` });
  $('#imsg').textContent = 'Guardando fotos en los productos…';
  let saved = 0;
  if (add.size) {
    const prods = (BR[slug(brand)]?.productos || []).map(p => { const a = add.get(String(p.codigo)); if (!a) return p; saved++; const neu = a.sort((x, y) => x.n - y.n).map(x => x.im); return { ...p, imgs: replace ? neu : [...(p.imgs || []), ...neu] } });
    try { await saveBrand(brand, prods, { orden: BR[slug(brand)]?.orden }) } catch (e) { $('#imsg').innerHTML = `<span class="badc">Las fotos se subieron pero no se guardaron: ${esc(errMsg(e))}</span>`; return }
  }
  $('#iprog').style.width = '100%';
  $('#imsg').innerHTML = `<span class="${errs.length ? 'badc' : 'okc'}">${ok.length - errs.length} ${ok.length - errs.length === 1 ? 'foto lista' : 'fotos listas'} para ${saved} ${saved === 1 ? 'producto' : 'productos'} · pesan ${mb(out)} en vez de ${mb(orig)}${errs.length ? ` · ${errs.length} con error: ${esc(errs.slice(0, 3).map(e => e[0].f.name + ' (' + e[1].message + ')').join(', '))}` : ''}</span>`;
}
let delArm = '';
async function delBrand(b) {
  if (delArm !== b) { delArm = b; document.querySelectorAll('[data-delb]').forEach(x => { const on = x.dataset.delb === b; x.classList.toggle('go', on); x.textContent = on ? `Confirmar: quitar ${P.filter(p => p.marca === b).length} productos` : 'Quitar marca' }); return }
  delArm = '';
  try { await FS.deleteDoc(FS.doc(fb.db, 'marcas', slug(b))) } catch (e) { alertMsg(errMsg(e)) }
}
async function seedJF() {
  const b = $('#seedJF'); b.disabled = true; b.textContent = 'Cargando…';
  try { await saveBrand('Jacky Form', SEED.filter(p => p.marca === 'Jacky Form'), { orden: 1 }); b.textContent = 'Listo' } catch (e) { b.disabled = false; b.textContent = 'Reintentar'; alertMsg(errMsg(e)) }
}

// ---------- eventos ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return; const D = t.dataset;
  if (D.brand !== undefined) { st.brand = D.brand; st.cat = ''; render(); if (t.classList.contains('bt')) $('#modelos').scrollIntoView({ behavior: 'smooth' }) }
  else if (D.cat !== undefined) { st.cat = D.cat; render() }
  else if (D.col !== undefined) { st.col = st.col === D.col ? '' : D.col; render() }
  else if (D.size !== undefined) { st.size = st.size === D.size ? '' : D.size; render() }
  else if (D.reset !== undefined || t.id === 'reset') { st = { ...st, brand: '', cat: '', col: '', size: '', q: '' }; $('#q').value = ''; render() }
  else if (D.g) { if ($('#book').open && t.classList.contains('hs')) $('#book').close(); openG(D.g) }
  else if (D.close !== undefined) { t.closest('dialog').close() }
  else if (D.view !== undefined) { view = D.view === 'page' ? 'page' : +D.view; drawP() }
  else if (D.k && D.c !== undefined) { sel[D.k].c = D.c; drawP() }
  else if (D.k && D.s !== undefined) { sel[D.k].s = D.s; drawP() }
  else if (D.k && D.q) { sel[D.k].n = Math.max(1, sel[D.k].n + +D.q); drawP() }
  else if (D.k && D.add !== undefined) {
    const S = sel[D.k], p = P.find(x => x._id === D.k);
    if (sizes(p).length && !S.s) { S.m = 'Elige una talla para agregarlo.'; drawP(); return }
    const f = cart.find(i => i.id === p._id && i.c === S.c && i.s === S.s);
    if (f) f.n += S.n; else cart.push({ id: p._id, marca: p.marca, code: p.codigo, name: p.nombre, c: S.c, s: S.s || 'única', n: S.n });
    S.m = `Agregado: ${S.n} × ${p.nombre} (${S.c || '—'}, ${S.s || 'única'}).`; save(); drawCart(); drawP();
  }
  else if (D.page) { $('#dlg').close(); openBook(+D.page) }
  else if (D.rm !== undefined) { cart.splice(+D.rm, 1); save(); drawCart() }
  else if (D.cq) { const [k, d] = D.cq.split('|'); cart[k].n = Math.max(1, cart[k].n + +d); save(); drawCart() }
  else if (D.tab) { document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b === t)); document.querySelectorAll('.pane').forEach(p => p.hidden = p.id !== D.tab) }
  else if (D.expb) xlsxSave(`productos-${slug(D.expb)}.xlsx`, toAoa(P.filter(p => p.marca === D.expb)));
  else if (D.delb) delBrand(D.delb);
  else if (t.id === 'openBook') openBook(1);
  else if (t.id === 'openCart') { drawCart(); $('#cart').showModal() }
  else if (t.id === 'openAdmin') { adminRefresh(); $('#admin').showModal() }
  else if (t.id === 'login') login();
  else if (t.id === 'logout') { fb.au.signOut(fb.auth); $('#admin').close() }
  else if (t.id === 'seedJF') seedJF();
  else if (t.id === 'bkP') goPage(curPg() - 1, true);
  else if (t.id === 'bkN') goPage(curPg() + 1, true);
  else if (t.id === 'empty') { cart = []; save(); drawCart(); $('#cmsg').textContent = '' }
  else if (t.id === 'saveSheet') saveSheet();
  else if (t.id === 'tplDl') xlsxSave('plantilla-catalogo.xlsx', [COLS, ['Jacky Form', '10370', 'Strapless de encaje', 'Sensual', '10370', 'Copa sin realce con forro de algodón | Varillas laterales | Tirantes removibles', '32-34-36-38', 'Blanco; Negro; Vino Oscuro #5c1d2a; Arena', 1], ['Jacky Form', '10040', 'Hilo Romántico', 'Sensual', '10370', 'Silueta descaderada con encaje suave | 100% algodón y blonda', 'S-M-L', 'Blanco; Arena; Rojo', 2], ['Otra Marca', 'A-201', 'Bralette Luna', 'Bralette', '', 'Encaje elástico | Sin aro', 'S-M-L-XL', 'Negro; Lila', 1]]);
  else if (t.id === 'expDl') xlsxSave('productos-catalogo.xlsx', toAoa(P));
  else if (t.id === 'copy') {
    const v = $('#sum').value; if (!v) { $('#cmsg').textContent = 'Tu selección está vacía.'; return }
    navigator.clipboard.writeText(v).then(() => $('#cmsg').textContent = 'Pedido copiado. Pégalo en tu mensaje.', () => { $('#sum').select(); $('#cmsg').textContent = 'Selecciona el texto y cópialo manualmente.' })
  }
});
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', e => { if (e.target === d) d.close() });
  d.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) history.replaceState(null, '', location.pathname + location.search) });
}
for (const [z, inp, fn] of [['#sheetDrop', '#sheetFile', f => readSheet(f[0])], ['#imgDrop', '#imgFile', f => uploadImgs(f)]]) {
  const el = $(z); $(inp).addEventListener('change', e => { if (e.target.files.length) fn(e.target.files); e.target.value = '' });
  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('over') }); el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('over'); if (e.dataTransfer.files.length) fn(e.dataTransfer.files) });
}
let pt; $('#sheetPaste').addEventListener('input', e => { clearTimeout(pt); pt = setTimeout(() => { const v = e.target.value.trim(); if (v) preview(rowsFromAoa(parseText(v + '\n'))) }, 300) });
$('#q').addEventListener('input', e => { st.q = e.target.value; render() });
$('#sort').addEventListener('change', e => { st.sort = e.target.value; render() });
$('#pgR').addEventListener('input', e => goPage(+e.target.value, false));
addEventListener('keydown', e => { if (!$('#book').open) return; if (e.key === 'ArrowRight') { e.preventDefault(); goPage(curPg() + 1, true) } if (e.key === 'ArrowLeft') { e.preventDefault(); goPage(curPg() - 1, true) } });
function route() { const h = location.hash.slice(1); if (h.startsWith('p-')) openG(h.slice(2)); else if (h === 'catalogo' && PG.length) openBook(1) }
addEventListener('hashchange', route);

// ---------- arranque ----------
let routed = false;
try {
  const d = await (await fetch('data.json')).json();
  SP = d.spots || {}; PG = d.pages || []; SEED = d.seed || [];
} catch (e) { }
if (window.__FAKE_FB) { await window.__FAKE_FB({ setBR: v => { BR = v; setProducts(Object.values(BR).flatMap(b => (b.productos || []).map(p => ({ ...p, marca: b.nombre })))) }, setFS: (f, db) => { FS = f; fb.db = db }, setAdmin: () => { isAdmin = true; $('#openAdmin').hidden = false; render(true) } }) }
else if (CONFIG_OK) {
  $('#login').hidden = false;
  initFirebase().catch(e => { $('#demo').hidden = false; $('#demo').textContent = 'No se pudo conectar con Firebase: ' + (e.message || e) + '. Mostrando la copia de Jacky Form.'; setProducts(SEED) });
} else { $('#demo').hidden = false; setProducts(SEED) }
if (!routed && P.length) { routed = true; route() }

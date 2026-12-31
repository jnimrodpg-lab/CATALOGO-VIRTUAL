// Panel de administración — se carga solo cuando entra un administrador.
// Inicio con pendientes · Modelos con editor lateral (autoguardado) · Fotos · Hoja de Google · Marcas
let A, root;
const S = { tab: 'inicio', brand: '', q: '', fil: '', cat: '', shownRows: 80, aj: {}, diff: null, active: null, sel: new Set(), dr: null, bulkKind: '' };
const $ = s => root.querySelector(s);
const e = s => A.esc(s);
const COLS = ['marca', 'codigo', 'nombre', 'linea', 'categoria', 'etiquetas', 'conjunto', 'descripcion', 'tallas', 'colores', 'precio', 'precio_mayor', 'agotado', 'oculto', 'orden', 'fotos', 'genero', 'descontinuado', 'oferta', 'estado'];
const OPT = { categoria: 'categoria', etiquetas: 'etiquetas', precio: 'precio', precio_mayor: 'precioMay', agotado: 'agotado', oculto: 'oculto', genero: 'genero', descontinuado: 'descontinuado', oferta: 'oferta', estado: 'estado' };
const ALIAS = { marca: ['marca', 'brand'], codigo: ['codigo', 'codmodelo', 'codigomodelo', 'cod', 'code', 'referencia', 'ref', 'sku'], nombre: ['nombre', 'modelo', 'producto', 'name'], linea: ['linea', 'coleccion', 'seccion', 'line'], categoria: ['categoria', 'tipo', 'tipodeprenda', 'category'], etiquetas: ['etiquetas', 'etiqueta', 'tags'], precio: ['precio', 'price', 'pvp', 'precioventa'], precio_mayor: ['preciomayor', 'preciomayorista', 'mayorista', 'pormayor'], agotado: ['agotado', 'agotados', 'sinstock'], oculto: ['oculto', 'ocultar', 'hidden'], conjunto: ['conjunto', 'set', 'grupo'], descripcion: ['descripcion', 'detalle', 'detalles', 'caracteristicas'], tallas: ['tallas', 'talla', 'sizes'], colores: ['colores', 'color', 'colors'], orden: ['orden', 'order', 'posicion'], fotos: ['fotos', 'foto', 'imagenes', 'imagen', 'images', 'image'], genero: ['genero', 'sexo', 'publico', 'gender'], descontinuado: ['descontinuado', 'descontinuados', 'discontinued'], oferta: ['oferta', 'ofertas', 'promocion', 'promo', 'liquidacion'], estado: ['estado', 'temporada', 'campana', 'etiqueta'] };
// En el panel las marcas siempre van de la A a la Z
const SHOWP = !!(window.CATALOGO_CONFIG || {}).precios;
const brands = () => [...new Set(A.ALL.map(p => p.marca))].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
// Orden en que se ven en el catálogo público (se cambia en Marcas)
const pubOrder = () => [...new Set(A.ALL.map(p => p.marca))];
const prodsOf = b => (A.BR[A.slug(b)]?.productos || []);
const getP = (b, c) => A.ALL.find(p => p.marca === b && String(p.codigo) === String(c));
const mb = b => b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const when = t => t ? new Date(t).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }) : 'nunca';
const ago = t => { if (!t) return 'nunca'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : when(t) };
const cap = t => String(t || '').trim().charAt(0).toUpperCase() + String(t || '').trim().slice(1);
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const TITLES = {
  inicio: ['Inicio', 'Lo que falta para tener tu catálogo completo'],
  productos: ['Modelos', 'Toca un modelo para editarlo. Los cambios se guardan solos.'],
  conjuntos: ['Conjuntos', 'Todos los conjuntos de la marca: fotos, nombre, crear y eliminar'],
  fotos: ['Subir fotos', 'Suelta una carpeta: cada foto se asigna sola por su código'],
  hoja: ['Hoja de Google', 'Trae marcas y modelos desde tu Google Sheets'],
  marcas: ['Marcas', 'Orden en el catálogo, exportar y quitar marcas'],
  descuentos: ['Descuentos', 'Descuento de conjuntos y precio de los modelos en oferta'],
  tienda: ['Mi tienda', 'Nombre, logo, portada, contacto y color de tu catálogo']
};
const ICO = {
  descuentos: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  conjuntos: '<rect x="3" y="6" width="11" height="14" rx="2"/><path d="M10 3h9a2 2 0 0 1 2 2v12"/>',
  productos: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  fotos: '<rect x="3" y="5" width="18" height="15" rx="2"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-8 8"/>',
  hoja: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/>',
  marcas: '<path d="M20 12 12 20l-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  tienda: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9h16v2a3 3 0 0 1-5.3 1.9A3 3 0 0 1 12 14a3 3 0 0 1-2.7-1.1A3 3 0 0 1 4 11z"/><path d="M5 14v6h14v-6"/>'
};
const svg = (p, c = 'ico') => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

// ======================= montaje =======================
export function init(api) {
  A = api;
  const css = document.createElement('style'); css.textContent = CSS; document.head.append(css);
  root = document.createElement('section'); root.id = 'panel'; root.hidden = true; root.setAttribute('aria-label', 'Panel de administración');
  root.innerHTML = SHELL; document.body.append(root);
  bind(); loadAjustes();
}
export function open() { root.hidden = false; document.documentElement.style.overflow = 'hidden'; if (!S.brand) S.brand = brands()[0] || ''; refresh(); loadEquipo() }
let eqLoaded = false;
async function loadEquipo() { if (eqLoaded) return; eqLoaded = true; try { S.equipo = await A.getEquipo(); const t = $('#tMails'); if (t && !t.value) t.value = (S.equipo || []).join('\n') } catch (err) { S.equipo = [] } }
export function close() { flushFields(); closeDrawer(); root.hidden = true; document.documentElement.style.overflow = ''; A.closed() }
export function refresh() {
  if (!root || root.hidden) return;
  root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-current', b.dataset.tab === S.tab ? 'page' : 'false'));
  root.querySelectorAll('.pv').forEach(v => v.hidden = v.id !== 'v-' + S.tab);
  $('#who').textContent = A.user?.email || '';
  const [t, sub] = TITLES[S.tab]; $('#ttl').textContent = t; $('#sub').textContent = sub;
  const miss = A.ALL.filter(p => !p.imgs.length).length; const bd = $('#nbFotos'); bd.textContent = miss || ''; bd.hidden = !miss;
  const bs = brands(); if (!bs.includes(S.brand)) S.brand = bs[0] || '';
  const fill = () => { for (const sel of root.querySelectorAll('.bsel')) { const v = bs.includes(sel.value) ? sel.value : S.brand; sel.innerHTML = bs.map(b => `<option${b === v ? ' selected' : ''}>${e(b)}</option>`).join('') || '<option value="">Sin marcas</option>' } };
  brandName(); fill(); ({ inicio: vInicio, hoja: vHoja, fotos: vFotos, productos: vProductos, conjuntos: vConjuntos, marcas: vMarcas, descuentos: vDesc, tienda: vTienda })[S.tab]?.(); fill();
  if (S.tab === 'productos') drawRows();
  if (S.dr && !S.dr.isNew && !getP(S.dr.brand, S.dr.code) && !(S.dr.pend && getP(S.dr.brand, S.dr.pend))) closeDrawer();
  else if (S.dr && !root.querySelector('#drawer').contains(document.activeElement)) drawDrawer();
}
async function loadAjustes() { try { S.aj = await A.getAjustes() || {} } catch (err) { S.aj = {}; S.ajErr = A.errMsg(err) } refresh() }
function go(tab, extra = {}) { flushFields(); Object.assign(S, extra); S.tab = tab; if (tab === 'productos') { S.sel = new Set(); S.shownRows = 80 } refresh(); $('.main').scrollTop = 0 }

// ======================= guardado (cola por marca + estado visible) =======================
const chain = {}, local = {}; let saving = 0;
function setSave(st) {
  const el = $('#saveSt'); if (!el) return;
  if (st === 'saving') { saving++; el.className = 'savest busy'; el.textContent = 'Guardando…' }
  else { saving = Math.max(0, saving - 1); if (st === 'err') { el.className = 'savest err'; el.textContent = 'No se guardó' } else if (!saving) { el.className = 'savest ok'; el.textContent = '✓ Guardado' } }
}
function mutate(brand, fn, extraFn) {
  const k = A.slug(brand); setSave('saving');
  chain[k] = (chain[k] || Promise.resolve()).catch(() => { }).then(async () => {
    const srv = A.BR[k], loc = local[k];
    const base = loc && loc.updated >= (srv?.updated || 0) ? loc : srv;
    const next = fn(JSON.parse(JSON.stringify(base?.productos || [])));
    const orden = srv?.orden ?? base?.orden ?? Object.keys(A.BR).length + 1;
    await A.saveBrand(brand, next, { orden, ...(extraFn ? extraFn(srv || {}) : {}) });
    local[k] = { updated: Date.now(), productos: next, orden };
  });
  chain[k].then(() => setSave('ok'), () => setSave('err'));
  return chain[k];
}
const strip = p => { const { _id, _s, _cat, _tags, _gen, marca, ...r } = p; return r };
function patch(brand, code, fn) { return mutate(brand, ps => ps.map(p => String(p.codigo) === String(code) ? fn({ ...p }) : p)).catch(err => { toast(A.errMsg(err), true); throw err }) }

// ======================= Inicio =======================
// ---------- stock de Bsale ----------
const SK = { busy: false, msg: '' };
function stockHTML() {
  const st = A.stock(), P = A.ALL, withSku = P.filter(p => p.skus && Object.keys(p.skus).length), nSku = withSku.reduce((a, p) => a + Object.keys(p.skus).length, 0);
  const off = withSku.filter(p => A.stockOf(p) === false).length, known = st.map ? Object.keys(st.map).length : 0;
  return `<div class="card stockc">
    <div class="row sb"><div><b class="eh">Stock de Bsale · TIENDAS PG</b><p class="note" style="margin:2px 0 0">Cada SKU (color + talla) se muestra como Disponible o No disponible. Se actualiza solo con cada venta${st.at ? ` · último cambio ${ago(st.at)}` : ''}${st.chk ? ` · revisión automática ${ago(st.chk)}${Date.now() - st.chk > 5 * 60000 ? ' ⚠ (lleva más de 5 min sin revisar)' : ''}` : ''}.</p></div>
      <button class="btn" data-act="stockFull" ${SK.busy ? 'disabled' : ''}>${SK.busy ? '<span class="spin"></span> Sincronizando…' : 'Sincronizar todo el stock ahora'}</button></div>
    <div class="kpis sm"><div><b>${nSku.toLocaleString('es')}</b><span>SKU en tu hoja</span></div><div><b>${known.toLocaleString('es')}</b><span>SKU con stock leído</span></div><div><b>${off}</b><span>modelos no disponibles</span></div></div>
    <details class="teamset"${S.teamOpen ? ' open' : ''}><summary><b>🔒 Cantidades para el equipo</b> <span class="note">· ${A.stockQ.map ? `${Object.keys(A.stockQ.map).length.toLocaleString('es')} SKU con cantidad · se muestra «${A.stockQ.tope}+» desde ${A.stockQ.tope}` : 'aún sin cantidades: pulsa «Sincronizar todo el stock ahora»'}</span></summary>
      <p class="note">Quien inicie sesión con un correo de esta lista ve en el catálogo cuántas unidades quedan (por ejemplo «4 unid.» o «${A.stockQ.tope}+»). Los clientes siguen viendo solo Disponible / No disponible. Las vendedoras no pueden editar nada. Para entrar usan el enlace «Acceso del equipo» al pie del catálogo.</p>
      <div class="grid2"><label class="fld"><span>Mostrar «N+» desde</span><input class="inp" type="number" min="1" max="99" id="tTope" value="${A.stockQ.tope}"></label><span></span></div>
      <label class="fld"><span>Correos del equipo (uno por línea)</span><textarea class="inp" id="tMails" rows="3" placeholder="vendedora1@gmail.com&#10;vendedora2@gmail.com">${e((S.equipo || []).join('\n'))}</textarea></label>
      <div class="row" style="gap:10px"><button class="btn" data-act="teamSave">Guardar</button><span class="note" id="tMsg"></span></div>
    </details>
    ${!nSku ? '<p class="warnbox">Tus modelos aún no tienen SKU guardados. Sincroniza tu hoja (columna <b>Sku</b>) para vincular cada talla y color con Bsale.</p>' : ''}
    ${SK.msg ? `<p class="${SK.err ? 'warnbox' : 'note'}">${SK.msg}</p>` : ''}
    ${nSku && known ? (() => { const miss = withSku.flatMap(p => Object.keys(p.skus)).filter(k => st.map[k.trim().toUpperCase()] === undefined); return miss.length ? `<p class="note">${plural(miss.length, 'SKU de tu hoja no aparece', 'SKU de tu hoja no aparecen')} en Bsale (se muestran como disponibles): ${miss.slice(0, 6).map(e).join(', ')}${miss.length > 6 ? '…' : ''}</p>` : '' })() : ''}
  </div>`;
}
async function stockFull() {
  SK.busy = true; SK.err = false; SK.msg = 'Leyendo el stock de Bsale…'; refresh();
  if (!window.__FAKE_BSALE) return stockFullServer();
  const map = {}, qmap = {}; let offset = 0, n = 0;
  try {
    for (let i = 0; i < 400; i++) {
      let j;
      if (window.__FAKE_BSALE) j = await window.__FAKE_BSALE(offset, A.ALL);
      else { const tok = await A.user?.getIdToken?.(); const r = await fetch(`/api/stock?offset=${offset}`, { headers: tok ? { authorization: 'Bearer ' + tok } : {} }).catch(() => null);
        if (!r) throw new Error('Sin conexión');
        if (r.status === 404 || !(r.headers.get('content-type') || '').includes('json')) throw new Error('Falta subir la carpeta «functions» a GitHub (mira la guía, sección Stock de Bsale)');
        j = await r.json(); if (!r.ok || j.error) throw new Error(j.error || 'Bsale no respondió') }
      for (const it of j.items || []) { const k = String(it.sku || '').trim().toUpperCase(); if (k) { map[k] = Math.max(map[k] ?? 0, it.disp ? 1 : 0); if (it.qty !== undefined) qmap[k] = Math.min(A.stockQ.tope, (qmap[k] || 0) + Math.max(0, +it.qty || 0)) } }
      n += (j.items || []).length; SK.msg = `Leyendo el stock de Bsale… ${n.toLocaleString('es')} SKU`; const el = root.querySelector('.stockc'); if (el) el.outerHTML = stockHTML();
      if (j.next == null) break; offset = j.next;
    }
    await A.saveStock(map);
    if (Object.keys(qmap).length) { try { await A.saveStockQ(qmap) } catch (err) { SK.msg = 'Stock guardado, pero las cantidades del equipo no: ' + e(A.errMsg(err)) + ' (publica las reglas nuevas de Firestore).'; SK.err = true } }
    SK.msg = `✓ Stock actualizado: ${Object.keys(map).length.toLocaleString('es')} SKU de TIENDAS PG, ${Object.values(map).filter(v => !v).length.toLocaleString('es')} no disponibles.`;
  } catch (err) { SK.err = true; SK.msg = e(err.message || String(err)) }
  SK.busy = false; refresh();
}
// La sincronización la hace el servidor (/api/stock-sync) en tandas: guarda repartido y solo lo que cambió
async function stockFullServer() {
  try {
    let n = 0;
    for (let i = 0; i < 80; i++) {
      const tok = await A.user?.getIdToken?.();
      const r = await fetch('/api/stock-sync?mode=full', { headers: tok ? { authorization: 'Bearer ' + tok } : {} }).catch(() => null);
      if (!r) throw new Error('Sin conexión');
      if (r.status === 404 || !(r.headers.get('content-type') || '').includes('json')) throw new Error('Falta subir la carpeta «functions» (con stock-sync.js) a la raíz del repositorio');
      const j = await r.json(); if (!r.ok || !j.ok) throw new Error(j.error || 'Bsale no respondió');
      n += j.cambios || 0;
      if (j.fullDone) { SK.msg = `✓ Stock actualizado: ${(j.skus || 0).toLocaleString('es')} SKU de TIENDAS PG revisados · ${n.toLocaleString('es')} cambios guardados.`; break }
      SK.msg = `Leyendo el stock de Bsale… ${(j.fullOff || 0).toLocaleString('es')} de ${(j.fullTotal || 0).toLocaleString('es')}`; const el = root.querySelector('.stockc'); if (el) el.outerHTML = stockHTML();
    }
  } catch (err) { SK.err = true; SK.msg = e(err.message || String(err)) }
  SK.busy = false; refresh();
}
// ---------- estado de la web (temporada) ----------
function estadoHTML() {
  const t = A.tcfg(), P = A.ALL, why = P.map(p => A.tempWhy(p, t));
  const c = k => why.filter(w => w === k).length, tot = why.filter(Boolean).length;
  return `<div class="card estado${t.activa ? ' on' : ''}">
    <div class="row sb"><div><b class="eh">Estado de la web</b><p class="note" style="margin:2px 0 0">Activa una temporada y aparece una pestaña especial en el catálogo.</p></div>
      <label class="switch big"><input type="checkbox" data-web="activa" ${t.activa ? 'checked' : ''}><i></i><span>${t.activa ? `✦ ${e(t.nombre)} activo` : `${e(t.nombre)} apagado`}</span></label></div>
    <div class="egrid">
      <label class="fld"><span>Nombre de la pestaña</span><input class="inp" data-web="nombre" maxlength="30" value="${e(t.nombre)}"></label>
      <label class="fld"><span>Texto a buscar en la columna «Estado» (C) de tu hoja</span><input class="inp" data-web="clave" maxlength="40" value="${e(t.clave)}"></label>
      <label class="chk"><input type="checkbox" data-web="amarillos" ${t.amarillos ? 'checked' : ''}>Incluir también los modelos que tienen color amarillo</label>
      <label class="chk"><input type="checkbox" data-web="cuenta" ${t.cuenta !== false ? 'checked' : ''}>Mostrar cuenta regresiva en la franja («Faltan 9 días para ${e(t.nombre)}»)</label>
      <label class="fld"><span>Fecha de la celebración ${/a[ñn]o\s*nuevo/i.test(t.nombre) ? '(vacío = 1 de enero)' : '(sin fecha no se muestra la cuenta)'}</span><input class="inp" type="date" data-web="fecha" value="${e(t.fecha || '')}"></label>
      <label class="chk"><input type="checkbox" data-web="fija" ${t.fija !== false ? 'checked' : ''}>Mantener la franja amarilla visible arriba al bajar por el catálogo</label>
    </div>
    ${A.webErr?.() ? `<p class="warnbox"><b>Falta un paso:</b> la web no puede leer este estado (${e(A.webErr())}). Copia el archivo <b>firestore.rules</b> de la última actualización en Firebase → Firestore Database → Reglas y pulsa <b>Publicar</b>. Mientras tanto, la pestaña no aparece en el catálogo.</p>` : ''}
    ${t.activa && !tot ? `<p class="warnbox">Está activo, pero <b>ningún modelo entra</b>, así que la pestaña no se muestra. Sincroniza tu hoja (para leer la columna Estado) o agrega modelos a mano.</p>` : ''}
    <p class="ecount">${(() => { const inn = P.filter(p => A.tempWhy(p, t)); const wf = inn.filter(p => (p.imgsT || []).length).length; return inn.length ? `Fotos de temporada: <b>${wf} de ${inn.length}</b> modelos tienen foto propia (los demás muestran su foto amarilla o la principal). Agrégalas en la ficha de cada modelo o en <b>Fotos</b> marcando «Subir como fotos de ${e(t.nombre)}».` : '' })()}</p>
    <p class="ecount"><b>${plural(tot, 'modelo entra', 'modelos entran')}</b> en la pestaña: ${c('etiqueta')} por la etiqueta «${e(t.clave)}», ${c('amarillo')} por color amarillo${c('manual') ? `, ${c('manual')} agregados a mano` : ''}. <button class="lnkb" data-go="productos" data-fil="temp">Ver cuáles</button></p>
  </div>`;
}
function vInicio() {
  const P = A.ALL, sheets = S.aj.sheets || [];
  const n = { foto: P.filter(p => !p.imgs.length).length, auto: P.filter(p => !p.categoria).length, precio: P.filter(p => !p.precio).length, out: P.filter(p => p.agotado || p.agotadoColores?.length || p.agotadoTallas?.length).length, hid: P.filter(p => p.oculto).length, dsc: P.filter(p => p.descontinuado && !p.oculto).length };
  const tasks = [
    !P.length && ['Agrega tus primeros modelos', 'Vincula tu hoja de Google o crea un modelo a mano.', [['Vincular hoja', 'hoja'], ['+ Nuevo modelo', '', 'new']]],
    !sheets.length && P.length && ['Vincula tu hoja de Google', 'Así actualizas marcas y modelos desde Google Sheets con un clic.', [['Vincular hoja', 'hoja']]],
    n.foto && [`${plural(n.foto, 'modelo sin foto', 'modelos sin foto')}`, 'Suelta una carpeta con fotos nombradas por código y se asignan solas.', [['Subir fotos', 'fotos'], ['Ver cuáles', 'productos', '', 'nofoto']]],
    n.auto && [`${plural(n.auto, 'categoría por revisar', 'categorías por revisar')}`, 'Se detectaron por el nombre. Confírmalas o corrígelas: así funcionan bien los «Modelos similares».', [['Revisar', 'productos', '', 'auto']]],
    SHOWP && n.precio && [`${plural(n.precio, 'modelo sin precio', 'modelos sin precio')}`, 'Selecciona varios y ponles precio de una sola vez.', [['Poner precios', 'productos', '', 'noprecio']]],
    n.dsc && [`${plural(n.dsc, 'modelo descontinuado visible', 'modelos descontinuados visibles')}`, 'Salen al final del catálogo con la etiqueta «Descontinuado». Si prefieres no mostrarlos, ocúltalos con un clic (puedes deshacerlo).', [['Ocultarlos', '', 'hideDsc'], ['Ver cuáles', 'productos', '', 'dsc']]],
    sheets.length && [`Hoja sincronizada ${ago(S.aj.lastSync)}`, 'Si cambiaste algo en tu Google Sheets, tráelo al catálogo.', [['Sincronizar ahora', '', 'sync']]]
  ].filter(Boolean);
  $('#v-inicio').innerHTML = `
  <p class="hello">Hola${A.user?.displayName ? ', ' + e(A.user.displayName.split(' ')[0]) : ''} 👋</p>
  <div class="kpis">
    <div><b>${brands().length}</b><span>marcas</span></div>
    <div><b>${P.length}</b><span>modelos</span></div>
    <div><b>${P.length ? Math.round((P.length - n.foto) / P.length * 100) : 0}%</b><span>con foto</span><i class="bar"><i style="width:${P.length ? (P.length - n.foto) / P.length * 100 : 0}%"></i></i></div>
    <div><b>${n.out}</b><span>con agotados</span></div>
    <div><b>${n.hid}</b><span>ocultos</span></div>
  </div>
  <div class="card ecart"><div class="row sb"><div><b class="eh">🛍 Carrito «Mi selección»</b><p class="note" style="margin:2px 0 0">${A.web?.().carrito === false ? 'Apagado: los clientes ven las prendas, tallas y colores, pero no el botón Agregar ni Mi selección.' : 'Encendido: los clientes pueden armar su selección y enviarla por WhatsApp.'}</p></div><label class="switch"><input type="checkbox" data-webcart ${A.web?.().carrito === false ? '' : 'checked'}><i></i><span>${A.web?.().carrito === false ? 'Apagado' : 'Encendido'}</span></label></div></div>
  <div class="card ecart"><div class="row sb"><div><b class="eh">📦 Solo modelos con stock</b><p class="note" style="margin:2px 0 0">${A.web?.().soloStock === true ? 'Encendido: el catálogo muestra solo los modelos que tienen stock. Los agotados se ocultan solos y vuelven a aparecer cuando entra stock.' : 'Apagado: se muestran todos los modelos del catálogo, también los agotados (nunca los ocultos ni los fuera del catálogo).'}</p></div><label class="switch"><input type="checkbox" data-websolo ${A.web?.().soloStock === true ? 'checked' : ''}><i></i><span>${A.web?.().soloStock === true ? 'Encendido' : 'Apagado'}</span></label></div></div>
  <div class="tasks">${tasks.map(([t, d, acts], i) => `<div class="task${i === 0 ? ' first' : ''}"><div><b>${e(t)}</b><p>${e(d)}</p></div><div class="row">${acts.map(([l, tab, act, fil], j) => `<button class="btn${j ? ' ghost' : ''}" ${tab ? `data-go="${tab}"` : ''} ${act ? `data-act="${act}"` : ''} ${fil ? `data-fil="${fil}"` : ''}>${e(l)}</button>`).join('')}</div></div>`).join('')}
  ${!n.foto && !n.auto && (!SHOWP || !n.precio) && P.length ? '<div class="task done"><b>✓ Todo al día</b><p>Todos los modelos tienen foto y categoría.</p></div>' : ''}</div>
  <div class="hgrid">${estadoHTML()}${stockHTML()}</div>
  ${S.ajErr ? `<p class="bad">No pude leer los ajustes: ${e(S.ajErr)} Revisa que las reglas de Firestore incluyan «ajustes» (ver README).</p>` : ''}`;
}

// ======================= Modelos: lista =======================
const busy = {};
// Listas de categorías y etiquetas: se calculan una vez por cada cambio de datos
const memoAll = f => { let src = null, v; return () => { if (src !== A.ALL) { src = A.ALL; v = f() } return v } };
const allCats = memoAll(() => [...new Set([...A.CATS_BASE, ...A.ALL.map(p => p._cat || A.catOf(p))])].sort((a, b) => a.localeCompare(b, 'es')));
const allTags = memoAll(() => [...new Set([...A.TAGS_BASE, ...A.ALL.flatMap(p => p._tags || A.tagsOf(p))])].sort((a, b) => a.localeCompare(b, 'es')));
const FILS = [['', 'Todos', () => true], ['nofoto', 'Sin foto', p => !p.imgs.length], ['auto', 'Por revisar', p => !p.categoria], ...(SHOWP ? [['noprecio', 'Sin precio', p => !p.precio]] : []), ['oferta', 'En oferta', p => p.oferta], ['temp', '✦ Temporada', p => !!A.tempWhy(p)], ['nodisp', 'No disponibles (Bsale)', p => A.stockOf(p) === false], ['agotado', 'Agotados', p => p.agotado || p.agotadoColores?.length || p.agotadoTallas?.length], ['dsc', 'Descontinuados', p => p.descontinuado || p.descColores?.length || p.descTallas?.length], ['oculto', 'Ocultos', p => p.oculto]];
function vProductos() {
  const v = $('#v-productos');
  if (!v.dataset.built) {
    v.dataset.built = 1;
    v.innerHTML = `
    <div class="mtools">
      <select class="bsel sel" id="pBrand" aria-label="Marca"></select>
      <label class="srch">${svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')}<input id="pQ" type="search" placeholder="Buscar código o nombre" aria-label="Buscar modelo"></label>
      <select class="sel" id="pCat" aria-label="Categoría"></select>
      <select class="sel" id="pGen" aria-label="Público"></select>
      <button class="btn" data-act="new">+ Nuevo modelo</button>
    </div>
    <div class="fchips" id="pFils" role="group" aria-label="Filtrar"></div>
    <div class="row sb"><span class="note" id="pCount"></span><button class="lnkb" id="pAll">Seleccionar todos</button></div>
    <div id="pList" class="mlist"></div><div class="row center"><button class="btn ghost" id="pMore" hidden>Ver más</button></div>
    <p class="note tip">Consejo: arrastra una foto sobre un modelo para agregársela, o marca varios ☐ para cambiarlos a la vez.</p>`;
    $('#pQ').addEventListener('input', ev => { S.q = ev.target.value; S.sel = new Set(); S.shownRows = 80; drawRows() });
    $('#pCat').addEventListener('change', ev => { S.cat = ev.target.value; S.sel = new Set(); S.shownRows = 80; drawRows() });
    $('#pGen').addEventListener('change', ev => { S.gen = ev.target.value; S.sel = new Set(); S.shownRows = 80; drawRows() });
    $('#pBrand').addEventListener('change', ev => { S.brand = ev.target.value; S.sel = new Set(); S.shownRows = 80; drawRows() });
    $('#pMore').addEventListener('click', () => { S.shownRows += 80; drawRows() });
    $('#pAll').addEventListener('click', () => { const l = visible(); const all = l.every(p => S.sel.has(String(p.codigo))); S.sel = all ? new Set() : new Set(l.map(p => String(p.codigo))); drawRows() });
    const pl = $('#pList');
    pl.addEventListener('dragover', ev => { const r = ev.target.closest('.mcard'); if (!r) return; ev.preventDefault(); pl.querySelectorAll('.over').forEach(x => x !== r && x.classList.remove('over')); r.classList.add('over') });
    pl.addEventListener('dragleave', ev => { const r = ev.target.closest('.mcard'); if (r && !r.contains(ev.relatedTarget)) r.classList.remove('over') });
    pl.addEventListener('drop', ev => { const r = ev.target.closest('.mcard'); if (!r) return; ev.preventDefault(); r.classList.remove('over'); const fs = [...ev.dataTransfer.files].filter(isImg); if (fs.length) addTo(r.dataset.code, fs) });
    pl.addEventListener('change', ev => { const c = ev.target.closest('input[data-pick]'); if (c) { c.checked ? S.sel.add(c.dataset.pick) : S.sel.delete(c.dataset.pick); c.closest('.mcard').classList.toggle('picked', c.checked); drawBulk() } });
  }
  $('#pQ').value = S.q;
}
function visible() {
  const f = (FILS.find(x => x[0] === S.fil) || FILS[0])[2];
  return A.ALL.filter(p => p.marca === S.brand && qHit(p) && (!S.cat || (p._cat || A.catOf(p)) === S.cat) && (!S.gen || (p._gen || A.genOf(p)) === S.gen) && f(p));
}
// Búsqueda por palabras (en cualquier orden): código, nombre, línea y colores
function qHit(p) { const w = A.norm(S.q.trim()).split(/\s+/).filter(Boolean); if (!w.length) return true; const t = A.norm([p.codigo, p.nombre, p.linea, (p.colores || []).map(c => c.n).join(' '), Object.keys(p.skus || {}).join(' ')].join(' ')); return w.every(x => t.includes(x)) }
function otherBrandHits() { if (!S.q.trim()) return ''; const by = {}; for (const p of A.ALL) if (p.marca !== S.brand && qHit(p)) by[p.marca] = (by[p.marca] || 0) + 1; const ks = Object.keys(by); return ks.length ? `<p class="note" style="margin-top:10px">También aparece en: ${ks.slice(0, 6).map(b => `<button class="lnkb" data-brandjump="${e(b)}">${e(b)} (${by[b]})</button>`).join(' · ')}</p>` : ''
}
function drawRows() {
  if (!$('#pList')) return;
  S.brand = $('#pBrand')?.value || S.brand;
  const inB = A.ALL.filter(p => p.marca === S.brand);
  const cats = [...new Set(inB.map(p => A.catOf(p)))].sort((x, y) => x.localeCompare(y, 'es'));
  if (S.cat && !cats.includes(S.cat)) S.cat = '';
  $('#pCat').innerHTML = `<option value="">Todas las categorías</option>` + cats.map(c => `<option${c === S.cat ? ' selected' : ''}>${e(c)}</option>`).join('');
  const gens = A.GENS.filter(g => inB.some(p => A.genOf(p) === g[0])); if (S.gen && !gens.some(g => g[0] === S.gen)) S.gen = '';
  $('#pGen').hidden = gens.length < 2 && !S.gen;
  $('#pGen').innerHTML = `<option value="">Todo público</option>` + gens.map(([k, l]) => `<option value="${e(k)}"${k === S.gen ? ' selected' : ''}>${e(l)}</option>`).join('');
  $('#pFils').innerHTML = FILS.map(([k, l, f]) => { const n = inB.filter(f).length; return (k && !n) ? '' : `<button class="fchip" data-fil-set="${k}" aria-pressed="${S.fil === k}">${l} <em>${n}</em></button>` }).join('');
  const l = visible();
  $('#pCount').textContent = plural(l.length, 'modelo', 'modelos');
  $('#pAll').textContent = l.length && l.every(p => S.sel.has(String(p.codigo))) ? 'Quitar selección' : `Seleccionar los ${l.length}`;
  $('#pAll').hidden = !l.length;
  $('#pMore').hidden = l.length <= S.shownRows;
  $('#pList').innerHTML = l.slice(0, S.shownRows).map(p => {
    const c = String(p.codigo), auto = !p.categoria, nOut = (p.agotadoColores?.length || 0) + (p.agotadoTallas?.length || 0), im = p.imgs[0], pk = S.sel.has(c);
    return `<div class="mcard${pk ? ' picked' : ''}${p.oculto ? ' hid' : ''}${S.dr?.code === c ? ' act' : ''}" data-code="${e(c)}">
      <label class="pick" title="Seleccionar"><input type="checkbox" data-pick="${e(c)}" ${pk ? 'checked' : ''} aria-label="Seleccionar ${e(c)}"></label>
      <button class="mopen" data-open="${e(c)}" aria-label="Editar ${e(p.nombre)}">
        <span class="mth">${im ? `<img src="${e(A.imgUrl(im.t))}" alt="" loading="lazy">` : svg(ICO.fotos, 'ico mute')}${busy[c] ? '<span class="spin"></span>' : ''}${p.imgs.length > 1 ? `<em>${p.imgs.length}</em>` : ''}</span>
        <span class="mtx"><span class="cd">${e(c)}</span><b>${e(p.nombre)}</b>
          <span class="mmeta"><span class="${auto ? 'catauto' : 'catok'}">${e(A.catOf(p))}${auto ? ' ?' : ''}</span> <span class="genl">· ${e(A.GENS.find(g => g[0] === A.genOf(p))?.[1] || '')}</span>${p.precio ? ` · ${e(A.money(p.precio))}` : ' · <span class="mute">sin precio</span>'}</span>
          <span class="pills">${p.agotado ? '<span class="pill out">Agotado</span>' : nOut ? `<span class="pill out">${nOut} agotado${nOut > 1 ? 's' : ''}</span>` : ''}${p.oferta ? '<span class="pill ofp">Oferta</span>' : ''}${A.tempWhy(p) ? '<span class="pill tpp">✦</span>' : ''}${A.stockOf(p) === false ? '<span class="pill hidp">No disponible</span>' : ''}${p.descontinuado ? '<span class="pill dscp">Descontinuado</span>' : (p.descColores?.length || p.descTallas?.length) ? `<span class="pill dscp">${(p.descColores?.length || 0) + (p.descTallas?.length || 0)} desc.</span>` : ''}${p.oculto ? '<span class="pill hidp">Oculto</span>' : ''}</span></span>
      </button>
    </div>` }).join('') || `<div class="empty2">${inB.length ? 'Ningún modelo coincide con ese filtro.' : 'Esta marca aún no tiene modelos.'}${otherBrandHits()}<br><button class="btn" data-act="new">+ Nuevo modelo</button></div>`;
  drawBulk();
}

// ======================= Modelos: acciones en grupo =======================
const BULK = [['', 'Elige qué cambiar…'], ['cat', 'Cambiar categoría'], ['tag+', 'Agregar etiqueta'], ['tag-', 'Quitar etiqueta'], ...(SHOWP ? [['price', 'Poner precio'], ['priceMay', 'Poner precio por mayor']] : []), ['of+', 'Poner en oferta'], ['of-', 'Quitar de oferta'], ['tp+', 'Agregar a la temporada'], ['tp-', 'Quitar de la temporada'], ['tp0', 'Temporada: volver a automático'], ['out', 'Marcar agotado'], ['in', 'Marcar disponible'], ['gen', 'Cambiar público (Mujer, Varón…)'], ['dsc+', 'Marcar descontinuado'], ['dsc-', 'Quitar descontinuado'], ['hide', 'Ocultar del catálogo'], ['show', 'Mostrar en el catálogo'], ['auto', 'Confirmar categoría detectada'], ['del', 'Eliminar modelos']];
function drawBulk() {
  const n = S.sel.size, el = $('#bulk'); el.hidden = !n || S.tab !== 'productos'; if (el.hidden) return;
  const k = S.bulkKind, needsTxt = ['cat', 'tag+', 'tag-', 'of+'].includes(k), needsNum = ['price', 'priceMay'].includes(k);
  el.innerHTML = `<b>${plural(n, 'seleccionado', 'seleccionados')}</b>
    <select class="sel" id="bKind" aria-label="Acción">${BULK.map(([v, l]) => `<option value="${v}"${v === k ? ' selected' : ''}>${l}</option>`).join('')}</select>
    ${needsTxt ? `<input class="inp" id="bVal" ${k === 'of+' ? '' : `list="${k === 'cat' ? 'dlCats' : 'dlTags'}"`} placeholder="${k === 'cat' ? 'Ej. Brasier' : k === 'of+' ? 'Texto opcional: 2x1, Liquidación…' : 'Ej. Encaje'}">` : ''}
    ${k === 'gen' ? `<select class="sel" id="bVal">${A.GENS.map(([v, l]) => `<option value="${e(v)}">${e(l)}</option>`).join('')}</select>` : ''}
    ${needsNum ? `<input class="inp" id="bVal" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00">` : ''}
    <button class="btn${k === 'del' ? ' dangerb' : ''}" data-bulk-go ${k ? '' : 'disabled'}>${k === 'del' ? 'Eliminar' : 'Aplicar'}</button>
    <button class="lnkb" data-bulk-cancel>Cancelar</button>`;
  $('#dlCats').innerHTML = allCats().map(c => `<option value="${e(c)}">`).join(''); $('#dlTags').innerHTML = allTags().map(c => `<option value="${e(c)}">`).join('');
  $('#bKind').onchange = ev => { S.bulkKind = ev.target.value; drawBulk(); $('#bVal')?.focus() };
}
async function bulkGo() {
  const codes = new Set(S.sel), b = S.brand, k = S.bulkKind, v = $('#bVal')?.value?.trim(); let fn;
  const num = parseFloat(String(v || '').replace(',', '.'));
  if (['cat', 'tag+', 'tag-'].includes(k) && !v) return toast('Escribe el valor', true);
  if (['price', 'priceMay'].includes(k) && isNaN(num)) return toast('Escribe el precio', true);
  const before = prodsOf(b).filter(p => codes.has(String(p.codigo))).map(p => JSON.parse(JSON.stringify(p)));
  if (k === 'cat') fn = p => ({ ...p, categoria: cap(v) });
  if (k === 'tag+' || k === 'tag-') fn = p => { const t = new Set(A.tagsOf(p)); k === 'tag+' ? t.add(cap(v)) : t.delete(cap(v)); return { ...p, etiquetas: [...t] } };
  if (k === 'price') fn = p => ({ ...p, precio: Math.round(num * 100) / 100 });
  if (k === 'priceMay') fn = p => ({ ...p, precioMay: Math.round(num * 100) / 100 });
  if (k === 'out') fn = p => ({ ...p, agotado: true });
  if (k === 'in') fn = p => ({ ...p, agotado: false, agotadoColores: [], agotadoTallas: [] });
  if (k === 'gen') fn = p => ({ ...p, genero: v });
  if (k === 'of+') fn = p => ({ ...p, oferta: String(v || '').trim().slice(0, 30) || true });
  if (k === 'of-') fn = p => ({ ...p, oferta: false });
  if (k === 'tp+') fn = p => ({ ...p, temp: true });
  if (k === 'tp-') fn = p => ({ ...p, temp: false });
  if (k === 'tp0') fn = p => { const { temp, ...r } = p; return r };
  if (k === 'dsc+') fn = p => ({ ...p, descontinuado: true, descColores: [], descTallas: [] });
  if (k === 'dsc-') fn = p => ({ ...p, descontinuado: false, descColores: [], descTallas: [] });
  if (k === 'hide') fn = p => ({ ...p, oculto: true });
  if (k === 'show') fn = p => ({ ...p, oculto: false });
  if (k === 'auto') fn = p => ({ ...p, categoria: A.catOf(p), etiquetas: A.tagsOf(p) });
  try {
    if (k === 'del') await mutate(b, ps => ps.filter(p => !codes.has(String(p.codigo))));
    else await mutate(b, ps => ps.map(p => codes.has(String(p.codigo)) ? fn(p) : p));
    S.sel = new Set(); S.bulkKind = ''; drawRows();
    toast(k === 'del' ? `${plural(codes.size, 'modelo eliminado', 'modelos eliminados')}` : `${plural(codes.size, 'modelo actualizado', 'modelos actualizados')}`, false, () => restore(b, before));
  } catch (err) { }
}
function restore(b, before) { const m = new Map(before.map(p => [String(p.codigo), p])); return mutate(b, ps => { const have = new Set(ps.map(p => String(p.codigo))); return [...ps.map(p => m.get(String(p.codigo)) || p), ...before.filter(p => !have.has(String(p.codigo)))] }).then(() => toast('Cambios deshechos')) }

// ======================= Modelos: editor lateral =======================
function openDrawer(brand, code) { flushFields(); flushAllOrd(); S.tpick = false; S.dupOpen = false; S.dr = { brand, code: String(code) }; S.active = String(code); root.querySelector('#drawer').hidden = false; root.classList.add('dopen'); drawDrawer(); root.querySelectorAll('.mcard').forEach(r => r.classList.toggle('act', r.dataset.code === String(code))); setTimeout(() => $('#drawer .dbody').scrollTop = 0) }
function newModel() { flushFields(); S.dr = { brand: S.brand || brands()[0] || '', isNew: true }; root.querySelector('#drawer').hidden = false; root.classList.add('dopen'); drawDrawer(); setTimeout(() => $('#nmCode')?.focus(), 50) }
function closeDrawer() { flushFields(); flushAllOrd(); S.dr = null; const d = root.querySelector('#drawer'); if (d) d.hidden = true; root.classList.remove('dopen'); root.querySelectorAll('.mcard.act').forEach(r => r.classList.remove('act')) }
function navDrawer(dir) { const l = S.tab === 'productos' && S.dr?.brand === S.brand ? visible() : A.ALL.filter(p => p.marca === S.dr.brand); const i = l.findIndex(p => String(p.codigo) === S.dr.code); const n = l[i + dir]; if (n) openDrawer(n.marca, n.codigo) }
// Redibujar el editor sin perder la posición de lectura (antes volvía arriba en cada cambio)
let ddKey = '';
// lista de códigos para «Crear conjunto»: se arma una vez por marca (antes se rehacía con hasta 2000 opciones en cada cambio de foto)
let dlKey = '';
function dlCodes(brand) {
  const ps = prodsOf(brand), k = brand + '|' + ps.length + '|' + (ps[ps.length - 1]?.codigo || '');
  let dl = document.getElementById('dlCodes');
  if (!dl || dlKey !== k) { if (!dl) { dl = document.createElement('datalist'); dl.id = 'dlCodes'; document.body.append(dl) } dl.innerHTML = ps.slice(0, 2000).map(x => `<option value="${e(x.codigo)}">${e(x.nombre)}</option>`).join(''); dlKey = k }
  return '';
}
function drawDrawer() {
  const sc = root?.querySelector('#drawer .dbody'), top = sc ? sc.scrollTop : 0, key = S.dr ? S.dr.brand + '|' + S.dr.code : '';
  drawDrawer0();
  const nb = root?.querySelector('#drawer .dbody'); if (nb && key && key === ddKey && top) nb.scrollTop = top;
  ddKey = key;
}
function drawDrawer0() {
  const d = root.querySelector('#drawer'); if (!S.dr) return;
  if (S.dr.isNew) {
    const bs = brands();
    d.innerHTML = `<div class="dhead"><div class="dtl"><b>Nuevo modelo</b><span class="note">Completa estos datos para crearlo. Luego agregas fotos, precio y lo demás.</span></div><button class="xbtn" data-dclose aria-label="Cerrar">×</button></div>
    <form class="dbody" id="nmForm">
      <label class="fld"><span>Marca</span><select class="sel" id="nmBrand">${bs.map(b => `<option${b === S.dr.brand ? ' selected' : ''}>${e(b)}</option>`).join('')}<option value="__new">+ Nueva marca…</option></select></label>
      <label class="fld" id="nmNewB" hidden><span>Nombre de la nueva marca</span><input class="inp" id="nmBrandNew" placeholder="Ej. Bella Íntima"></label>
      <label class="fld"><span>Código</span><input class="inp" id="nmCode" required placeholder="Ej. 10400" autocomplete="off"></label>
      <label class="fld"><span>Nombre del modelo</span><input class="inp" id="nmName" required placeholder="Ej. Brasier Aurora" autocomplete="off"></label>
      <p class="note" id="nmCat"></p>
      <div class="row"><button class="btn" type="submit">Crear modelo</button><button class="btn ghost" type="button" data-dclose>Cancelar</button></div>
    </form>`;
    const sb = $('#nmBrand'); if (!bs.length) { sb.value = '__new'; $('#nmNewB').hidden = false }
    sb.onchange = () => $('#nmNewB').hidden = sb.value !== '__new';
    $('#nmName').oninput = ev => $('#nmCat').textContent = ev.target.value.trim() ? `Categoría detectada: ${A.autoCat({ nombre: ev.target.value })}` : '';
    return;
  }
  const p = getP(S.dr.brand, S.dr.code); if (!p) return;
  const c = String(p.codigo), tags = A.tagsOf(p), szs = A.sizes(p), auto = !p.categoria, cat = A.catOf(p);
  const linked = (S.aj.sheets || []).length;
  const cats = [...new Set([cat, ...['Brasier', 'Strapless', 'Bralette', 'Tanga', 'Hilo', 'Cachetero', 'Trusa', 'Faja', 'Body', 'Top']])];
  d.innerHTML = `<div class="dhead">
      <button class="nbtn" data-dnav="-1" aria-label="Modelo anterior">‹</button>
      <div class="dtl"><span class="cd">${e(c)} · ${e(p.marca)}</span><b>${e(p.nombre)}</b></div>
      <button class="nbtn" data-dnav="1" aria-label="Modelo siguiente">›</button>
      <button class="xbtn" data-dclose aria-label="Cerrar">×</button></div>
    <div class="dbody">
      <section class="dsec"><h4>Fotos <span class="note">${p.imgs.length ? 'La primera es la principal' : 'Aún no tiene fotos'}</span></h4>
        <div class="dphotos" id="dPhotos">${workImgs(p, S.dr.brand).map((im, i, a) => `<figure draggable="true" data-fi="${i}" title="Arrastra para cambiar el orden"><img src="${e(A.imgUrl(im.t))}" alt="" draggable="false">${i ? '' : '<span class="main">Principal</span>'}${(p.colores || []).length ? `<label class="phsel${im.c ? ' on' : ''}" title="Color de esta foto"><span class="dot" style="background:${im.c ? e((p.colores.find(x => A.norm(x.n) === A.norm(im.c))?.h) || A.colHex?.(im.c) || '#ccc') : 'transparent'}"></span><select data-pcol="${i}" aria-label="Color de la foto ${i + 1}"><option value="">${im.c ? 'Sin color' : 'Color…'}</option>${p.colores.map(x => `<option${im.c && A.norm(x.n) === A.norm(im.c) ? ' selected' : ''}>${e(x.n)}</option>`).join('')}${im.c && !p.colores.some(x => A.norm(x.n) === A.norm(im.c)) ? `<option selected>${e(im.c)}</option>` : ''}</select></label>` : im.c ? `<span class="phc">${e(im.c)}</span>` : ''}
          <div class="fbar"><button data-pmove="-1" data-i="${i}" ${i ? '' : 'disabled'} aria-label="Mover a la izquierda">‹</button><button data-pdel="${i}" aria-label="Quitar foto">✕</button><button data-pmove="1" data-i="${i}" ${i < a.length - 1 ? '' : 'disabled'} aria-label="Mover a la derecha">›</button></div></figure>`).join('')}
          ${busy[c] ? '<figure class="up"><span class="spin"></span></figure>' : ''}
          <label class="addph">${svg('<path d="M12 5v14M5 12h14"/>')}<span>Agregar</span><input type="file" accept="image/*" multiple data-dadd></label>
          <label class="addph cam">${svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>')}<span>Cámara</span><input type="file" accept="image/*" capture="environment" data-dadd></label>
        </div><p class="note">También puedes arrastrar fotos aquí o pegarlas con Ctrl + V.</p></section>

      <section class="dsec"><h4>Categoría ${auto ? '<span class="pill auto">detectada automáticamente</span>' : ''}</h4>
        <p class="note" style="margin:-4px 0 8px">Puedes elegir varias (por ejemplo Brasier y Strapless). La marcada con ★ es la principal: toca otra seleccionada dos veces para hacerla principal.</p>
        <div class="chipset">${[...new Set([...cats, ...(p.cats2 || [])])].map(x => { const on = x === cat || (p.cats2 || []).includes(x); return `<button class="cchip${x === cat && !auto ? ' cmain' : ''}" data-togcat="${e(x)}" aria-pressed="${on}">${x === cat && !auto && (p.cats2 || []).length ? '★ ' : ''}${e(x)}</button>` }).join('')}<input class="inp mini" list="dlCats" placeholder="Otra…" data-catother aria-label="Otra categoría"></div>
        ${auto ? `<button class="lnkb" data-setcat="${e(cat)}">✓ Confirmar «${e(cat)}»</button>` : ''}</section>

      <section class="dsec"><h4>Público ${p.genero ? '' : '<span class="pill auto">detectado automáticamente</span>'}</h4>
        <div class="chipset">${A.GENS.map(([k, l]) => `<button class="cchip" data-setgen="${e(k)}" aria-pressed="${A.genOf(p) === k}">${e(l)}</button>`).join('')}</div></section>

      <section class="dsec"><h4>Etiquetas <span class="note">ayudan a encontrar modelos similares</span></h4>
        <div class="chipset">${[...new Set([...tags, ...allTags()])].slice(0, 26).map(t => `<button class="tchip" data-tgl="${e(t)}" aria-pressed="${tags.includes(t)}">${e(t)}</button>`).join('')}<input class="inp mini" list="dlTags" placeholder="+ Nueva" data-tagnew aria-label="Nueva etiqueta"></div></section>

      <section class="dsec"><h4>✦ ${e(A.tcfg().nombre)}</h4>
        ${(() => { const w = A.tempWhy(p); return `<label class="switch"><input type="checkbox" data-sw="temp" ${w ? 'checked' : ''}><i></i><span>${w === 'manual' ? 'Incluido a mano' : w === 'etiqueta' ? `Incluido por la etiqueta «${e(A.tcfg().clave)}» de tu hoja` : w === 'amarillo' ? 'Incluido por tener color amarillo' : p.temp === false ? 'Quitado a mano' : 'No está en la temporada'}</span></label>${p.temp !== undefined ? '<button class="lnkb" data-temp-auto>Volver a automático</button>' : ''}` })()}
        <p class="lbl" style="margin-top:10px">Fotos para la pestaña ${e(A.tcfg().nombre)} <span class="note">· en la vista normal se sigue viendo la foto principal de arriba</span></p>
        <div class="dphotos tphotos" id="tPhotos">${workImgs(p, S.dr.brand, 'imgsT').map((im, i, a) => `<figure><img src="${e(A.imgUrl(im.t))}" alt="">${i ? '' : `<span class="main tmain">✦ ${e(A.tcfg().nombre)}</span>`}
          <div class="fbar"><button data-tmove="-1" data-i="${i}" ${i ? '' : 'disabled'} aria-label="Mover a la izquierda">‹</button><button data-tdel="${i}" aria-label="Quitar foto de temporada">✕</button><button data-tmove="1" data-i="${i}" ${i < a.length - 1 ? '' : 'disabled'} aria-label="Mover a la derecha">›</button></div></figure>`).join('')}
          ${busy[c + '|T'] ? '<figure class="up"><span class="spin"></span></figure>' : ''}
          <label class="addph tadd">${svg('<path d="M12 5v14M5 12h14"/>')}<span>Agregar</span><input type="file" accept="image/*" multiple data-tadd></label>
          ${(p.imgs || []).length ? `<button class="addph tcopy" data-tcopy title="Elegir una de las fotos normales">${svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>')}<span>Usar una existente</span></button>` : ''}
        </div>
        ${S.tpick ? (() => { const used = new Set((p.imgsT || []).map(x => x.f || x.t)); return `<div class="tpick"><p class="note">Toca las fotos que quieres usar en ${e(A.tcfg().nombre)} (puedes elegir varias):</p><div class="dphotos">${p.imgs.map((im, i) => { const u = used.has(im.f || im.t); return `<button class="tpk" data-tpick="${i}" aria-pressed="${S.tsel?.has(i) ? 'true' : 'false'}" ${u ? 'disabled title="Ya está en la temporada"' : ''}><img src="${e(A.imgUrl(im.t))}" alt="Foto ${i + 1}"><i class="tck" aria-hidden="true">✓</i>${u ? '<em>Ya agregada</em>' : ''}${im.c ? `<small>${e(im.c)}</small>` : ''}</button>` }).join('')}</div>
          <div class="row tpacts"><button class="btn primary" data-tpickgo ${S.tsel?.size ? '' : 'disabled'}>${S.tsel?.size ? `Agregar ${plural(S.tsel.size, 'foto', 'fotos')}` : 'Elige una o más fotos'}</button><button class="lnkb" data-tpickall>Elegir todas</button><button class="lnkb" data-tcopy>Cancelar</button></div></div>` })() : ''}
        ${!(p.imgsT || []).length ? `<p class="note">Sin fotos propias: en la pestaña se usa la foto amarilla si la tiene, o la principal.</p>` : ''}</section>
      <section class="dsec"><h4>Conjuntos</h4>
        ${(() => { const ss = A.setsOf(p); return ss.length ? `<div class="cjl">${ss.map(g => `<div class="cji">${g.img ? `<img src="${e(A.imgUrl(g.img.t))}" alt="">` : '<span class="ph0"></span>'}<span><b>${g.items.map(x => e(x.codigo)).join(' + ')}</b><small>${e(g.nombre || g.items.map(x => x.nombre).join(' + '))}</small><small class="note">${g.pid ? `${plural(g.setImgs.length, 'foto propia', 'fotos propias')}${g.setImgs.length ? '' : ' · usa la foto de la primera prenda'}` : 'viene de tu hoja (columna conjunto) · usa la foto de la primera prenda'}</small></span>
          ${g.pid && g.setImgs.length ? `<div class="cjph">${g.setImgs.map((im, i, a) => `<figure>${i ? '' : '<span class="main">Principal</span>'}<img src="${e(A.imgUrl(im.t))}" alt="Foto ${i + 1} del conjunto" loading="lazy"><div class="fbar"><button data-cjpmv="${e(g.pid)}|${i}|-1" aria-label="Mover a la izquierda" ${i ? '' : 'disabled'}>‹</button><button class="del" data-cjpdel="${e(g.pid)}|${i}" aria-label="Quitar esta foto" title="Quitar esta foto">✕</button><button data-cjpmv="${e(g.pid)}|${i}|1" aria-label="Mover a la derecha" ${i < a.length - 1 ? '' : 'disabled'}>›</button></div></figure>`).join('')}</div>` : ''}
          <span class="cja"><label class="lnkb">+ Foto<input type="file" accept="image/*" multiple hidden data-cjimg="${e(g.pid || 'new:' + g.items.map(x => x.codigo).join(','))}"></label>${g.items.length > 2 ? `<button class="lnkb" data-cjout="${e(g.csig)}" title="El conjunto sigue con las demás prendas">Desvincular este modelo</button>` : ''}<button class="lnkb dangerl" data-cjoff="${e(g.csig)}">Eliminar conjunto</button></span></div>`).join('')}</div>` : '<p class="note">Este modelo no forma conjunto todavía.</p>' })()}
        ${(() => { const off = (A.BR[A.slug(S.dr.brand)]?.cjOff || []).filter(x => x.split('+').includes(String(p.codigo))); return off.length ? `<details class="cjoffl"><summary>${plural(off.length, 'conjunto eliminado', 'conjuntos eliminados')} con este modelo</summary>${off.map(x => `<div class="row sb"><span>${e(x.split('+').join(' + '))}</span><button class="lnkb" data-cjon="${e(x)}">Restaurar</button></div>`).join('')}</details>` : '' })()}
        <div class="row"><input class="inp" id="cjNew" list="dlCodes" placeholder="Código de la otra prenda (ej. 10251)" style="flex:1;min-width:180px"><button class="btn ghost sm" data-cjadd>Crear conjunto</button></div>
        ${dlCodes(S.dr.brand)}
        <p class="note">Puedes crear varios: un código puede estar en más de un conjunto. Para varias prendas, sepáralas con coma (10251, 10040).</p></section>
      <section class="dsec"><h4>Oferta</h4>
        <label class="switch"><input type="checkbox" data-sw="oferta" ${p.oferta ? 'checked' : ''}><i></i><span>${p.oferta ? 'En oferta: sale en «Ofertas» con su etiqueta' : 'No está en oferta'}</span></label>
        ${p.oferta ? `<label class="fld"><span>Texto de la etiqueta (opcional)</span><input class="inp" data-f="oferta" maxlength="30" value="${e(typeof p.oferta === 'string' ? p.oferta : '')}" placeholder="Oferta · 2x1 · Liquidación · -20%"></label>` : ''}</section>
      ${SHOWP ? `      <section class="dsec"><h4>Precio</h4><div class="grid2">
        <label class="fld"><span>Precio (${e(A.C.moneda || 'S/')})</span><input class="inp" data-f="precio" type="number" min="0" step="0.01" inputmode="decimal" value="${p.precio ?? ''}" placeholder="0.00"></label>
        <label class="fld"><span>Por mayor</span><input class="inp" data-f="precioMay" type="number" min="0" step="0.01" inputmode="decimal" value="${p.precioMay ?? ''}" placeholder="Opcional"></label></div></section>` : ''}

      <section class="dsec" id="dSku"><h4>Disponibilidad y SKU</h4>
        <div class="row skbtns" style="margin-bottom:6px"><button class="btn ghost sm${S.skPaste ? ' on' : ''}" data-act="skPaste">📋 Pegar o subir SKU</button><button class="btn ghost sm${S.skEdit ? ' on' : ''}" data-act="skEdit">${S.skEdit ? '✓ Listo' : '✎ Editar uno por uno'}</button></div>
        ${S.skPaste ? (() => { const cs = (p.colores || []).map(x => x.n), ts = A.sizes(p), R = S.skp && S.skp.code === String(p.codigo) ? S.skp : null; return `<div class="skpaste">
          <p class="note">Pega los SKU de este modelo (uno por línea, también puedes copiar celdas de Excel con SKU, color y talla) o sube un archivo. Se reconocen el color y la talla de cada uno; revisa y guarda.</p>
          <textarea class="inp" id="skTxt" rows="4" placeholder="JF${e(p.codigo)}TS-Neg&#10;JF${e(p.codigo)}TM-Neg&#10;…" spellcheck="false">${e(S.skTxt || '')}</textarea>
          <div class="row" style="gap:10px;flex-wrap:wrap"><button class="btn sm" data-act="skRead">Reconocer</button><label class="btn ghost sm">Subir archivo<input type="file" id="skOne" accept=".xlsx,.xls,.csv,.tsv,.txt" hidden></label></div>
          ${R ? `<p class="${R.rows.every(r => r.color) ? 'ok' : 'warn'}" style="margin:10px 0 6px">${plural(R.rows.length, 'SKU leído', 'SKU leídos')}${R.rows.some(r => !r.color || (ts.length && !r.talla)) ? ' · completa el color o la talla de los marcados en rosa' : ' · todos reconocidos'}</p>
          <div class="sktw"><table class="skt skr"><thead><tr><th></th><th>SKU</th><th>Color</th><th>Talla</th></tr></thead><tbody>${R.rows.map((r, i) => `<tr class="${!r.color || (ts.length && !r.talla) ? 'need' : ''}"><td><input type="checkbox" data-skri="${i}" ${r.on ? 'checked' : ''}></td><td><code>${e(r.sku)}</code>${r.dup ? '<small class="note"> · ya estaba</small>' : ''}</td><td><select class="sel mini" data-skrc="${i}"><option value="">—</option>${cs.map(c => `<option${A.norm(c) === A.norm(r.color) ? ' selected' : ''}>${e(c)}</option>`).join('')}</select></td><td>${ts.length ? `<select class="sel mini" data-skrt="${i}"><option value="">—</option>${ts.map(t => `<option${String(t).toUpperCase() === String(r.talla).toUpperCase() ? ' selected' : ''}>${e(t)}</option>`).join('')}</select>` : '<span class="note">Única</span>'}</td></tr>`).join('')}</tbody></table></div>
          <div class="row" style="gap:10px;flex-wrap:wrap"><button class="btn primary sm" data-act="skSaveOne">Guardar ${plural(R.rows.filter(r => r.on && r.color && (!ts.length || r.talla)).length, 'SKU', 'SKU')}</button><label class="chk" style="margin:0"><input type="checkbox" id="skOneRepl" ${R.replace ? 'checked' : ''}>Reemplazar los SKU que ya tiene</label></div>` : ''}
        </div>` })() : ''}
        ${S.skEdit ? (() => { const cs = (p.colores || []).map(x => x.n), ts = A.sizes(p).length ? A.sizes(p) : [''], cur = (c, t) => Object.entries(p.skus || {}).find(([, v]) => A.norm(v[0]) === A.norm(c) && String(v[1]).toUpperCase() === String(t).toUpperCase())?.[0] || ''; return cs.length ? `<p class="note">Escribe el SKU de cada color y talla (el mismo de Bsale). Se guarda al salir de la casilla.</p><div class="sktw"><table class="skt ske"><thead><tr><th></th>${ts.map(t => `<th>${e(t || 'Única')}</th>`).join('')}</tr></thead><tbody>${cs.map(c => `<tr><th>${e(c)}</th>${ts.map(t => `<td><input class="inp mini" data-skc="${e(c)}" data-skt="${e(t)}" value="${e(cur(c, t))}" placeholder="SKU" autocomplete="off" spellcheck="false"></td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="warnbox">Primero agrega los colores del modelo (sección Colores).</p>' })() : ''}
        ${p.skus && Object.keys(p.skus).length ? `<p class="note">${plural(Object.keys(p.skus).length, 'SKU', 'SKU')} de este modelo (el código de Bsale de cada color y talla). Puedes buscar un SKU en «Buscar un modelo».</p>` : '<p class="warnbox">Este modelo todavía no tiene SKU. Se cargan al sincronizar una hoja de una fila por talla y color con la columna <b>Sku</b> (Panel → Hoja de Google → Leer hoja).</p>'}
        ${!S.skEdit && p.skus && Object.keys(p.skus).length ? (() => { const st = A.stock(), ks = Object.entries(p.skus), cs = [...new Set(ks.map(([, v]) => v[0]))], ts = [...new Set(ks.map(([, v]) => v[1]))].sort((a, z) => { const o = A.sizes(p); return ((o.indexOf(a) + 1) || 99) - ((o.indexOf(z) + 1) || 99) }); const cell = (c, t) => { const k = ks.find(([, v]) => v[0] === c && v[1] === t)?.[0]; if (!k) return '<td class="na">·</td>'; const v = st.map?.[k.trim().toUpperCase()], q = A.stockQ.map?.[k.trim().toUpperCase()], T = A.stockQ.tope; return `<td title="${v === undefined ? 'Sin dato de stock' : v ? 'Disponible' : 'No disponible'}" class="${v === undefined ? 'unk' : v ? 'yes' : 'no'}"><span class="sks">${q !== undefined ? (q >= T ? T + '+' : q <= 0 ? '✕' : q) : v === undefined ? '?' : v ? '✓' : '✕'}</span><code>${e(k)}</code></td>` }; return `<p class="lbl">Stock en Bsale (TIENDAS PG) por SKU ${st.at ? `<span class="note">· ${ago(st.at)}</span>` : '<span class="note">· aún sin leer</span>'}</p><div class="sktw"><table class="skt"><thead><tr><th></th>${ts.map(t => `<th>${e(t || '—')}</th>`).join('')}</tr></thead><tbody>${cs.map(c => `<tr><th>${e(c || 'Único')}</th>${ts.map(t => cell(c, t)).join('')}</tr>`).join('')}</tbody></table></div>` })() : ''}
        <label class="switch"><input type="checkbox" data-sw="agotado" ${p.agotado ? '' : 'checked'}><i></i><span>${p.agotado ? 'Agotado por completo' : 'Disponible'}</span></label>
        ${!p.agotado && p.colores?.length ? `<p class="lbl">Toca un color o talla para marcarlo agotado:</p><div class="chipset">${p.colores.map(x => `<button class="ochip${(p.agotadoColores || []).includes(x.n) ? ' off' : ''}" data-oc="${e(x.n)}"><span class="dot" style="background:${A.safeHex(x.h) || A.colHex(x.n)}"></span>${e(x.n)}</button>`).join('')}</div>` : ''}
        ${!p.agotado && szs.length ? `<div class="chipset">${szs.map(z => `<button class="ochip${(p.agotadoTallas || []).includes(z) ? ' off' : ''}" data-os="${e(z)}">${e(z)}</button>`).join('')}</div>` : ''}
        <label class="switch"><input type="checkbox" data-sw="desc" ${p.descontinuado ? 'checked' : ''}><i></i><span>${p.descontinuado ? 'Descontinuado: sale con esa etiqueta y al final' : 'Modelo vigente (no descontinuado)'}</span></label>
        ${!p.descontinuado && (p.colores?.length || szs.length) ? `<p class="lbl">Colores o tallas descontinuados <span class="note">(como «(D)» en tu hoja)</span>:</p><div class="chipset">${(p.colores || []).map(x => `<button class="ochip dchip${(p.descColores || []).includes(x.n) ? ' on' : ''}" data-dc="${e(x.n)}"><span class="dot" style="background:${A.safeHex(x.h) || A.colHex(x.n)}"></span>${e(x.n)}</button>`).join('')}${szs.map(z => `<button class="ochip dchip${(p.descTallas || []).includes(z) ? ' on' : ''}" data-ds="${e(z)}">${e(z)}</button>`).join('')}</div>` : ''}
        <label class="switch"><input type="checkbox" data-sw="visible" ${p.oculto ? '' : 'checked'}><i></i><span>${p.oculto ? 'Oculto: no aparece en el catálogo' : 'Visible en el catálogo'}</span></label></section>

      <section class="dsec"><h4>Datos del modelo ${linked ? '<span class="note">si cambias algo aquí, cámbialo también en tu hoja</span>' : ''}</h4>
        <div class="grid2 codrow"><label class="fld"><span>Código del modelo</span><span class="row nowrap"><input class="inp" id="recodeIn" value="${e(c)}" autocomplete="off" aria-label="Código del modelo"><button class="btn ghost sm" data-recode>Cambiar</button></span></label>
        <label class="fld"><span>Nombre</span><input class="inp" data-f="nombre" value="${e(p.nombre)}"></label></div>
        <div class="grid2"><label class="fld"><span>Línea</span><input class="inp" data-f="linea" value="${e(p.linea || '')}" placeholder="Ej. Sensual"></label>
        <label class="fld"><span>Conjunto (código)</span><input class="inp" data-f="conjunto" value="${e(p.conjunto && p.conjunto !== c ? p.conjunto : '')}" placeholder="Se arma con…"></label></div>
        <label class="fld"><span>Tallas</span><input class="inp" data-f="tallas" value="${e(p.tallas || '')}" placeholder="S-M-L o 32-34-36"></label>
        <label class="fld"><span>Descripción <em>(una característica por línea)</em></span><textarea class="inp" data-f="desc" rows="4">${e((p.desc || []).join('\n'))}</textarea></label>
        <div class="fld"><span>Colores</span><div class="chipset">${(p.colores || []).map((x, i) => `<span class="colchip"><span class="dot" style="background:${A.safeHex(x.h) || A.colHex(x.n)}"></span>${e(x.n)}<button data-rmcol="${i}" aria-label="Quitar ${e(x.n)}">×</button></span>`).join('')}</div>
          <div class="row addcol"><input class="inp" id="ncName" placeholder="Nuevo color, ej. Lila" autocomplete="off"><input type="color" id="ncHex" value="#c9bfc2" aria-label="Tono"><button class="btn ghost" data-addcol type="button">Agregar</button></div></div>
      </section>

      <section class="dsec danger-zone"><div class="row"><button class="btn ghost" data-dup aria-expanded="${S.dupOpen ? 'true' : 'false'}">Duplicar modelo</button><button class="btn ghost dangerb2" data-pdelm>Eliminar modelo</button></div>
        ${S.dupOpen ? `<div class="dupbox"><b>Nueva copia de ${e(c)}</b><p class="note">Se copian colores, tallas, descripción, categoría y etiquetas. Escribe el código y el nombre del nuevo modelo.</p>
          <div class="grid2"><label class="fld"><span>Código nuevo</span><input class="inp" id="dupC" value="${e(S.dupCode || '')}" autocomplete="off" placeholder="Ej. ${e(c)}A"></label><label class="fld"><span>Nombre nuevo</span><input class="inp" id="dupN" value="${e(p.nombre)}"></label></div>
          <label class="chk"><input type="checkbox" id="dupF" ${(p.imgs || []).length ? 'checked' : 'disabled'}> Copiar también las fotos${(p.imgs || []).length ? ` (${p.imgs.length})` : ''}</label>
          <p class="note small">Los SKU no se copian: cada SKU de Bsale es de un solo modelo. Vincula los del nuevo modelo en «Disponibilidad y SKU».</p>
          <div class="row"><button class="btn primary" data-dupgo>Crear copia</button><button class="lnkb" data-dup>Cancelar</button></div></div>` : ''}</section>
    </div>`;
  $('#ncName').oninput = ev => { const h = A.colHex(ev.target.value); if (h !== '#c9bfc2') $('#ncHex').value = h };
  const ph = $('#dPhotos');
  ph.ondragover = ev => { ev.preventDefault(); ph.classList.add('over') }; ph.ondragleave = () => ph.classList.remove('over');
  ph.ondragstart = ev => { const f = ev.target.closest('figure[data-fi]'); if (!f) return; S.dragI = +f.dataset.fi; f.classList.add('dragging'); ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', 'foto') };
  ph.ondragend = () => { S.dragI = null; ph.querySelectorAll('.dragging').forEach(x => x.classList.remove('dragging')) };
  ph.ondrop = ev => { ev.preventDefault(); ph.classList.remove('over');
    if (S.dragI != null) { const f = ev.target.closest('figure[data-fi]'), n = workImgs(p, S.dr.brand).length; moveImg(S.dr.brand, c, p, 'imgs', S.dragI, f ? +f.dataset.fi : n - 1); S.dragI = null; return }
    const fs = [...ev.dataTransfer.files].filter(isImg); if (fs.length) addTo(c, fs, S.dr.brand) };
  $('#dlCats').innerHTML = allCats().map(x => `<option value="${e(x)}">`).join(''); $('#dlTags').innerHTML = allTags().map(x => `<option value="${e(x)}">`).join('');
}
// campos de texto: se guardan solos 0,7 s después de dejar de escribir
let fields = {}, fieldT = null;
function queueField(f, v) { if (!S.dr || S.dr.isNew) return; fields = { ...fields, [f]: v, _b: S.dr.brand, _c: S.dr.code }; clearTimeout(fieldT); const st = $('#saveSt'); st.className = 'savest busy'; st.textContent = 'Escribiendo…'; fieldT = setTimeout(flushFields, 700) }
function flushFields() {
  clearTimeout(fieldT); const f = fields; fields = {}; if (!f._b) return;
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? undefined : Math.round(n * 100) / 100 };
  return patch(f._b, f._c, p => {
    for (const [k, v] of Object.entries(f)) {
      if (k[0] === '_') continue;
      if (k === 'oferta') { p.oferta = v.trim() ? v.trim().slice(0, 30) : true; continue }
      if (k === 'precio' || k === 'precioMay') { const n = num(v); if (n === undefined) delete p[k]; else p[k] = n }
      else if (k === 'desc') p.desc = String(v).split('\n').map(s => s.replace(/^[-•·\s]+/, '').trim()).filter(Boolean);
      else if (k === 'tallas') p.tallas = String(v).toUpperCase().replace(/\s*[,;/ ]\s*/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
      else if (k === 'conjunto') p.conjunto = String(v).trim() || String(p.codigo);
      else if (k === 'nombre') { if (String(v).trim()) p.nombre = String(v).trim() }
      else p[k] = String(v).trim();
    }
    return p;
  }).catch(() => { });
}
async function createModel() {
  let b = $('#nmBrand').value; if (b === '__new') b = cap($('#nmBrandNew').value);
  const code = $('#nmCode').value.trim(), name = cap($('#nmName').value);
  if (!b) return toast('Escribe el nombre de la marca', true);
  if (!code || !name) return toast('Completa el código y el nombre', true);
  if (prodsOf(b).some(p => String(p.codigo).toLowerCase() === code.toLowerCase())) return toast(`Ya existe el código ${code} en ${b}`, true);
  try {
    await mutate(b, ps => [...ps, { codigo: code, nombre: name, linea: '', conjunto: code, desc: [], tallas: '', colores: [], imgs: [], orden: ps.length + 1 }]);
    S.brand = b; toast('Modelo creado'); if (S.tab !== 'productos') go('productos'); else drawRows(); openDrawer(b, code);
  } catch (err) { }
}
// ---------- orden de fotos: se ve al instante y se guarda un momento después (una sola vez) ----------
const ORD = {};
const ordKey = (b, c, f) => b + '\u0001' + c + '\u0001' + f;
const imId = im => im.f || im.t;
let inflight = {};   // fotos ya subidas que se están guardando (se ven al instante, sin esperar a Firestore)
function workImgs(p, b, f = 'imgs') {
  const c = String(p.codigo), o = ORD[ordKey(b, c, f)];
  let l = o?.list || p[f] || [];
  const extra = [...(pend[b]?.[c + '\u0001' + f]?.list || []), ...(inflight[b]?.[c + '\u0001' + f]?.list || [])].sort((x, y) => x.n - y.n).map(x => x.im);
  if (extra.length) { const have = new Set(l.map(imId)); l = [...l, ...extra.filter(im => !have.has(imId(im)) && !o?.gone?.has(imId(im)))] }
  return l;
}
function moveImg(b, c, p, f, i, j) {
  const k = ordKey(b, String(c), f), o = ORD[k] ??= { b, c: String(c), f, list: [...(p[f] || [])] };
  if (i === j || j < 0 || j >= o.list.length || i < 0 || i >= o.list.length) return;
  const [x] = o.list.splice(i, 1); o.list.splice(j, 0, x);
  if (!o.pend) { o.pend = true; setSave('saving') } clearTimeout(o.tm); o.tm = setTimeout(() => flushOrd(k), 900); drawDrawer();
}
// quitar una foto: desaparece al instante y se guarda junto con los cambios de orden
function delImg(b, c, p, f, i) {
  const k = ordKey(b, String(c), f), o = ORD[k] ??= { b, c: String(c), f, list: [...workImgs(p, b, f)] };
  const [x] = o.list.splice(i, 1); if (!x) return null; (o.gone ??= new Set()).add(imId(x));
  if (!o.pend) { o.pend = true; setSave('saving') } clearTimeout(o.tm); o.tm = setTimeout(() => flushOrd(k), 900); drawDrawer(); return x;
}
function flushOrd(k) {
  const o = ORD[k]; if (!o) return Promise.resolve(); clearTimeout(o.tm); delete ORD[k];
  const id = imId, want = o.list.map(id), gone = o.gone || new Set(), pos = im => { const i = want.indexOf(id(im)); return i < 0 ? 1e9 : i };
  const pr = patch(o.b, o.c, x => ({ ...x, [o.f]: [...(x[o.f] || [])].filter(im => !gone.has(id(im))).sort((a, b) => pos(a) - pos(b)) })).then(() => { if (S.tab === 'productos') drawRows() }, () => drawDrawer());
  if (o.pend) setSave('ok'); return pr;
}
const flushAllOrd = () => Promise.all(Object.keys(ORD).map(flushOrd));
addEventListener('pagehide', () => { flushAllOrd() });
async function drawerClick(t, D) {
  if (D.pmove === undefined && D.tmove === undefined && D.pdel === undefined && Object.keys(ORD).length) flushAllOrd();
  if (D.act === 'skEdit') { S.skEdit = !S.skEdit; if (S.skEdit) S.skPaste = false; return drawDrawer() }
  if (D.act === 'skPaste') { S.skPaste = !S.skPaste; if (S.skPaste) S.skEdit = false; return drawDrawer() }
  if (D.act === 'skRead') { S.skTxt = $('#skTxt')?.value || ''; skOneRead(S.skTxt.split(/\r?\n/).map(l => l.split(/\t|;|,/).map(x => x.trim()).filter(Boolean)).filter(r => r.length)); return drawDrawer() }
  if (D.act === 'skSaveOne') return skOneSave();
  if (D.cjpdel || D.cjpmv) {
    const [pid, si, dd] = (D.cjpdel || D.cjpmv).split('|'), i = +si, b = S.dr.brand, before = (A.BR[A.slug(b)]?.conjuntos || []).map(x => ({ ...x, imgs: [...(x.imgs || [])] }));
    const list = before.map(x => { if (x.id !== pid) return x; const im = [...x.imgs]; if (D.cjpdel) im.splice(i, 1); else { const j = i + +dd; if (j < 0 || j >= im.length) return x; [im[i], im[j]] = [im[j], im[i]] } return { ...x, imgs: im } });
    setSave('saving');
    try { await A.saveSets(b, list); setSave('ok'); if (D.cjpdel) toast('Foto quitada del conjunto', false, () => A.saveSets(b, before).then(() => drawDrawer())); drawDrawer() }
    catch (err) { setSave('err'); toast(A.errMsg(err), true) }
    return;
  }
  const b = S.dr.brand, c = S.dr.code, p = getP(b, c);
  const rerender = () => drawDrawer();
  if (D.setcat !== undefined) await patch(b, c, x => ({ ...x, categoria: D.setcat, cats2: (x.cats2 || []).filter(y => y !== D.setcat) })).then(rerender);
  if (D.togcat !== undefined) {
    const v = D.togcat, auto0 = !p.categoria, main = p.categoria || A.autoCat?.(p) || '', ex = p.cats2 || [];
    let nm = main, nx = [...ex];
    if (auto0) { nm = v === main ? main : main; if (v !== main) nx = [...new Set([...nx, v])] }       // al elegir otra, la detectada queda como principal
    else if (v === main) { if (!nx.length) return toast('Debe quedar al menos una categoría'); nm = nx.shift() }   // quitar la principal: pasa la siguiente
    else if (nx.includes(v)) { if (S.catArm === c + '|' + v) { nx = [main, ...nx.filter(y => y !== v)]; nm = v; S.catArm = '' } else { S.catArm = c + '|' + v; toast(`Toca «${v}» otra vez para hacerla principal, o se quitará en 3 s`); setTimeout(async () => { if (S.catArm === c + '|' + v) { S.catArm = ''; await patch(b, c, x => ({ ...x, cats2: (x.cats2 || []).filter(y => y !== v) })); rerender() } }, 3000); return } }
    else nx = [...new Set([...nx, v])];
    nx = nx.filter(y => y && y !== nm);
    await patch(b, c, x => { const o = { ...x, categoria: nm }; if (nx.length) o.cats2 = nx; else delete o.cats2; return o }); rerender();
  }
  else if (D.tgl !== undefined) await patch(b, c, x => { const s = new Set(A.tagsOf(x)); s.has(D.tgl) ? s.delete(D.tgl) : s.add(D.tgl); return { ...x, etiquetas: [...s] } }).then(rerender);
  else if (D.setgen !== undefined) await patch(b, c, x => ({ ...x, genero: D.setgen })).then(rerender);
  else if (D.dc !== undefined) await patch(b, c, x => { const s = new Set(x.descColores || []); s.has(D.dc) ? s.delete(D.dc) : s.add(D.dc); return { ...x, descColores: [...s] } }).then(rerender);
  else if (D.ds !== undefined) await patch(b, c, x => { const s = new Set(x.descTallas || []); s.has(D.ds) ? s.delete(D.ds) : s.add(D.ds); return { ...x, descTallas: [...s] } }).then(rerender);
  else if (D.oc !== undefined) await patch(b, c, x => { const s = new Set(x.agotadoColores || []); s.has(D.oc) ? s.delete(D.oc) : s.add(D.oc); return { ...x, agotadoColores: [...s] } }).then(rerender);
  else if (D.os !== undefined) await patch(b, c, x => { const s = new Set(x.agotadoTallas || []); s.has(D.os) ? s.delete(D.os) : s.add(D.os); return { ...x, agotadoTallas: [...s] } }).then(rerender);
  else if (D.cjadd !== undefined) {
    const codes = $('#cjNew').value.split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
    const all = prodsOf(b), bad = codes.filter(x => !all.some(q => String(q.codigo).toLowerCase() === x.toLowerCase())); if (!codes.length) return toast('Escribe el código de la otra prenda', true); if (bad.length) return toast(`No encuentro ${bad.join(', ')} en ${b}`, true);
    const norm = codes.map(x => String(all.find(q => String(q.codigo).toLowerCase() === x.toLowerCase()).codigo));
    const list = [...(A.BR[A.slug(b)]?.conjuntos || [])], key = [String(c), ...norm].sort().join('+');
    if (A.setsOf(p).some(g => g.items.map(x => String(x.codigo)).sort().join('+') === key)) return toast('Ese conjunto ya existe', true);
    const offL = (A.BR[A.slug(b)]?.cjOff || []).filter(x => x !== key);
    list.push({ id: Date.now().toString(36), codigos: [String(c), ...norm], imgs: [] });
    setSave('saving'); try { await A.saveSets(b, list, offL); setSave('ok'); toast('Conjunto creado'); rerender() } catch (err) { setSave('err'); toast(A.errMsg(err), true) }
  }
  else if (D.cjoff || D.cjout || D.cjon) {
    const doc = A.BR[A.slug(b)] || {}, before = { conjuntos: [...(doc.conjuntos || [])], cjOff: [...(doc.cjOff || [])] };
    const sigOf = x => (x.codigos || []).map(String).sort().join('+');
    let conjuntos = [...before.conjuntos], cjOff = [...before.cjOff], msg = '';
    if (D.cjon) { cjOff = cjOff.filter(x => x !== D.cjon); msg = 'Conjunto restaurado' }
    else {
      const sig = D.cjoff || D.cjout, g = A.setsOf(p).find(x => x.csig === sig);
      if (!cjOff.includes(sig)) cjOff.push(sig);
      const prevPanel = conjuntos.find(x => sigOf(x) === sig); // se conserva (oculto) para poder restaurarlo
      if (D.cjout && g) {
        const rest = g.items.map(x => String(x.codigo)).filter(x => x !== String(c));
        if (rest.length >= 2) { const rs = [...rest].sort().join('+'); cjOff = cjOff.filter(x => x !== rs); if (!conjuntos.some(x => sigOf(x) === rs)) conjuntos.push({ id: Date.now().toString(36), codigos: rest, imgs: prevPanel?.imgs || [], ...(prevPanel?.nombre ? { nombre: prevPanel.nombre } : {}) }) }
        msg = `${c} ya no está en ese conjunto`;
      } else msg = 'Conjunto eliminado';
    }
    setSave('saving');
    try { await A.saveSets(b, conjuntos, cjOff); setSave('ok'); toast(msg, false, () => A.saveSets(b, before.conjuntos, before.cjOff).then(rerender)); rerender() }
    catch (err) { setSave('err'); toast(A.errMsg(err), true) }
  }
  else if (D.cjdel) { const before = [...(A.BR[A.slug(b)]?.conjuntos || [])]; const list = before.filter(x => x.id !== D.cjdel); try { await A.saveSets(b, list); toast('Conjunto quitado', false, () => A.saveSets(b, before).then(rerender)); rerender() } catch (err) { toast(A.errMsg(err), true) } }
  else if (D.tmove !== undefined) { const i = +D.i; moveImg(b, c, p, 'imgsT', i, i + +D.tmove) }
  else if (D.tdel !== undefined) { const before = JSON.parse(JSON.stringify(p.imgsT || [])); await patch(b, c, x => { const im = [...(x.imgsT || [])]; im.splice(+D.tdel, 1); return { ...x, imgsT: im } }).then(rerender); toast('Foto de temporada quitada', false, () => patch(b, c, x => ({ ...x, imgsT: before })).then(rerender)) }
  else if (D.tcopy !== undefined) { S.tpick = !S.tpick; S.tsel = new Set(); rerender() }
  else if (D.tpick !== undefined || D.tpickall !== undefined) {
    // elegir varias sin redibujar todo el editor
    S.tsel ??= new Set(); const box = t.closest('.tpick');
    if (D.tpickall !== undefined) box.querySelectorAll('[data-tpick]:not(:disabled)').forEach(x => S.tsel.add(+x.dataset.tpick));
    else { const i = +D.tpick; S.tsel.has(i) ? S.tsel.delete(i) : S.tsel.add(i) }
    box.querySelectorAll('[data-tpick]').forEach(x => x.setAttribute('aria-pressed', String(S.tsel.has(+x.dataset.tpick))));
    const go = box.querySelector('[data-tpickgo]'); go.disabled = !S.tsel.size; go.textContent = S.tsel.size ? `Agregar ${plural(S.tsel.size, 'foto', 'fotos')}` : 'Elige una o más fotos';
  }
  else if (D.tpickgo !== undefined) {
    const pick = [...(S.tsel || [])].sort((a, z) => a - z).map(i => p.imgs[i]).filter(Boolean); S.tpick = false; S.tsel = new Set();
    if (pick.length) { setSave('saving'); try { await patch(b, c, x => { const have = new Set((x.imgsT || []).map(y => y.f || y.t)); return { ...x, imgsT: [...(x.imgsT || []), ...pick.filter(y => !have.has(y.f || y.t))] } }); setSave('ok'); toast(`${plural(pick.length, 'foto agregada', 'fotos agregadas')} a ${A.tcfg().nombre}`) } catch (err) { setSave('err'); toast(A.errMsg(err), true) } }
    rerender();
  }
  else if (D.pmove !== undefined) { const i = +D.i; moveImg(b, c, p, 'imgs', i, i + +D.pmove) }
  else if (D.pdel !== undefined) { const before = JSON.parse(JSON.stringify(workImgs(p, b))); if (!delImg(b, c, p, 'imgs', +D.pdel)) return; toast('Foto quitada', false, async () => { await flushAllOrd(); await patch(b, c, x => ({ ...x, imgs: before })); rerender() }) }
  else if (D.rmcol !== undefined) { const i = +D.rmcol; await patch(b, c, x => { const cs = [...(x.colores || [])]; const [r] = cs.splice(i, 1); return { ...x, colores: cs, agotadoColores: (x.agotadoColores || []).filter(n => n !== r?.n) } }).then(rerender) }
  else if (D.addcol !== undefined) { const n = cap($('#ncName').value); if (!n) return $('#ncName').focus(); const h = $('#ncHex').value; await patch(b, c, x => ({ ...x, colores: [...(x.colores || []).filter(y => A.norm(y.n) !== A.norm(n)), { n, h }] })).then(rerender) }
  else if (D.dup !== undefined) { S.dupOpen = !S.dupOpen; if (S.dupOpen) { let code = c + 'A', i = 66; while (prodsOf(b).some(x => String(x.codigo).toLowerCase() === code.toLowerCase()) && i < 91) code = c + String.fromCharCode(i++); S.dupCode = code } rerender(); if (S.dupOpen) setTimeout(() => { const x = $('#dupC'); x?.focus(); x?.select(); x?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 30) }
  else if (D.dupgo !== undefined) {
    const code = ($('#dupC')?.value || '').trim(), nombre = ($('#dupN')?.value || '').trim() || p.nombre, fotos = !!$('#dupF')?.checked;
    if (!code) return toast('Escribe el código del nuevo modelo', true);
    if (prodsOf(b).some(x => String(x.codigo).toLowerCase() === code.toLowerCase())) return toast(`Ya existe un modelo ${code} en ${b}`, true);
    const { skus, conjunto, imgs, imgsT, ...src } = strip(p);
    await mutate(b, ps => [...ps, { ...src, codigo: code, nombre, imgs: fotos ? (imgs || []) : [], ...(fotos && imgsT ? { imgsT } : {}) }]);
    S.dupOpen = false; toast(`Copia creada: ${code} · ${nombre}`); drawRows(); openDrawer(b, code);
  }
  else if (D.recode !== undefined) {
    await flushFields(); const linked = (S.aj.sheets || []).length;
    const nc = ($('#recodeIn')?.value || '').trim(); if (!nc || nc === String(c)) return;
    if (prodsOf(b).some(x => String(x.codigo).toLowerCase() === nc.toLowerCase() && String(x.codigo) !== String(c))) return toast(`Ya existe un modelo ${nc} en ${b}`, true);
    const oc = String(c), swap = l => l.map(x => String(x) === oc ? nc : x), sig = l => l.map(String).sort().join('+');
    S.dr.code = nc; S.dr.pend = oc; S.active = nc;
    try {
      await mutate(b, ps => ps.map(x => String(x.codigo) === oc ? { ...x, codigo: nc, ...(String(x.conjunto || '') === oc ? { conjunto: nc } : {}) } : x),
        srv => ({ ...(srv.conjuntos ? { conjuntos: srv.conjuntos.map(x => ({ ...x, codigos: swap(x.codigos || []) })) } : {}), ...(srv.cjOff?.length ? { cjOff: srv.cjOff.map(k => sig(swap(k.split('+')))) } : {}) }));
      if (S.dr) delete S.dr.pend; toast(`Código cambiado: ${oc} → ${nc}${linked ? '. Cámbialo también en tu hoja para que la próxima sincronización no vuelva a crear el ' + oc : ''}`); drawRows(); drawDrawer();
    } catch (err) { if (S.dr) { S.dr.code = oc; delete S.dr.pend; S.active = oc } toast(A.errMsg(err), true); drawDrawer() }
  }
  else if (D.pdelm !== undefined) {
    if (!t.classList.contains('armed')) { t.classList.add('armed'); t.textContent = '¿Seguro? Toca otra vez'; setTimeout(() => { if (t.isConnected) { t.classList.remove('armed'); t.textContent = 'Eliminar modelo' } }, 4000); return }
    const before = [JSON.parse(JSON.stringify(prodsOf(b).find(x => String(x.codigo) === c)))]; closeDrawer();
    await mutate(b, ps => ps.filter(x => String(x.codigo) !== c)); drawRows(); toast(`Modelo ${c} eliminado`, false, () => restore(b, before));
  }
}

function vHoja() {
  const sheets = S.aj.sheets || [];
  $('#v-hoja').innerHTML = `
  <p class="note">Tu hoja es la fuente de los datos: marcas, modelos, tallas, colores y (opcional) enlaces de fotos. Cada vez que la cambies, pulsa <b>Sincronizar</b> y revisa los cambios antes de aplicarlos.</p>
  <div class="card">
    <h3>1 · Comparte tu hoja</h3>
    <ol class="ol"><li>En Google Sheets pulsa <b>Compartir</b>.</li><li>En <b>Acceso general</b> elige <b>Cualquier persona con el enlace</b> → <b>Lector</b>.</li><li>Pulsa <b>Copiar enlace</b> y pégalo abajo. Puedes vincular varias hojas (una por línea), por ejemplo una por marca.</li></ol>
    <label class="lbl" for="sheetUrls">Enlaces de Google Sheets</label>
    <textarea id="sheetUrls" rows="3" placeholder="https://docs.google.com/spreadsheets/d/…/edit#gid=0">${e(sheets.join('\n'))}</textarea>
    <div class="row"><button class="btn" data-act="saveLinks">Guardar y sincronizar</button>${sheets.map(u => `<a class="lnk" href="${e(u)}" target="_blank" rel="noopener">Abrir hoja ↗</a>`).join('')}</div>
    <p class="note">¿Empiezas de cero? <button class="lnkb" data-act="tpl">Descarga la plantilla</button> o <button class="lnkb" data-act="exp">exporta los productos actuales</button> y súbela en Google Sheets con <b>Archivo → Importar</b>.</p>
  </div>
  <div class="card">
    <div class="row sb"><h3>2 · Sincronizar</h3><span class="note">Última: ${e(when(S.aj.lastSync))}</span></div>
    <div class="row"><button class="btn" data-act="sync" ${sheets.length ? '' : 'disabled'}>Leer hoja y ver cambios</button><label class="up ghostb">o sube un archivo .xlsx / .csv<input type="file" id="sheetFile" accept=".xlsx,.xls,.csv,.tsv,.ods"></label></div>
    <div id="bkInfo"></div>
    <div id="diff">${S.diff ? diffHTML(S.diff) : ''}</div>
  </div>
  <details class="card fresh"><summary><b>🔄 Volver a cargar desde cero</b> <span class="note">· borra lo anterior y deja solo lo que hay en la hoja</span></summary>
    <p class="note">Úsalo cuando la información anterior esté mal (por ejemplo, modelos duplicados o datos de una hoja vieja). Se borran <b>todas</b> las marcas y modelos que no estén en tu hoja, y lo que hayas editado a mano en los modelos (categorías, etiquetas, ofertas). Se conservan los textos y guías de tallas de cada marca. Antes verás el resumen y tendrás que confirmarlo.</p>
    <label class="lbl" for="freshUrls">Enlaces de la hoja (puedes cambiarlos aquí)</label>
    <textarea id="freshUrls" rows="2">${e(sheets.join('\n'))}</textarea>
    <div class="row"><button class="btn dangerb" data-act="freshRead">Leer la hoja para empezar de cero</button></div>
  </details>
  <div class="card" id="skCard">
    <h3>Vincular SKU por marca o modelo</h3>
    <p class="note">Para cuando tu hoja no trae los SKU de Bsale. Elige la marca y luego:</p>
    <ul class="note" style="margin:6px 0 10px;padding-left:18px"><li><b>Buscar en Bsale:</b> usa los SKU ya leídos del stock y los reconoce por su forma (código + talla + color, ej. JF10026TS-Neg).</li><li><b>Subir archivo</b> (.xlsx / .csv) con la columna <b>Sku</b> y, si los tienes, <b>Código</b>, <b>Color</b> y <b>Talla</b>. Si solo trae el SKU, también se reconoce por su forma.</li><li>Para un solo modelo: ábrelo en Modelos → «Disponibilidad y SKU» → <b>✎ Editar SKU</b>.</li></ul>
    <div class="row skrow"><select class="sel" id="skBrand"><option value="">Todas las marcas</option>${brands().map(b => `<option${S.skBrand === b ? ' selected' : ''}>${e(b)}</option>`).join('')}</select>
      <button class="btn" data-act="skBsale">Buscar en Bsale</button>
      <label class="btn ghost">Subir archivo<input type="file" id="skFile" accept=".xlsx,.xls,.csv,.tsv,.txt" hidden></label></div>
    <div id="skRes">${S.sk ? skHTML(S.sk) : ''}</div>
  </div>
  <details class="card"><summary><b>Columnas de la hoja</b></summary>
    <table class="tbl"><tr><th>Columna</th><th>Ejemplo</th></tr>
    <tr><td><b>marca</b> *</td><td>Jacky Form</td></tr><tr><td><b>codigo</b> *</td><td>10370</td></tr><tr><td><b>nombre</b> *</td><td>Strapless de encaje</td></tr>
    <tr><td>linea</td><td>Sensual</td></tr><tr><td>categoria</td><td>Brasier, Tanga, Faja… (vacío = automática por el nombre)</td></tr><tr><td>etiquetas</td><td>Encaje; Sin aro; Algodón</td></tr><tr><td>precio · precio_mayor</td><td>59.90 · 45</td></tr><tr><td>agotado</td><td>«sí» (todo) · «Negro; XL» (colores o tallas) · «no»</td></tr><tr><td>oculto</td><td>«sí» lo esconde del catálogo</td></tr><tr><td>conjunto</td><td>10370 (mismo valor en las prendas que van juntas). Si un código está en varios conjuntos, sepáralos con «;»: 10307-10314; 10306-10307</td></tr>
    <tr><td>descripcion</td><td>Copa sin realce | Varillas laterales</td></tr><tr><td>tallas</td><td>32-34-36-38 · S-M-L</td></tr>
    <tr><td>colores</td><td>Blanco; Negro; Vino Oscuro #5c1d2a</td></tr><tr><td>orden</td><td>1, 2, 3…</td></tr>
    <tr><td>sku</td><td>Solo en hojas de una fila por talla y color: el código de la variante, igual que en Bsale (ej. JF10026TS-Aza). Sirve para el stock Disponible / No disponible.</td></tr>
    <tr><td>oferta</td><td>«sí» o un texto corto para la etiqueta: 2x1, Liquidación, -20% (vacío = sin oferta)</td></tr>
    <tr><td>genero</td><td>Mujer · Varón · Niña · Niño (vacío = automático por el nombre)</td></tr>
    <tr><td>descontinuado</td><td>«sí» (todo el modelo) · «Coral; XL» (colores o tallas). También vale escribir «(D)» en el nombre o en el color.</td></tr>
    <tr><td>fotos</td><td>Enlaces públicos (Google Drive, Dropbox, web) separados por espacio o «;». Se suben solos a Cloudinary.</td></tr></table>
    <p class="note"><b>¿Tu hoja tiene una fila por talla y color?</b> (columnas como <i>Sku</i>, <i>Variante</i> o «Talla S Negro»). No hace falta cambiarla: se reconoce sola y se agrupa por marca + código de modelo.</p>
    <p class="note">* obligatorias. Si una celda opcional está vacía, se conserva lo que editaste en el panel. Las fotos subidas desde el panel siempre se conservan.</p>
  </details>`;
  bkInfoHTML().then(h => { const x = $('#bkInfo'); if (x) x.innerHTML = h });
}

function vFotos() {
  const v = $('#v-fotos');
  if (!v.dataset.built) {
    v.dataset.built = 1;
    v.innerHTML = `
    <div id="fDrive"></div>
    <h3 class="sech">O súbelas desde tu computadora o celular</h3>
    <div class="steps3 sm">
      <div class="step"><em>1</em><b>Nombra con el código o el SKU</b><span>10370.jpg · 10370_2.jpg · JF10026TS-Aza.jpg (el SKU o la columna «Imagen» de tu hoja también indican el color)</span></div>
      <div class="step"><em>2</em><b>Suelta la carpeta o el .zip</b><span>¿Están en Google Drive? Descarga la carpeta (Drive la baja como .zip) y suéltala aquí tal cual</span></div>
      <div class="step"><em>3</em><b>Listo</b><span>Se reducen a WebP y suben de 4 en 4 mientras sigues trabajando</span></div>
    </div>
    <div class="row"><label class="lbl" for="fBrand" style="margin:0">Marca por defecto</label><select class="bsel sel" id="fBrand"></select>
      <label class="chk"><input type="checkbox" id="fReplace">Reemplazar las fotos que ya tengan</label>
      <label class="chk"><input type="checkbox" id="fTemp">Subir como fotos de la pestaña <b>✦ ${e(A.tcfg().nombre)}</b> (no cambian la foto normal)</label></div>
    <div class="drop" id="fDrop" tabindex="0">
      <b>Suelta aquí fotos, carpetas o un .zip</b><span>También puedes pegar una imagen con Ctrl + V</span>
      <div class="row center"><label class="btn">Elegir fotos<input type="file" id="fFiles" accept="image/*,.zip" multiple></label><label class="btn ghost">Elegir carpeta<input type="file" id="fDir" webkitdirectory multiple></label></div>
    </div>
    <div id="fSum"></div><div id="fList" class="qlist"></div>`;
    const dz = $('#fDrop');
    dz.addEventListener('dragover', ev => { ev.preventDefault(); dz.classList.add('over') });
    dz.addEventListener('dragleave', () => dz.classList.remove('over'));
    dz.addEventListener('drop', async ev => { ev.preventDefault(); dz.classList.remove('over'); bulk(await filesFromDrop(ev.dataTransfer)) });
    for (const id of ['#fFiles', '#fDir']) $(id).addEventListener('change', ev => { bulk([...ev.target.files]); ev.target.value = '' });
  }
  drawDrive();
}

// ======================= Carpetas de Google Drive por marca =======================
// Pegas el enlace de la carpeta de cada marca; el panel la recorre (con subcarpetas),
// reconoce el modelo por el nombre de cada foto o de su carpeta, e importa solo las nuevas.
const folderId = u => String(u || '').match(/\/folders\/([\w-]{10,})/)?.[1] || String(u || '').match(/[?&]id=([\w-]{10,})/)?.[1] || '';
const driveKey = () => S.aj.driveKey || A.C.driveApiKey || (window.__FAKE_DRIVE ? 'demo' : '');
const DR = {}; // estado por marca: { scan, busy, msg }
function drawDrive() {
  const el = $('#fDrive'); if (!el) return;
  const bs = brands(), cf = S.aj.carpetas || {}, key = driveKey(), linked = bs.filter(b => cf[b]);
  const open = S.driveOpen ?? (!linked.length);
  el.innerHTML = `<div class="card drivec">
    <div class="row sb"><h3 style="margin:0">Carpetas de Google Drive por marca</h3>${linked.length ? `<button class="btn" data-drive-all ${key ? '' : 'disabled'}>Buscar fotos nuevas en ${linked.length === 1 ? 'la carpeta' : `las ${linked.length} carpetas`}</button>` : ''}</div>
    <p class="note">Pega el enlace de la carpeta de cada marca. El panel revisa todas sus fotos (también las subcarpetas), reconoce el modelo por el nombre del archivo o de su carpeta (<b>10026.jpg</b>, <b>JF10026TS-Aza.jpg</b>, carpeta <b>10026</b>…) y trae solo las fotos nuevas. La carpeta debe estar compartida como <b>Cualquier persona con el enlace</b>.</p>
    ${key ? '' : `<div class="warnbox"><b>Falta un paso (una sola vez):</b> crea una clave de Google para leer carpetas y pégala aquí. <button class="lnkb" data-drive-help>¿Cómo?</button>
      <div class="row"><input class="inp" id="dKey" placeholder="AIza…" autocomplete="off" style="flex:1;min-width:220px"><button class="btn" data-drive-key>Guardar clave</button></div>
      <ol class="ol" id="dHelp" ${S.driveHelp ? '' : 'hidden'}><li>Entra a <b>console.cloud.google.com</b> y elige tu proyecto <b>${e(A.C.firebase?.projectId || 'de Firebase')}</b>.</li><li>Busca <b>Google Drive API</b> y pulsa <b>Habilitar</b>.</li><li>Ve a <b>APIs y servicios → Credenciales → Crear credenciales → Clave de API</b>.</li><li>En la clave nueva: <b>Restricciones de aplicaciones → Sitios web</b> y agrega <code>${e(location.origin)}/*</code>. En <b>Restricciones de API</b> elige solo <b>Google Drive API</b>. Guarda.</li><li>Copia la clave (empieza con «AIza») y pégala arriba.</li></ol></div>`}
    <details ${open ? 'open' : ''} id="dList"><summary>${linked.length ? `${linked.length} de ${bs.length} marcas con carpeta · editar enlaces` : 'Vincular carpetas'}</summary>
      <div class="dtable">${bs.map(b => { const st = DR[b] || {}; return `<div class="drow">
        <b>${e(b)}</b>
        <input class="inp" data-dfold="${e(b)}" value="${e(cf[b] || '')}" placeholder="https://drive.google.com/drive/folders/…">
        <span class="dst">${st.busy ? '<span class="spin"></span> ' : ''}${e(st.msg || '')}</span>
        ${cf[b] ? `<button class="btn ghost sm" data-drive-scan="${e(b)}" ${key && !st.busy ? '' : 'disabled'}>Buscar</button>` : ''}
      </div>` }).join('') || '<p class="note">Primero sincroniza tu hoja para crear las marcas.</p>'}</div>
      <div class="row"><button class="btn" data-drive-save>Guardar enlaces</button>${key ? '<button class="lnkb" data-drive-key-reset>Cambiar clave de Google</button>' : ''}</div>
    </details>
    <div id="dRes">${Object.entries(DR).filter(([, x]) => x.scan).map(([b, x]) => driveResHTML(b, x)).join('')}</div>
  </div>`;
}
function driveResHTML(b, x) {
  const sc = x.scan, ok = sc.items.filter(i => i.hits.length && !i.have), have = sc.items.filter(i => i.have), no = sc.items.filter(i => !i.hits.length && !i.have);
  const models = new Set(ok.map(i => i.hits[0].codigo));
  return `<div class="dres" data-dres="${e(b)}"><div class="row sb"><b>${e(b)}</b><span class="note">${sc.items.length} fotos en la carpeta</span></div>
    <div class="dnums"><span class="ok">${plural(ok.length, 'nueva', 'nuevas')} para ${plural(models.size, 'modelo', 'modelos')}</span><span class="mute">${have.length} ya estaban</span>${no.length ? `<span class="badt">${no.length} sin reconocer</span>` : ''}</div>
    ${ok.length ? `<p class="note">${[...models].slice(0, 30).map(e).join(', ')}${models.size > 30 ? '…' : ''}</p>` : ''}
    ${no.length ? `<details><summary class="note">Ver las ${no.length} sin reconocer y asignarlas</summary><div class="qlist">${no.slice(0, 200).map((i, k) => `<div class="qi"><span class="qn">${e(i.path)}</span><span class="qm"><select class="sel" data-dassign="${e(b)}|${sc.items.indexOf(i)}"><option value="">Asignar a…</option>${prodsOf(b).map(p => `<option value="${e(p.codigo)}">${e(p.codigo)} · ${e(p.nombre)}</option>`).join('')}</select></span></div>`).join('')}</div></details>` : ''}
    <div class="row">${ok.length ? `<button class="btn" data-drive-imp="${e(b)}" ${x.busy ? 'disabled' : ''}>Importar ${ok.length} fotos</button>` : '<span class="note">No hay fotos nuevas.</span>'}<span class="note">${e(x.imsg || '')}</span></div>
    ${x.prog !== undefined ? `<div class="prog"><i style="width:${x.prog}%"></i></div>` : ''}</div>`;
}
async function driveList(folder, key, path = '', depth = 0, out = []) {
  if (window.__FAKE_DRIVE) return window.__FAKE_DRIVE(folder);
  let tok = '';
  do {
    const q = encodeURIComponent(`'${folder}' in parents and trashed=false`);
    const r = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=nextPageToken,files(id,name,mimeType)&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true&key=${encodeURIComponent(key)}${tok ? '&pageToken=' + tok : ''}`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const m = j.error?.message || ''; throw new Error(/not been used|disabled/i.test(m) ? 'Falta habilitar «Google Drive API» en tu proyecto de Google.' : /referer|referrer|API key not valid|blocked/i.test(m) ? 'La clave de Google no acepta este sitio. Revisa sus restricciones.' : /not found|File not found/i.test(m) ? 'No encuentro la carpeta: ¿está compartida como «Cualquier persona con el enlace»?' : (m || 'Google Drive no respondió')) }
    for (const f of j.files || []) {
      if (f.mimeType === 'application/vnd.google-apps.folder') { if (depth < 3) await driveList(f.id, key, path + f.name + '/', depth + 1, out) }
      else if (/^image\//.test(f.mimeType) || /\.(jpe?g|png|webp|heic|heif|avif)$/i.test(f.name)) out.push({ id: f.id, name: f.name, path: path + f.name });
    }
    tok = j.nextPageToken || '';
  } while (tok);
  return out;
}
async function driveScan(b) {
  const key = driveKey(), fid = folderId((S.aj.carpetas || {})[b]);
  if (!fid) return toast(`El enlace de ${b} no parece una carpeta de Drive`, true);
  DR[b] = { busy: true, msg: 'Revisando la carpeta…' }; drawDrive();
  try {
    const files = await driveList(fid, key); IDX = null;
    const have = new Set(prodsOf(b).flatMap(p => (p.imgs || []).map(i => i.src)).filter(Boolean));
    const items = files.map(f => ({ ...f, have: have.has('gdrive:' + f.id), ...matchFile({ name: f.name, _path: '/' + f.path }, b, b) }));
    const nOk = items.filter(i => i.hits.length && !i.have).length;
    DR[b] = { scan: { items }, msg: `${files.length} fotos · ${nOk} nuevas` };
  } catch (err) { DR[b] = { msg: err.message } }
  drawDrive();
}
async function driveImport(b) {
  const x = DR[b]; if (!x?.scan) return;
  if (!A.CLD_OK && !window.__FAKE_CLD) return toast('Falta configurar Cloudinary en config.js', true);
  const items = x.scan.items.filter(i => i.hits.length && !i.have).sort((a, c) => a.path.localeCompare(c.path, 'es', { numeric: true }));
  x.busy = true; x.prog = 0; x.imsg = ''; drawDrive();
  const errs = await pool(items, 4, async i => { const im = await importDrive(i.id); queueImg(b, String(i.hits[0].codigo), { ...im, src: 'gdrive:' + i.id, ...(i.color ? { c: i.color } : {}) }, false, i.n); i.have = true }, (n, t) => { x.prog = n / t * 100; x.imsg = `Importando ${n} de ${t}…`; const r = [...root.querySelectorAll('[data-dres]')].find(x => x.dataset.dres === b); if (r) r.outerHTML = driveResHTML(b, x) });
  await flushImgs();
  x.busy = false; delete x.prog; x.imsg = errs.length ? `${errs.length} no se pudieron traer (¿la carpeta está compartida?)` : '✓ Fotos importadas';
  x.msg = 'Al día'; drawDrive(); toast(`${items.length - errs.length} fotos importadas a ${b}`, !!errs.length);
}
// Drive entrega la foto ya reducida a 1600 px; si no, se usa la descarga directa
async function importDrive(id) {
  if (window.__FAKE_DRIVE_IMG) { await sleep(200); return window.__FAKE_DRIVE_IMG(id) }
  let url; try { url = await cld(`https://lh3.googleusercontent.com/d/${id}=w1600`, 'drive') } catch (err) { url = await cld(`https://drive.google.com/uc?export=download&id=${id}`, 'drive') }
  return { f: variant(url, 1600), t: variant(url, 560), w: 560, h: 700, bg: '' };
}


// ======================= pestaña Conjuntos =======================
const csigOf = x => (x.codigos || []).map(String).sort().join('+');
const cjDoc = b => A.BR[A.slug(b)] || {};
const cjClone = b => (cjDoc(b).conjuntos || []).map(x => ({ ...x, codigos: [...(x.codigos || [])], imgs: [...(x.imgs || [])] }));
// conjunto propio del panel para esa combinación (lo crea si viene de la hoja)
function cjEnsure(list, codes) { const sig = codes.map(String).sort().join('+'); let x = list.find(y => csigOf(y) === sig); if (!x) { x = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), codigos: codes.map(String), imgs: [] }; list.push(x) } return x }
async function cjSave(b, list, off, msg, undo) {
  const before = { c: cjClone(b), o: [...(cjDoc(b).cjOff || [])] }; setSave('saving');
  try { await A.saveSets(b, list, off); setSave('ok'); if (msg) toast(msg, false, undo ? () => A.saveSets(b, before.c, before.o).then(() => vConjuntos()) : null); vConjuntos() }
  catch (err) { setSave('err'); toast(A.errMsg(err), true) }
}
function vConjuntos() {
  const v = $('#v-conjuntos');
  if (!v.dataset.built) {
    v.dataset.built = 1;
    v.innerHTML = `
    <div class="mtools">
      <select class="bsel sel" id="cjBrand" aria-label="Marca"></select>
      <label class="srch">${svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')}<input id="cjQ" type="search" placeholder="Buscar código o nombre" aria-label="Buscar conjunto"></label>
      <button class="btn" data-act="cjNewT">+ Nuevo conjunto</button>
    </div>
    <div id="cjNewBox"></div>
    <div class="fchips" id="cjFils" role="group" aria-label="Filtrar conjuntos"></div>
    <div id="cjGrid" class="cjgrid"></div>`;
    $('#cjQ').addEventListener('input', ev => { S.cjQ = ev.target.value; drawCj() });
    $('#cjBrand').addEventListener('change', ev => { S.brand = ev.target.value; drawCj() });
    v.addEventListener('change', ev => { const t = ev.target; if (t.dataset.cjname !== undefined) cjRename(t.dataset.cjname, t.value.trim()) });
    v.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.dataset?.cjname !== undefined) ev.target.blur(); if (ev.key === 'Enter' && ev.target.id === 'cjNc') { ev.preventDefault(); v.querySelector('[data-act=cjCreate]')?.click() } });
  }
  if (v.querySelector('#cjGrid').contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  drawCj();
}
function drawCj() {
  const b = S.brand, f = S.cjF || '', q = A.norm ? A.norm(S.cjQ || '') : String(S.cjQ || '').toLowerCase();
  const sel = $('#cjBrand'); if (sel && sel.value !== b) sel.value = b;
  const all = A.CJ.filter(g => g.marca === b).sort((x, y) => x.csig.localeCompare(y.csig, 'es', { numeric: true }));
  const off = cjDoc(b).cjOff || [];
  const words = q.split(/\s+/).filter(Boolean), hay = g => { const t = (A.norm || (x => x.toLowerCase()))([g.csig.replace(/\+/g, ' '), g.nombre, ...g.items.map(p => p.nombre)].join(' ')); return words.every(w => t.includes(w)) };
  const F = [['', 'Todos', () => true], ['con', 'Con fotos propias', g => g.setImgs.length], ['sin', 'Sin fotos propias', g => !g.setImgs.length]];
  $('#cjFils').innerHTML = F.map(([k, l, fn]) => `<button class="fchip" data-cjf="${k}" aria-pressed="${f === k}">${l} <em>${all.filter(fn).length}</em></button>`).join('') + (off.length ? `<button class="fchip" data-cjf="off" aria-pressed="${f === 'off'}">Eliminados <em>${off.length}</em></button>` : '');
  const nb = $('#cjNewBox');
  nb.innerHTML = S.cjNew ? `<div class="card cjnew"><b>Nuevo conjunto en ${e(b)}</b><p class="note">Escribe los códigos de las prendas separados por coma (ej. 10307, 10314). Luego le puedes subir fotos propias.</p>
    <div class="row"><input class="inp" id="cjNc" list="dlCjCodes" placeholder="Códigos: 10307, 10314" autocomplete="off"><input class="inp" id="cjNn" placeholder="Nombre (opcional)" maxlength="80"><button class="btn primary" data-act="cjCreate">Crear conjunto</button><button class="lnkb" data-act="cjNewT">Cancelar</button></div>
    <datalist id="dlCjCodes">${prodsOf(b).slice(0, 2000).map(x => `<option value="${e(x.codigo)}">${e(x.nombre)}</option>`).join('')}</datalist></div>` : '';
  const grid = $('#cjGrid');
  if (f === 'off') { grid.innerHTML = off.length ? `<div class="card"><p class="note">Estos conjuntos no se muestran en el catálogo. Restáuralos si los quitaste por error.</p>${off.map(x => `<div class="row sb cjoffrow"><span><b>${e(x.split('+').join(' + '))}</b> <span class="note">${e(x.split('+').map(c => prodsOf(b).find(p => String(p.codigo) === c)?.nombre || c).join(' + '))}</span></span><button class="btn ghost sm" data-cjrest="${e(x)}">Restaurar</button></div>`).join('')}</div>` : '<p class="note">No hay conjuntos eliminados.</p>'; return }
  const fn = F.find(x => x[0] === f)?.[2] || (() => true), list = all.filter(fn).filter(hay);
  grid.innerHTML = list.length ? list.map(g => {
    const cover = g.setImgs[0] || g.items.find(p => p.imgs.length)?.imgs[0];
    return `<article class="cjc">
      <div class="cjhead">${cover ? `<img class="cjcov" src="${e(A.imgUrl(cover.t))}" alt="" loading="lazy">` : '<span class="cjcov ph0"></span>'}
        <div class="cjinfo"><span class="cjcodes">${g.items.map(x => e(x.codigo)).join(' + ')}</span>
          <input class="inp cjname" data-cjname="${e(g.csig)}" value="${e(g.nombre)}" placeholder="${e(g.items.map(x => x.nombre).join(' + '))}" aria-label="Nombre del conjunto" maxlength="80">
          <span class="note">${g.pid ? 'Creado en el panel' : 'Viene de tu hoja'} · ${g.setImgs.length ? plural(g.setImgs.length, 'foto propia', 'fotos propias') : 'sin fotos propias: usa la foto de la primera prenda'}</span>
          <div class="cjitems">${g.items.map(x => `<button class="cjit" data-cjopen="${e(x.codigo)}" title="Editar ${e(x.nombre)}">${x.imgs[0] ? `<img src="${e(A.imgUrl(x.imgs[0].t))}" alt="" loading="lazy">` : '<i></i>'}<span>${e(x.codigo)}</span></button>`).join('')}</div></div></div>
      <div class="cjph big">${g.setImgs.map((im, i, a) => `<figure>${i ? '' : '<span class="main">Principal</span>'}<img src="${e(A.imgUrl(im.t))}" alt="Foto ${i + 1} del conjunto" loading="lazy"><div class="fbar"><button data-cjtmv="${e(g.csig)}|${i}|-1" aria-label="Mover a la izquierda" ${i ? '' : 'disabled'}>‹</button><button class="del" data-cjtdel="${e(g.csig)}|${i}" aria-label="Quitar esta foto" title="Quitar esta foto">✕</button><button data-cjtmv="${e(g.csig)}|${i}|1" aria-label="Mover a la derecha" ${i < a.length - 1 ? '' : 'disabled'}>›</button></div></figure>`).join('')}
        ${busy['cj|' + g.csig] ? '<figure class="cjup"><span class="spin"></span></figure>' : ''}
        <label class="addph">${svg('<path d="M12 5v14M5 12h14"/>')}<span>Agregar fotos</span><input type="file" accept="image/*" multiple hidden data-cjtimg="${e(g.csig)}"></label></div>
      <div class="cja"><button class="lnkb dangerl" data-cjtoff="${e(g.csig)}">Eliminar conjunto</button></div>
    </article>` }).join('') : `<div class="card"><p class="note">${all.length ? 'Ningún conjunto coincide con la búsqueda.' : `${e(b)} todavía no tiene conjuntos. Créalos con «+ Nuevo conjunto», con la columna <b>conjunto</b> de tu hoja o subiendo fotos nombradas «10307-10314».`}</p></div>`;
}
const cjG = sig => A.CJ.find(g => g.marca === S.brand && g.csig === sig);
async function cjRename(sig, nombre) { const g = cjG(sig); if (!g || (g.nombre || '') === nombre) return; const list = cjClone(S.brand), x = cjEnsure(list, g.items.map(p => p.codigo)); if (nombre) x.nombre = nombre; else delete x.nombre; await cjSave(S.brand, list, undefined, nombre ? 'Nombre guardado' : 'Nombre quitado') }
async function cjTabClick(D) {
  const b = S.brand;
  if (D.cjf !== undefined) { S.cjF = D.cjf; return drawCj() }
  if (D.act === 'cjNewT') { S.cjNew = !S.cjNew; drawCj(); if (S.cjNew) $('#cjNc')?.focus(); return }
  if (D.cjopen) return openDrawer(b, D.cjopen);
  if (D.act === 'cjCreate') {
    const all = prodsOf(b), raw = $('#cjNc').value.split(/[,;+\s]+/).map(x => x.trim()).filter(Boolean);
    const bad = raw.filter(x => !all.some(q => String(q.codigo).toLowerCase() === x.toLowerCase()));
    const codes = [...new Set(raw.filter(x => !bad.includes(x)).map(x => String(all.find(q => String(q.codigo).toLowerCase() === x.toLowerCase()).codigo)))];
    if (bad.length) return toast(`No encuentro ${bad.join(', ')} en ${b}`, true);
    if (codes.length < 2) return toast('Un conjunto necesita al menos 2 prendas', true);
    const sig = [...codes].sort().join('+');
    if (A.CJ.some(g => g.marca === b && g.csig === sig)) return toast('Ese conjunto ya existe', true);
    const list = cjClone(b), x = cjEnsure(list, codes), nm = $('#cjNn').value.trim(); if (nm) x.nombre = nm;
    S.cjNew = false; S.cjF = ''; return cjSave(b, list, (cjDoc(b).cjOff || []).filter(y => y !== sig), 'Conjunto creado');
  }
  if (D.cjtdel || D.cjtmv) {
    const [sig, si, dd] = (D.cjtdel || D.cjtmv).split('|'), i = +si, g = cjG(sig); if (!g) return;
    const list = cjClone(b), x = cjEnsure(list, g.items.map(p => p.codigo)), im = x.imgs;
    if (D.cjtdel) im.splice(i, 1); else { const j = i + +dd; if (j < 0 || j >= im.length) return; [im[i], im[j]] = [im[j], im[i]] }
    return cjSave(b, list, undefined, D.cjtdel ? 'Foto quitada del conjunto' : '', !!D.cjtdel);
  }
  if (D.cjtoff) { const off = [...new Set([...(cjDoc(b).cjOff || []), D.cjtoff])]; return cjSave(b, cjClone(b), off, 'Conjunto eliminado', true) }
  if (D.cjrest) return cjSave(b, cjClone(b), (cjDoc(b).cjOff || []).filter(x => x !== D.cjrest), 'Conjunto restaurado', true);
}
async function cjTabUpload(t) {
  const b = S.brand, sig = t.dataset.cjtimg, g = cjG(sig), files = [...t.files]; t.value = ''; if (!g || !files.length) return;
  busy['cj|' + sig] = 1; drawCj();
  try { const ims = []; for (const f of files) ims.push((await uploadOne(f)).im); const list = cjClone(b), x = cjEnsure(list, g.items.map(p => p.codigo)); x.imgs.push(...ims); delete busy['cj|' + sig]; await cjSave(b, list, undefined, plural(ims.length, 'foto agregada al conjunto', 'fotos agregadas al conjunto')) }
  catch (err) { delete busy['cj|' + sig]; $('#saveSt').className = 'savest err'; $('#saveSt').textContent = 'No se guardó'; toast(A.errMsg(err), true); drawCj() }
}

// ======================= pestaña Mi tienda =======================
const TK = ['portLogo', 'portNombre', 'portTexto', 'aviso', 'nombre', 'sub', 'logo', 'modo', 'kicker', 'titulo', 'texto', 'whatsapp', 'instagram', 'facebook', 'tiktok', 'direccion', 'horario', 'color'];
const TCOL = ['#c13a6b', '#8e1b3a', '#b8860b', '#2f6f5e', '#2b4c7e', '#1a1a1a'];
let TD = null;   // borrador mientras se edita
function brandName() { const bn = $('#pBrandN'), n = A.web?.().tienda?.nombre; if (bn && n) bn.textContent = n }
function vTienda(rebuild) {
  const v = $('#v-tienda');
  if (!TD) TD = { ...A.sdef, ...(A.web?.().tienda || {}) };
  if (!rebuild && v.dataset.built) { tPrev(); return }
  v.dataset.built = 1;
  const F = (k, l, ph = '', note = '', type = 'text', max = 120) => `<label class="fld"><span>${l}</span><input class="inp" data-tk="${k}" type="${type}" value="${e(TD[k] || '')}" placeholder="${e(ph)}" maxlength="${max}" autocomplete="off">${note ? `<small class="note">${note}</small>` : ''}</label>`;
  v.innerHTML = `
  <div class="card tprev" id="tPrev"></div>
  <div class="tgrid">
   <div class="card"><h3>Identidad</h3>
    ${F('nombre', 'Nombre de la tienda', 'Ej. Tiendas PG', 'Se ve arriba, en la pestaña del navegador y al pie de página.', 'text', 60)}
    ${F('sub', 'Frase corta (opcional)', 'Ej. Lencería y ropa interior', 'Va debajo del nombre.', 'text', 70)}
    <div class="fld"><span>Logo</span>
     <div class="tlogo">${TD.logo ? `<img src="${e(TD.logo)}" alt="Logo">` : '<span class="ph0">Sin logo</span>'}
      <div class="row"><label class="btn ghost sm">${TD.logo ? 'Cambiar logo' : 'Subir logo'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden data-tlogo></label>${TD.logo ? '<button class="lnkb dangerl" data-act="tLogoDel">Quitar</button>' : ''}${busy.tlogo ? '<span class="spin"></span>' : ''}</div></div>
     <small class="note">Mejor en PNG con fondo transparente. También se usa como ícono de la pestaña.</small></div>
    ${TD.logo ? `<div class="fld"><span>En el encabezado mostrar</span><div class="seg">${[['ambos', 'Logo y nombre'], ['logo', 'Solo logo'], ['texto', 'Solo nombre']].map(([k, l]) => `<button data-tmodo="${k}" aria-pressed="${(TD.modo || 'ambos') === k}">${l}</button>`).join('')}</div></div>` : ''}
   </div>
   <div class="card"><h3>Portada</h3>
    <div class="fld"><span>Encima del título</span><div style="display:grid;gap:10px;margin-top:4px"><label class="switch"><input type="checkbox" data-tport="portLogo" ${TD.portLogo !== 'no' ? 'checked' : ''}><i></i><span>Mostrar el logo (flor)</span></label><label class="switch"><input type="checkbox" data-tport="portNombre" ${TD.portNombre === 'si' ? 'checked' : ''}><i></i><span>Mostrar el nombre de la tienda</span></label></div></div>
    <div id="tPortTx"${TD.portNombre === 'si' ? '' : ' hidden'}>${F('portTexto', 'Nombre en la portada (opcional)', TD.nombre || 'Ej. Tiendas PG', 'Si lo dejas vacío, se usa el nombre de la tienda.', 'text', 60)}</div>
    ${F('aviso', 'Barra de aviso (arriba de todo)', 'Ej. Envíos a todo el Perú · Atención por WhatsApp', 'Separa frases con « · ». Déjalo vacío para ocultar la barra.', 'text', 140)}
    ${F('kicker', 'Texto pequeño de arriba', 'Ej. Colección multimarca', '', 'text', 60)}
    ${F('titulo', 'Título grande', 'Ej. Catálogo 2026', 'La última palabra va en cursiva.', 'text', 60)}
    <label class="fld"><span>Texto de bienvenida</span><textarea class="inp" data-tk="texto" rows="3" maxlength="300">${e(TD.texto || '')}</textarea></label>
   </div>
   <div class="card"><h3>Contacto</h3>
    ${F('whatsapp', 'WhatsApp para pedidos', 'Ej. 51987654321', 'Con código de país, sin espacios (Perú: 51…). A este número llegan las selecciones.', 'tel', 20)}
    ${F('instagram', 'Instagram', '@tutienda o enlace')}
    ${F('facebook', 'Facebook', 'nombre de la página o enlace')}
    ${F('tiktok', 'TikTok', '@tutienda o enlace')}
    ${F('direccion', 'Dirección', 'Ej. Av. Gamarra 123, La Victoria', '', 'text', 120)}
    ${F('horario', 'Horario', 'Ej. Lun a Sáb · 9:00 a 7:00 p. m.', '', 'text', 80)}
   </div>
   <div class="card"><h3>Color principal</h3>
    <p class="note">Se usa en botones, etiquetas y detalles del catálogo.</p>
    <div class="tcols">${TCOL.map(c => `<button class="tsw" data-tcol="${c}" style="background:${c}" aria-label="Color ${c}" aria-pressed="${(TD.color || '#c13a6b').toLowerCase() === c}"></button>`).join('')}<label class="tsw tswpick" title="Otro color"><input type="color" data-tk="color" value="${e(TD.color || '#c13a6b')}"></label></div>
   </div>
  </div>
  <div class="tbar"><span class="note" id="tState"></span><button class="btn ghost" data-act="tReset">Descartar cambios</button><button class="btn primary" data-act="tSave">Guardar cambios</button></div>`;
  tPrev();
}
function tDirty() { const saved = { ...A.sdef, ...(A.web?.().tienda || {}) }; return TK.some(k => (TD[k] || '') !== (saved[k] || '')) }
function tPrev() {
  const p = $('#tPrev'); if (!p) return; const col = /^#[0-9a-f]{6}$/i.test(TD.color || '') ? TD.color : '#c13a6b', modo = TD.logo ? (TD.modo || 'ambos') : 'texto';
  const w = String(TD.titulo || TD.nombre || '').trim().split(/\s+/);
  p.innerHTML = `<span class="note">Vista previa</span><div class="tph">${modo !== 'texto' ? `<img src="${e(TD.logo)}" alt="">` : ''}${modo !== 'logo' ? `<div><b>${e(TD.nombre || 'Mi tienda')}</b>${TD.sub ? `<small>${e(TD.sub)}</small>` : ''}</div>` : ''}</div>
   <div class="thero">${TD.portLogo !== 'no' || TD.portNombre === 'si' ? `<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">${TD.portLogo !== 'no' ? '<img src="icons/flor.png" alt="" style="width:48px;height:48px;flex:none">' : ''}${TD.portNombre === 'si' ? `<b style="font-weight:500;font-size:18px">${e(String(TD.portTexto || '').trim() || TD.nombre || '')}</b>` : ''}</div>` : ''}<small style="color:${col}">${e(TD.kicker || '')}</small><h4>${e(w.slice(0, -1).join(' '))} <i>${e(w.at(-1) || '')}</i></h4><p>${e(TD.texto || '')}</p><span class="tbtn" style="background:${col}">Ver modelos</span></div>`;
  const st = $('#tState'); if (st) st.textContent = tDirty() ? 'Tienes cambios sin guardar' : 'Todo guardado';
  root.querySelectorAll('#v-tienda .tsw[data-tcol]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tcol === (TD.color || '#c13a6b').toLowerCase())));
}
async function tiendaClick(t, D) {
  if (D.tcol) { TD.color = D.tcol; const pk = root.querySelector('#v-tienda input[type=color]'); if (pk) pk.value = D.tcol; return tPrev() }
  if (D.tmodo) { TD.modo = D.tmodo; root.querySelectorAll('[data-tmodo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tmodo === D.tmodo))); return tPrev() }
  if (D.act === 'tLogoDel') { TD.logo = ''; return vTienda(true) }
  if (D.act === 'tReset') { TD = null; return vTienda(true) }
  if (D.act === 'tSave') {
    const out = {}; for (const k of TK) out[k] = String(TD[k] ?? '').trim();
    if (!out.nombre) return toast('Escribe el nombre de la tienda', true);
    if (out.whatsapp) { out.whatsapp = out.whatsapp.replace(/\D/g, ''); if (out.whatsapp.length < 9) return toast('Revisa el número de WhatsApp: con código de país, ej. 51987654321', true) }
    if (out.color && !/^#[0-9a-f]{6}$/i.test(out.color)) out.color = '';
    setSave('saving');
    try { await A.setWeb({ tienda: out }); setSave('ok'); TD = { ...out }; tPrev(); const bn = $('#pBrandN'); if (bn) bn.textContent = out.nombre; toast('Datos de la tienda guardados') } catch (err) { setSave('err'); toast(A.errMsg(err), true) }
  }
}
// ---------- Descuentos ----------
const dNum = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? Math.round(n * 100) / 100 : null };
const dMoney = v => 'S/ ' + (+v).toFixed(2);
function dOf(p) { const base = A.priceOf?.(p); const fin = +p.ofFin, pct = +p.ofPct; let v = null; if (base > 0) { if (fin > 0 && fin < base) v = fin; else if (pct > 0 && pct < 100) v = Math.round(base * (100 - pct)) / 100 } else if (fin > 0) v = fin; return { base, v } }
function vDesc() {
  const v = $('#v-descuentos'); const W = A.web?.() || {}, cj = W.desc?.cj ?? W.tienda?.cjDesc ?? 10;
  const ofs = A.ALL.filter(p => p.oferta).sort((a, b) => a.marca.localeCompare(b.marca, 'es') || String(a.codigo).localeCompare(String(b.codigo), 'es', { numeric: true }));
  const row = p => { const { base, v: fin } = dOf(p), k = e(JSON.stringify([p.marca, String(p.codigo)])); return `<tr data-dsrow='${k}'>
    <td><b>${e(p.codigo)}</b> ${e(p.nombre || '')}<small>${e(p.marca)}</small></td>
    <td class="dsc-n">${base > 0 ? dMoney(base) : '<span class="note">—</span>'}</td>
    <td><label class="dsc-in"><input class="inp" type="number" inputmode="decimal" min="0" max="90" step="1" data-dspct='${k}' value="${+p.ofPct > 0 && !(+p.ofFin > 0) ? +p.ofPct : ''}" placeholder="—" aria-label="Porcentaje de descuento"><span>%</span></label></td>
    <td><label class="dsc-in"><span>S/</span><input class="inp" type="number" inputmode="decimal" min="0" step="0.1" data-dsfin='${k}' value="${+p.ofFin > 0 ? +p.ofFin : ''}" placeholder="—" aria-label="Precio final"></label></td>
    <td class="dsc-r">${fin != null ? `<b>${dMoney(fin)}</b>${base > 0 && fin < base ? `<em>−${Math.round((1 - fin / base) * 100)}%</em>` : ''}` : '<span class="note">Sin descuento</span>'}</td>
    <td><button class="lnkb dangerl" data-dsoff='${k}' title="Quitar de ofertas">Quitar</button></td></tr>` };
  v.innerHTML = `
  <div class="card"><h3>Conjuntos</h3>
   <p class="note">Al ver un conjunto se muestra el precio de cada prenda, la suma y el precio del conjunto con este descuento. Pon 0 para no mostrar descuento.</p>
   <div class="dsc-cj"><label class="dsc-in big"><input class="inp" id="dsCj" type="number" inputmode="decimal" min="0" max="90" step="1" value="${e(cj)}" aria-label="Descuento de conjuntos"><span>%</span></label>
   <span class="note" id="dsCjEx"></span><button class="btn primary" data-act="dsCjSave">Guardar</button></div>
  </div>
  <div class="card"><h3>Modelos en oferta <span class="note">(${ofs.length})</span></h3>
   <p class="note">Para cada modelo pon <b>un porcentaje</b> o <b>un precio final</b> (si pones los dos, manda el precio final). Se guarda al salir de la casilla. El precio normal es el de Bsale${A.showP ? ' o el de la hoja' : ''}.</p>
   <div class="dsc-add"><input class="inp" id="dsCode" list="dsCodes" placeholder="Código del modelo, ej. 10024" autocomplete="off"><datalist id="dsCodes">${A.ALL.filter(p => !p.oferta).slice(0, 3000).map(p => `<option value="${e(p.codigo)}">${e(p.nombre || '')} · ${e(p.marca)}</option>`).join('')}</datalist><button class="btn ghost" data-act="dsAdd">Poner en oferta</button>
   <span class="dsc-bulk"><label class="dsc-in"><input class="inp" id="dsAll" type="number" min="0" max="90" step="1" placeholder="Ej. 20" aria-label="Porcentaje para todos"><span>%</span></label><button class="btn ghost" data-act="dsAll"${ofs.length ? '' : ' disabled'}>Aplicar a todas</button></span></div>
   ${ofs.length ? `<div class="dsc-wrap"><table class="dsc-t"><thead><tr><th>Modelo</th><th>Precio normal</th><th>Descuento</th><th>o precio final</th><th>Queda en</th><th></th></tr></thead><tbody>${ofs.map(row).join('')}</tbody></table></div>` : '<p class="note">Aún no hay modelos en oferta. Escribe un código arriba o activa «En oferta» al editar un modelo.</p>'}
  </div>`;
  dsEx();
}
function dsEx() { const x = $('#dsCjEx'), n = dNum($('#dsCj')?.value); if (x) x.textContent = n > 0 ? `Ej.: S/ 30.00 + S/ 20.00 = S/ 50.00 → S/ ${(50 * (100 - n) / 100).toFixed(2)}` : 'Sin descuento de conjunto' }
async function dsSet(key, fn) { const [b, c] = JSON.parse(key); setSave('saving'); try { await patch(b, c, fn); setSave('ok'); vDesc() } catch { setSave('err') } }
async function descClick(t, D) {
  if (D.act === 'dsCjSave') { const n = dNum($('#dsCj').value) ?? 0; if (n < 0 || n >= 90) return toast('El descuento debe estar entre 0 y 89 %', true); setSave('saving'); try { await A.setWeb({ desc: { ...(A.web?.().desc || {}), cj: n } }); setSave('ok'); toast(n ? `Conjuntos con ${n}% de descuento` : 'Conjuntos sin descuento') } catch (err) { setSave('err'); toast(A.errMsg(err), true) } return }
  if (D.act === 'dsAdd') { const c = $('#dsCode').value.trim(); const hits = A.ALL.filter(p => A.norm(String(p.codigo)) === A.norm(c)); if (!hits.length) return toast('No encontré ese código', true); for (const p of hits) await patch(p.marca, p.codigo, x => ({ ...x, oferta: x.oferta || true })).catch(() => { }); toast(`${c} está en ofertas`); return vDesc() }
  if (D.act === 'dsAll') { const n = dNum($('#dsAll').value); if (!(n > 0 && n < 90)) return toast('Escribe un porcentaje entre 1 y 89', true); setSave('saving'); try { for (const b of new Set(A.ALL.filter(p => p.oferta).map(p => p.marca))) await mutate(b, ps => ps.map(p => p.oferta ? (({ ofFin, ...r }) => ({ ...r, ofPct: n }))(p) : p)); setSave('ok'); toast(`${n}% aplicado a todas las ofertas`); vDesc() } catch { setSave('err') } return }
  if (D.dsoff) return dsSet(D.dsoff, ({ ofPct, ofFin, ...p }) => ({ ...p, oferta: false }));
}
function descChange(t) {
  if (t.id === 'dsCj') return dsEx();
  if (t.dataset.dspct) { const n = dNum(t.value); if (n != null && !(n >= 0 && n < 90)) return toast('El porcentaje debe estar entre 0 y 89', true); return dsSet(t.dataset.dspct, ({ ofPct, ofFin, ...p }) => n > 0 ? { ...p, ofPct: n } : p) }
  if (t.dataset.dsfin) { const n = dNum(t.value); return dsSet(t.dataset.dsfin, ({ ofPct, ofFin, ...p }) => n > 0 ? { ...p, ofFin: n, ...(ofPct ? { ofPct } : {}) } : (ofPct ? { ...p, ofPct } : p)) }
}
async function tiendaLogo(inp) {
  const f = inp.files?.[0]; inp.value = ''; if (!f) return;
  if (f.size > 4e6) return toast('El logo pesa mucho (máx. 4 MB)', true);
  busy.tlogo = 1; vTienda(true);
  try { let url; if (window.__FAKE_CLD) url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f) }); else { if (!A.CLD_OK) throw new Error('Falta configurar Cloudinary en config.js'); url = await cld(f, 'logo-' + (f.name || 'tienda')) } TD.logo = /res\.cloudinary\.com\/.+\/upload\//.test(url) ? url.replace('/upload/', '/upload/c_limit,w_600,f_auto,q_auto/') : url; toast('Logo listo: toca «Guardar cambios»') }
  catch (err) { toast(A.errMsg ? A.errMsg(err) : String(err.message || err), true) }
  delete busy.tlogo; vTienda(true);
}

// espacio que ocupa la marca en Firestore (límite: 1 MiB por documento)
function bSize(b) {
  const d = A.BR[A.slug(b)]; if (!d) return '';
  const kb = new TextEncoder().encode(JSON.stringify(d)).length / 1024, pc = Math.round(kb / 1024 * 100), cl = pc >= 85 ? 'bs-bad' : pc >= 65 ? 'bs-mid' : 'bs-ok';
  return `<div class="bsize ${cl}" title="Firestore guarda cada marca en un solo documento de hasta 1 024 KB"><span>Espacio usado: <b>${Math.round(kb)} KB</b> de 1 024 KB (${pc} %)${pc >= 85 ? ' · ⚠ casi lleno: ya no podrás guardar si se llena' : pc >= 65 ? ' · se está llenando' : ''}</span><i style="width:${Math.min(100, pc)}%"></i></div>`;
}
function vMarcas() {
  const bs = brands();
  const po = pubOrder();
  $('#v-marcas').innerHTML = `  <p class="note">Las marcas se crean solas al sincronizar la hoja. Aquí escribes un texto de presentación para cada una, exportas sus datos, quitas una marca completa o cambias el orden en que se ven en el catálogo.</p>
  <details class="card pord" ${S.pordOpen ? 'open' : ''}><summary><b>Orden en el catálogo público</b> <span class="note">· en el panel siempre se ven de la A a la Z</span></summary>
    <div class="row"><button class="btn ghost sm" data-act="ordAZ">Ordenar el catálogo de la A a la Z</button></div>
    <ol class="olist">${po.map((b, i) => `<li><span>${e(b)}</span><span class="ord"><button data-up="${e(b)}" ${i ? '' : 'disabled'} aria-label="Subir ${e(b)}">↑</button><button data-down="${e(b)}" ${i < po.length - 1 ? '' : 'disabled'} aria-label="Bajar ${e(b)}">↓</button></span></li>`).join('')}</ol>
  </details>
  <div class="blist">${bs.map((b, i) => { const l = A.ALL.filter(p => p.marca === b); return `<div class="brow">
    <div class="grow"><b>${e(b)}</b><span class="note">${l.length} modelos · ${l.filter(p => p.imgs.length).length} con foto</span>${bSize(b)}
      <textarea class="inp bdesc" data-bdesc="${e(b)}" rows="2" maxlength="400" placeholder="Texto de presentación (opcional): aparece debajo del título cuando eligen esta marca">${e(A.BR[A.slug(b)]?.desc || '')}</textarea>
      <div class="bguia">${A.BR[A.slug(b)]?.guia ? `<img src="${e(A.imgUrl(A.BR[A.slug(b)].guia))}" alt="Guía de tallas de ${e(b)}"><button class="lnkb" data-bguia-del="${e(b)}">Quitar guía</button>` : '<span class="note">Guía de tallas propia de la marca (opcional):</span>'}
        <label class="btn ghost sm">${A.BR[A.slug(b)]?.guia ? 'Cambiar foto' : 'Subir foto de la tabla'}<input type="file" accept="image/*" hidden data-bguia="${e(b)}"></label></div></div>
    <button class="btn ghost" data-expb="${e(b)}">Exportar</button><button class="btn danger" data-delb="${e(b)}">Quitar</button></div>` }).join('') || '<p class="note">Aún no hay marcas.</p>'}</div>
  ${A.BR['jacky-form'] ? '' : `<div class="card"><b>Jacky Form</b><p class="note">Carga los 120 modelos de Jacky Form (sin fotos) para empezar.</p><button class="btn" data-act="seed">Cargar Jacky Form</button></div>`}`;
}


// ======================= hoja: lectura y diferencias =======================
function sheetUrls(u) {
  u = u.trim();
  if (/\/spreadsheets\/d\/e\//.test(u)) { let x = u.replace(/\/pubhtml.*$/, '/pub?output=csv'); if (!/output=csv/.test(x)) x += (x.includes('?') ? '&' : '?') + 'output=csv'; return [x] }
  const id = u.match(/\/spreadsheets\/d\/([\w-]+)/)?.[1]; if (!id) return [];
  const gid = u.match(/[#&?]gid=(\d+)/)?.[1] || '0';
  return [`https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${gid}`, `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&gid=${gid}&headers=1`];
}
async function fetchSheet(u) {
  if (window.__FAKE_SHEET) return window.__FAKE_SHEET(u);
  const tries = sheetUrls(u); if (!tries.length) throw new Error('Ese enlace no parece de Google Sheets.');
  for (const x of tries) { try { const r = await fetch(x, { cache: 'no-store' }); if (r.ok) { const t = await r.text(); if (!/^\s*</.test(t)) return t } } catch (err) { } }
  throw new Error('No pude leer la hoja. Revisa que esté compartida como «Cualquier persona con el enlace → Lector».');
}
function parseText(t) {
  const first = t.split('\n')[0];
  const d = first.includes('\t') ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++ } else if (c === '"') q = false; else f += c }
    else if (c === '"' && f === '') q = true; else if (c === d) { row.push(f); f = '' } else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = '' } else f += c
  }
  if (f || row.length) { row.push(f); rows.push(row) }
  return rows;
}
// «(D)» en un nombre, código o color = descontinuado. «Modelo» y «Modelo (D)» son el mismo modelo.
const D_RX = /\(\s*d\s*\)/gi;
const hasD = v => /\(\s*d\s*\)/i.test(String(v || ''));
const noD = v => String(v || '').replace(D_RX, ' ').replace(/\s+/g, ' ').trim();
const SIZE_RX = /^(xxs|xs|s|m|l|xl|xxl|xxxl|[2-5]xl|\d{1,3}[a-h]?|u|unica|única|std|estandar|estándar|talla unica|talla única|s\/m|m\/l|l\/xl)$/i;
const SZ_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'XXXL', '3XL', '4XL', '5XL'];
const sortSizes = a => [...a].sort((x, y) => { const nx = parseFloat(x), ny = parseFloat(y); if (!isNaN(nx) && !isNaN(ny)) return nx - ny || x.localeCompare(y); if (!isNaN(nx)) return 1; if (!isNaN(ny)) return -1; const ix = SZ_ORDER.indexOf(x), iy = SZ_ORDER.indexOf(y); return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy) || x.localeCompare(y) });
const isImgUrl = u => /^https:\/\//i.test(u) && (/drive\.google\.com\/(file\/d\/|open\?id=|uc\?)/i.test(u) || /\.(jpe?g|png|webp|avif|gif)(\?|$)/i.test(u) || /res\.cloudinary\.com|dropbox\.com/i.test(u));
// Errores de fórmula de Google Sheets (#REF!, #N/A…): se tratan como celda vacía
const ERR_RX = /#(REF!|N\/A|VALUE!|DIV\/0!|NAME\?|ERROR!|NUM!|NULL!|SPILL!|CALC!)/gi;
let ERRS = [];
const cell = (v, where) => { const t = String(v ?? '').trim(); if (!ERR_RX.test(t)) return t; ERR_RX.lastIndex = 0; if (where) ERRS.push(where); return t.replace(ERR_RX, '').replace(/\s+/g, ' ').trim() };
const flatK = v => A.norm(v).replace(/[^a-z0-9]+/g, '');
const GENERIC_COLOR = /^(color|colores|varios|surtido|unico|único|-|n\/a)$/i;
// Hoja de inventario: una fila por talla y color (columnas tipo Sku, Variante, «Talla S Negro»). Se agrupa por marca + código.
function inventoryRows(aoa, src, head, nk) {
  const col = (...names) => { for (const n of names) { const i = head.indexOf(nk(n)); if (i >= 0) return i } return -1 };
  const cSku = col('sku'), cSku2 = col('nombre'), cImgC = col('imagen');
  const cMarca = col('marca', 'brand'), cCod = col('cod / modelo', 'codigo modelo', 'codigo', 'cod', 'modelo'), cVar = col('variante'), cMin = col('minimo'), cGen = col('genero', 'sexo'), cCat = col('categoria'), cEst = col('estado'), cOf = col('oferta', 'promocion', 'promo'), cPre = col('precio', 'pvp'), cPreM = col('precio mayor', 'precio_mayor', 'mayorista');
  const body = aoa.slice(1);
  // la columna de tallas se reconoce por su contenido (aunque el título no coincida)
  let cSz = -1, best = 0;
  for (let j = 0; j < head.length; j++) { if (j === cCod) continue; const v = body.map(r => String(r[j] ?? '').trim()).filter(Boolean); if (v.length < body.length * .5) continue; const f = v.filter(x => SIZE_RX.test(x)).length / v.length; if (f > best) { best = f; cSz = j } }
  if (best < .6) cSz = -1;
  const cName = cSz > 0 ? cSz - 1 : col('nombre'), cCol = cSz >= 0 ? cSz + 1 : col('color');
  const groups = new Map(), bad = [];
  body.forEach((r, i) => {
    const g = j => j < 0 ? '' : cell(r[j], `${String(r[cMarca] ?? '').trim()} ${String(r[cCod] ?? '').trim()}`.trim() || `fila ${i + 2}`);
    const marca = g(cMarca); let codigo = noD(g(cCod)), sinCod = false;
    let nombre = '', talla = '', color = '';
    const vr = g(cVar);
    if (vr) { let t = vr; if (marca && A.norm(t).startsWith(A.norm(marca))) t = t.slice(marca.length).trim(); if (codigo && t.toLowerCase().startsWith(codigo.toLowerCase())) t = t.slice(codigo.length).trim(); nombre = t }
    if (!noD(nombre)) nombre = g(cName) + (hasD(vr) ? ' (D)' : '');
    // sin código de modelo: se agrupa por el nombre (Alteza, Capri…)
    if (!codigo && noD(nombre)) { codigo = A.slug(noD(nombre)); sinCod = true }
    const mm = g(cMin).match(/^talla\s+(\S+)\s*(.*)$/i);
    if (mm) { talla = mm[1]; color = mm[2] } else { talla = g(cSz); color = g(cCol) }
    const d = hasD(vr) || hasD(nombre) || hasD(color) || hasD(g(cCod)) || /descontinuad/i.test(g(cEst));
    color = noD(color); talla = noD(talla).toUpperCase(); nombre = noD(nombre);
    if (!marca || !codigo) { bad.push(`${src} fila ${i + 2}`); return }
    const k = A.norm(marca) + '|' + codigo.toLowerCase();
    const m = groups.get(k) || { sinCod, skus: {}, vinc: {}, marca, codigo, names: {}, tallas: new Map(), colores: new Map(), gens: {}, cats: {}, fotos: [], rows: 0, dRows: 0, precio: null, precioMay: null, orden: i + 1 };
    m.rows++; if (d) m.dRows++;
    if (nombre) m.names[nombre] = (m.names[nombre] || 0) + 1;
    if (talla) { const t = m.tallas.get(talla) || { n: 0, d: 0 }; t.n++; if (d) t.d++; m.tallas.set(talla, t) }
    if (color && !GENERIC_COLOR.test(color)) { const ck = A.norm(color); const c = m.colores.get(ck) || { n: color, rows: 0, d: 0 }; c.rows++; if (d) c.d++; m.colores.set(ck, c) }
    { const sk = g(cSku) || g(cSku2); if (sk && !/^https?:/i.test(sk)) m.skus[sk] = [GENERIC_COLOR.test(color) ? '' : color, talla] }
    for (const j of [cSku, cSku2, cImgC]) { const v = g(j); if (v && v.length >= 4 && !/^https?:/i.test(v) && !/^#/.test(v)) { const f = flatK(v); if (f && f !== A.norm(codigo).replace(/[^a-z0-9]/g, '')) m.vinc[f] = GENERIC_COLOR.test(color) ? '' : color } }
    if (cEst >= 0) for (const x of g(cEst).split(/\s*[,;|]\s*/)) if (x) (m.est ??= new Set()).add(x);
    if (cOf >= 0) { const ov = g(cOf); if (ov && !/^(no|0|false|-)$/i.test(ov)) m.of = /^(s[ií]|x|1|true|oferta)$/i.test(ov) ? (m.of || true) : ov.slice(0, 30) }
    const gv = g(cGen); if (gv) m.gens[gv] = (m.gens[gv] || 0) + 1;
    const cv = g(cCat); if (cv) m.cats[cv] = (m.cats[cv] || 0) + 1;
    for (const x of r) { const u = String(x ?? '').trim(); if (isImgUrl(u) && !m.fotos.includes(u) && m.fotos.length < 3) { m.fotos.push(u); if (color && !GENERIC_COLOR.test(color)) (m.fotoC ??= {})[u] = noD(color) } }
    const num = v => { const n = parseFloat(String(v).replace(/[^\d.,]/g, '').replace(',', '.')); return isNaN(n) ? null : Math.round(n * 100) / 100 };
    if (cPre >= 0 && m.precio === null) m.precio = num(g(cPre)); if (cPreM >= 0 && m.precioMay === null) m.precioMay = num(g(cPreM));
    groups.set(k, m);
  });
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  const rows = [...groups.values()].map(m => {
    const tipoHoja = top(m.cats);
    const nombre = top(m.names) || A.autoCat({ nombre: '', tipoHoja }) + ' ' + m.codigo;
    const p = { marca: m.marca, codigo: m.codigo, nombre, linea: '', conjunto: '', tipoHoja, desc: [], orden: m.orden,
      tallas: sortSizes([...m.tallas.keys()]).join('-'), colores: [...m.colores.values()].map(c => ({ n: c.n, h: A.colHex(c.n) })),
      _fotos: m.fotos, _fotoC: m.fotoC || {}, _has: { genero: 1, descontinuado: 1 } };
    if (Object.keys(m.vinc).length) p.vinc = m.vinc;
    if (m.sinCod) p.sinCodigo = true;
    if (Object.keys(m.skus).length) p.skus = m.skus;
    if (cOf >= 0) { p.oferta = m.of || false; p._has.oferta = 1 }
    if (cEst >= 0) { p._has.estado = 1; if (m.est?.size) p.estado = [...m.est].join(', ').slice(0, 120) }
    const ag = A.autoGen({ nombre, tipoHoja }), sg = A.normGen(top(m.gens));
    p.genero = ag !== 'Mujer' ? ag : (sg || 'Mujer');
    p.descontinuado = m.rows > 0 && m.dRows === m.rows;
    p.descColores = p.descontinuado ? [] : [...m.colores.values()].filter(c => c.d && c.d === c.rows).map(c => c.n);
    p.descTallas = p.descontinuado ? [] : [...m.tallas.entries()].filter(([, t]) => t.d && t.d === t.n).map(([z]) => z);
    if (m.precio !== null) { p.precio = m.precio; p._has.precio = 1 }
    if (m.precioMay !== null) { p.precioMay = m.precioMay; p._has.precio_mayor = 1 }
    return p;
  });
  return { rows, bad, inv: body.length, skuN: rows.reduce((a, p) => a + Object.keys(p.skus || {}).length, 0), skuCol: cSku >= 0 ? String(aoa[0][cSku]).trim() : cSku2 >= 0 ? String(aoa[0][cSku2]).trim() : '' };
}
function rowsFromAoa(aoa, src) {
  aoa = aoa.filter(r => r && r.some(c => String(c ?? '').trim()));
  if (aoa.length < 2) return { err: `${src}: la hoja necesita una fila de títulos y al menos un producto.` };
  const nk = h => A.norm(h).replace(/[^a-z0-9]/g, '');
  const head = aoa[0].map(nk); const idx = {};
  if (head.includes('variante') || (head.includes('sku') && head.includes('minimo'))) return inventoryRows(aoa, src, head, nk);
  for (const k of COLS) { const i = head.findIndex(h => ALIAS[k].map(nk).includes(h)); if (i >= 0) idx[k] = i }
  const miss = ['marca', 'codigo', 'nombre'].filter(k => idx[k] === undefined);
  if (miss.length) return { err: `${src}: faltan las columnas ${miss.join(', ')}.` };
  const rows = [], bad = [];
  aoa.slice(1).forEach((r, i) => {
    const g = k => idx[k] === undefined ? '' : cell(r[idx[k]], `${String(r[idx.marca] ?? '').trim()} ${String(r[idx.codigo] ?? '').trim()}`.trim() || `fila ${i + 2}`);
    const rawN = g('nombre'), rawC = g('codigo');
    const p = {
      marca: g('marca'), codigo: noD(rawC), nombre: noD(rawN), linea: g('linea'), conjunto: g('conjunto'),
      tallas: g('tallas').replace(/\s*[,;/]\s*/g, '-').replace(/\s+/g, ''),
      desc: g('descripcion').split(/\r?\n|\s*\|\s*|\s*•\s*|\s*·\s*/).map(s => s.replace(/^[-.\s]+/, '').trim()).filter(Boolean),
      colores: g('colores').split(/\s*[;,\n]\s*/).filter(Boolean).map(c => { const m = c.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/i); const n = c.replace(/#[0-9a-f]{3,6}\b/i, '').trim(); return { n, h: m ? m[0] : A.colHex(n) } }).filter(c => c.n),
      orden: +g('orden') || i + 1,
      _fotos: g('fotos').split(/[\s;,]+/).filter(u => /^https:\/\//i.test(u)), _has: {}
    };
    const yes = v => /^(si|sí|s|x|1|true|yes|agotado|oculto|todo)$/i.test(v.trim()), no = v => /^(no|0|false|disponible|-)$/i.test(v.trim());
    const num = v => { const n = parseFloat(v.replace(/[^\d.,-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isNaN(n) ? null : Math.round(n * 100) / 100 };
    for (const k of Object.keys(OPT)) { const v = g(k); if (!v) continue; p._has[k] = 1;
      if (k === 'categoria') p.categoria = v.charAt(0).toUpperCase() + v.slice(1);
      else if (k === 'etiquetas') p.etiquetas = no(v) ? [] : v.split(/\s*[;,|]\s*/).filter(Boolean).map(t => t.charAt(0).toUpperCase() + t.slice(1));
      else if (k === 'precio') p.precio = num(v); else if (k === 'precio_mayor') p.precioMay = num(v);
      else if (k === 'oculto') p.oculto = yes(v);
      else if (k === 'genero') p.genero = A.normGen(v) || undefined;
      else if (k === 'estado') p.estado = v.slice(0, 120) || undefined;
      else if (k === 'oferta') p.oferta = no(v) ? false : yes(v) ? true : v.trim().slice(0, 30);
      else if (k === 'descontinuado') { const szs = A.sizes(p); if (yes(v) || /descontinuad/i.test(v)) { p.descontinuado = true; p.descColores = []; p.descTallas = [] } else { const parts = no(v) ? [] : v.split(/\s*[;,|]\s*/).filter(Boolean); p.descontinuado = false; p.descTallas = parts.filter(x => szs.includes(x.toUpperCase())).map(x => x.toUpperCase()); p.descColores = parts.filter(x => !szs.includes(x.toUpperCase())) } }
      else if (k === 'agotado') { if (yes(v)) { p.agotado = true; p.agotadoColores = []; p.agotadoTallas = [] } else if (no(v)) { p.agotado = false; p.agotadoColores = []; p.agotadoTallas = [] } else { const parts = v.split(/\s*[;,|]\s*/).filter(Boolean), szs = A.sizes(p); p.agotado = false; p.agotadoTallas = parts.filter(x => szs.includes(x.toUpperCase())).map(x => x.toUpperCase()); p.agotadoColores = parts.filter(x => !szs.includes(x.toUpperCase())) } }
    }
    // colores con (D) en la celda de colores
    const dcol = p.colores.filter(c => hasD(c.n)); if (dcol.length) { p.colores = p.colores.map(c => ({ n: noD(c.n), h: c.h })); p.descColores = [...new Set([...(p.descColores || []), ...dcol.map(c => noD(c.n))])]; p._has.descontinuado = 1; p.descontinuado ??= false; p.descTallas ??= [] }
    p._d = hasD(rawN) || hasD(rawC);
    if (!p.codigo && p.nombre) { p.codigo = A.slug(p.nombre); p.sinCodigo = true }
    if (!p.marca || !p.codigo || !p.nombre) bad.push(`${src} fila ${i + 2}`); else rows.push(p);
  });
  // «Modelo» y «Modelo (D)» (mismo código, o mismo nombre en la misma marca) se unen en uno solo
  const out = new Map(), byName = new Map();
  const track = (o, p) => { const cs = p.colores.map(c => A.norm(c.n)), zs = A.sizes(p); (p._d ? o._cD : o._cN).push(...cs); (p._d ? o._zD : o._zN).push(...zs) };
  for (const p of rows) {
    const kc = A.norm(p.marca) + '|' + String(p.codigo).toLowerCase(), kn = A.norm(p.marca) + '|' + A.norm(p.nombre);
    const o = out.get(kc) || ((p._d || byName.get(kn)?._dAny) ? byName.get(kn) : null);
    if (!o) { Object.assign(p, { _cD: [], _cN: [], _zD: [], _zN: [], _dAny: p._d, _dAll: p._d }); track(p, p); out.set(kc, p); byName.set(kn, p); continue }
    track(o, p);
    const have = new Set(o.colores.map(c => A.norm(c.n))); for (const c of p.colores) if (!have.has(A.norm(c.n))) o.colores.push(c);
    const zs = new Set(A.sizes(o)); const nz = A.sizes(p).filter(z => !zs.has(z)); if (nz.length) o.tallas = sortSizes([...zs, ...nz]).join('-');
    if (!p._d && o._dAll) { o.codigo = p.codigo; o.nombre = p.nombre }
    o._dAll = o._dAll && p._d; o._dAny = o._dAny || p._d; o._fotos = [...new Set([...o._fotos, ...p._fotos])];
    for (const k of Object.keys(OPT)) if (p._has[k] && !o._has[k]) { o._has[k] = 1; o[OPT[k]] = p[OPT[k]] }
  }
  const res = [...out.values()];
  for (const p of res) {
    if (p._dAny) {
      p._has.descontinuado = 1;
      if (p._dAll) { p.descontinuado = true; p.descColores = []; p.descTallas = [] }
      else { const cN = new Set(p._cN), zN = new Set(p._zN); p.descontinuado = false;
        p.descColores = [...new Set([...(p.descColores || []), ...p.colores.filter(c => p._cD.includes(A.norm(c.n)) && !cN.has(A.norm(c.n))).map(c => c.n)])];
        p.descTallas = [...new Set([...(p.descTallas || []), ...p._zD.filter(z => !zN.has(z))])] }
    } else if (p._has.descontinuado) { p.descColores ??= []; p.descTallas ??= [] }
    for (const k of ['_d', '_dAll', '_dAny', '_cD', '_cN', '_zD', '_zN']) delete p[k];
  }
  return { rows: res, bad };
}
const sig = p => JSON.stringify([p.skus || {}, p.estado || '', p.oferta || false, !!p.sinCodigo, p.vinc || {}, p.genero || '', !!p.descontinuado, p.descColores || [], p.descTallas || [], p.tipoHoja || '', p.nombre, p.linea || '', p.conjunto || '', p.desc || [], p.tallas || '', (p.colores || []).map(c => [c.n, c.h]), +p.orden || 0, p.categoria || '', p.etiquetas ?? null, p.precio ?? null, p.precioMay ?? null, !!p.agotado, p.agotadoColores || [], p.agotadoTallas || [], !!p.oculto]);
// Une la fila de la hoja con lo guardado: las celdas vacías de las columnas opcionales conservan lo que pusiste en el panel
const OPTF = { categoria: ['categoria'], etiquetas: ['etiquetas'], precio: ['precio'], precio_mayor: ['precioMay'], agotado: ['agotado', 'agotadoColores', 'agotadoTallas'], oculto: ['oculto'], genero: ['genero'], descontinuado: ['descontinuado', 'descColores', 'descTallas'], oferta: ['oferta'], estado: ['estado'], temp: ['temp'], imgsT: ['imgsT'] };
function mergeRow(o, r) {
  const { _fotos, _fotoC, _has, marca, ...base } = r; const out = { ...base, imgs: o?.imgs || [] }; if (o?.pag) out.pag = o.pag;
  // se conservan el tono de los colores ya conocidos, la descripción y la línea si la hoja no las trae
  if (o?.colores?.length) out.colores = (base.colores || []).map(c => { const k = o.colores.find(x => A.norm(x.n) === A.norm(c.n)); return k ? { n: c.n, h: k.h } : c });
  if (!base.desc?.length && o?.desc?.length) out.desc = o.desc; if (!base.vinc && o?.vinc) out.vinc = o.vinc; if (!base.skus && o?.skus) out.skus = o.skus; if (!base.linea && o?.linea) out.linea = o.linea;
  if (!base.conjunto) out.conjunto = o?.conjunto || base.codigo;
  if (o?.cats2?.length && !base.cats2) out.cats2 = o.cats2;
  if (o?.ofPct) out.ofPct = o.ofPct; if (o?.ofFin) out.ofFin = o.ofFin;   // descuento de oferta puesto en el panel   // categorías extra elegidas en el panel
  if (out.tipoHoja === undefined || out.tipoHoja === '') delete out.tipoHoja;
  for (const [k, fs] of Object.entries(OPTF)) for (const f of fs) { if (_has[k]) { if (base[f] === null || base[f] === undefined) delete out[f] } else { delete out[f]; if (o && o[f] !== undefined) out[f] = o[f] } }
  return out;
}
function computeDiff(rows, bad, errs) {
  const by = {}; const dup = [];
  for (const r of rows) { const m = (by[r.marca] ??= new Map()); if (m.has(String(r.codigo))) dup.push(`${r.marca} ${r.codigo}`); m.set(String(r.codigo), r) }
  const brandsD = Object.entries(by).map(([marca, m]) => {
    const old = new Map(prodsOf(marca).map(p => [String(p.codigo), p]));
    const nuevos = [], cambios = [], iguales = [], fotos = [];
    for (const [c, r] of m) { const o = old.get(c); r._m = mergeRow(o, r); if (!o) nuevos.push(r); else if (sig(o) !== sig(r._m)) cambios.push(r); else iguales.push(r); const have = new Set((o?.imgs || []).map(i => i.src).filter(Boolean)); r._fotos.filter(u => !have.has(u)).forEach(u => fotos.push([c, u, r._fotoC?.[u] || ''])) }
    const quitar = [...old.keys()].filter(c => !m.has(c)).map(c => old.get(c));
    return { marca, rows: [...m.values()], nuevos, cambios, iguales, quitar, fotos };
  });
  const badSz = rows.filter(r => String(r.tallas || '').split(/[-–,;/ ]+/).some(z => z.trim() && !/^(XXS|XS|S|M|L|XL|XXL|XXXL|[2-6]XL|\d{1,3}(\.5)?[A-H]{0,2}|U|UNICA|ÚNICA|STD|ESTANDAR|ESTÁNDAR|TU|T\.U\.?|TALLA)$/i.test(z.trim())));
  return { brands: brandsD, bad, errs, dup, badSz, prune: false, fotosOn: true };
}
function diffHTML(d) {
  const tot = k => d.brands.reduce((a, b) => a + b[k].length, 0);
  const list = (arr, f) => arr.length ? `<p class="note">${arr.slice(0, 40).map(f).join(', ')}${arr.length > 40 ? '…' : ''}</p>` : '';
  const M = d.mode || 'merge', on = d.brands.filter(b => !b.off), totOn = k => on.reduce((a, b) => a + b[k].length, 0);
  const nothing = !on.length || (!totOn('nuevos') && (M === 'add' || !totOn('cambios')) && !totOn('fotos') && !(M === 'brand' && totOn('quitar')));
  const qFoto = d.brands.reduce((a, b) => a + b.quitar.filter(p => p.imgs?.length).length, 0);
  if (d.fresh) return freshHTML(d);
  return `${d.errs.map(x => `<p class="bad">${e(x)}</p>`).join('')}
  ${d.ferr?.length ? `<p class="warnbox"><b>Tu hoja tiene errores de fórmula (#REF!, #N/A…)</b> en ${plural(d.ferr.length, 'modelo', 'modelos')}: ${d.ferr.slice(0, 8).map(e).join(', ')}${d.ferr.length > 8 ? '…' : ''}. Esas celdas se toman como vacías (si falta el nombre, uso el tipo de prenda y el código). Para que salga bien el nombre, corrige la fórmula en tu hoja: suele pasar cuando se borra una columna o una pestaña de la que dependía.</p>` : ''}
  ${d.badSz?.length ? `<p class="warnbox"><b>Revisa la columna de tallas:</b> en ${plural(d.badSz.length, 'modelo', 'modelos')} hay valores que no parecen tallas (por ejemplo «${e(d.badSz[0].tallas)}» en ${e(d.badSz[0].codigo)}). No se mostrarán en el filtro de tallas. Suele pasar cuando los títulos de las columnas están corridos.</p>` : ''}
  ${(() => { const sc = d.brands.flatMap(b => b.rows.filter(r => r.sinCodigo).map(r => b.marca)); if (!sc.length) return ''; const bs = [...new Set(sc)]; return `<p class="warnbox">${plural(sc.length, 'modelo no tiene', 'modelos no tienen')} código en tu hoja (${bs.slice(0, 6).map(e).join(', ')}${bs.length > 6 ? '…' : ''}). Los agrupé por su nombre para que no se pierdan. Si les pones código en la hoja, quedarán mejor identificados.</p>` })()}
  ${d.inv ? `<p class="okbox">Tu hoja tiene una fila por talla y color (${d.inv.toLocaleString('es')} filas). Las agrupé en <b>${d.nModels.toLocaleString('es')} modelos</b>, cada uno con sus tallas y colores. Los nombres con «(D)» se unen a su modelo y se marcan como descontinuados.</p>
  ${d.skuN ? `<p class="okbox">✓ <b>${d.skuN.toLocaleString('es')} SKU</b> leídos de la columna «${e(d.skuCol)}»: cada uno queda vinculado a su color y talla para el stock de Bsale.</p>` : `<p class="warnbox">No encontré SKU en tu hoja: agrega o revisa la columna <b>Sku</b> (un código por fila, el mismo de Bsale).</p>`}` : ''}
  ${d.bad.length ? `<p class="warn">${d.bad.length} filas sin marca, código o nombre se omiten (${e(d.bad.slice(0, 5).join(', '))}${d.bad.length > 5 ? '…' : ''}).</p>` : ''}
  ${d.dup.length ? `<p class="warn">Códigos repetidos (se usa la última fila): ${e(d.dup.slice(0, 8).join(', '))}</p>` : ''}
  <div class="modebox"><p class="lbl">¿Qué quieres hacer con ${d.fromFile ? 'este archivo' : 'la hoja'}?</p>
    <label class="mopt${M === 'merge' ? ' on' : ''}"><input type="radio" name="smode" value="merge" ${M === 'merge' ? 'checked' : ''}><span><b>Agregar y actualizar</b><em>Agrega los modelos nuevos y actualiza los que vienen ${d.fromFile ? 'en el archivo' : 'en la hoja'}. No quita ninguno.</em></span></label>
    <label class="mopt${M === 'add' ? ' on' : ''}"><input type="radio" name="smode" value="add" ${M === 'add' ? 'checked' : ''}><span><b>Solo agregar modelos nuevos</b><em>Suma ${plural(totOn('nuevos'), 'modelo nuevo', 'modelos nuevos')}. Los que ya están en el catálogo no se tocan.</em></span></label>
    <label class="mopt${M === 'brand' ? ' on' : ''}"><input type="radio" name="smode" value="brand" ${M === 'brand' ? 'checked' : ''}><span><b>Actualizar la marca completa</b><em>${d.fromFile ? 'El archivo' : 'La hoja'} es la lista completa de cada marca marcada abajo: se agregan y actualizan sus modelos y se quitan los que no estén (los que tienen fotos se conservan).</em></span></label>
    ${d.brands.length > 1 ? `<p class="note" style="margin-top:8px">Marcas incluidas: ${on.length} de ${d.brands.length}. Desmarca abajo las que no quieras cambiar.</p>` : ''}</div>
  ${(() => { const r = d.risks = riskList(d); if (!r.length && !d.needSure) return ''; const hard = r.filter(x => x.hard), soft = r.filter(x => !x.hard); return `<div class="riskbox"><b>⚠ Revisa antes de aplicar</b>${hard.map(x => `<p class="bad">${x.t}</p>`).join('')}${soft.length ? `<ul>${soft.slice(0, 12).map(x => `<li>${x.t}</li>`).join('')}</ul>${soft.length > 12 ? `<p class="note">…y ${soft.length - 12} avisos más.</p>` : ''}` : ''}${d.needSure ? `<label class="chk"><input type="checkbox" id="dSure">Revisé los avisos y quiero aplicar los cambios${d.qn ? ` (incluye quitar ${d.qn.toLocaleString('es')} modelos si dejas marcada esa casilla)` : ''}</label>` : ''}<p class="note">Igual se guarda un respaldo antes de aplicar y puedes deshacerlo.</p></div>` })()}
  <div class="dgrid">${d.brands.map(b => { const nOld = prodsOf(b.marca).length, qf = b.quitar.filter(p => p.imgs?.length).length; return `<div class="dcard${b.off ? ' off' : ''}"><label class="dinc"><input type="checkbox" data-bon="${e(b.marca)}" ${b.off ? '' : 'checked'}><b>${e(b.marca)}</b><span class="note">${nOld ? `hoy ${nOld} → ${(M === 'add' ? nOld + b.nuevos.length : M === 'brand' ? nOld + b.nuevos.length - (b.quitar.length - qf) : nOld + b.nuevos.length).toLocaleString('es')} modelos` : 'marca nueva'}</span></label>
    <div class="dnums"><span class="ok">+${plural(b.nuevos.length, 'nuevo', 'nuevos')}</span>${M === 'add' ? `<span class="mute">${plural(b.cambios.length + b.iguales.length, 'existente no se toca', 'existentes no se tocan')}</span>` : `<span>${b.cambios.length} se actualizan</span><span class="mute">${b.iguales.length} sin cambios</span>`}${M === 'brand' && b.quitar.length ? `<span class="badt">−${b.quitar.length - qf} se quitan</span>` : b.quitar.length ? `<span class="mute">${b.quitar.length} del catálogo no vienen ${d.fromFile ? 'en el archivo' : 'en la hoja'} (se mantienen)</span>` : ''}${b.fotos.length ? `<span>${b.fotos.length} fotos por importar</span>` : ''}</div>
    ${list(b.nuevos, r => '<b>' + e(r.codigo) + '</b> ' + e(r.nombre))}${M !== 'add' && b.cambios.length ? '<p class="lbl">Se actualizan:</p>' + list(b.cambios, r => e(r.codigo)) : ''}${M === 'brand' && b.quitar.length ? `<p class="lbl">Se quitan${qf ? ` (los ${qf} con fotos se conservan)` : ''}:</p>` + list(b.quitar.filter(p => !p.imgs?.length), r => e(r.codigo)) : ''}
  </div>` }).join('')}</div>
  ${tot('fotos') ? `<label class="chk"><input type="checkbox" id="dFotos" ${d.fotosOn ? 'checked' : ''}>Importar ${tot('fotos').toLocaleString('es')} fotos desde los enlaces de la hoja <span class="note">(${tot('fotos') > 200 ? 'puede tardar varios minutos; deja esta pestaña abierta' : 'se suben solas a Cloudinary'})</span></label>` : ''}
  <div class="row"><button class="btn" data-act="apply" ${nothing ? 'disabled' : ''}>${nothing ? 'Todo está al día' : 'Aplicar cambios'}</button><span class="note" id="aMsg"></span></div>
  <div class="prog" id="aProg" hidden><i></i></div>`;
}
async function runSync(fromFile) {
  const out = $('#diff'); if (out) out.innerHTML = '<p class="note">Leyendo…</p>';
  const rows = [], bad = [], errs = []; let inv = 0, skuN = 0, skuCol = ''; ERRS = [];
  try {
    if (fromFile) {
      let aoa; if (/\.(csv|tsv|txt)$/i.test(fromFile.name)) aoa = parseText(await fromFile.text());
      else { const X = await loadX(); const wb = X.read(await fromFile.arrayBuffer()); aoa = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }) }
      const r = rowsFromAoa(aoa, fromFile.name); if (r.err) errs.push(r.err); else { rows.push(...r.rows); bad.push(...r.bad); inv += r.inv || 0; skuN += r.skuN || 0; if (r.skuCol) skuCol = r.skuCol }
    } else {
      for (const [i, u] of (S.aj.sheets || []).entries()) {
        try { const r = rowsFromAoa(parseText(await fetchSheet(u) + '\n'), `Hoja ${i + 1}`); if (r.err) errs.push(r.err); else { rows.push(...r.rows); bad.push(...r.bad); inv += r.inv || 0; skuN += r.skuN || 0; if (r.skuCol) skuCol = r.skuCol } }
        catch (err) { errs.push(`Hoja ${i + 1}: ${err.message}`) }
      }
    }
  } catch (err) { errs.push(err.message) }
  S.diff = computeDiff(rows, bad, errs); S.diff.fromFile = !!fromFile; S.diff.ferr = [...new Set(ERRS)]; S.diff.inv = inv; S.diff.nModels = rows.length; S.diff.skuN = skuN; S.diff.skuCol = skuCol;
  // modo: un archivo suele traer solo modelos nuevos → «agregar y actualizar»; la hoja vinculada completa → «reemplazar la marca» solo si no parece incompleta
  { const d = S.diff; const shrink = d.brands.some(b => { const n = prodsOf(b.marca).length; return n >= 10 && b.rows.length < n * .5 }); d.mode = !fromFile && d.inv && !shrink ? 'brand' : 'merge' }
  if (S.tab !== 'hoja') { S.tab = 'hoja'; refresh() } else $('#diff').innerHTML = diffHTML(S.diff);
}
// ---------- volver a cargar desde cero ----------
function freshHTML(d) {
  const rowsN = d.brands.reduce((a, b) => a + b.rows.length, 0), inSheet = new Set(d.brands.map(b => b.marca));
  const goneB = brands().filter(b => !inSheet.has(b)), now = A.ALL.length;
  const goneM = A.ALL.filter(p => !inSheet.has(p.marca) || !d.brands.find(b => b.marca === p.marca).rows.some(r => String(r.codigo) === String(p.codigo))).length;
  const withPh = A.ALL.filter(p => p.imgs?.length && inSheet.has(p.marca) && d.brands.find(b => b.marca === p.marca).rows.some(r => String(r.codigo) === String(p.codigo))).length;
  return `${d.errs.map(x => `<p class="bad">${e(x)}</p>`).join('')}
  ${d.ferr?.length ? `<p class="warnbox">Tu hoja tiene errores de fórmula (#REF!…) en ${plural(d.ferr.length, 'modelo', 'modelos')}: ${d.ferr.slice(0, 8).map(e).join(', ')}${d.ferr.length > 8 ? '…' : ''}.</p>` : ''}
  <div class="freshbox">
    <h4>Así quedará el catálogo</h4>
    <ul class="fsum">
      <li><b>${plural(inSheet.size, 'marca', 'marcas')}</b> y <b>${plural(rowsN, 'modelo', 'modelos')}</b>, tal como están en tu hoja${d.inv ? ` (${d.inv.toLocaleString('es')} filas agrupadas por modelo)` : ''}.</li>
      <li>Se borran <b>${plural(goneM, 'modelo', 'modelos')}</b> de los ${now.toLocaleString('es')} actuales${goneB.length ? ` y ${plural(goneB.length, 'marca completa', 'marcas completas')}: ${goneB.slice(0, 8).map(e).join(', ')}${goneB.length > 8 ? '…' : ''}` : ''}.</li>
      <li>Se pierden las categorías, etiquetas y ofertas que editaste a mano en los modelos (si tu hoja las trae, se toman de la hoja). Los textos y guías de tallas de las marcas se conservan.</li>
    </ul>
    <label class="chk"><input type="checkbox" id="fKeepPh" checked>Conservar las fotos de los ${plural(withPh, 'modelo', 'modelos')} que siguen en la hoja</label>
    <label class="chk"><input type="checkbox" id="fBackup" checked>Descargar antes una copia de seguridad (.json) de todo lo actual</label>
    ${d.brands.some(b => b.fotos.length) ? `<label class="chk"><input type="checkbox" id="fFotos">Importar también las fotos de los enlaces de la hoja</label>` : ''}
    <label class="lbl" for="fConfirm">Para confirmar escribe <b>BORRAR</b></label>
    <div class="row"><input class="inp" id="fConfirm" autocomplete="off" placeholder="BORRAR" style="max-width:200px"><button class="btn dangerb" data-act="freshGo" disabled>Borrar y cargar desde cero</button><button class="lnkb" data-act="freshCancel">Cancelar</button></div>
    <p class="note" id="fMsg"></p><div class="prog" id="fProg" hidden><i></i></div>
  </div>`;
}
async function freshRead() {
  const urls = $('#freshUrls').value.split(/\s+/).map(s => s.trim()).filter(Boolean);
  if (!urls.length) return toast('Pega el enlace de tu hoja', true);
  const badU = urls.filter(u => !sheetUrls(u).length); if (badU.length) return toast('Este enlace no es de Google Sheets: ' + badU[0], true);
  try { await A.setAjustes({ sheets: urls }); S.aj.sheets = urls } catch (err) { return toast(A.errMsg(err), true) }
  await runSync(); if (S.diff) { S.diff.fresh = true; $('#diff').innerHTML = diffHTML(S.diff); $('#diff').scrollIntoView({ behavior: 'smooth', block: 'start' }) }
}
async function freshGo() {
  const d = S.diff; if (!d?.fresh || $('#fConfirm').value.trim().toUpperCase() !== 'BORRAR') return;
  const keep = $('#fKeepPh').checked, backup = $('#fBackup').checked, fotosOn = !!$('#fFotos')?.checked;
  const msg = $('#fMsg'), btn = root.querySelector('[data-act=freshGo]'); btn.disabled = true; setSave('saving');
  if (backup) { const data = Object.fromEntries(Object.entries(A.BR).map(([k, v]) => [k, v])); const blob = new Blob([JSON.stringify({ fecha: new Date().toISOString(), marcas: data }, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `copia-catalogo-${new Date().toISOString().slice(0, 10)}.json`; document.body.append(a); a.click(); a.remove() }
  try { msg.textContent = 'Guardando respaldo…'; await backupBrands([...new Set([...brands(), ...d.brands.map(b => b.marca)])], 'cero') } catch (err) { btn.disabled = false; setSave('err'); msg.innerHTML = `<span class="bad">No se pudo guardar el respaldo, así que no cambié nada: ${e(A.errMsg(err))}</span>`; return }
  const errs = [], inSheet = new Set(d.brands.map(b => b.marca));
  for (const b of brands().filter(b => !inSheet.has(b))) { msg.textContent = `Borrando ${b}…`; try { await A.deleteBrand(b) } catch (err) { errs.push(`${b}: ${A.errMsg(err)}`) } }
  const order = [...inSheet].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
  for (const b of d.brands) {
    msg.textContent = `Cargando ${b.marca}…`;
    const old = new Map(prodsOf(b.marca).map(p => [String(p.codigo), p]));
    const list = b.rows.map(r => { const p = mergeRow(undefined, r); const o = old.get(String(r.codigo)); if (keep && o?.imgs?.length) p.imgs = o.imgs; if (keep && o?.imgsT?.length) p.imgsT = o.imgsT; if (o?.temp !== undefined) p.temp = o.temp; return p });
    try { await A.saveBrand(b.marca, list, { orden: order.indexOf(b.marca) + 1 }) } catch (err) { errs.push(`${b.marca}: ${A.errMsg(err)}`) }
  }
  if (fotosOn) { const fotos = d.brands.flatMap(b => b.fotos.map(([c, u, col]) => [b.marca, c, u, col])); const pr = $('#fProg'); pr.hidden = false;
    const fe = await pool(fotos, 4, async ([marca, c, u, col]) => { const im = await importRemote(u); queueImg(marca, c, { ...im, src: u, ...(col ? { c: col } : {}) }, false) }, (n, t) => { pr.firstChild.style.width = (n / t * 100) + '%'; msg.textContent = `Importando fotos ${n} de ${t}…` });
    await flushImgs(); if (fe.length) errs.push(`${fe.length} fotos no se pudieron importar`) }
  try { await A.setAjustes({ lastSync: Date.now() }); S.aj.lastSync = Date.now() } catch (err) { }
  setSave(errs.length ? 'err' : 'ok'); S.diff = null;
  msg.innerHTML = errs.length ? `<span class="bad">${e(errs.join(' · '))}</span>` : '';
  if (!errs.length) { $('#diff').innerHTML = `<p class="ok">✓ Catálogo cargado desde cero: ${plural(d.brands.length, 'marca', 'marcas')} y ${plural(d.brands.reduce((a, b) => a + b.rows.length, 0), 'modelo', 'modelos')}.</p>`; toast('Listo: el catálogo quedó igual que tu hoja') }
}
// ======================= vincular SKU por marca o modelo =======================
const nk = x => String(x ?? '').toUpperCase().replace(/\s+/g, '');
// Reconoce un SKU por su forma: <prefijo><código>[T]<talla>[-]<color abreviado>
function skuGuess(sku, prods) {
  const U = nk(sku); let best = null;
  for (const p of prods) { const c = nk(p.codigo); if (c.length < 2) continue; let i = U.indexOf(c); while (i >= 0) { const pv = U[i - 1], nx = U[i + c.length]; const okB = !(pv && /\d/.test(pv) && /\d/.test(c[0])) && !(nx && /\d/.test(nx) && /\d/.test(c[c.length - 1])); if (okB) { if (!best || c.length > best.c.length) best = { p, c, i }; break } i = U.indexOf(c, i + 1) } }
  if (!best) return null;
  const rest = U.slice(best.i + best.c.length).replace(/^[-_.]+/, ''), szs = A.sizes(best.p).map(nk).sort((a, b) => b.length - a.length);
  let talla = '', r2 = rest;
  for (const cand of [rest.replace(/^T(?=[A-Z0-9])/, ''), rest]) { const t = szs.find(x => cand.startsWith(x)); if (t) { talla = t; r2 = cand.slice(t.length); break } }
  r2 = r2.replace(/^[-_.]+/, ''); const cols = best.p.colores || []; let color = '';
  if (r2) { const ab = A.norm(r2).replace(/[^a-z]/g, ''); const hits = cols.filter(c => { const n = A.norm(c.n).replace(/[^a-z]/g, ''); return ab && (n.startsWith(ab) || (ab.length >= 3 && ab.startsWith(n.slice(0, 3)))) }); color = hits.length === 1 ? hits[0].n : (hits.find(c => A.norm(c.n).replace(/[^a-z]/g, '').startsWith(ab))?.n || '') }
  else if (cols.length === 1) color = cols[0].n;
  if (!color || (szs.length && !talla)) return { p: best.p, partial: true };
  return { p: best.p, color, talla: (A.sizes(best.p).find(x => nk(x) === talla)) || talla };
}
function skPlan(items, brand, src) {
  // items: [{sku, codigo?, color?, talla?, marca?}]
  const prods = A.ALL.filter(p => !brand || p.marca === brand), by = new Map(), miss = [], partial = [];
  for (const it of items) {
    const sku = String(it.sku || '').trim(); if (!sku) continue;
    let hit = null;
    if (it.codigo) { const p = prods.find(p => nk(p.codigo) === nk(it.codigo) && (!it.marca || A.norm(p.marca) === A.norm(it.marca))); if (p) { const col = (p.colores || []).find(c => A.norm(c.n) === A.norm(it.color))?.n || it.color || ''; const g = (!col || !it.talla) ? skuGuess(sku, [p]) : null; hit = { p, color: col || g?.color || '', talla: it.talla ? String(it.talla).toUpperCase() : g?.talla || '' }; if (!hit.color) { partial.push(sku); continue } } }
    else hit = skuGuess(sku, prods);
    if (!hit) { miss.push(sku); continue } if (hit.partial) { partial.push(sku); continue }
    const k = hit.p.marca + '|' + hit.p.codigo; if (!by.has(k)) by.set(k, { p: hit.p, map: {} }); by.get(k).map[sku] = [hit.color, hit.talla];
  }
  const models = [...by.values()], n = models.reduce((a, m) => a + Object.keys(m.map).length, 0), noSku = prods.filter(p => !Object.keys(p.skus || {}).length && !by.has(p.marca + '|' + p.codigo));
  return { src, brand, models, n, miss, partial, noSku, total: items.length, replace: false };
}
function skHTML(k) {
  const bs = [...new Set(k.models.map(m => m.p.marca))];
  return `<div class="${k.n ? 'okbox' : 'warnbox'}">${k.n ? `<b>${k.n.toLocaleString('es')} SKU</b> se pueden vincular a <b>${plural(k.models.length, 'modelo', 'modelos')}</b>${bs.length ? ` de ${bs.slice(0, 4).map(e).join(', ')}${bs.length > 4 ? '…' : ''}` : ''} (${e(k.src)}).` : `No pude vincular ningún SKU (${e(k.src)}).`}</div>
    ${k.models.length ? `<p class="note">${k.models.slice(0, 30).map(m => `<b>${e(m.p.codigo)}</b> ${e(m.p.nombre)} (${Object.keys(m.map).length})`).join(', ')}${k.models.length > 30 ? '…' : ''}</p>` : ''}
    ${k.partial.length ? `<p class="warn">${plural(k.partial.length, 'SKU encontró', 'SKU encontraron')} su modelo pero no el color o la talla: ${k.partial.slice(0, 8).map(e).join(', ')}${k.partial.length > 8 ? '…' : ''}. Agrégalos a mano en el modelo.</p>` : ''}
    ${k.miss.length ? `<p class="note">${plural(k.miss.length, 'SKU no corresponde', 'SKU no corresponden')} a ningún modelo${k.brand ? ' de ' + e(k.brand) : ''}${k.miss.length <= 12 ? ': ' + k.miss.map(e).join(', ') : ''}.</p>` : ''}
    ${k.noSku.length ? `<p class="note">${plural(k.noSku.length, 'modelo sigue', 'modelos siguen')} sin SKU: ${k.noSku.slice(0, 12).map(p => e(p.codigo)).join(', ')}${k.noSku.length > 12 ? '…' : ''}.</p>` : ''}
    ${k.n ? `<label class="chk"><input type="checkbox" id="skRepl" ${k.replace ? 'checked' : ''}>Reemplazar los SKU que ya tenían estos modelos <span class="note">(si no, se agregan a los que ya tienen)</span></label>
    <div class="row"><button class="btn" data-act="skApply">Vincular ${k.n.toLocaleString('es')} SKU</button><span class="note" id="skMsg"></span></div>` : ''}`;
}
function skShow() { const x = $('#skRes'); if (x) x.innerHTML = S.sk ? skHTML(S.sk) : '' }
async function skFromFile(f) {
  let aoa; if (/\.(csv|tsv|txt)$/i.test(f.name)) aoa = parseText(await f.text()); else { const X = await loadX(); const wb = X.read(await f.arrayBuffer()); aoa = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }) }
  const hi = aoa.findIndex(r => r.some(c => /^\s*sku\s*$/i.test(String(c)))); if (hi < 0) { S.sk = null; $('#skRes').innerHTML = '<p class="bad">No encontré la columna «Sku» en el archivo.</p>'; return }
  const H = aoa[hi].map(c => A.norm(String(c)).trim()), col = rx => H.findIndex(h => rx.test(h));
  const cS = col(/^sku$/), cC = col(/^(cod|codigo|cod \/ modelo|modelo|cod\.? modelo)/), cCol = col(/^colou?r/), cT = col(/^talla/), cM = col(/^marca/);
  const items = aoa.slice(hi + 1).map(r => ({ sku: r[cS], codigo: cC >= 0 ? String(r[cC] || '').trim() : '', color: cCol >= 0 ? String(r[cCol] || '').trim() : '', talla: cT >= 0 ? String(r[cT] || '').trim() : '', marca: cM >= 0 ? String(r[cM] || '').trim() : '' })).filter(x => String(x.sku || '').trim());
  S.sk = skPlan(items, S.skBrand || '', f.name); skShow();
}
function skFromBsale() {
  const st = A.stock(), ks = Object.keys(st.map || {});
  if (!ks.length) { $('#skRes').innerHTML = '<p class="warnbox">Todavía no hay SKU leídos de Bsale. En Inicio → Stock de Bsale pulsa «Sincronizar todo el stock ahora» y vuelve aquí.</p>'; return }
  const linked = new Set(A.ALL.flatMap(p => Object.keys(p.skus || {}).map(nk)));
  S.sk = skPlan(ks.filter(k => !linked.has(nk(k))).map(sku => ({ sku })), S.skBrand || '', `${ks.length.toLocaleString('es')} SKU de Bsale, ${linked.size.toLocaleString('es')} ya vinculados`); skShow();
}
async function skApply() {
  const k = S.sk; if (!k?.n) return; k.replace = !!$('#skRepl')?.checked; const msg = $('#skMsg'), btn = root.querySelector('[data-act=skApply]'); btn.disabled = true;
  const bs = [...new Set(k.models.map(m => m.p.marca))];
  try { msg.textContent = 'Guardando respaldo…'; await backupBrands(bs, 'sku') } catch (err) { btn.disabled = false; msg.innerHTML = `<span class="bad">No se pudo guardar el respaldo, así que no cambié nada: ${e(A.errMsg(err))}</span>`; return }
  const errs = [];
  for (const b of bs) { msg.textContent = `Guardando ${b}…`; const mine = new Map(k.models.filter(m => m.p.marca === b).map(m => [String(m.p.codigo), m.map]));
    try { await mutate(b, old => old.map(p => { const add = mine.get(String(p.codigo)); if (!add) return p; return { ...p, skus: k.replace ? { ...add } : { ...(p.skus || {}), ...add } } })) } catch (err) { errs.push(`${b}: ${A.errMsg(err)}`) } }
  S.sk = null; $('#skRes').innerHTML = errs.length ? `<p class="bad">${e(errs.join(' · '))}</p>` : `<p class="ok">✓ ${k.n.toLocaleString('es')} SKU vinculados en ${plural(k.models.length, 'modelo', 'modelos')}. <span class="note">🛡 Respaldo guardado.</span> <button class="lnkb" data-act="undoSync" data-arm="0">↩ Deshacer</button></p>`;
}

// SKU de un solo modelo: pegar, subir archivo y revisar antes de guardar
function skOneRead(lines) {
  const p = getP(S.dr.brand, S.dr.code); if (!p) return;
  const cs = p.colores || [], ts = A.sizes(p), have = new Set(Object.keys(p.skus || {}).map(nk)), seen = new Set(), rows = [];
  for (const cells of lines) {
    // la celda que parece SKU: la que tiene letras y números (o la primera)
    const skuCell = cells.find(c => /\d/.test(c) && /[a-z]/i.test(c) && c.length >= 4) || cells.find(c => /\d/.test(c) && c.length >= 4); if (!skuCell || /^sku$/i.test(skuCell) || seen.has(nk(skuCell))) continue; seen.add(nk(skuCell));
    let color = '', talla = '';
    for (const c of cells) { if (c === skuCell) continue; const mc = cs.find(x => A.norm(x.n) === A.norm(c)); if (mc) color = mc.n; const mt = ts.find(x => String(x).toUpperCase() === String(c).toUpperCase().replace(/^TALLA\s*/, '')); if (mt) talla = mt }
    if (!color || (ts.length && !talla)) { const g = skuGuess(skuCell, [p]); if (g && !g.partial) { color ||= g.color; talla ||= g.talla } }
    rows.push({ sku: skuCell, color, talla, on: true, dup: have.has(nk(skuCell)) });
  }
  S.skp = { code: String(p.codigo), rows, replace: false };
}
async function skOneSave() {
  const R = S.skp, p = getP(S.dr.brand, S.dr.code); if (!R || !p) return; const ts = A.sizes(p);
  R.replace = !!$('#skOneRepl')?.checked;
  const ok = R.rows.filter(r => r.on && r.color && (!ts.length || r.talla)); if (!ok.length) return toast('Elige el color (y la talla) de al menos un SKU', true);
  const add = Object.fromEntries(ok.map(r => [r.sku, [r.color, ts.length ? r.talla : '']]));
  setSave('saving');
  try { await patch(S.dr.brand, S.dr.code, x => { const m = R.replace ? {} : { ...(x.skus || {}) }; for (const [k, v] of Object.entries(add)) { for (const [k2, v2] of Object.entries(m)) if (A.norm(v2[0]) === A.norm(v[0]) && String(v2[1]).toUpperCase() === String(v[1]).toUpperCase()) delete m[k2]; m[k] = v } return { ...x, skus: m } }); setSave('ok'); toast(`${plural(ok.length, 'SKU guardado', 'SKU guardados')} en ${p.codigo}`); S.skp = null; S.skTxt = ''; S.skPaste = false; drawDrawer() }
  catch (err) { setSave('err'); toast(A.errMsg(err), true) }
}

// ======================= subida segura: respaldo, deshacer y revisiones =======================
async function backupBrands(names, motivo) {
  const id = Date.now().toString(36), slugs = [], nuevas = [];
  for (const n of names) { const sl = A.slug(n), cur = A.BR[sl]; await A.bkPut('m-' + sl, { id, at: Date.now(), marca: n, data: cur ? JSON.parse(JSON.stringify(cur)) : null }); slugs.push(sl); if (!cur) nuevas.push(n) }
  const info = { id, at: Date.now(), motivo, marcas: names, slugs, nuevas, quien: A.user?.email || '' };
  await A.bkPut('ultimo', info); S.bk = info; return info;
}
async function undoSync() {
  const info = S.bk || await A.bkGet('ultimo'); if (!info) return toast('No hay ninguna sincronización para deshacer', true);
  setSave('saving'); const errs = [];
  for (const sl of info.slugs) { try { const b = await A.bkGet('m-' + sl); if (!b || b.id !== info.id) { errs.push(sl); continue } await A.restoreDoc(sl, b.data) } catch (err) { errs.push(`${sl}: ${A.errMsg(err)}`) } }
  if (errs.length) { setSave('err'); toast('No se pudo deshacer todo: ' + errs.slice(0, 3).join(', '), true); return }
  await A.bkDel('ultimo').catch(() => { }); S.bk = null; setSave('ok');
  toast(`Se deshizo la sincronización: ${info.marcas.length === 1 ? info.marcas[0] : info.marcas.length + ' marcas'} volvieron a como estaban`); if (S.tab === 'hoja') vHoja();
}
async function bkInfoHTML() {
  let info = S.bk; if (info === undefined) { try { info = S.bk = await A.bkGet('ultimo') } catch (err) { info = null } }
  if (!info) return '<p class="note">🛡 Antes de cada sincronización se guarda un respaldo automático de las marcas que cambian. Así siempre puedes volver atrás.</p>';
  return `<div class="bkbox"><div><b>🛡 Respaldo de la última sincronización</b><p class="note">${e(when(info.at))} · ${info.marcas.length === 1 ? e(info.marcas[0]) : info.marcas.length + ' marcas'}${info.nuevas?.length ? ` · ${plural(info.nuevas.length, 'marca nueva', 'marcas nuevas')} (se quitarían)` : ''}${info.motivo === 'cero' ? ' · fue «Volver a cargar desde cero»' : ''}</p></div><button class="btn ghost" data-act="undoSync" data-arm="0">↩ Deshacer esa sincronización</button></div>`;
}
// Revisiones antes de aplicar: qué podría salir mal
function riskList(d) {
  const out = [], skuAt = new Map();
  const mode = d.mode || 'merge';
  for (const b of d.brands) {
    if (b.off) continue;
    const old = new Map(prodsOf(b.marca).map(p => [String(p.codigo), p]));
    if (mode === 'brand' && old.size >= 10 && b.rows.length < old.size * .5) out.push({ hard: true, t: `La hoja trae solo <b>${b.rows.length}</b> de los <b>${old.size}</b> modelos de ${e(b.marca)}. ¿Falta una parte de la hoja o un filtro está activo?` });
    for (const r of b.rows) {
      const o = old.get(String(r.codigo));
      for (const k of Object.keys(r.skus || {})) { const key = k.toUpperCase(), prev = skuAt.get(key); if (prev && prev !== b.marca + ' ' + r.codigo) out.push({ t: `El SKU <b>${e(k)}</b> está en dos modelos: ${e(prev)} y ${e(b.marca + ' ' + r.codigo)}.` }); else skuAt.set(key, b.marca + ' ' + r.codigo) }
      if (!o || mode === 'add') continue;
      if (o.nombre && r.nombre && A.norm(o.nombre) !== A.norm(r.nombre) && !A.norm(r.nombre).includes(A.norm(o.nombre)) && !A.norm(o.nombre).includes(A.norm(r.nombre))) out.push({ t: `${e(b.marca)} ${e(r.codigo)}: el nombre cambia de «${e(o.nombre)}» a «${e(r.nombre)}».` });
      const lostC = (o.colores || []).map(c => c.n).filter(n => !(r.colores || []).some(c => A.norm(c.n) === A.norm(n)));
      if (lostC.length && (r.colores || []).length) out.push({ t: `${e(b.marca)} ${e(r.codigo)}: se quitan ${lostC.length === 1 ? 'el color' : 'los colores'} ${lostC.slice(0, 4).map(e).join(', ')}.` });
      const lostT = A.sizes(o).filter(x => !A.sizes(r).includes(x));
      if (lostT.length && A.sizes(r).length) out.push({ t: `${e(b.marca)} ${e(r.codigo)}: se ${lostT.length === 1 ? 'quita la talla' : 'quitan las tallas'} ${lostT.slice(0, 5).map(e).join(', ')}.` });
    }
  }
  const qn = mode === 'brand' ? d.brands.filter(b => !b.off).reduce((a, b) => a + b.quitar.filter(p => !p.imgs?.length).length, 0) : 0, tot = d.brands.filter(b => !b.off).reduce((a, b) => a + prodsOf(b.marca).length, 0);
  d.needSure = out.some(x => x.hard) || (qn >= 20 || (tot && qn / tot > .1));
  d.qn = qn; return out;
}
async function applyDiff() {
  const d = S.diff; if (!d) return; d.prune = d.mode === 'brand'; d.fotosOn = !!$('#dFotos')?.checked;
  if (!d.brands.some(b => !b.off)) { $('#aMsg').innerHTML = '<span class="bad">Marca al menos una marca para aplicar.</span>'; return }
  const msg = $('#aMsg'), prog = $('#aProg'); const errs = [];
  if (d.needSure && (d.prune || d.risks?.some(x => x.hard)) && !$('#dSure')?.checked) { msg.innerHTML = '<span class="bad">Marca la casilla «Revisé los avisos» para continuar.</span>'; $('#dSure')?.focus(); return }
  const btn = root.querySelector('[data-act=apply]'); btn.disabled = true;
  msg.textContent = 'Guardando respaldo…';
  try { await backupBrands(d.brands.filter(b => !b.off).map(b => b.marca), 'sync') } catch (err) { btn.disabled = false; msg.innerHTML = `<span class="bad">No se pudo guardar el respaldo, así que no cambié nada: ${e(A.errMsg(err))}</span>`; return }
  for (const b of d.brands) {
    if (b.off) continue;
    msg.textContent = `Guardando ${b.marca}…`;
    try {
      await mutate(b.marca, old => {
        const om = new Map(old.map(p => [String(p.codigo), p]));
        // «Solo agregar nuevos»: los modelos que ya existen no se tocan
        if (d.mode === 'add') return [...old, ...b.rows.filter(r => !om.has(String(r.codigo))).map(r => mergeRow(undefined, r))];
        const inSheet = new Set(b.rows.map(r => String(r.codigo)));
        const keep = old.filter(p => !inSheet.has(String(p.codigo)) && (!d.prune || p.imgs?.length));
        return [...keep, ...b.rows.map(r => { const o = om.get(String(r.codigo)); return mergeRow(o, r) })];
      });
    } catch (err) { errs.push(`${b.marca}: ${A.errMsg(err)}`) }
  }
  const fotos = d.fotosOn ? d.brands.filter(b => !b.off).flatMap(b => { const nw = new Set(b.nuevos.map(r => String(r.codigo))); return b.fotos.filter(([c]) => d.mode !== 'add' || nw.has(String(c))).map(([c, u, col]) => [b.marca, c, u, col]) }) : [];
  if (fotos.length) {
    if (!A.CLD_OK && !window.__FAKE_CLD) errs.push('Hay fotos por importar pero falta configurar Cloudinary.');
    else {
      prog.hidden = false; let ok = 0;
      const fe = await pool(fotos, 4, async ([marca, c, u, col]) => { const im = await importRemote(u); queueImg(marca, c, { ...im, src: u, ...(col ? { c: col } : {}) }, false); ok++ }, (n, t) => { prog.firstChild.style.width = (n / t * 100) + '%'; msg.textContent = `Importando fotos ${n} de ${t}…` });
      await flushImgs();
      if (fe.length) errs.push(`${fe.length} fotos no se pudieron importar (¿están compartidas públicamente?): ${fe.slice(0, 3).map(x => x[0][1]).join(', ')}`);
    }
  }
  if (!d.fromFile) { try { await A.setAjustes({ lastSync: Date.now() }); S.aj.lastSync = Date.now() } catch (err) { } }
  msg.innerHTML = (errs.length ? `<span class="bad">${e(errs.join(' · '))}</span>` : '<span class="ok">Listo: el catálogo ya está actualizado.</span>') + ' <span class="note">🛡 Se guardó un respaldo.</span> <button class="lnkb" data-act="undoSync" data-arm="0">↩ Deshacer</button>';
  S.diff = null; setTimeout(() => { if (S.tab === 'hoja' && !errs.length) { const x = $('#diff'); if (x) x.innerHTML = '<p class="ok">✓ Catálogo actualizado ' + e(when(Date.now())) + '. <button class="lnkb" data-act="undoSync" data-arm="0">↩ Deshacer</button></p>'; const bi = $('#bkInfo'); if (bi) bkInfoHTML().then(h => bi.innerHTML = h) } }, 600);
}

// ======================= fotos: procesado y subida =======================
const isImg = f => /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp|gif|avif)$/i.test(f.name);
async function processImg(file) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw new Error('formato no soportado (usa JPG, PNG o WebP)');
  const enc = async (max, q) => {
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height)); const w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, w, h);
    let b = await new Promise(r => c.toBlob(r, 'image/webp', q)), ext = 'webp';
    if (!b || b.type !== 'image/webp') { b = await new Promise(r => c.toBlob(r, 'image/jpeg', q + .04)); ext = 'jpg' }
    return { b, w, h, ext };
  };
  const f = await enc(1600, .82), t = await enc(560, .76);
  const c = document.createElement('canvas'); c.width = c.height = 1; c.getContext('2d').drawImage(bmp, 0, 0, 1, 1); const d = c.getContext('2d').getImageData(0, 0, 1, 1).data;
  bmp.close?.();
  return { f, t, bg: '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('') };
}
async function cld(file, name) {
  if (window.__FAKE_CLD) return window.__FAKE_CLD(file, name);
  const fd = new FormData(); fd.append('file', file, ...(typeof file === 'string' ? [] : [name])); fd.append('upload_preset', A.C.cloudinary.uploadPreset);
  if (A.C.cloudinary.folder) fd.append('folder', A.C.cloudinary.folder);
  for (let i = 0; ; i++) {
    const r = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(A.C.cloudinary.cloudName)}/image/upload`, { method: 'POST', body: fd }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (r && r.ok && j.secure_url) return j.secure_url;
    if (i < 2 && (!r || r.status >= 500 || r.status === 429)) { await sleep(800 * (i + 1)); continue }
    throw new Error(j.error?.message || 'Cloudinary rechazó la foto');
  }
}
async function uploadOne(file) {
  if (!A.CLD_OK && !window.__FAKE_CLD) throw new Error('Falta configurar Cloudinary en config.js');
  const r = await processImg(file); const base = A.slug(file.name.replace(/\.[^.]+$/, '')) || 'foto';
  const [f, t] = await Promise.all([cld(r.f.b, `${base}.${r.f.ext}`), cld(r.t.b, `${base}-mini.${r.t.ext}`)]);
  return { im: { f, t, w: r.t.w, h: r.t.h, bg: r.bg }, bytes: r.f.b.size + r.t.b.size };
}
const driveDirect = u => { const id = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/)?.[1]; return id ? `https://drive.google.com/uc?export=download&id=${id}` : u.replace(/[?&]dl=0\b/, m => m[0] + 'dl=1') };
const variant = (url, w) => /res\.cloudinary\.com\/.+\/upload\//.test(url) ? url.replace('/upload/', `/upload/c_limit,w_${w},f_auto,q_auto/`) : url;
async function importRemote(u) { const url = await cld(driveDirect(u), 'remota'); return { f: variant(url, 1600), t: variant(url, 560), w: 560, h: 700, bg: '' } }

// fotos pendientes de guardar, agrupadas por marca (se guardan juntas cada pocos segundos)
const pend = {}; let flushT = null;
function queueImg(marca, code, im, replace, n = 1, field = 'imgs') { ((pend[marca] ??= {})[code + '\u0001' + field] ??= { code: String(code), field, replace, list: [] }).list.push({ n, im }); clearTimeout(flushT); flushT = setTimeout(flushImgs, 1200) }
async function flushImgs() {
  clearTimeout(flushT); const jobs = Object.entries(pend); for (const k of Object.keys(pend)) delete pend[k];
  for (const [m, codes] of jobs) for (const [ck, v] of Object.entries(codes)) if (!v.replace) { const t = ((inflight[m] ??= {})[ck] ??= { list: [] }); t.list.push(...v.list) }
  await Promise.all(jobs.map(([marca, codes]) => mutate(marca, prods => prods.map(p => {
    const as = Object.values(codes).filter(x => x.code === String(p.codigo)); if (!as.length) return p;
    const q = { ...p }; for (const a of as) { const neu = a.list.sort((x, y) => x.n - y.n).map(x => x.im); q[a.field] = a.replace ? neu : [...(q[a.field] || []), ...neu] }
    return q;
  })).catch(err => toast('No se guardaron fotos de ' + marca + ': ' + A.errMsg(err), true))));
  for (const [m, codes] of jobs) for (const [ck, v] of Object.entries(codes)) { const t = inflight[m]?.[ck]; if (t) { t.list = t.list.filter(x => !v.list.includes(x)); if (!t.list.length) delete inflight[m][ck] } }
}
async function pool(items, n, fn, onP) { let i = 0, done = 0; const errs = []; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const it = items[i++]; try { await fn(it) } catch (err) { errs.push([it, err]) } onP?.(++done, items.length) } })); return errs }

async function filesFromDrop(dt) {
  const entries = [...(dt.items || [])].map(it => it.webkitGetAsEntry?.()).filter(Boolean);
  if (!entries.length) return [...dt.files];
  const out = [];
  const walk = async (en) => {
    if (en.isFile) await new Promise(r => en.file(f => { try { Object.defineProperty(f, '_path', { value: en.fullPath }) } catch (x) { } out.push(f); r() }, () => r()));
    else if (en.isDirectory) { const rd = en.createReader(); let batch; do { batch = await new Promise(r => rd.readEntries(r, () => r([]))); for (const x of batch) await walk(x) } while (batch.length) }
  };
  for (const en of entries) await walk(en);
  return out;
}
// Vincula cada foto con su modelo (y color) por el nombre del archivo:
// 1) SKU o código de la columna «Imagen» de tu hoja (JF10026TS-Aza.jpg → 10026, color Azalea)
// 2) el código del modelo (10370.jpg, 10370_2.jpg, carpeta «10370»)
// 3) el número del código dentro del nombre (AS093-negro.jpg → 093)
let IDX = null, IDXk = '';
function linkIndex() {
  const k = A.ALL.length + '|' + Object.values(A.BR).map(b => b.updated || 0).join(',');
  if (IDX && IDXk === k) return IDX;
  const alias = new Map(), codes = new Map();
  for (const p of A.ALL) {
    for (const [f, c] of Object.entries(p.vinc || {})) if (!alias.has(f)) alias.set(f, [p, c]);
    const fc = flatK(p.codigo); if (fc) (codes.get(fc) || codes.set(fc, []).get(fc)).push(p);
  }
  IDXk = k; return IDX = { alias, codes };
}
function colorIn(p, txt) {
  const t = ' ' + A.norm(txt).replace(/[^a-z0-9]+/g, ' ') + ' ';
  const cs = (p.colores || []).map(c => c.n).sort((a, b) => b.length - a.length);
  return cs.find(c => t.includes(' ' + A.norm(c).replace(/[^a-z0-9]+/g, ' ') + ' ')) || cs.find(c => { const a = A.norm(c).replace(/[^a-z]/g, '').slice(0, 3); return a.length === 3 && new RegExp(`[^a-z]${a}[a-z]{0,2} `).test(t) }) || '';
}
function matchFile(file, defBrand, force) {
  const path = (file._path || file.webkitRelativePath || file.name).split('/').filter(Boolean);
  const segs = path.slice(0, -1);
  const fbrand = force || brands().find(b => segs.some(s => A.slug(s) === A.slug(b)));
  const base = file.name.replace(/\.[^.]+$/, '');
  const n = +(base.match(/[_\-\s(]+(\d{1,2})\)?$/)?.[1] || 1);
  const core = base.replace(/[_\-\s(]+\d{1,2}\)?$/, '');
  const { alias, codes } = linkIndex();
  const inB = l => fbrand ? l.filter(p => p.marca === fbrand) : l;
  const pick = l => { l = inB(l); if (l.length > 1) { const d = l.filter(p => p.marca === defBrand); if (d.length) l = d } return l };
  const res = (hits, color = '', how = '') => ({ brand: hits[0]?.marca || fbrand || defBrand, hits, color, how, n });
  // 0) conjunto: dos o más códigos de la misma marca en el nombre o la carpeta (10204-10251_1.jpg)
  for (const cand of [core, ...[...segs].reverse()]) { const toks = [...new Set(A.norm(cand).split(/[^a-z0-9]+/).filter(Boolean))]; const found = toks.map(t => pick(codes.get(t) || [])[0]).filter(Boolean); const br = found[0]?.marca; const same = found.filter(p => p.marca === br); if (same.length >= 2) return { ...res(same, '', 'conjunto'), set: true } }
  // 1) SKU / código de imagen exacto
  for (const cand of [core, base, ...[...segs].reverse()]) { const a = alias.get(flatK(cand)); if (a && (!fbrand || a[0].marca === fbrand)) return res([a[0]], a[1] || colorIn(a[0], base), 'sku') }
  // 2) código del modelo exacto (archivo o carpeta)
  for (const cand of [core, base, ...[...segs].reverse()]) { const l = pick(codes.get(flatK(cand)) || []); if (l.length) return res(l.slice(0, 1), colorIn(l[0], base), 'código') }
  // 2b) el nombre empieza con el código (LM-10_negro.jpg)
  { const fc = flatK(core); let best = null; for (const [k, l] of codes) if (k.length >= 3 && fc.startsWith(k) && (!best || k.length > best[0].length) && pick(l).length) best = [k, pick(l)]; if (best) return res(best[1].slice(0, 1), colorIn(best[1][0], base), 'código') }
  // 3) el código aparece como palabra o como número dentro del nombre
  const toks = A.norm(base).split(/[^a-z0-9]+/).filter(Boolean), nums = A.norm(base).match(/\d+/g) || [];
  for (const t of [...toks, ...nums]) { const l = pick(codes.get(t) || []); if (l.length === 1 || (l.length && fbrand)) return res(l.slice(0, 1), colorIn(l[0], base), 'código') }
  return res([]);
}
// Carpeta de Google Drive descargada (.zip): se abre aquí mismo
let ZIP_P = null;
const loadZip = () => ZIP_P ??= new Promise((ok, ko) => { if (window.JSZip) return ok(window.JSZip); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload = () => ok(window.JSZip); s.onerror = () => { ZIP_P = null; ko(new Error('No se pudo abrir el .zip')) }; document.head.append(s) });
async function expandZips(files) {
  const out = [];
  for (const f of files) {
    if (!/\.zip$/i.test(f.name)) { out.push(f); continue }
    try {
      const Z = await loadZip(), z = await Z.loadAsync(f);
      for (const en of Object.values(z.files)) {
        if (en.dir || !/\.(jpe?g|png|webp|gif|avif|heic|heif)$/i.test(en.name) || /(^|\/)(__MACOSX|\.)/.test(en.name)) continue;
        const nm = en.name.split('/').pop(), blob = await en.async('blob');
        const file = new File([blob], nm, { type: /png$/i.test(nm) ? 'image/png' : /webp$/i.test(nm) ? 'image/webp' : 'image/jpeg' });
        try { Object.defineProperty(file, '_path', { value: '/' + f.name.replace(/\.zip$/i, '') + '/' + en.name }) } catch (x) { }
        out.push(file);
      }
    } catch (err) { toast(`${f.name}: ${err.message}`, true) }
  }
  return out;
}
let bulkRun = 0;
// fotos de conjuntos: se guardan en el conjunto (se crea si no existe)
let setQ = {};
async function flushSets() {
  const q = setQ; setQ = {};
  for (const [b, items] of Object.entries(q)) {
    const list = [...(A.BR[A.slug(b)]?.conjuntos || [])];
    for (const it of items.sort((x, y) => x.n - y.n)) {
      const key = [...it.codes].sort().join('+');
      let c = list.find(x => [...(x.codigos || [])].map(String).sort().join('+') === key);
      if (!c) { c = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), codigos: it.codes, imgs: [] }; list.push(c) }
      c.imgs = [...(c.imgs || []), it.im];
    }
    try { await A.saveSets(b, list) } catch (err) { toast(A.errMsg(err), true) }
  }
}
async function bulk(files) {
  files = (await expandZips(files)).filter(isImg).sort((a, b) => (a._path || a.webkitRelativePath || a.name).localeCompare(b._path || b.webkitRelativePath || b.name, 'es', { numeric: true }));
  if (!files.length) return;
  if (S.tab !== 'fotos') { S.tab = 'fotos'; refresh() }
  const def = $('#fBrand').value, replace = $('#fReplace').checked, fld = $('#fTemp')?.checked ? 'imgsT' : 'imgs', run = ++bulkRun;
  IDX = null; const plan = files.map((f, i) => ({ f, i: run + '-' + i, ...matchFile(f, def) }));
  const ok = plan.filter(x => x.hits.length), no = plan.filter(x => !x.hits.length);
  const firstReplace = new Set();
  $('#fList').insertAdjacentHTML('afterbegin', plan.map(x => `<div class="qi" id="q${x.i}"><span class="qs">${x.hits.length ? '⏳' : '⚠️'}</span><span class="qn">${e(x.f._path?.slice(1) || x.f.webkitRelativePath || x.f.name)}</span><span class="qm">${x.hits.length ? e(x.brand) + ' · ' + (x.set ? '<b>Conjunto</b> ' + x.hits.map(h => e(h.codigo)).join(' + ') : x.hits.map(h => e(h.codigo) + ' ' + e(h.nombre)).join(', ')) + (x.color ? ` · <span class="cl">${e(x.color)}</span>` : '') : `<select data-assign="${x.i}" class="sel"><option value="">Asignar a…</option>${prodsOf(x.brand).map(p => `<option value="${e(p.codigo)}">${e(p.codigo)} · ${e(p.nombre)}</option>`).join('')}</select>`}</span></div>`).join(''));
  for (const x of no) { const s = root.querySelector(`[data-assign="${x.i}"]`); s?.addEventListener('change', () => { const p = prodsOf(x.brand).find(p => String(p.codigo) === s.value); if (!p) return; x.hits = [p]; s.replaceWith(document.createTextNode(x.brand + ' · ' + p.codigo)); go([x]) }) }
  let orig = 0, out = 0, done = 0, total = 0;
  const sum = () => $('#fSum').innerHTML = `<div class="row sb"><b>${done} de ${total} fotos subidas</b><span class="note">${mb(orig)} originales → ${mb(out)}</span></div><div class="prog"><i style="width:${total ? done / total * 100 : 0}%"></i></div>${no.length ? `<p class="warn">${no.length} fotos sin coincidencia: elige a qué modelo van en la lista.</p>` : ''}`;
  const go = async items => {
    total += items.length; sum();
    await pool(items, 4, async x => {
      const row = root.querySelector('#q' + x.i);
      try {
        row.querySelector('.qs').textContent = '⬆️';
        const { im, bytes } = await uploadOne(x.f); orig += x.f.size; out += bytes;
        if (x.set) { (setQ[x.brand] ??= []).push({ codes: x.hits.map(p => String(p.codigo)), im, n: x.n }) } else
        for (const p of x.hits) { const key = x.brand + '|' + p.codigo; const rep = replace && !firstReplace.has(key); firstReplace.add(key); queueImg(x.brand, String(p.codigo), x.color ? { ...im, c: x.color } : im, rep, x.n, fld) }
        row.querySelector('.qs').textContent = '✅';
      } catch (err) { row.querySelector('.qs').textContent = '❌'; row.querySelector('.qm').insertAdjacentHTML('beforeend', ` <span class="bad">${e(err.message)}</span>`) }
    }, () => { done++; sum() });
    await flushImgs(); await flushSets();
  };
  await go(ok);
}
async function addTo(code, files, brand = S.brand, field = 'imgs') {
  const b = brand; code = String(code); files = files.filter(isImg); if (!files.length) return;
  const redraw = () => { drawRows(); if (S.dr && S.dr.code === code && S.dr.brand === b) drawDrawer() };
  const bk = code + (field === 'imgsT' ? '|T' : ''); busy[bk] = (busy[bk] || 0) + files.length; redraw();
  let nn = 0; const errs = await pool(files, 2, async f => { const { im } = await uploadOne(f); queueImg(b, code, im, false, ++nn, field) }, () => { busy[bk]--; redraw() });
  await flushImgs(); delete busy[bk]; redraw();
  if (errs.length) toast(`${errs.length} foto(s) no se subieron: ${errs[0][1].message}`, true); else toast(`${plural(files.length, field === 'imgsT' ? 'foto de temporada agregada' : 'foto agregada', field === 'imgsT' ? 'fotos de temporada agregadas' : 'fotos agregadas')} a ${code}`);
}

// ======================= utilidades =======================
let XLSX_P = null;
const loadX = () => XLSX_P ??= new Promise((ok, ko) => { if (window.XLSX) return ok(window.XLSX); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => ok(window.XLSX); s.onerror = () => { XLSX_P = null; ko(new Error('No se pudo cargar el lector de Excel')) }; document.head.append(s) });
function dl(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
async function xlsxSave(name, aoa) {
  try {
    const X = await loadX(); const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = aoa[0].map((_, i) => ({ wch: [12, 10, 26, 14, 10, 50, 16, 34, 7, 30][i] || 14 }));
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Productos');
    dl(name, new Blob([X.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (err) { toast(err.message, true) }
}
const toAoa = l => [COLS, ...l.map(p => [p.marca, p.codigo, p.nombre, p.linea || '', A.catOf(p), A.tagsOf(p).join('; '), A.ALL.some(x => x !== p && x.marca === p.marca && x.conjunto && x.conjunto === p.conjunto) ? p.conjunto : '', (p.desc || []).join(' | '), p.tallas || '', (p.colores || []).map(c => c.n).join('; '), p.precio ?? '', p.precioMay ?? '', p.agotado ? 'sí' : [...(p.agotadoColores || []), ...(p.agotadoTallas || [])].join('; '), p.oculto ? 'sí' : '', p.orden ?? '', '', A.genOf(p), p.descontinuado ? 'sí' : [...(p.descColores || []), ...(p.descTallas || [])].join('; '), p.oferta ? (typeof p.oferta === 'string' ? p.oferta : 'sí') : ''])];
const TPL = [COLS, ['Jacky Form', '10370', 'Strapless de encaje', 'Sensual', 'Strapless', 'Encaje; Sin realce; Varillas', '10370', 'Copa sin realce con forro de algodón | Varillas laterales | Tirantes removibles', '32-34-36-38', 'Blanco; Negro; Vino Oscuro #5c1d2a; Arena', 59.9, 45, 'Negro; 38', '', 1, '', 'Mujer', ''], ['Jacky Form', '10040', 'Hilo Romántico', 'Sensual', 'Hilo', 'Encaje; Algodón', '10370', 'Silueta descaderada con encaje suave | 100% algodón y blonda', 'S-M-L', 'Blanco; Arena; Rojo', 19.9, '', '', '', 2, '', 'Mujer', 'Rojo'], ['Otra Marca', 'A-201', 'Bralette Luna', 'Bralette', '', '', '', 'Encaje elástico | Sin aro', 'S-M-L-XL', 'Negro; Lila', 49, '', 'sí', '', 1, 'https://drive.google.com/file/d/ID_DE_TU_FOTO/view', 'Mujer', '']];
let toastT, undoFn = null;
function toast(t, bad, undo) { const el = $('#toast'); $('#toastT').textContent = t; undoFn = undo || null; el.querySelector('[data-undo]').hidden = !undo; el.className = 'toast show' + (bad ? ' badbg' : ''); clearTimeout(toastT); toastT = setTimeout(hideToast, undo ? 7000 : 4200) }
function hideToast() { $('#toast').className = 'toast'; undoFn = null }
let delArm = '';

// ======================= eventos =======================
function bind() {
  root.addEventListener('click', async ev => {
    if (!ev.target.closest('.gsearch')) $('#gres').hidden = true;
    const t = ev.target.closest('button,a[data-go]'); if (!t || t.disabled) return; const D = t.dataset;
    if (t.closest('#drawer')) {
      if (D.dclose !== undefined) return closeDrawer();
      if (D.dnav) return navDrawer(+D.dnav);
      if (D.brandjump) { S.brand = D.brandjump; const sel = $('#pBrand'); if (sel) sel.value = D.brandjump; S.shownRows = 80; return drawRows() }
      if (S.dr && !S.dr.isNew) return drawerClick(t, D);
      return;
    }
    if (D.undo !== undefined) { const f = undoFn; undoFn = null; hideToast(); f && f(); return }
    if (t.closest('#v-conjuntos')) return cjTabClick(D);
    if (t.closest('#v-tienda')) return tiendaClick(t, D);
    if (t.closest('#v-descuentos')) return descClick(t, D);
    if (D.tab) go(D.tab);
    else if (D.go) go(D.go, D.fil !== undefined ? { fil: D.fil, cat: '', q: '' } : {});
    else if (D.filSet !== undefined) { S.fil = D.filSet; S.sel = new Set(); S.shownRows = 80; drawRows() }
    else if (D.open) openDrawer(S.brand, D.open);
    else if (D.gopen) { const [b, c] = JSON.parse(D.gopen); $('#gres').hidden = true; $('#gq').value = ''; S.brand = b; if (S.tab === 'productos') { S.q = ''; S.fil = ''; S.cat = ''; refresh() } openDrawer(b, c) }
    else if (D.bulkGo !== undefined) bulkGo();
    else if (D.bulkCancel !== undefined) { S.sel = new Set(); S.bulkKind = ''; drawRows() }
    else if (t.id === 'pClose') close();
    else if (t.id === 'pLogout') { A.logout(); close() }
    else if (D.act === 'new') newModel();
    else if (D.act === 'saveLinks') {
      const urls = $('#sheetUrls').value.split(/\s+/).map(s => s.trim()).filter(Boolean);
      const badU = urls.filter(u => !sheetUrls(u).length); if (badU.length) { toast('Este enlace no es de Google Sheets: ' + badU[0], true); return }
      try { await A.setAjustes({ sheets: urls }); S.aj.sheets = urls; toast('Hoja vinculada'); vHoja(); if (urls.length) runSync() } catch (err) { toast(A.errMsg(err), true) }
    }
    else if (D.act === 'sync') runSync();
    else if (D.driveHelp !== undefined) { S.driveHelp = !S.driveHelp; drawDrive() }
    else if (D.driveKey !== undefined) { const k = $('#dKey').value.trim(); if (!/^AIza[\w-]{20,}$/.test(k)) return toast('La clave debe empezar con «AIza»', true); try { await A.setAjustes({ driveKey: k }); S.aj.driveKey = k; toast('Clave guardada'); drawDrive() } catch (err) { toast(A.errMsg(err), true) } }
    else if (D.driveKeyReset !== undefined) { try { await A.setAjustes({ driveKey: '' }); S.aj.driveKey = ''; drawDrive() } catch (err) { toast(A.errMsg(err), true) } }
    else if (D.driveSave !== undefined) {
      const cf = {}; for (const i of root.querySelectorAll('[data-dfold]')) { const v = i.value.trim(); if (!v) continue; if (!folderId(v)) return toast(`El enlace de ${i.dataset.dfold} no es una carpeta de Drive`, true); cf[i.dataset.dfold] = v }
      try { await A.setAjustes({ carpetas: cf }); S.aj.carpetas = cf; S.driveOpen = false; toast(`${plural(Object.keys(cf).length, 'carpeta vinculada', 'carpetas vinculadas')}`); drawDrive() } catch (err) { toast(A.errMsg(err), true) }
    }
    else if (D.driveScan) driveScan(D.driveScan);
    else if (D.driveAll !== undefined) { for (const b of brands().filter(b => (S.aj.carpetas || {})[b])) await driveScan(b) }
    else if (D.driveImp) driveImport(D.driveImp);
    else if (D.act === 'hideDsc') { const by = {}; A.ALL.filter(p => p.descontinuado && !p.oculto).forEach(p => (by[p.marca] ??= []).push(String(p.codigo))); const before = Object.entries(by).map(([b, cs]) => [b, prodsOf(b).filter(p => cs.includes(String(p.codigo))).map(p => JSON.parse(JSON.stringify(p)))]); const n = Object.values(by).flat().length; Promise.all(Object.entries(by).map(([b, cs]) => mutate(b, ps => ps.map(p => cs.includes(String(p.codigo)) ? { ...p, oculto: true } : p)))).then(() => { refresh(); toast(`${plural(n, 'modelo ocultado', 'modelos ocultados')}`, false, () => Promise.all(before.map(([b, l]) => restore(b, l))).then(refresh)) }).catch(err => toast(A.errMsg(err), true)) }
    else if (D.act === 'apply') applyDiff();
    else if (D.act === 'teamSave') { const m = $('#tMsg'); try { const tope = +$('#tTope').value || 6, list = $('#tMails').value.split(/[\s,;]+/); S.equipo = await A.setEquipo(list); if (tope !== A.stockQ.tope) { await A.setTope(tope); if (!window.__FAKE_BSALE && !SK.busy) setTimeout(stockFull, 300) } S.teamOpen = true; m.innerHTML = `<span class="ok">✓ Guardado · ${plural(S.equipo.length, 'correo', 'correos')}${tope !== A.stockQ.tope ? '' : ''}</span>`; toast('Equipo guardado' + (S.equipo.length ? `: ${S.equipo.length} con acceso al stock` : '')) } catch (err) { m.innerHTML = `<span class="bad">${e(A.errMsg(err))}</span>` } }
    else if (D.act === 'skBsale') { S.skBrand = $('#skBrand')?.value || ''; skFromBsale() }
    else if (D.act === 'skApply') skApply();
    else if (D.act === 'skEdit') { S.skEdit = !S.skEdit; drawDrawer() }
    else if (D.act === 'undoSync') { if (t.dataset.arm !== '1') { t.dataset.arm = '1'; const old = t.textContent; t.textContent = '¿Seguro? Toca otra vez para deshacer'; t.classList.add('armed'); setTimeout(() => { if (t.isConnected) { t.dataset.arm = '0'; t.textContent = old; t.classList.remove('armed') } }, 5000); return } undoSync() }
    else if (D.act === 'freshRead') freshRead();
    else if (D.act === 'stockFull') stockFull();
    else if (D.act === 'freshGo') freshGo();
    else if (D.act === 'freshCancel') { S.diff = null; $('#diff').innerHTML = '' }
    else if (D.act === 'tpl') xlsxSave('plantilla-catalogo.xlsx', TPL);
    else if (D.act === 'exp') xlsxSave('productos-catalogo.xlsx', toAoa(A.ALL));
    else if (D.act === 'seed') { t.disabled = true; try { await mutate('Jacky Form', () => A.SEED.filter(p => p.marca === 'Jacky Form').map(({ marca, ...p }) => p)); toast('Jacky Form cargada') } catch (err) { t.disabled = false; toast(A.errMsg(err), true) } }
    else if (D.expb) xlsxSave(`productos-${A.slug(D.expb)}.xlsx`, toAoa(A.ALL.filter(p => p.marca === D.expb)));
    else if (D.delb) {
      if (delArm !== D.delb) { delArm = D.delb; t.classList.add('go'); t.textContent = `¿Seguro? Se quitan ${A.ALL.filter(p => p.marca === D.delb).length} modelos`; return }
      delArm = ''; try { await A.deleteBrand(D.delb); toast('Marca quitada') } catch (err) { toast(A.errMsg(err), true) }
    }
    else if (D.tempAuto !== undefined && S.dr) { await patch(S.dr.brand, S.dr.code, x => { const { temp, ...r } = x; return r }); drawDrawer() }
    else if (D.bguiaDel) { const b = D.bguiaDel, cur = A.BR[A.slug(b)]; if (cur) { try { await A.saveBrand(b, cur.productos || [], { orden: cur.orden, guia: '' }); toast('Guía quitada'); refresh() } catch (err) { toast(A.errMsg(err), true) } } }
    else if (D.up || D.down || D.act === 'ordAZ') {
      S.pordOpen = true;
      let bs = pubOrder();
      if (D.act === 'ordAZ') bs = brands(); else { const i = bs.indexOf(D.up || D.down), j = D.up ? i - 1 : i + 1; [bs[i], bs[j]] = [bs[j], bs[i]] }
      setSave('saving');
      try { for (const [n, b] of bs.entries()) { const cur = A.BR[A.slug(b)]; if (cur && cur.orden !== n + 1) await A.saveBrand(b, cur.productos || [], { orden: n + 1, ...(cur.desc ? { desc: cur.desc } : {}) }) } setSave('ok'); if (D.act === 'ordAZ') toast('El catálogo ahora muestra las marcas de la A a la Z') } catch (err) { setSave('err'); toast(A.errMsg(err), true) }
    }
  });
  root.addEventListener('submit', ev => { if (ev.target.id === 'nmForm') { ev.preventDefault(); createModel() } });
  root.addEventListener('input', ev => { if (ev.target.id === 'fConfirm') { const b = root.querySelector('[data-act=freshGo]'); if (b) b.disabled = ev.target.value.trim().toUpperCase() !== 'BORRAR' } });
  root.addEventListener('input', ev => { const f = ev.target.dataset?.f; if (f && ev.target.closest('#drawer')) queueField(f, ev.target.value) });
  root.addEventListener('focusout', ev => { if (ev.target.dataset?.f) flushFields() });
  root.addEventListener('change', ev => { if (ev.target.dataset?.cjtimg) cjTabUpload(ev.target); if (ev.target.dataset?.tlogo !== undefined) tiendaLogo(ev.target); if (ev.target.dataset?.tport && TD) { TD[ev.target.dataset.tport] = ev.target.checked ? 'si' : 'no'; const x = $('#tPortTx'); if (x) x.hidden = TD.portNombre !== 'si'; tPrev() } });
  root.addEventListener('input', ev => { const k = ev.target.dataset?.tk; if (k && TD) { TD[k] = ev.target.value; tPrev() } });
  root.addEventListener('input', ev => { if (ev.target.id === 'dsCj') dsEx() });
  root.addEventListener('change', ev => { if (ev.target.closest?.('#v-descuentos') && ev.target.matches('[data-dspct],[data-dsfin]')) descChange(ev.target) });
  root.addEventListener('change', async ev => { const t = ev.target; if (!t.dataset?.bguia || !t.files?.[0]) return; const b = t.dataset.bguia, cur = A.BR[A.slug(b)]; if (!cur) return; setSave('saving');
    try { const { im } = await uploadOne(t.files[0]); await A.saveBrand(b, cur.productos || [], { orden: cur.orden, guia: im.f }); setSave('ok'); toast('Guía de tallas guardada'); refresh() } catch (err) { setSave('err'); toast(A.errMsg ? A.errMsg(err) : err.message, true) } });
  // Color de cada foto (editor del modelo): al elegir ese color en el catálogo, se muestra esta foto
  root.addEventListener('change', async ev => {
    const t = ev.target; if (t.dataset?.pcol === undefined || !S.dr) return;
    const i = +t.dataset.pcol, v = t.value, b = S.dr.brand, c = S.dr.code;
    if (Object.keys(ORD).length) flushAllOrd();
    setSave('saving');
    try { await patch(b, c, x => { const im = [...(x.imgs || [])]; if (!im[i]) return x; im[i] = { ...im[i] }; if (v) im[i].c = v; else delete im[i].c; return { ...x, imgs: im } }); setSave('ok'); toast(v ? `Foto ${i + 1} vinculada a «${v}»` : `La foto ${i + 1} ya no tiene color`); drawDrawer() }
    catch (err) { setSave('err'); toast(A.errMsg(err), true) }
  });
  // Vincular SKU: archivo, marca elegida y edición manual en el editor
  root.addEventListener('change', async ev => {
    const t = ev.target;
    if (t.id === 'skBrand') { S.skBrand = t.value; if (S.sk) { S.sk = null; skShow() } return }
    if (t.id === 'skFile' && t.files?.[0]) { S.skBrand = $('#skBrand')?.value || ''; try { await skFromFile(t.files[0]) } catch (err) { $('#skRes').innerHTML = `<p class="bad">${e(A.errMsg(err))}</p>` } t.value = ''; return }
    if (t.id === 'skRepl' && S.sk) { S.sk.replace = t.checked; return }
    if (S.skp && (t.dataset?.skri !== undefined || t.dataset?.skrc !== undefined || t.dataset?.skrt !== undefined)) { const i = +(t.dataset.skri ?? t.dataset.skrc ?? t.dataset.skrt), r = S.skp.rows[i]; if (!r) return; if (t.dataset.skri !== undefined) r.on = t.checked; else if (t.dataset.skrc !== undefined) r.color = t.value; else r.talla = t.value; return drawDrawer() }
    if (t.id === 'skOneRepl' && S.skp) { S.skp.replace = t.checked; return }
    if (t.id === 'skOne' && t.files?.[0] && S.dr) { const f = t.files[0]; try { let aoa; if (/\.(csv|tsv|txt)$/i.test(f.name)) aoa = parseText(await f.text()); else { const X = await loadX(); const wb = X.read(await f.arrayBuffer()); aoa = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }) } const p = getP(S.dr.brand, S.dr.code); const lines = aoa.map(r => r.map(x => String(x ?? '').trim()).filter(Boolean)).filter(r => r.length && (!p || r.some(c => nk(c).includes(nk(p.codigo))) || r.length <= 3)); skOneRead(lines); drawDrawer() } catch (err) { toast(A.errMsg(err), true) } t.value = ''; return }
    if (t.dataset?.skc !== undefined && S.dr) {
      const c0 = t.dataset.skc, t0 = t.dataset.skt, v = t.value.trim(), b = S.dr.brand, code = S.dr.code;
      setSave('saving');
      try { await patch(b, code, x => { const m = { ...(x.skus || {}) }; for (const [k, val] of Object.entries(m)) if (A.norm(val[0]) === A.norm(c0) && String(val[1]).toUpperCase() === String(t0).toUpperCase()) delete m[k]; if (v) { delete m[v]; m[v] = [c0, t0] } return { ...x, skus: m } }); setSave('ok'); toast(v ? `SKU ${v} guardado para ${c0} · ${t0 || 'única'}` : `Se quitó el SKU de ${c0} · ${t0 || 'única'}`) }
      catch (err) { setSave('err'); toast(A.errMsg(err), true) }
    }
  });
  // Modo de sincronización y marcas incluidas
  root.addEventListener('change', ev => {
    const t = ev.target, d = S.diff; if (!d || !(t.name === 'smode' || t.dataset?.bon !== undefined)) return;
    if (t.name === 'smode') d.mode = t.value; else { const b = d.brands.find(x => x.marca === t.dataset.bon); if (b) b.off = !t.checked }
    d.fotosOn = !!$('#dFotos')?.checked; const x = $('#diff'); if (x) x.innerHTML = diffHTML(d);
  });
  root.addEventListener('change', async ev => { const t = ev.target; if (t.dataset?.websolo === undefined) return; setSave('saving'); try { await A.setWeb({ soloStock: t.checked }); setSave('ok'); refresh(); toast(t.checked ? 'Ahora solo se ven los modelos con stock' : 'Ahora se ven todos los modelos, también los agotados') } catch (err) { setSave('err'); toast(A.errMsg(err), true); t.checked = !t.checked } });
  root.addEventListener('change', async ev => { const t = ev.target; if (t.dataset?.webcart === undefined) return; setSave('saving'); try { await A.setWeb({ carrito: t.checked }); setSave('ok'); refresh(); toast(t.checked ? 'Carrito encendido' : 'Carrito apagado: ya no se ve en el catálogo') } catch (err) { setSave('err'); toast(A.errMsg(err), true); t.checked = !t.checked } });
  root.addEventListener('change', async ev => { const t = ev.target, k = t.dataset?.web; if (!k) return;
    const cur = A.tcfg(), v = t.type === 'checkbox' ? t.checked : t.value.trim() || A.TDEF[k];
    setSave('saving'); try { await A.setWeb({ temporada: { ...cur, [k]: v } }); setSave('ok'); refresh(); if (k === 'activa') toast(v ? `${cur.nombre} activado: ya se ve la pestaña en el catálogo` : `${cur.nombre} apagado`) } catch (err) { setSave('err'); toast(/permission/i.test(String(err?.code || err?.message)) ? 'Sin permiso: actualiza las reglas de Firestore (archivo firestore.rules) y vuelve a intentarlo' : A.errMsg(err), true); t.checked = !!cur[k] } });
  root.addEventListener('change', async ev => { const t = ev.target; if (!t.dataset?.bdesc) return; const b = t.dataset.bdesc, cur = A.BR[A.slug(b)]; if (!cur) return; setSave('saving'); try { await A.saveBrand(b, cur.productos || [], { orden: cur.orden, desc: t.value.trim() }); setSave('ok'); toast('Texto guardado') } catch (err) { setSave('err'); toast(A.errMsg(err), true) } });
  root.addEventListener('keydown', ev => {
    const t = ev.target;
    if (ev.key === 'Enter' && (t.dataset?.catother !== undefined || t.dataset?.tagnew !== undefined)) { ev.preventDefault(); const v = cap(t.value); if (!v || !S.dr) return; t.value = ''; const isCat = t.dataset.catother !== undefined; patch(S.dr.brand, S.dr.code, x => isCat ? (x => (!x.categoria ? { ...x, categoria: v } : v === x.categoria ? x : { ...x, cats2: [...new Set([...(x.cats2 || []), v])] }))(x) : { ...x, etiquetas: [...new Set([...A.tagsOf(x), v])] }).then(drawDrawer) }
    if (ev.key === 'Enter' && t.id === 'ncName') { ev.preventDefault(); root.querySelector('[data-addcol]')?.click() }
    if (ev.key === 'Enter' && t.id === 'bVal') { ev.preventDefault(); bulkGo() }
    if (ev.key === 'Enter' && t.id === 'recodeIn') { ev.preventDefault(); root.querySelector('[data-recode]')?.click() }
    if (ev.key === 'Enter' && (t.id === 'dupC' || t.id === 'dupN')) { ev.preventDefault(); root.querySelector('[data-dupgo]')?.click() }
  });
  root.addEventListener('change', async ev => {
    const t = ev.target;
    if (t.id === 'sheetFile' && t.files[0]) { runSync(t.files[0]); t.value = '' }
    if (t.dataset.dassign && t.value) { const [b, k] = t.dataset.dassign.split('|'); const it = DR[b]?.scan?.items[+k]; const p = prodsOf(b).find(p => String(p.codigo) === t.value); if (it && p) { it.hits = [p]; it.color = colorIn(p, it.name); const r = [...root.querySelectorAll('[data-dres]')].find(x => x.dataset.dres === b); if (r) r.outerHTML = driveResHTML(b, DR[b]) } }
    if (t.id === 'dPrune' && S.diff) S.diff.prune = t.checked;
    if (t.classList.contains('bsel')) S.brand = t.value;
    if (t.dataset.sw && S.dr) { const k = t.dataset.sw; patch(S.dr.brand, S.dr.code, x => k === 'agotado' ? { ...x, agotado: !t.checked } : k === 'desc' ? { ...x, descontinuado: t.checked } : k === 'oferta' ? { ...x, oferta: t.checked ? (x.oferta || true) : false } : k === 'temp' ? { ...x, temp: t.checked } : { ...x, oculto: !t.checked }).then(drawDrawer) }
    if (t.dataset.dadd !== undefined && t.files.length && S.dr) { addTo(S.dr.code, [...t.files], S.dr.brand); t.value = '' }
    if (t.dataset.cjimg && t.files.length && S.dr) { const b = S.dr.brand, files = [...t.files]; let id = t.dataset.cjimg; t.value = ''; setSave('saving'); try { const ims = []; for (const f of files) ims.push((await uploadOne(f)).im); let base = [...(A.BR[A.slug(b)]?.conjuntos || [])]; if (id.startsWith('new:')) { const codigos = id.slice(4).split(','); id = Date.now().toString(36); base.push({ id, codigos, imgs: [] }) } const list = base.map(x => x.id === id ? { ...x, imgs: [...(x.imgs || []), ...ims] } : x); await A.saveSets(b, list); setSave('ok'); toast(plural(ims.length, 'foto agregada al conjunto', 'fotos agregadas al conjunto')); drawDrawer() } catch (err) { setSave('err'); toast(A.errMsg(err), true) } }
    if (t.dataset.tadd !== undefined && t.files.length && S.dr) { addTo(S.dr.code, [...t.files], S.dr.brand, 'imgsT'); t.value = '' }
    if (t.dataset.catother !== undefined && t.value.trim() && S.dr) { const v = cap(t.value); t.value = ''; patch(S.dr.brand, S.dr.code, x => (!x.categoria ? { ...x, categoria: v } : v === x.categoria ? x : { ...x, cats2: [...new Set([...(x.cats2 || []), v])] })).then(drawDrawer) }
  });
  // búsqueda global de modelos
  $('#gq').addEventListener('input', ev => {
    const q = A.norm(ev.target.value.trim()), box = $('#gres');
    if (q.length < 2) { box.hidden = true; return }
    const r = A.ALL.filter(p => A.norm(p.codigo + ' ' + p.nombre + ' ' + p.marca).includes(q)).slice(0, 8);
    box.innerHTML = r.map(p => `<button data-gopen='${e(JSON.stringify([p.marca, String(p.codigo)]))}'>${p.imgs[0] ? `<img src="${e(A.imgUrl(p.imgs[0].t))}" alt="">` : '<span class="ph0"></span>'}<span><b>${e(p.nombre)}</b><small>${e(p.codigo)} · ${e(p.marca)}</small></span></button>`).join('') || '<p class="note" style="padding:10px">Sin resultados</p>';
    box.hidden = false;
  });
  document.addEventListener('paste', ev => {
    if (root.hidden) return; const fs = [...(ev.clipboardData?.files || [])].filter(isImg); if (!fs.length) return;
    ev.preventDefault();
    if (S.dr && !S.dr.isNew) addTo(S.dr.code, fs, S.dr.brand); else bulk(fs);
  });
  addEventListener('keydown', ev => {
    if (root.hidden || document.querySelector('dialog[open]')) return;
    if (ev.key === 'Escape') { if (!$('#gres').hidden) $('#gres').hidden = true; else if (S.dr) closeDrawer(); else close() }
  });
  addEventListener('beforeunload', () => flushFields());
}

// ======================= estructura y estilos =======================
const NAV = ['inicio', 'productos', 'conjuntos', 'fotos', 'hoja', 'marcas', 'descuentos', 'tienda'];
const SHELL = `
<nav class="pnav" aria-label="Secciones del panel">
  <div class="brandp"><b>Panel</b><span id="pBrandN">Catálogo 2026</span></div>
  ${NAV.map(k => `<button data-tab="${k}">${svg(ICO[k])}<span>${TITLES[k][0].replace('Subir fotos', 'Fotos')}</span><span class="sl">${{ hoja: 'Hoja', conjuntos: 'Sets', descuentos: 'Desc.', tienda: 'Tienda' }[k] || TITLES[k][0].replace('Subir fotos', 'Fotos')}</span>${k === 'fotos' ? '<em class="nb" id="nbFotos" hidden></em>' : ''}</button>`).join('')}
  <div class="sfoot"><span class="note who" id="who"></span><button class="btn ghost" id="pLogout">Salir</button></div>
</nav>
<div class="main">
  <header class="top">
    <div class="tt"><h2 id="ttl"></h2><p id="sub"></p></div>
    <div class="gsearch"><label class="srch">${svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')}<input id="gq" type="search" placeholder="Buscar un modelo…" aria-label="Buscar en todas las marcas" autocomplete="off"></label><div class="gres" id="gres" hidden></div></div>
    <span class="savest ok" id="saveSt" role="status">✓ Guardado</span>
    <button class="btn" id="pClose">Ver catálogo</button>
  </header>
  <div class="inner">
    <section class="pv" id="v-inicio"></section><section class="pv" id="v-productos" hidden></section><section class="pv" id="v-conjuntos" hidden></section><section class="pv" id="v-fotos" hidden></section>
    <section class="pv" id="v-hoja" hidden></section><section class="pv" id="v-marcas" hidden></section><section class="pv" id="v-descuentos" hidden></section><section class="pv" id="v-tienda" hidden></section>
  </div>
</div>
<aside class="drawer" id="drawer" hidden aria-label="Editar modelo"></aside>
<div class="bulk" id="bulk" hidden></div>
<datalist id="dlCats"></datalist><datalist id="dlTags"></datalist>
<div class="toast" id="toast" role="status"><span id="toastT"></span><button class="lnkb" data-undo hidden>Deshacer</button></div>`;

const CSS = `#panel{position:fixed;inset:0;z-index:50;background:var(--bg);display:flex}
#panel[hidden]{display:none}
#panel .pt{font:600 26px "Cormorant Garamond",serif;color:#f1cf8c;margin-right:6px}
#panel .main{flex:1;min-width:0;min-height:0;overflow:auto;display:flex;flex-direction:column}#panel .inner{width:100%;max-width:1120px;margin:0 auto;padding:22px 24px 120px}
#panel h2{font-size:38px;margin-bottom:14px}#panel h3{font:600 18px Jost,sans-serif;margin:0}
#panel .card{content-visibility:visible;contain-intrinsic-size:none;transform:none!important;box-shadow:none;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 20px;margin:14px 0;display:flex;flex-direction:column;gap:12px}
#panel details.card{display:block}#panel details summary{cursor:pointer;min-height:30px}
#panel .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}#panel .row.sb{justify-content:space-between}#panel .row.center{justify-content:center}
#panel .note{color:var(--mute);font-size:14px;margin:0}#panel .lbl{font-size:13px;color:var(--mute);font-weight:500;margin:0}
#panel .ok{color:var(--ok)}#panel .bad{color:var(--bad);margin:0}#panel .warn{color:var(--gold);margin:0}#panel .mute{color:var(--mute)}
#panel textarea,#panel .inp,#panel .sel{border:1px solid var(--line);border-radius:12px;background:var(--bg);padding:10px 12px;font-size:16px;color:var(--ink)}
#panel textarea{width:100%;font:14px/1.4 ui-monospace,monospace}#panel .sel,#panel .inp{min-height:44px}#panel .inp{flex:1;min-width:180px}
#panel .okbox{background:color-mix(in srgb,var(--ok,#2e7d4f) 12%,var(--card));border:1px solid color-mix(in srgb,var(--ok,#2e7d4f) 35%,transparent);border-radius:12px;padding:12px 14px;font-size:14px;margin:10px 0}
#panel .ochip.dchip.on{background:#8a6d3b;color:#fff;border-color:#8a6d3b}
#panel .tpick .tpk{position:relative;border:2px solid transparent;border-radius:12px;padding:0;overflow:hidden;background:none;cursor:pointer;width:96px;height:120px}#panel .tpick .tpk img{width:100%;height:100%;object-fit:cover;display:block}#panel .tpick .tpk .tck{position:absolute;right:6px;top:6px;width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,.9);border:1.5px solid #bbb;display:grid;place-items:center;font-style:normal;font-size:13px;color:transparent}#panel .tpick .tpk[aria-pressed=true]{border-color:var(--wine)}#panel .tpick .tpk[aria-pressed=true] .tck{background:var(--wine);border-color:var(--wine);color:#fff}#panel .tpick .tpk:disabled{opacity:.5;cursor:default}#panel .tpick .tpk em{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.6);color:#fff;font-size:11px;font-style:normal;padding:3px}#panel .tpick .tpk small{position:absolute;left:4px;bottom:4px;background:rgba(255,255,255,.9);border-radius:999px;font-size:10.5px;padding:1px 7px}#panel .tpacts{gap:12px;margin-top:10px;flex-wrap:wrap;align-items:center}
#panel #v-descuentos .card{margin-bottom:16px}#panel .dsc-cj{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:10px}#panel .dsc-in{display:inline-flex;align-items:center;gap:6px}#panel .dsc-in input.inp{width:92px!important;min-width:0;flex:none;text-align:right}#panel .dsc-in.big input.inp{width:110px!important;font-size:20px;font-weight:600}#panel .dsc-add{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0}#panel .dsc-add #dsCode{flex:1 1 220px;max-width:320px}#panel .dsc-bulk{display:inline-flex;gap:8px;align-items:center;margin-left:auto}#panel .dsc-wrap{overflow-x:auto}#panel .dsc-t{width:100%;border-collapse:collapse;font-size:14px}#panel .dsc-t th{text-align:left;font-weight:600;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--mute);padding:8px 10px;border-bottom:1px solid var(--line)}#panel .dsc-t td{padding:10px;border-bottom:1px solid var(--line);vertical-align:middle}#panel .dsc-t td small{display:block;color:var(--mute);font-size:12px}#panel .dsc-r b{color:#b42318}#panel .dsc-r em{font-style:normal;margin-left:6px;background:#b42318;color:#fff;border-radius:999px;padding:2px 7px;font-size:11.5px;font-weight:700}#panel .dsc-n{white-space:nowrap}@media(max-width:700px){#panel .dsc-t thead{display:none}#panel .dsc-t tr{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;padding:10px 0;border-bottom:1px solid var(--line)}#panel .dsc-t td{border:0;padding:2px 0}#panel .dsc-t td:first-child{grid-column:1/-1}#panel .dsc-bulk{margin-left:0}}#panel .bsize{margin:6px 0 2px;font-size:12.5px;color:var(--mute)}#panel .bsize i{display:block;height:6px;border-radius:3px;background:#3a9a64;margin-top:4px;max-width:100%}#panel .bsize.bs-mid i{background:#d39b1d}#panel .bsize.bs-bad i{background:#c8402f}#panel .bsize.bs-bad span{color:#a4261b}#panel .tgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;margin-top:14px}#panel .tgrid .card{display:flex;flex-direction:column;gap:12px}#panel .tgrid h3{margin:0;font-size:17px}#panel .tlogo{display:flex;align-items:center;gap:14px;flex-wrap:wrap}#panel .tlogo img{height:64px;max-width:200px;object-fit:contain;border:1px solid var(--line);border-radius:10px;padding:6px;background:#fff}#panel .tlogo .ph0{display:grid;place-items:center;width:120px;height:64px;border:1.5px dashed var(--line);border-radius:10px;color:var(--mute);font-size:13px}#panel .seg{display:flex;flex-wrap:wrap;gap:6px}#panel .seg button{min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:#fff;font:inherit;cursor:pointer}#panel .seg button[aria-pressed=true]{background:var(--ink);color:#fff;border-color:var(--ink)}#panel .tcols{display:flex;gap:10px;flex-wrap:wrap}#panel .tsw{width:44px;height:44px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px var(--line);cursor:pointer;padding:0;position:relative;overflow:hidden}#panel .tsw[aria-pressed=true]{box-shadow:0 0 0 2px var(--ink)}#panel .cchip.cmain{font-weight:600}#panel .tswpick{background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red)}#panel .tswpick input{opacity:0;position:absolute;inset:0;width:100%;height:100%;cursor:pointer}#panel .tprev{display:flex;flex-direction:column;gap:12px}#panel .tph{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#fff}#panel .tph img{height:40px;max-width:160px;object-fit:contain}#panel .tph b{font:600 18px Jost,sans-serif;letter-spacing:.14em;text-transform:uppercase;display:block}#panel .tph small{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}#panel .thero{padding:18px;border-radius:12px;background:#faf6f3}#panel .thero small{font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:600}#panel .thero h4{margin:6px 0;font:600 30px 'Playfair Display',serif}#panel .thero p{margin:0 0 12px;color:var(--mute);font-size:14px;max-width:560px}#panel .tbtn{display:inline-block;color:#fff;border-radius:999px;padding:8px 18px;font-size:14px}#panel .tbar{position:sticky;bottom:0;display:flex;gap:10px;align-items:center;justify-content:flex-end;flex-wrap:wrap;padding:12px 0;margin-top:14px;background:linear-gradient(transparent,var(--bg) 30%)}#panel .tbar .note{margin-right:auto}#panel .dupbox{border:1px solid var(--line);border-radius:14px;padding:14px;margin-top:12px;display:flex;flex-direction:column;gap:10px;background:var(--card)}#panel .codrow .row.nowrap{flex-wrap:nowrap;gap:8px}#panel .codrow .row.nowrap .inp{min-width:0}#panel .ecart{margin:14px 0}#panel .ecart .row{flex-wrap:nowrap;gap:14px}@media(max-width:600px){#panel .ecart .row{flex-wrap:wrap}}#panel .ecart .switch{flex:none}#panel .cjgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:14px;margin-top:12px}#panel .cjc{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:12px}#panel .cjhead{display:flex;gap:12px}#panel .cjcov{width:84px;height:106px;border-radius:12px;object-fit:cover;flex:none;background:var(--soft,#f3eeec)}#panel .cjinfo{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}#panel .cjcodes{font:600 17px Jost,sans-serif}#panel .cjname{min-height:38px;font-size:14px;padding:6px 10px;min-width:0;flex:none;width:100%}#panel .cjinfo .note{font-size:12.5px}#panel .cjitems{display:flex;gap:6px;flex-wrap:wrap}#panel .cjit{display:flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:3px 10px 3px 3px;font-size:13px;cursor:pointer;min-height:34px}#panel .cjit:hover{border-color:var(--ink)}#panel .cjit img,#panel .cjit i{width:28px;height:28px;border-radius:50%;object-fit:cover;background:var(--soft,#f3eeec)}#panel .cjph.big figure,#panel .cjph.big .addph{width:92px;height:116px}#panel .cjph .addph{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border:1.5px dashed var(--line);border-radius:10px;font-size:12px;color:var(--mute);cursor:pointer;text-align:center;padding:4px}#panel .cjph .addph:hover{border-color:var(--ink);color:var(--ink)}#panel .cjph figure.cjup{display:grid;place-items:center}#panel .cjc .cja{border-top:1px dashed var(--line);padding-top:8px}#panel .cjnew .row .inp{min-width:160px}#panel .cjoffrow{border-top:1px solid var(--line);padding:10px 0}@media(max-width:760px){#panel .cjgrid{grid-template-columns:1fr}}
#panel .cjph{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;margin:2px 0}#panel .cjph figure{position:relative;width:78px;height:98px;margin:0;border-radius:10px;overflow:hidden;background:var(--soft,#f3eeec)}#panel .cjph img{width:100%;height:100%;object-fit:cover;display:block}#panel .cjph .main{position:absolute;left:4px;top:4px;background:var(--wine);color:#fff;font-size:9.5px;font-weight:600;padding:1px 6px;border-radius:999px}#panel .cjph .fbar{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;padding:3px;background:linear-gradient(transparent,rgba(0,0,0,.45))}#panel .cjph .fbar button{width:24px;height:24px;border-radius:50%;border:0;background:rgba(255,255,255,.92);font-size:13px;line-height:1;cursor:pointer;padding:0}#panel .cjph .fbar button:disabled{opacity:.35}#panel .cjph .fbar .del{color:#b3261e;font-weight:700}@media(pointer:coarse){#panel .cjph figure{width:92px;height:116px}#panel .cjph .fbar button{width:30px;height:30px}}
#panel .skbtns{gap:8px;flex-wrap:wrap}#panel .btn.sm.on{background:var(--ink);color:#fff}#panel .skpaste{border:1px dashed var(--line);border-radius:12px;padding:12px;margin:6px 0 12px;display:flex;flex-direction:column;gap:8px}#panel .skpaste textarea{font:500 12.5px ui-monospace,Consolas,monospace}#panel .skr td{text-align:left}#panel .skr code{font:500 12px ui-monospace,Consolas,monospace}#panel .skr tr.need td{background:#fdeef3}#panel .sel.mini{min-height:34px;padding:0 6px;font-size:13px}
#panel .teamset{border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin:10px 0;background:#f6fbf7}#panel .teamset summary{cursor:pointer}#panel .teamset[open] summary{margin-bottom:8px}
#panel .skrow{gap:10px;flex-wrap:wrap;align-items:center}#panel .skrow .sel{min-width:200px}#panel .ske{min-width:max-content}#panel .ske td{min-width:176px}#panel .ske input{width:168px;font:500 12.5px ui-monospace,Consolas,monospace;min-height:36px;padding:0 8px}#panel .btn.sm{min-height:34px;padding:0 12px;font-size:13px}
#panel .modebox{border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:12px 0;background:#fff;display:flex;flex-direction:column;gap:8px}#panel .mopt{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--line);border-radius:12px;padding:10px 12px;cursor:pointer}#panel .mopt.on{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}#panel .mopt input{margin-top:3px;width:18px;height:18px;flex:none}#panel .mopt b{display:block;font-weight:600}#panel .mopt em{display:block;font-style:normal;color:var(--mute);font-size:13.5px;margin-top:2px}#panel .dinc{display:flex;align-items:center;gap:10px;flex-wrap:wrap;cursor:pointer}#panel .dinc input{width:18px;height:18px}#panel .dcard.off{opacity:.5}
#panel .bkbox{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:#f6fbf7;margin:12px 0}#panel .bkbox p{margin:2px 0 0}#panel .riskbox{border:1px solid #f0c9a0;background:#fff8ef;border-radius:14px;padding:12px 16px;margin:12px 0}#panel .riskbox ul{margin:8px 0;padding-left:18px;font-size:14px}#panel .riskbox li{margin:3px 0}#panel .riskbox .chk{margin-top:10px;font-weight:500}#panel .armed{background:#b3261e!important;color:#fff!important;border-color:#b3261e!important}
#panel .phsel{position:absolute;left:4px;right:4px;bottom:36px;display:flex;align-items:center;background:rgba(255,255,255,.93);border-radius:999px;height:24px;box-shadow:0 1px 4px rgba(0,0,0,.2);cursor:pointer}#panel .phsel .dot{width:12px;height:12px;border-radius:50%;margin-left:6px;flex:none;border:1px solid rgba(0,0,0,.25)}#panel .phsel:not(.on) .dot{border-style:dashed}#panel .phsel select{appearance:none;-webkit-appearance:none;border:0;background:none;font-family:inherit;font-size:11px;font-weight:500;color:#2b151b;width:100%;min-width:0;padding:0 6px 0 5px;height:24px;cursor:pointer;text-overflow:ellipsis}#panel .phsel:not(.on) select{color:#7a6f72}#panel .phsel.on{background:#fff;box-shadow:0 0 0 1.5px var(--wine),0 1px 4px rgba(0,0,0,.2)}@media(pointer:coarse){#panel .phsel{height:28px;bottom:42px}#panel .phsel select{height:28px;font-size:12px}}
#panel .phc{position:absolute;left:6px;bottom:34px;background:rgba(0,0,0,.6);color:#fff;font-size:11px;padding:2px 8px;border-radius:999px}
#panel .qm .cl{color:var(--wine);font-weight:600}
#panel .sech{font-size:17px;margin:26px 0 10px}
#panel .drivec .note{margin:6px 0}
#panel .warnbox{background:color-mix(in srgb,var(--gold,#b8892f) 12%,var(--card));border:1px solid color-mix(in srgb,var(--gold,#b8892f) 40%,transparent);border-radius:12px;padding:12px 14px;margin:10px 0;font-size:14px}
#panel .warnbox .row{margin-top:8px}
#panel .dtable{display:grid;gap:8px;margin:12px 0;max-height:420px;overflow:auto;padding-right:4px}
#panel .drow{display:grid;grid-template-columns:150px 1fr auto auto;gap:10px;align-items:center}
#panel .drow .dst{font-size:13px;color:var(--mute);white-space:nowrap}
#panel .btn.sm{min-height:36px;padding:0 14px;font-size:14px}
#panel .dres{border-top:1px solid var(--line);padding-top:12px;margin-top:12px}
@media(max-width:860px){#panel .drow{grid-template-columns:1fr auto}#panel .drow .inp{grid-column:1/-1;order:3}}
#panel .bdesc{width:100%;margin-top:8px;min-height:56px;resize:vertical;font:inherit;font-size:14px}
#panel .pord summary{cursor:pointer;list-style:none}
#panel .olist{margin:10px 0 0;padding-left:28px;max-height:360px;overflow:auto;columns:2;column-gap:28px}
#panel .olist li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:3px 0;break-inside:avoid}
#panel .olist .ord button{min-width:36px;min-height:32px}
@media(max-width:860px){#panel .olist{columns:1}}
#panel .pill.ofp{background:#c2410c22;color:#c2410c}
#panel .bguia{display:flex;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap}
#panel .bguia img{height:48px;border-radius:6px;border:1px solid var(--line)}
#panel .fresh summary{cursor:pointer;list-style:none}
#panel .freshbox{border:2px solid #b42318;border-radius:14px;padding:14px 16px;margin-top:12px;background:color-mix(in srgb,#b42318 7%,var(--card))}
#panel .freshbox h4{margin:0 0 6px}
#panel .fsum{margin:0 0 10px;padding-left:20px}#panel .fsum li{margin:4px 0}
#panel .estado{border:1px solid var(--line)}
#panel .estado.on{border-color:#f0d77a;background:linear-gradient(120deg,#fffbea,#fff)}
#panel .estado .eh{font-size:17px}
#panel .egrid{display:grid;grid-template-columns:1fr 1.4fr;gap:10px 16px;align-items:end}
#panel .egrid .chk{grid-column:1/-1;min-height:32px}
#panel .ecount{margin:0;font-size:14px;color:var(--mute)}#panel .ecount b{color:var(--ink)}
#panel .switch.big span{font-weight:600}
#panel .pill.tpp{background:#fff1b8;color:#7a5a00}
@media(max-width:860px){#panel .egrid{grid-template-columns:1fr}}
#panel .tphotos{background:#fffbea;border:1px dashed #f0d77a;padding:8px;border-radius:12px}
#panel .dphotos .tmain{background:#f2c230;color:#3a2f00}
#panel .tpick{margin-top:10px;background:#faf6f3;border:1px solid var(--line);border-radius:14px;padding:12px}#panel .tpk{border:2px solid transparent;padding:0;border-radius:10px;overflow:hidden;width:72px;height:90px;background:none}#panel .tpk:hover{border-color:var(--ink)}#panel .tpk img{width:100%;height:100%;object-fit:cover}
#panel button.addph{background:#fff;font:inherit}
#panel .kpis.sm{grid-template-columns:repeat(3,1fr);margin:0}#panel .kpis.sm div{padding:10px 14px}#panel .kpis.sm b{font-size:26px}
#panel .sktw{overflow-x:auto;margin-bottom:10px}#panel .skt td code{display:block;font:500 10.5px ui-monospace,Consolas,monospace;color:#5b5356;white-space:nowrap;margin-top:1px;user-select:all}#panel .skt td .sks{font-weight:700}#panel .skt td{min-width:96px}#panel .skt{border-collapse:collapse;font-size:13px}#panel .skt th,#panel .skt td{padding:4px 8px;text-align:center;border-bottom:1px solid var(--line)}#panel .skt tbody th{text-align:left;font-weight:500}#panel .skt .yes{color:#2f7a4f;font-weight:600}#panel .skt .no{color:#b3261e;font-weight:600;background:#fbe9e7}#panel .skt .unk,#panel .skt .na{color:var(--mute)}
#panel .cjl{display:grid;gap:8px;margin-bottom:10px}#panel .cji{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:6px 10px;background:#fff}#panel .cji img,#panel .cji .ph0{width:44px;height:56px;object-fit:cover;border-radius:6px;background:var(--soft);flex:none}#panel .cji span{display:flex;flex-direction:column;min-width:0;flex:1}#panel .cji small{font-size:12.5px}#panel .cja{flex:none!important;flex-direction:row!important;gap:10px}
#panel .pill.dscp{background:#8a6d3b22;color:#8a6d3b}#panel .genl{color:var(--mute)}
#panel .chk{display:flex;gap:8px;align-items:center;font-size:14px;min-height:44px}#panel .chk input{width:20px;height:20px;accent-color:var(--wine)}
#panel .ol{margin:0;padding-left:20px;color:var(--mute);font-size:15px}
#panel .lnk{color:var(--wine);font-weight:500}#panel .lnkb{border:0;background:none;color:var(--wine);text-decoration:underline;padding:0;font-size:14px}
#panel .up{border:1px dashed var(--line);border-radius:999px;min-height:44px;padding:0 16px;display:inline-flex;align-items:center;color:var(--mute);font-size:14px;cursor:pointer}
#panel .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,45%),1fr));gap:12px;margin-bottom:18px}#panel .pnav .sl{display:none}@media(max-width:760px){#panel .pnav [data-tab] span:not(.sl){display:none}#panel .pnav [data-tab] .sl{display:inline}#panel .kpis:not(.sm) div{padding:12px 14px}#panel .kpis:not(.sm) b{font-size:30px}}
#panel .kpis div{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px 18px;display:flex;flex-direction:column;gap:4px}
#panel .kpis b{font:600 40px/1 "Cormorant Garamond",serif;color:var(--wine)}#panel .kpis span{font-size:14px;color:var(--mute)}
#panel .bar{display:block;height:8px;border-radius:9px;background:var(--line);overflow:hidden;margin-top:6px}#panel .bar i{display:block;height:100%;background:var(--wine)}
#panel .steps3{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:8px 0 18px}
#panel .step{text-align:left;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:4px;color:var(--ink)}
#panel button.step:hover{border-color:var(--wine)}
#panel .step em{font-style:normal;width:30px;height:30px;border-radius:50%;background:var(--blush);color:var(--wine);display:grid;place-items:center;font-weight:600}
#panel .step.done em{background:var(--ok);color:#fff}#panel .step span{font-size:14px;color:var(--mute)}
#panel .steps3.sm .step{padding:12px 14px}
#panel .drop{border:2px dashed var(--line);border-radius:20px;padding:34px 20px;text-align:center;background:var(--card);display:flex;flex-direction:column;gap:8px;margin:12px 0}
#panel .drop b{font-size:20px}#panel .drop span{color:var(--mute);font-size:14px}#panel .drop.over{border-color:var(--wine);background:var(--blush)}
#panel .prog{height:10px;border-radius:999px;background:var(--line);overflow:hidden;margin:8px 0}#panel .prog i{display:block;height:100%;width:0;background:var(--wine);transition:width .2s}
#panel .qlist{display:flex;flex-direction:column;max-height:50vh;overflow:auto;border:1px solid var(--line);border-radius:14px;background:var(--card)}
#panel .qlist:empty{display:none}
#panel .qi{display:grid;grid-template-columns:28px minmax(0,1fr) minmax(0,1.2fr);gap:10px;padding:8px 12px;border-bottom:1px solid var(--line);align-items:center;font-size:14px}
#panel .qn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#panel .qm{color:var(--mute)}#panel .qi .sel{min-height:36px;padding:4px 8px;font-size:14px;width:100%}
#panel .plist{display:flex;flex-direction:column;gap:8px;margin-top:10px}
#panel .spin{width:24px;height:24px;border:3px solid var(--line);border-top-color:var(--wine);border-radius:50%;animation:sp 0.8s linear infinite}@keyframes sp{to{transform:rotate(360deg)}}
#panel .blist{display:flex;flex-direction:column;gap:8px}
#panel .brow{display:flex;gap:12px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 14px;flex-wrap:wrap}
#panel .brow .grow{flex:1;display:flex;flex-direction:column}
#panel .ord{display:flex;flex-direction:column}#panel .ord button{border:0;background:none;width:36px;height:24px;color:var(--wine);font-size:16px}#panel .ord button:disabled{opacity:.25}
#panel .danger{border-color:var(--bad);color:var(--bad);background:transparent}#panel .danger.go{background:var(--bad);color:#fff}
#panel .dgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px}
#panel .dcard{border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--bg);display:flex;flex-direction:column;gap:6px}
#panel .dnums{display:flex;gap:10px;flex-wrap:wrap;font-size:14px}#panel .badt{color:var(--bad)}
#panel .tbl{border-collapse:collapse;width:100%;font-size:14px;margin:10px 0}#panel .tbl td,#panel .tbl th{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
#panel .toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,40px);opacity:0;background:var(--ink);color:var(--bg);padding:12px 18px;border-radius:12px;font-size:15px;transition:.25s;pointer-events:none;max-width:90vw}
#panel .toast.show{opacity:1;transform:translate(-50%,0)}#panel .toast.badbg{background:var(--bad);color:#fff}
#panel .pnav{flex:none;width:224px;background:var(--wine);color:#f6dce3;display:flex;flex-direction:column;gap:4px;padding:18px 12px}
#panel .brandp{padding:4px 10px 18px}#panel .brandp b{display:block;font:600 30px/1 "Cormorant Garamond",serif;color:#f1cf8c}#panel .brandp span{font-size:12px;color:#f0cdd6}
#panel .pnav [data-tab]{display:flex;align-items:center;gap:12px;border:0;background:none;color:inherit;min-height:46px;padding:0 12px;border-radius:12px;font:500 15px Jost,sans-serif;text-align:left;position:relative}
#panel .pnav [data-tab]:hover{background:rgba(255,255,255,.08)}#panel .pnav [data-tab][aria-current=page]{background:#fff;color:#7b1d3a}
#panel .pnav .ico{width:20px;height:20px}
#panel .nb{margin-left:auto;font-style:normal;font-size:12px;background:#f1cf8c;color:#5c1129;border-radius:999px;padding:1px 8px;font-weight:600}
#panel .sfoot{margin-top:auto;display:flex;flex-direction:column;gap:8px;padding:10px}#panel .sfoot .btn{background:none;color:#fff;border-color:rgba(255,255,255,.4)}#panel .who{font-size:12px;color:#f0cdd6;word-break:break-all}
#panel .top{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:14px;padding:14px 24px;background:color-mix(in srgb,var(--bg) 94%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
#panel .tt{flex:1;min-width:160px}#panel .tt h2{font-size:32px;margin:0}#panel .tt p{margin:2px 0 0;color:var(--mute);font-size:14px}
#panel .gsearch{position:relative;width:min(300px,36vw)}
#panel .srch{display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--card);border-radius:999px;padding:0 14px;min-height:44px}
#panel .srch input{border:0;background:none;outline:0;width:100%;font-size:16px;color:var(--ink)}#panel .srch .ico{width:18px;height:18px;color:var(--mute)}
#panel .gres{position:absolute;top:calc(100% + 6px);left:0;right:0;background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:0 16px 40px -16px rgba(0,0,0,.35);overflow:hidden;z-index:10}
#panel .gres button{display:flex;gap:10px;align-items:center;width:100%;border:0;background:none;padding:8px 12px;text-align:left;min-height:52px;color:var(--ink)}#panel .gres button:hover{background:var(--blush)}
#panel .gres img,#panel .gres .ph0{width:34px;height:42px;border-radius:6px;object-fit:cover;background:var(--blush);flex:none}#panel .gres small{display:block;color:var(--mute);font-size:12px}
#panel .savest{font-size:13px;white-space:nowrap;color:var(--ok)}#panel .savest.busy{color:var(--mute)}#panel .savest.err{color:var(--bad);font-weight:600}
#panel .hello{font:600 24px "Cormorant Garamond",serif;margin:0 0 12px}
#panel .tasks{display:flex;flex-direction:column;gap:10px;margin-bottom:22px}
#panel .task{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:var(--card);border:1px solid var(--line);border-left:4px solid var(--gold);border-radius:16px;padding:16px 18px}
#panel .task.first{border-left-color:var(--wine)}#panel .task.done{border-left-color:var(--ok)}#panel .task b{font-size:17px}#panel .task p{margin:2px 0 0;color:var(--mute);font-size:14px;max-width:60ch}
#panel .mtools{display:flex;gap:10px;flex-wrap:wrap;align-items:center}#panel .mtools .srch{flex:1;min-width:200px}
#panel .fchips{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
#panel .fchip{border:1px solid var(--line);background:var(--card);border-radius:999px;min-height:40px;padding:0 14px;font-size:14px;color:var(--ink)}#panel .fchip em{font-style:normal;opacity:.6;font-size:12px;margin-left:2px}
#panel .fchip[aria-pressed=true]{background:var(--wine);border-color:var(--wine);color:var(--on)}
#panel .mlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;margin-top:8px}
#panel .mcard{position:relative;display:flex;align-items:stretch;background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;transition:border-color .15s,box-shadow .15s}
#panel .mcard:hover{border-color:color-mix(in srgb,var(--wine) 40%,var(--line))}#panel .mcard.act{border-color:var(--wine);box-shadow:0 0 0 1px var(--wine)}#panel .mcard.picked{background:color-mix(in srgb,var(--blush) 60%,var(--card))}
#panel .mcard.hid{opacity:.65}#panel .mcard.over{border:2px dashed var(--wine);background:var(--blush)}
#panel .pick{display:grid;place-items:center;padding:0 4px 0 10px;cursor:pointer}#panel .pick input{width:20px;height:20px;accent-color:var(--wine)}
#panel .mopen{flex:1;display:flex;gap:12px;align-items:center;border:0;background:none;padding:10px 12px 10px 6px;text-align:left;color:var(--ink);min-width:0}
#panel .mth{position:relative;flex:none;width:56px;height:70px;border-radius:10px;background:var(--blush);display:grid;place-items:center;overflow:hidden}#panel .mth img{width:100%;height:100%;object-fit:cover}
#panel .mth em{position:absolute;right:3px;bottom:3px;background:rgba(0,0,0,.6);color:#fff;font-style:normal;font-size:11px;border-radius:6px;padding:0 5px}#panel .mth .spin{position:absolute}
#panel .ico.mute{color:var(--mute);width:22px;height:22px;opacity:.6}
#panel .mtx{display:flex;flex-direction:column;min-width:0}#panel .mtx b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#panel .mtx .cd{font-size:12px;color:var(--gold);font-weight:600}
#panel .mmeta{font-size:13px;color:var(--mute)}#panel .catauto{border-bottom:1px dashed var(--mute)}#panel .catok{color:var(--wine);font-weight:500}
#panel .pills{display:flex;gap:4px;margin-top:3px}#panel .pill{font-size:11px;font-weight:600;border-radius:999px;padding:1px 8px}#panel .pill.out{background:var(--ink);color:var(--bg)}#panel .pill.hidp{background:var(--gold);color:#fff}#panel .pill.auto{background:none;border:1px dashed var(--mute);color:var(--mute);font-weight:500}
#panel .empty2{grid-column:1/-1;text-align:center;padding:40px;color:var(--mute);display:flex;flex-direction:column;gap:12px;align-items:center}
#panel .tip{margin-top:16px}
#panel .bulk{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:8;display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:var(--ink);color:var(--bg);border-radius:18px;padding:10px 14px;box-shadow:0 20px 50px -20px rgba(0,0,0,.6);max-width:calc(100vw - 32px)}
#panel .bulk .sel,#panel .bulk .inp{background:var(--bg);color:var(--ink);min-height:42px;border:0}#panel .bulk .inp{width:150px;min-width:0;flex:none}#panel .bulk .lnkb{color:var(--bg)}#panel .bulk .btn{background:#f1cf8c;color:#2b151b;border-color:#f1cf8c}
#panel .dangerb{background:var(--bad)!important;border-color:var(--bad)!important;color:#fff!important}
#panel .drawer{position:fixed;top:0;right:0;bottom:0;width:min(520px,100vw);z-index:9;background:var(--card);border-left:1px solid var(--line);box-shadow:-24px 0 60px -30px rgba(0,0,0,.5);display:flex;flex-direction:column;animation:din .2s ease-out}
#panel .drawer[hidden]{display:none}@keyframes din{from{transform:translateX(30px);opacity:0}}
#panel .dhead{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line)}
#panel .dtl{flex:1;min-width:0;display:flex;flex-direction:column}#panel .dtl b{font:600 22px/1.1 "Cormorant Garamond",serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#panel .dtl .cd{font-size:12px;color:var(--gold);font-weight:600}
#panel .nbtn,#panel .xbtn{flex:none;width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--bg);font-size:22px;line-height:1;color:var(--ink)}#panel .xbtn{font-size:26px}
#panel .dbody{flex:1;overflow:auto;padding:4px 18px 40px}
#panel .dsec{padding:16px 0;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:10px}#panel .dsec:last-child{border-bottom:0}
#panel .dsec h4{margin:0;font:600 15px Jost,sans-serif;display:flex;gap:8px;align-items:center;flex-wrap:wrap}#panel .dsec h4 .note{font-weight:400;font-size:13px}
#panel .dphotos{display:flex;gap:8px;flex-wrap:wrap;border-radius:14px;padding:2px}#panel .dphotos.over{outline:2px dashed var(--wine);background:var(--blush)}
#panel .dphotos figure{margin:0;position:relative;width:96px;height:120px;border-radius:12px;overflow:hidden;background:var(--blush)}#panel .dphotos img{width:100%;height:100%;object-fit:cover}
#panel .dphotos .main{position:absolute;left:4px;top:4px;background:var(--gold);color:#fff;font-size:11px;font-weight:600;border-radius:999px;padding:1px 7px}
#panel .dphotos .fbar{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;padding:4px;background:linear-gradient(transparent,rgba(0,0,0,.55))}
#panel .dphotos .fbar button{width:28px;height:28px;border-radius:50%;border:0;background:rgba(255,255,255,.9);color:#2b151b;font-size:14px;padding:0}#panel .dphotos .fbar button:disabled{visibility:hidden}
#panel .dphotos figure.up{display:grid;place-items:center}#panel .dphotos figure[draggable=true]{cursor:grab}#panel .cja{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:flex-end}#panel .lnkb.dangerl{color:#b3261e}#panel .cjl .cji{display:grid;grid-template-columns:52px 1fr;gap:8px 12px;align-items:start}#panel .cjl .cji>img,#panel .cjl .cji>.ph0{width:52px;height:64px;object-fit:cover;border-radius:6px}#panel .cjl .cji>span:not(.cja){display:flex;flex-direction:column;gap:2px;min-width:0}#panel .cjl .cji .cja{grid-column:1/-1;justify-content:flex-start;gap:6px 18px;padding-top:8px;border-top:1px dashed var(--line)}#panel .cjoffl{margin-top:10px;font-size:13.5px;color:var(--mute)}#panel .cjoffl summary{cursor:pointer;padding:6px 0}#panel .cjoffl .row{padding:6px 0;border-top:1px solid var(--line)}#panel .dphotos figure.dragging{opacity:.35}
#panel .addph{width:96px;height:120px;border:2px dashed var(--line);border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--wine);font-size:13px;font-weight:500;cursor:pointer}#panel .addph:hover{border-color:var(--wine);background:var(--blush)}
#panel .addph input{display:none}#panel .addph.cam{color:var(--mute)}@media(hover:hover){#panel .addph.cam{display:none}}
#panel .chipset{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
#panel .cchip,#panel .tchip,#panel .ochip{border:1px solid var(--line);background:var(--bg);border-radius:999px;min-height:38px;padding:0 13px;font-size:14px;color:var(--ink);display:inline-flex;align-items:center;gap:6px}
#panel .cchip[aria-pressed=true]{background:var(--wine);border-color:var(--wine);color:var(--on);font-weight:600}
#panel .tchip[aria-pressed=true]{background:var(--blush);border-color:var(--wine);color:var(--wine);font-weight:600}#panel .tchip[aria-pressed=true]::before{content:"✓"}
#panel .ochip.off{text-decoration:line-through;opacity:.55;border-style:dashed;border-color:var(--bad);color:var(--bad)}
#panel .inp.mini{min-height:38px;width:120px;min-width:0;flex:none;font-size:14px;padding:6px 12px;border-radius:999px}
#panel .grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#panel .fld{display:flex;flex-direction:column;gap:5px}#panel .fld>span{font-size:13px;color:var(--mute);font-weight:500}#panel .fld em{font-style:normal;opacity:.8}#panel .fld .inp,#panel .fld .sel{width:100%;min-width:0}
#panel textarea.inp{font:15px/1.45 Jost,sans-serif}
#panel .switch{display:flex;align-items:center;gap:12px;min-height:44px;cursor:pointer;font-size:15px}#panel .switch input{position:absolute;opacity:0;width:1px;height:1px}
#panel .switch i{flex:none;width:46px;height:26px;border-radius:999px;background:var(--line);position:relative;transition:.2s}#panel .switch i::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.3)}
#panel .switch input:checked+i{background:var(--ok)}#panel .switch input:checked+i::after{left:23px}#panel .switch input:focus-visible+i{outline:2px solid var(--gold);outline-offset:2px}
#panel .colchip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:3px 4px 3px 10px;font-size:14px}#panel .colchip button{border:0;background:var(--blush);width:26px;height:26px;border-radius:50%;color:var(--ink)}
#panel .addcol .inp{flex:1}#panel .addcol input[type=color]{width:44px;height:44px;border:1px solid var(--line);border-radius:10px;padding:2px;background:var(--bg)}
#panel .dangerb2{color:var(--bad);border-color:var(--bad)}#panel .dangerb2.armed{background:var(--bad);color:#fff}
#panel .toast{display:flex;gap:14px;align-items:center;pointer-events:none}#panel .toast.show{pointer-events:auto}#panel .toast .lnkb{color:#f1cf8c;font-weight:600}
#panel.dopen .bulk{left:calc((100vw - min(520px,100vw)) / 2)}
@media(max-width:760px){
  #panel{flex-direction:column-reverse}
  #panel .pnav{width:auto;flex-direction:row;padding:4px 6px calc(4px + env(safe-area-inset-bottom));gap:2px;justify-content:space-around}
  #panel .brandp,#panel .sfoot{display:none}
  #panel .pnav [data-tab]{flex:1;flex-direction:column;gap:2px;min-height:56px;padding:6px 2px;font-size:11px;justify-content:center;text-align:center}
  #panel .nb{position:absolute;top:4px;right:calc(50% - 22px);margin:0;font-size:10px;padding:0 5px}
  #panel .top{flex-wrap:wrap;padding:10px 14px;gap:8px}#panel .tt h2{font-size:26px}#panel .tt p{display:none}#panel .gsearch{order:5;width:100%}
  #panel .inner{padding:14px 14px 110px}#panel .mlist{grid-template-columns:1fr}#panel .bulk{bottom:74px;left:16px;right:16px;transform:none}#panel.dopen .bulk{display:none}
  #panel .grid2{grid-template-columns:1fr}#panel .drawer{width:100vw;border-left:0}
}


/* ===== tema claro del panel ===== */
#panel{background:#f6f4f2;font-family:Jost,system-ui,sans-serif}
#panel .pt,#panel .kpis b,#panel .brandp b,#panel .hello,#panel .dtl b{font-family:Jost,system-ui,sans-serif!important;letter-spacing:-.01em}
#panel .pnav{background:#fff;color:#3d3a3b;border-right:1px solid var(--line)}
#panel .brandp b{color:var(--ink)!important;font-weight:600!important;font-size:20px!important;letter-spacing:.16em!important;text-transform:uppercase}
#panel .brandp span{color:var(--mute)!important;letter-spacing:.08em}
#panel .pnav [data-tab]:hover{background:var(--soft)}
#panel .pnav [data-tab][aria-current=page]{background:var(--ink);color:#fff}
#panel .nb{background:var(--rose);color:#fff}
#panel .pnav [data-tab][aria-current=page] .nb{background:#fff;color:var(--ink)}
#panel .sfoot .btn{color:var(--ink)!important;border-color:var(--line)!important}#panel .who{color:var(--mute)!important}
#panel .pt{color:var(--ink)!important;font-weight:500!important}
#panel .card,#panel .kpis div,#panel .step,#panel .mcard,#panel .task{border-radius:10px;box-shadow:0 1px 2px rgba(0,0,0,.03)}
#panel .kpis b{font-weight:300!important;color:var(--ink)}
#panel .step em{background:var(--soft);color:var(--ink)}
#panel .lnk,#panel .lnkb,#panel .catok,#panel .qm .cl{color:var(--rose)}
#panel .btn{border-radius:999px}
#panel textarea,#panel .inp,#panel .sel{background:#fff;border-radius:8px}
#panel .task.first{border-left-color:var(--rose)}
#panel .fchip[aria-pressed=true],#panel .cchip[aria-pressed=true]{background:var(--ink);border-color:var(--ink)}
#panel .tchip[aria-pressed=true]{background:#fbeef3;border-color:var(--rose);color:var(--rose)}
#panel .prog i,#panel .bar i{background:var(--rose)}
#panel .mcard.act{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}
@media(max-width:760px){#panel .pnav{border-right:0;border-top:1px solid var(--line)}}
/* ===== tablet: menú lateral angosto con íconos, contenido en dos columnas ===== */
@media(min-width:761px) and (max-width:1180px){
  #panel .pnav{width:96px;padding:14px 8px calc(14px + env(safe-area-inset-bottom));gap:6px}
  #panel .brandp,#panel .who{display:none}
  #panel .pnav [data-tab]{flex-direction:column;gap:5px;min-height:66px;padding:8px 4px;font-size:12px;justify-content:center;text-align:center;line-height:1.15}
  #panel .pnav .ico{width:22px;height:22px}
  #panel .nb{position:absolute;top:6px;right:16px;margin:0;font-size:10px;padding:0 5px}
  #panel .sfoot{padding:6px 0}#panel .sfoot .btn{padding:0 6px;font-size:12px;min-height:40px}
  #panel .top{padding:12px 20px}#panel .tt p{display:none}
  #panel .inner{padding:18px 22px 120px}
  #panel .drawer{width:min(500px,64vw)}
  #panel.dopen .bulk{left:calc(96px + (100vw - 96px - min(500px,64vw)) / 2)}
}
@media(min-width:761px){
  #panel .hgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px;align-items:start}
  #panel .hgrid>.card{margin:0;height:100%}
  #panel .kpis{grid-template-columns:repeat(auto-fit,minmax(124px,1fr))}
}
/* tablet horizontal y computadora: la lista sigue visible junto al editor */
@media(min-width:1024px){
  #panel.dopen .main{padding-right:min(500px,44vw)}
  #panel .drawer{width:min(500px,44vw)}
  #panel.dopen .mlist{grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}
  #panel.dopen .bulk{left:calc((100vw - min(500px,44vw)) / 2 + 112px)}
  #panel.dopen .gsearch{display:none}
  #panel.dopen .toast{left:calc((100vw - min(500px,44vw)) / 2 + 48px)}
}
#panel .top .btn{white-space:nowrap}
@media(pointer:coarse){
  #panel .btn,#panel .inp,#panel .sel{min-height:46px}
  #panel .cchip,#panel .tchip,#panel .ochip{min-height:42px;padding:0 15px}
  #panel .dphotos .fbar button{width:34px;height:34px}
  #panel .pick input{width:24px;height:24px}
  #panel .mopen{padding-block:12px}
}
#panel .top{padding-top:calc(14px + env(safe-area-inset-top))}
`;

// Teclado (Windows): ← → pasan de modelo en el editor y Esc lo cierra
addEventListener('keydown', ev => {
  if (!root || root.hidden || !S.dr || root.querySelector('#drawer')?.hidden) return;
  if (/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName) || ev.target.isContentEditable || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === 'ArrowRight') { ev.preventDefault(); navDrawer(1) } else if (ev.key === 'ArrowLeft') { ev.preventDefault(); navDrawer(-1) }
});
// Avisar si se intenta cerrar la pestaña con cambios todavía guardándose
addEventListener('beforeunload', ev => { if (saving > 0 || Object.keys(ORD).length) { flushAllOrd(); ev.preventDefault(); ev.returnValue = '' } });

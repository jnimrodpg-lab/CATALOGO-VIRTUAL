// Panel de administración — se carga solo cuando entra un administrador.
// Hoja de Google vinculada · fotos por carpeta · fotos por producto · marcas
let A, root;
const S = { tab: 'inicio', brand: '', q: '', onlyMissing: false, shownRows: 60, aj: {}, diff: null, active: null };
const $ = s => root.querySelector(s);
const e = s => A.esc(s);
const COLS = ['marca', 'codigo', 'nombre', 'linea', 'categoria', 'etiquetas', 'conjunto', 'descripcion', 'tallas', 'colores', 'precio', 'precio_mayor', 'agotado', 'oculto', 'orden', 'fotos'];
const OPT = { categoria: 'categoria', etiquetas: 'etiquetas', precio: 'precio', precio_mayor: 'precioMay', agotado: 'agotado', oculto: 'oculto' };
const ALIAS = { marca: ['marca', 'brand'], codigo: ['codigo', 'cod', 'sku', 'code', 'referencia', 'ref'], nombre: ['nombre', 'modelo', 'producto', 'name'], linea: ['linea', 'coleccion', 'seccion', 'line'], categoria: ['categoria', 'tipo', 'tipodeprenda', 'category'], etiquetas: ['etiquetas', 'etiqueta', 'tags'], precio: ['precio', 'price', 'pvp', 'precioventa'], precio_mayor: ['preciomayor', 'preciomayorista', 'mayorista', 'pormayor'], agotado: ['agotado', 'agotados', 'sinstock'], oculto: ['oculto', 'ocultar', 'hidden'], conjunto: ['conjunto', 'set', 'grupo'], descripcion: ['descripcion', 'detalle', 'detalles', 'caracteristicas'], tallas: ['tallas', 'talla', 'sizes'], colores: ['colores', 'color', 'colors'], orden: ['orden', 'order', 'posicion'], fotos: ['fotos', 'foto', 'imagenes', 'imagen', 'images', 'image'] };
const brands = () => [...new Set(A.ALL.map(p => p.marca))];
const prodsOf = b => (A.BR[A.slug(b)]?.productos || []);
const mb = b => b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const when = t => t ? new Date(t).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }) : 'nunca';

// ======================= montaje =======================
export function init(api) {
  A = api;
  const css = document.createElement('style'); css.textContent = CSS; document.head.append(css);
  root = document.createElement('section'); root.id = 'panel'; root.hidden = true; root.setAttribute('aria-label', 'Panel de administración');
  root.innerHTML = SHELL; document.body.append(root);
  bind(); loadAjustes();
}
export function open() { root.hidden = false; document.documentElement.style.overflow = 'hidden'; if (!S.brand) S.brand = brands()[0] || ''; refresh() }
function close() { root.hidden = true; document.documentElement.style.overflow = ''; A.closed() }
export function refresh() {
  if (!root || root.hidden) return;
  root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-current', b.dataset.tab === S.tab ? 'page' : 'false'));
  root.querySelectorAll('.pv').forEach(v => v.hidden = v.id !== 'v-' + S.tab);
  $('#who').textContent = A.user?.email || '';
  const bs = brands(); if (!bs.includes(S.brand)) S.brand = bs[0] || '';
  const fill = () => { for (const sel of root.querySelectorAll('.bsel')) { const v = bs.includes(sel.value) ? sel.value : S.brand; sel.innerHTML = bs.map(b => `<option${b === v ? ' selected' : ''}>${e(b)}</option>`).join('') || '<option value="">Sin marcas</option>' } };
  fill(); ({ inicio: vInicio, hoja: vHoja, fotos: vFotos, productos: vProductos, marcas: vMarcas })[S.tab]?.(); fill();
  if (S.tab === 'productos') drawRows();
}
async function loadAjustes() { try { S.aj = await A.getAjustes() || {} } catch (err) { S.aj = {}; S.ajErr = A.errMsg(err) } refresh() }

// ======================= cola de guardado por marca =======================
const chain = {}, local = {};
function mutate(brand, fn) {
  const k = A.slug(brand);
  chain[k] = (chain[k] || Promise.resolve()).catch(() => { }).then(async () => {
    const srv = A.BR[k], loc = local[k];
    const base = loc && loc.updated >= (srv?.updated || 0) ? loc : srv;
    const next = fn(JSON.parse(JSON.stringify(base?.productos || [])));
    const orden = srv?.orden ?? base?.orden ?? Object.keys(A.BR).length + 1;
    await A.saveBrand(brand, next, { orden });
    local[k] = { updated: Date.now(), productos: next, orden };
  });
  return chain[k];
}

// ======================= vistas =======================
function vInicio() {
  const P = A.ALL, withImg = P.filter(p => p.imgs.length).length, sheets = S.aj.sheets || [];
  const pct = P.length ? Math.round(withImg / P.length * 100) : 0;
  $('#v-inicio').innerHTML = `
  <h2>Hola${A.user?.displayName ? ', ' + e(A.user.displayName.split(' ')[0]) : ''}</h2>
  <div class="kpis">
    <div><b>${brands().length}</b><span>marcas</span></div>
    <div><b>${P.length}</b><span>modelos</span></div>
    <div><b>${pct}%</b><span>con foto · faltan ${P.length - withImg}</span><i class="bar"><i style="width:${pct}%"></i></i></div>
    <div><b>${A.ALL.filter(p => !p.categoria).length}</b><span>con categoría automática · <button class="lnkb" data-go="productos" data-fil="auto">revisar</button></span></div>
    <div><b>${sheets.length ? '✓' : '—'}</b><span>hoja vinculada · última sincronización ${e(when(S.aj.lastSync))}</span></div>
  </div>
  ${S.ajErr ? `<p class="bad">No pude leer los ajustes: ${e(S.ajErr)} Revisa que las reglas de Firestore incluyan «ajustes» (ver README).</p>` : ''}
  <div class="steps3">
    <button class="step ${sheets.length ? 'done' : ''}" data-go="hoja"><em>1</em><b>Vincula tu hoja de Google</b><span>${sheets.length ? sheets.length + ' hoja(s) vinculada(s)' : 'Pega el enlace de tu Google Sheets con marcas y modelos'}</span></button>
    <button class="step ${S.aj.lastSync ? 'done' : ''}" data-go="hoja"><em>2</em><b>Sincroniza</b><span>Revisa los cambios y aplícalos al catálogo</span></button>
    <button class="step ${pct === 100 ? 'done' : ''}" data-go="fotos"><em>3</em><b>Sube las fotos</b><span>Arrastra una carpeta: se asignan solas por código</span></button>
  </div>
  <div class="row">${sheets.length ? '<button class="btn" data-act="sync">Sincronizar hoja ahora</button>' : ''}<button class="btn ghost" data-go="productos" data-missing="1">Ver modelos sin foto</button></div>`;
}

function vHoja() {
  const sheets = S.aj.sheets || [];
  $('#v-hoja').innerHTML = `
  <h2>Hoja de Google vinculada</h2>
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
    <div id="diff">${S.diff ? diffHTML(S.diff) : ''}</div>
  </div>
  <details class="card"><summary><b>Columnas de la hoja</b></summary>
    <table class="tbl"><tr><th>Columna</th><th>Ejemplo</th></tr>
    <tr><td><b>marca</b> *</td><td>Jacky Form</td></tr><tr><td><b>codigo</b> *</td><td>10370</td></tr><tr><td><b>nombre</b> *</td><td>Strapless de encaje</td></tr>
    <tr><td>linea</td><td>Sensual</td></tr><tr><td>categoria</td><td>Brasier, Tanga, Faja… (vacío = automática por el nombre)</td></tr><tr><td>etiquetas</td><td>Encaje; Sin aro; Algodón</td></tr><tr><td>precio · precio_mayor</td><td>59.90 · 45</td></tr><tr><td>agotado</td><td>«sí» (todo) · «Negro; XL» (colores o tallas) · «no»</td></tr><tr><td>oculto</td><td>«sí» lo esconde del catálogo</td></tr><tr><td>conjunto</td><td>10370 (mismo valor en las prendas que van juntas)</td></tr>
    <tr><td>descripcion</td><td>Copa sin realce | Varillas laterales</td></tr><tr><td>tallas</td><td>32-34-36-38 · S-M-L</td></tr>
    <tr><td>colores</td><td>Blanco; Negro; Vino Oscuro #5c1d2a</td></tr><tr><td>orden</td><td>1, 2, 3…</td></tr>
    <tr><td>fotos</td><td>Enlaces públicos (Google Drive, Dropbox, web) separados por espacio o «;». Se suben solos a Cloudinary.</td></tr></table>
    <p class="note">* obligatorias. Si una celda opcional está vacía, se conserva lo que editaste en el panel. Las fotos subidas desde el panel siempre se conservan.</p>
  </details>`;
}

function vFotos() {
  const v = $('#v-fotos');
  if (!v.dataset.built) {
    v.dataset.built = 1;
    v.innerHTML = `
    <h2>Subir fotos</h2>
    <div class="steps3 sm">
      <div class="step"><em>1</em><b>Nombra con el código</b><span>10370.jpg · 10370_2.jpg · o una carpeta «10370» con varias fotos</span></div>
      <div class="step"><em>2</em><b>Suelta una carpeta</b><span>Si dentro hay subcarpetas con el nombre de cada marca, se reparten solas</span></div>
      <div class="step"><em>3</em><b>Listo</b><span>Se reducen a WebP y suben de 4 en 4 mientras sigues trabajando</span></div>
    </div>
    <div class="row"><label class="lbl" for="fBrand" style="margin:0">Marca por defecto</label><select class="bsel sel" id="fBrand"></select>
      <label class="chk"><input type="checkbox" id="fReplace">Reemplazar las fotos que ya tengan</label></div>
    <div class="drop" id="fDrop" tabindex="0">
      <b>Suelta aquí fotos o carpetas</b><span>También puedes pegar una imagen con Ctrl + V</span>
      <div class="row center"><label class="btn">Elegir fotos<input type="file" id="fFiles" accept="image/*" multiple></label><label class="btn ghost">Elegir carpeta<input type="file" id="fDir" webkitdirectory multiple></label></div>
    </div>
    <div id="fSum"></div><div id="fList" class="qlist"></div>`;
    const dz = $('#fDrop');
    dz.addEventListener('dragover', ev => { ev.preventDefault(); dz.classList.add('over') });
    dz.addEventListener('dragleave', () => dz.classList.remove('over'));
    dz.addEventListener('drop', async ev => { ev.preventDefault(); dz.classList.remove('over'); bulk(await filesFromDrop(ev.dataTransfer)) });
    for (const id of ['#fFiles', '#fDir']) $(id).addEventListener('change', ev => { bulk([...ev.target.files]); ev.target.value = '' });
  }
}

function vProductos() {
  const v = $('#v-productos');
  if (!v.dataset.built) {
    v.dataset.built = 1;
    v.innerHTML = `<h2>Modelos</h2>
    <div class="row tools"><select class="bsel sel" id="pBrand" aria-label="Marca"></select><input id="pQ" class="inp" type="search" placeholder="Buscar código o nombre" aria-label="Buscar">
      <select class="sel" id="pFil" aria-label="Mostrar"><option value="">Todos</option><option value="nofoto">Sin foto</option><option value="auto">Categoría automática</option><option value="noprecio">Sin precio</option><option value="agotado">Con agotados</option><option value="oculto">Ocultos</option></select>
      <select class="sel" id="pCat" aria-label="Categoría"></select><span class="note" id="pCount"></span></div>
    <p class="note">Toca <b>+ Foto</b>, arrastra una imagen sobre el modelo, o selecciónalo y pega con Ctrl + V. <b>Editar</b> abre categoría, etiquetas, precio y agotados. Marca varios ☐ para cambiarlos a la vez.</p>
    <div class="bulk" id="pBulk" hidden></div>
    <label class="chk selall"><input type="checkbox" id="pAll">Seleccionar todos los que se ven</label>
    <div id="pList" class="plist"></div><div class="row center"><button class="btn ghost" id="pMore" hidden>Ver más</button></div>
    <datalist id="dlCats"></datalist><datalist id="dlTags"></datalist>`;
    $('#pQ').addEventListener('input', ev => { S.q = ev.target.value; S.sel = new Set(); S.shownRows = 60; drawRows() });
    $('#pFil').addEventListener('change', ev => { S.fil = ev.target.value; S.sel = new Set(); S.shownRows = 60; drawRows() });
    $('#pCat').addEventListener('change', ev => { S.cat = ev.target.value; S.sel = new Set(); S.shownRows = 60; drawRows() });
    $('#pBrand').addEventListener('change', ev => { S.brand = ev.target.value; S.sel = new Set(); S.edit = null; S.shownRows = 60; drawRows() });
    $('#pMore').addEventListener('click', () => { S.shownRows += 60; drawRows() });
    $('#pAll').addEventListener('change', ev => { const l = visible(); S.sel = ev.target.checked ? new Set(l.map(p => String(p.codigo))) : new Set(); drawRows() });
    const pl = $('#pList');
    pl.addEventListener('dragover', ev => { const r = ev.target.closest('.prow'); if (!r) return; ev.preventDefault(); pl.querySelectorAll('.over').forEach(x => x !== r && x.classList.remove('over')); r.classList.add('over') });
    pl.addEventListener('dragleave', ev => { const r = ev.target.closest('.prow'); if (r && !r.contains(ev.relatedTarget)) r.classList.remove('over') });
    pl.addEventListener('drop', ev => { const r = ev.target.closest('.prow'); if (!r) return; ev.preventDefault(); r.classList.remove('over'); const fs = [...ev.dataTransfer.files].filter(isImg); if (fs.length) addTo(r.dataset.code, fs) });
    pl.addEventListener('change', ev => {
      const i = ev.target.closest('input[type=file][data-code]'); if (i && i.files.length) { addTo(i.dataset.code, [...i.files]); i.value = ''; return }
      const c = ev.target.closest('input[data-pick]'); if (c) { S.sel ??= new Set(); c.checked ? S.sel.add(c.dataset.pick) : S.sel.delete(c.dataset.pick); drawBulk() }
    });
    pl.addEventListener('focusin', ev => { const r = ev.target.closest('.prow'); if (r) setActive(r.dataset.code) });
    pl.addEventListener('pointerdown', ev => { const r = ev.target.closest('.prow'); if (r) setActive(r.dataset.code) });
  }
  $('#pQ').value = S.q; $('#pFil').value = S.fil || (S.onlyMissing ? 'nofoto' : ''); S.fil = $('#pFil').value; S.onlyMissing = false;
  drawRows();
}
function setActive(code) { S.active = code; root.querySelectorAll('.prow').forEach(r => r.classList.toggle('act', r.dataset.code === code)) }
const busy = {};
const allCats = () => [...new Set([...A.CATS_BASE, ...A.ALL.map(p => A.catOf(p))])].sort((a, b) => a.localeCompare(b, 'es'));
const allTags = () => [...new Set([...A.TAGS_BASE, ...A.ALL.flatMap(p => A.tagsOf(p))])].sort((a, b) => a.localeCompare(b, 'es'));
function visible() {
  const q = A.norm(S.q.trim()), b = S.brand, f = S.fil;
  return A.ALL.filter(p => p.marca === b && (!q || A.norm(p.codigo + ' ' + p.nombre).includes(q)) && (!S.cat || A.catOf(p) === S.cat) &&
    (!f || (f === 'nofoto' && !p.imgs.length) || (f === 'auto' && !p.categoria) || (f === 'noprecio' && !p.precio) || (f === 'agotado' && (p.agotado || p.agotadoColores?.length || p.agotadoTallas?.length)) || (f === 'oculto' && p.oculto)));
}
function drawRows() {
  const b = $('#pBrand')?.value || S.brand; S.brand = b; S.sel ??= new Set();
  const cats = [...new Set(A.ALL.filter(p => p.marca === b).map(p => A.catOf(p)))].sort((x, y) => x.localeCompare(y, 'es'));
  if (S.cat && !cats.includes(S.cat)) S.cat = '';
  $('#pCat').innerHTML = `<option value="">Todas las categorías</option>` + cats.map(c => `<option${c === S.cat ? ' selected' : ''}>${e(c)}</option>`).join('');
  $('#dlCats').innerHTML = allCats().map(c => `<option value="${e(c)}">`).join(''); $('#dlTags').innerHTML = allTags().map(c => `<option value="${e(c)}">`).join('');
  const l = visible();
  $('#pCount').textContent = `${l.length} modelos · ${l.filter(p => !p.imgs.length).length} sin foto`;
  $('#pMore').hidden = l.length <= S.shownRows;
  $('#pAll').checked = l.length > 0 && l.every(p => S.sel.has(String(p.codigo)));
  $('#pList').innerHTML = l.slice(0, S.shownRows).map(p => {
    const c = String(p.codigo), auto = !p.categoria, nOut = (p.agotadoColores?.length || 0) + (p.agotadoTallas?.length || 0);
    return `<div class="prow${S.active === c ? ' act' : ''}${p.oculto ? ' hid' : ''}" data-code="${e(c)}" tabindex="0">
    <label class="pick"><input type="checkbox" data-pick="${e(c)}" ${S.sel.has(c) ? 'checked' : ''} aria-label="Seleccionar ${e(c)}"></label>
    <div class="pinfo"><span class="cd">${e(c)}</span><b>${e(p.nombre)}</b>
      <div class="badges"><span class="bdg${auto ? ' auto' : ''}" title="${auto ? 'Detectada por el nombre' : 'Asignada'}">${e(A.catOf(p))}${auto ? ' · auto' : ''}</span>${p.precio ? `<span class="bdg pr">${e(A.money(p.precio))}</span>` : ''}${p.agotado ? '<span class="bdg out">Agotado</span>' : nOut ? `<span class="bdg out">${nOut} agotado${nOut > 1 ? 's' : ''}</span>` : ''}${p.oculto ? '<span class="bdg hidb">Oculto</span>' : ''}</div>
      <small>${e(A.tagsOf(p).join(' · '))}</small></div>
    <div class="pimgs">${p.imgs.map((im, i) => `<figure><img src="${e(A.imgUrl(im.t))}" alt="" loading="lazy"><button data-star="${i}" data-code="${e(c)}" title="Hacer principal" ${i ? '' : 'disabled'}>★</button><button data-del="${i}" data-code="${e(c)}" title="Quitar foto">✕</button></figure>`).join('')}
      ${busy[c] ? `<span class="spin" aria-label="Subiendo"></span>` : ''}
      <label class="addf">+ Foto<input type="file" accept="image/*" multiple data-code="${e(c)}"></label>
      <label class="addf cam">Cámara<input type="file" accept="image/*" capture="environment" data-code="${e(c)}"></label>
      <button class="addf edb" data-edit="${e(c)}" aria-expanded="${S.edit === c}">${S.edit === c ? 'Cerrar' : 'Editar'}</button>
    </div>
    ${S.edit === c ? editor(p) : ''}
  </div>` }).join('') || '<p class="note">No hay modelos con ese filtro.</p>';
  drawBulk();
}
function editor(p) {
  const c = String(p.codigo), tags = A.tagsOf(p), szs = A.sizes(p);
  return `<form class="ped" data-save="${e(c)}">
    <label><span class="lbl">Categoría</span><input class="inp" name="categoria" list="dlCats" value="${e(A.catOf(p))}"></label>
    <label class="wide"><span class="lbl">Etiquetas (separadas por coma)</span><input class="inp" name="etiquetas" list="dlTags" value="${e(tags.join(', '))}"></label>
    <div class="wide qtags">${allTags().slice(0, 18).map(t => `<button type="button" class="tgb${tags.includes(t) ? ' on' : ''}" data-qtag="${e(t)}">${e(t)}</button>`).join('')}</div>
    <label><span class="lbl">Precio (${e(A.C.moneda || 'S/')})</span><input class="inp" name="precio" type="number" min="0" step="0.01" inputmode="decimal" value="${p.precio ?? ''}"></label>
    <label><span class="lbl">Precio por mayor</span><input class="inp" name="precioMay" type="number" min="0" step="0.01" inputmode="decimal" value="${p.precioMay ?? ''}"></label>
    <div class="wide"><span class="lbl">Disponibilidad</span>
      <label class="chk"><input type="checkbox" name="agotado" ${p.agotado ? 'checked' : ''}>Todo el modelo agotado</label>
      ${p.colores?.length ? `<div class="offs"><span class="note">Colores agotados:</span>${p.colores.map(x => `<label class="offc"><input type="checkbox" name="oc" value="${e(x.n)}" ${(p.agotadoColores || []).includes(x.n) ? 'checked' : ''}><span class="dot" style="background:${A.safeHex(x.h) || A.colHex(x.n)}"></span>${e(x.n)}</label>`).join('')}</div>` : ''}
      ${szs.length ? `<div class="offs"><span class="note">Tallas agotadas:</span>${szs.map(z => `<label class="offc"><input type="checkbox" name="os" value="${e(z)}" ${(p.agotadoTallas || []).includes(z) ? 'checked' : ''}>${e(z)}</label>`).join('')}</div>` : ''}
      <label class="chk"><input type="checkbox" name="oculto" ${p.oculto ? 'checked' : ''}>Ocultar del catálogo (no se borra)</label></div>
    <div class="wide row"><button class="btn" type="submit">Guardar</button><button class="btn ghost" type="button" data-edit="${e(c)}">Cancelar</button><span class="note">Si tu hoja tiene estas columnas con datos, la próxima sincronización los reemplaza.</span></div>
  </form>`;
}
function drawBulk() {
  const n = S.sel?.size || 0, el = $('#pBulk'); el.hidden = !n; if (!n) return;
  el.innerHTML = `<b>${n} seleccionado${n > 1 ? 's' : ''}</b>
    <span class="bg"><input class="inp sm" id="bCat" list="dlCats" placeholder="Categoría"><button class="btn sm" data-bulk="cat">Asignar</button></span>
    <span class="bg"><input class="inp sm" id="bTag" list="dlTags" placeholder="Etiqueta"><button class="btn sm" data-bulk="tag+">Agregar</button><button class="btn ghost sm" data-bulk="tag-">Quitar</button></span>
    <span class="bg"><input class="inp sm" id="bPr" type="number" min="0" step="0.01" placeholder="Precio"><button class="btn sm" data-bulk="price">Poner precio</button></span>
    <span class="bg"><button class="btn ghost sm" data-bulk="out">Agotar</button><button class="btn ghost sm" data-bulk="in">Disponible</button><button class="btn ghost sm" data-bulk="hide">Ocultar</button><button class="btn ghost sm" data-bulk="show">Mostrar</button><button class="btn ghost sm" data-bulk="auto">Confirmar categoría auto</button></span>
    <button class="lnkb" data-bulk="clear">Quitar selección</button>`;
}
const cap = t => t.trim().charAt(0).toUpperCase() + t.trim().slice(1);
async function bulkEdit(kind) {
  const codes = new Set(S.sel), b = S.brand; let fn;
  if (kind === 'clear') { S.sel = new Set(); drawRows(); return }
  if (kind === 'cat') { const v = cap($('#bCat').value || ''); if (!v) return toast('Escribe la categoría', true); fn = p => ({ ...p, categoria: v }) }
  if (kind === 'tag+' || kind === 'tag-') { const v = cap($('#bTag').value || ''); if (!v) return toast('Escribe la etiqueta', true); fn = p => { const t = new Set(A.tagsOf(p)); kind === 'tag+' ? t.add(v) : t.delete(v); return { ...p, etiquetas: [...t] } } }
  if (kind === 'price') { const v = parseFloat($('#bPr').value); if (isNaN(v)) return toast('Escribe el precio', true); fn = p => ({ ...p, precio: Math.round(v * 100) / 100 }) }
  if (kind === 'out') fn = p => ({ ...p, agotado: true });
  if (kind === 'in') fn = p => ({ ...p, agotado: false, agotadoColores: [], agotadoTallas: [] });
  if (kind === 'hide') fn = p => ({ ...p, oculto: true });
  if (kind === 'show') fn = p => ({ ...p, oculto: false });
  if (kind === 'auto') fn = p => ({ ...p, categoria: A.catOf(p), etiquetas: A.tagsOf(p) });
  try { await mutate(b, ps => ps.map(p => codes.has(String(p.codigo)) ? fn(p) : p)); toast(`${codes.size} modelos actualizados`) } catch (err) { toast(A.errMsg(err), true) }
}
async function saveEditor(form) {
  const c = form.dataset.save, fd = new FormData(form), b = S.brand;
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? undefined : Math.round(n * 100) / 100 };
  const cat = cap(String(fd.get('categoria') || '')), tags = String(fd.get('etiquetas') || '').split(/\s*[,;]\s*/).filter(Boolean).map(cap);
  try {
    await mutate(b, ps => ps.map(p => {
      if (String(p.codigo) !== c) return p;
      const o = { ...p, etiquetas: [...new Set(tags)], agotado: !!fd.get('agotado'), agotadoColores: fd.getAll('oc'), agotadoTallas: fd.getAll('os'), oculto: !!fd.get('oculto') };
      if (cat && cat !== A.autoCat(p)) o.categoria = cat; else if (cat) o.categoria = cat; else delete o.categoria;
      const pr = num(fd.get('precio')), pm = num(fd.get('precioMay')); if (pr === undefined) delete o.precio; else o.precio = pr; if (pm === undefined) delete o.precioMay; else o.precioMay = pm;
      return o;
    }));
    S.edit = null; toast('Guardado'); drawRows();
  } catch (err) { toast(A.errMsg(err), true) }
}

function vMarcas() {
  const bs = brands();
  $('#v-marcas').innerHTML = `<h2>Marcas</h2>
  <p class="note">Las marcas se crean solas al sincronizar la hoja. Aquí cambias el orden en que aparecen, exportas sus datos o quitas una marca completa.</p>
  <div class="blist">${bs.map((b, i) => { const l = A.ALL.filter(p => p.marca === b); return `<div class="brow">
    <div class="ord"><button data-up="${e(b)}" ${i ? '' : 'disabled'} aria-label="Subir">↑</button><button data-down="${e(b)}" ${i < bs.length - 1 ? '' : 'disabled'} aria-label="Bajar">↓</button></div>
    <div class="grow"><b>${e(b)}</b><span class="note">${l.length} modelos · ${l.filter(p => p.imgs.length).length} con foto</span></div>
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
function rowsFromAoa(aoa, src) {
  aoa = aoa.filter(r => r && r.some(c => String(c ?? '').trim()));
  if (aoa.length < 2) return { err: `${src}: la hoja necesita una fila de títulos y al menos un producto.` };
  const nk = h => A.norm(h).replace(/[^a-z0-9]/g, '');
  const head = aoa[0].map(nk); const idx = {};
  for (const k of COLS) { const i = head.findIndex(h => ALIAS[k].map(nk).includes(h)); if (i >= 0) idx[k] = i }
  const miss = ['marca', 'codigo', 'nombre'].filter(k => idx[k] === undefined);
  if (miss.length) return { err: `${src}: faltan las columnas ${miss.join(', ')}.` };
  const rows = [], bad = [];
  aoa.slice(1).forEach((r, i) => {
    const g = k => idx[k] === undefined ? '' : String(r[idx[k]] ?? '').trim();
    const p = {
      marca: g('marca'), codigo: g('codigo'), nombre: g('nombre'), linea: g('linea'), conjunto: g('conjunto'),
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
      else if (k === 'agotado') { if (yes(v)) { p.agotado = true; p.agotadoColores = []; p.agotadoTallas = [] } else if (no(v)) { p.agotado = false; p.agotadoColores = []; p.agotadoTallas = [] } else { const parts = v.split(/\s*[;,|]\s*/).filter(Boolean), szs = A.sizes(p); p.agotado = false; p.agotadoTallas = parts.filter(x => szs.includes(x.toUpperCase())).map(x => x.toUpperCase()); p.agotadoColores = parts.filter(x => !szs.includes(x.toUpperCase())) } }
    }
    if (!p.marca || !p.codigo || !p.nombre) bad.push(`${src} fila ${i + 2}`); else rows.push(p);
  });
  return { rows, bad };
}
const sig = p => JSON.stringify([p.nombre, p.linea || '', p.conjunto || '', p.desc || [], p.tallas || '', (p.colores || []).map(c => [c.n, c.h]), +p.orden || 0, p.categoria || '', p.etiquetas ?? null, p.precio ?? null, p.precioMay ?? null, !!p.agotado, p.agotadoColores || [], p.agotadoTallas || [], !!p.oculto]);
// Une la fila de la hoja con lo guardado: las celdas vacías de las columnas opcionales conservan lo que pusiste en el panel
const OPTF = { categoria: ['categoria'], etiquetas: ['etiquetas'], precio: ['precio'], precio_mayor: ['precioMay'], agotado: ['agotado', 'agotadoColores', 'agotadoTallas'], oculto: ['oculto'] };
function mergeRow(o, r) {
  const { _fotos, _has, marca, ...base } = r; const out = { ...base, imgs: o?.imgs || [] }; if (o?.pag) out.pag = o.pag;
  for (const [k, fs] of Object.entries(OPTF)) for (const f of fs) { if (_has[k]) { if (base[f] === null || base[f] === undefined) delete out[f] } else { delete out[f]; if (o && o[f] !== undefined) out[f] = o[f] } }
  return out;
}
function computeDiff(rows, bad, errs) {
  const by = {}; const dup = [];
  for (const r of rows) { const m = (by[r.marca] ??= new Map()); if (m.has(String(r.codigo))) dup.push(`${r.marca} ${r.codigo}`); m.set(String(r.codigo), r) }
  const brandsD = Object.entries(by).map(([marca, m]) => {
    const old = new Map(prodsOf(marca).map(p => [String(p.codigo), p]));
    const nuevos = [], cambios = [], iguales = [], fotos = [];
    for (const [c, r] of m) { const o = old.get(c); r._m = mergeRow(o, r); if (!o) nuevos.push(r); else if (sig(o) !== sig(r._m)) cambios.push(r); else iguales.push(r); const have = new Set((o?.imgs || []).map(i => i.src).filter(Boolean)); r._fotos.filter(u => !have.has(u)).forEach(u => fotos.push([c, u])) }
    const quitar = [...old.keys()].filter(c => !m.has(c)).map(c => old.get(c));
    return { marca, rows: [...m.values()], nuevos, cambios, iguales, quitar, fotos };
  });
  return { brands: brandsD, bad, errs, dup, prune: false };
}
function diffHTML(d) {
  const tot = k => d.brands.reduce((a, b) => a + b[k].length, 0);
  const list = (arr, f) => arr.length ? `<p class="note">${arr.slice(0, 40).map(f).join(', ')}${arr.length > 40 ? '…' : ''}</p>` : '';
  const nothing = !tot('nuevos') && !tot('cambios') && !tot('fotos') && !(d.prune && tot('quitar'));
  return `${d.errs.map(x => `<p class="bad">${e(x)}</p>`).join('')}
  ${d.bad.length ? `<p class="warn">${d.bad.length} filas sin marca, código o nombre se omiten (${e(d.bad.slice(0, 5).join(', '))}${d.bad.length > 5 ? '…' : ''}).</p>` : ''}
  ${d.dup.length ? `<p class="warn">Códigos repetidos (se usa la última fila): ${e(d.dup.slice(0, 8).join(', '))}</p>` : ''}
  <div class="dgrid">${d.brands.map(b => `<div class="dcard"><b>${e(b.marca)}</b>
    <div class="dnums"><span class="ok">+${b.nuevos.length} nuevos</span><span>${b.cambios.length} cambian</span><span class="mute">${b.iguales.length} sin cambios</span>${b.quitar.length ? `<span class="badt">${b.quitar.length} ya no están</span>` : ''}${b.fotos.length ? `<span>${b.fotos.length} fotos por importar</span>` : ''}</div>
    ${list(b.nuevos, r => '<b>' + e(r.codigo) + '</b> ' + e(r.nombre))}${b.cambios.length ? '<p class="lbl">Cambian:</p>' + list(b.cambios, r => e(r.codigo)) : ''}${b.quitar.length ? '<p class="lbl">No están en la hoja:</p>' + list(b.quitar, r => e(r.codigo)) : ''}
  </div>`).join('')}</div>
  ${tot('quitar') ? `<label class="chk"><input type="checkbox" id="dPrune" ${d.prune ? 'checked' : ''}>Quitar del catálogo los ${tot('quitar')} modelos que ya no están en la hoja</label>` : ''}
  <div class="row"><button class="btn" data-act="apply" ${nothing ? 'disabled' : ''}>${nothing ? 'Todo está al día' : 'Aplicar cambios'}</button><span class="note" id="aMsg"></span></div>
  <div class="prog" id="aProg" hidden><i></i></div>`;
}
async function runSync(fromFile) {
  const out = $('#diff'); if (out) out.innerHTML = '<p class="note">Leyendo…</p>';
  const rows = [], bad = [], errs = [];
  try {
    if (fromFile) {
      let aoa; if (/\.(csv|tsv|txt)$/i.test(fromFile.name)) aoa = parseText(await fromFile.text());
      else { const X = await loadX(); const wb = X.read(await fromFile.arrayBuffer()); aoa = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }) }
      const r = rowsFromAoa(aoa, fromFile.name); if (r.err) errs.push(r.err); else { rows.push(...r.rows); bad.push(...r.bad) }
    } else {
      for (const [i, u] of (S.aj.sheets || []).entries()) {
        try { const r = rowsFromAoa(parseText(await fetchSheet(u) + '\n'), `Hoja ${i + 1}`); if (r.err) errs.push(r.err); else { rows.push(...r.rows); bad.push(...r.bad) } }
        catch (err) { errs.push(`Hoja ${i + 1}: ${err.message}`) }
      }
    }
  } catch (err) { errs.push(err.message) }
  S.diff = computeDiff(rows, bad, errs); S.diff.fromFile = !!fromFile;
  if (S.tab !== 'hoja') { S.tab = 'hoja'; refresh() } else $('#diff').innerHTML = diffHTML(S.diff);
}
async function applyDiff() {
  const d = S.diff; if (!d) return; d.prune = !!$('#dPrune')?.checked;
  const btn = root.querySelector('[data-act=apply]'); btn.disabled = true;
  const msg = $('#aMsg'), prog = $('#aProg'); const errs = [];
  for (const b of d.brands) {
    msg.textContent = `Guardando ${b.marca}…`;
    try {
      await mutate(b.marca, old => {
        const om = new Map(old.map(p => [String(p.codigo), p]));
        const keep = d.prune ? [] : old.filter(p => !b.rows.some(r => String(r.codigo) === String(p.codigo)));
        return [...keep, ...b.rows.map(r => { const o = om.get(String(r.codigo)); return mergeRow(o, r) })];
      });
    } catch (err) { errs.push(`${b.marca}: ${A.errMsg(err)}`) }
  }
  const fotos = d.brands.flatMap(b => b.fotos.map(([c, u]) => [b.marca, c, u]));
  if (fotos.length) {
    if (!A.CLD_OK && !window.__FAKE_CLD) errs.push('Hay fotos por importar pero falta configurar Cloudinary.');
    else {
      prog.hidden = false; let ok = 0;
      const fe = await pool(fotos, 4, async ([marca, c, u]) => { const im = await importRemote(u); queueImg(marca, c, { ...im, src: u }, false); ok++ }, (n, t) => { prog.firstChild.style.width = (n / t * 100) + '%'; msg.textContent = `Importando fotos ${n} de ${t}…` });
      await flushImgs();
      if (fe.length) errs.push(`${fe.length} fotos no se pudieron importar (¿están compartidas públicamente?): ${fe.slice(0, 3).map(x => x[0][1]).join(', ')}`);
    }
  }
  if (!d.fromFile) { try { await A.setAjustes({ lastSync: Date.now() }); S.aj.lastSync = Date.now() } catch (err) { } }
  msg.innerHTML = errs.length ? `<span class="bad">${e(errs.join(' · '))}</span>` : '<span class="ok">Listo: el catálogo ya está actualizado.</span>';
  S.diff = null; setTimeout(() => { if (S.tab === 'hoja' && !errs.length) { const x = $('#diff'); if (x) x.innerHTML = '<p class="ok">✓ Catálogo actualizado ' + e(when(Date.now())) + '</p>' } }, 600);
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
function queueImg(marca, code, im, replace, n = 1) { ((pend[marca] ??= {})[code] ??= { replace, list: [] }).list.push({ n, im }); clearTimeout(flushT); flushT = setTimeout(flushImgs, 1200) }
async function flushImgs() {
  clearTimeout(flushT); const jobs = Object.entries(pend); for (const k of Object.keys(pend)) delete pend[k];
  await Promise.all(jobs.map(([marca, codes]) => mutate(marca, prods => prods.map(p => {
    const a = codes[String(p.codigo)]; if (!a) return p;
    const neu = a.list.sort((x, y) => x.n - y.n).map(x => x.im);
    return { ...p, imgs: a.replace ? neu : [...(p.imgs || []), ...neu] };
  })).catch(err => toast('No se guardaron fotos de ' + marca + ': ' + A.errMsg(err), true))));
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
function matchFile(file, defBrand) {
  const path = (file._path || file.webkitRelativePath || file.name).split('/').filter(Boolean);
  const segs = path.slice(0, -1);
  const brand = brands().find(b => segs.some(s => A.slug(s) === A.slug(b))) || defBrand;
  const base = file.name.replace(/\.[^.]+$/, '');
  const flat = s => A.norm(s).replace(/[^a-z0-9]+/g, '');
  const list = prodsOf(brand);
  const byTok = t => list.filter(p => { const c = flat(p.codigo); return c && t.includes(c) });
  const toks = A.norm(base).split(/[^a-z0-9]+/).filter(Boolean);
  let hits = byTok(toks); if (!hits.length) hits = list.filter(p => flat(p.codigo) === flat(base));
  if (!hits.length) { for (const s of [...segs].reverse()) { hits = list.filter(p => flat(p.codigo) === flat(s)); if (hits.length) break } }
  return { brand, hits, n: +(base.match(/[_\-\s(]+(\d{1,2})\)?$/)?.[1] || 1) };
}
let bulkRun = 0;
async function bulk(files) {
  files = files.filter(isImg).sort((a, b) => (a._path || a.webkitRelativePath || a.name).localeCompare(b._path || b.webkitRelativePath || b.name, 'es', { numeric: true }));
  if (!files.length) return;
  if (S.tab !== 'fotos') { S.tab = 'fotos'; refresh() }
  const def = $('#fBrand').value, replace = $('#fReplace').checked, run = ++bulkRun;
  const plan = files.map((f, i) => ({ f, i: run + '-' + i, ...matchFile(f, def) }));
  const ok = plan.filter(x => x.hits.length), no = plan.filter(x => !x.hits.length);
  const firstReplace = new Set();
  $('#fList').insertAdjacentHTML('afterbegin', plan.map(x => `<div class="qi" id="q${x.i}"><span class="qs">${x.hits.length ? '⏳' : '⚠️'}</span><span class="qn">${e(x.f._path?.slice(1) || x.f.webkitRelativePath || x.f.name)}</span><span class="qm">${x.hits.length ? e(x.brand) + ' · ' + x.hits.map(h => e(h.codigo)).join(', ') : `<select data-assign="${x.i}" class="sel"><option value="">Asignar a…</option>${prodsOf(x.brand).map(p => `<option value="${e(p.codigo)}">${e(p.codigo)} · ${e(p.nombre)}</option>`).join('')}</select>`}</span></div>`).join(''));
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
        for (const p of x.hits) { const key = x.brand + '|' + p.codigo; const rep = replace && !firstReplace.has(key); firstReplace.add(key); queueImg(x.brand, String(p.codigo), im, rep, x.n) }
        row.querySelector('.qs').textContent = '✅';
      } catch (err) { row.querySelector('.qs').textContent = '❌'; row.querySelector('.qm').insertAdjacentHTML('beforeend', ` <span class="bad">${e(err.message)}</span>`) }
    }, () => { done++; sum() });
    await flushImgs();
  };
  await go(ok);
}
async function addTo(code, files) {
  const b = S.brand; files = files.filter(isImg); if (!files.length) return;
  busy[code] = (busy[code] || 0) + files.length; drawRows();
  const errs = await pool(files, 2, async f => { const { im } = await uploadOne(f); queueImg(b, String(code), im, false) }, () => { busy[code]--; });
  await flushImgs(); delete busy[code]; drawRows();
  if (errs.length) toast(`${errs.length} foto(s) no se subieron: ${errs[0][1].message}`, true); else toast(`${files.length} foto(s) agregadas a ${code}`);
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
const toAoa = l => [COLS, ...l.map(p => [p.marca, p.codigo, p.nombre, p.linea || '', A.catOf(p), A.tagsOf(p).join('; '), A.ALL.some(x => x !== p && x.marca === p.marca && x.conjunto && x.conjunto === p.conjunto) ? p.conjunto : '', (p.desc || []).join(' | '), p.tallas || '', (p.colores || []).map(c => c.n).join('; '), p.precio ?? '', p.precioMay ?? '', p.agotado ? 'sí' : [...(p.agotadoColores || []), ...(p.agotadoTallas || [])].join('; '), p.oculto ? 'sí' : '', p.orden ?? '', ''])];
const TPL = [COLS, ['Jacky Form', '10370', 'Strapless de encaje', 'Sensual', 'Strapless', 'Encaje; Sin realce; Varillas', '10370', 'Copa sin realce con forro de algodón | Varillas laterales | Tirantes removibles', '32-34-36-38', 'Blanco; Negro; Vino Oscuro #5c1d2a; Arena', 59.9, 45, 'Negro; 38', '', 1, ''], ['Jacky Form', '10040', 'Hilo Romántico', 'Sensual', 'Hilo', 'Encaje; Algodón', '10370', 'Silueta descaderada con encaje suave | 100% algodón y blonda', 'S-M-L', 'Blanco; Arena; Rojo', 19.9, '', '', '', 2, ''], ['Otra Marca', 'A-201', 'Bralette Luna', 'Bralette', '', '', '', 'Encaje elástico | Sin aro', 'S-M-L-XL', 'Negro; Lila', 49, '', 'sí', '', 1, 'https://drive.google.com/file/d/ID_DE_TU_FOTO/view']];
let toastT;
function toast(t, bad) { const el = $('#toast'); el.textContent = t; el.className = 'toast show' + (bad ? ' badbg' : ''); clearTimeout(toastT); toastT = setTimeout(() => el.className = 'toast', 4200) }
let delArm = '';

// ======================= eventos =======================
function bind() {
  root.addEventListener('click', async ev => {
    const t = ev.target.closest('button,a[data-go]'); if (!t) return; const D = t.dataset;
    if (D.tab) { S.tab = D.tab; refresh(); $('.main').scrollTop = 0 }
    else if (D.go) { S.tab = D.go; if (D.missing) S.fil = 'nofoto'; if (D.fil) S.fil = D.fil; refresh() }
    else if (t.id === 'pClose') close();
    else if (t.id === 'pLogout') { A.logout(); close() }
    else if (D.act === 'saveLinks') {
      const urls = $('#sheetUrls').value.split(/\s+/).map(s => s.trim()).filter(Boolean);
      const badU = urls.filter(u => !sheetUrls(u).length); if (badU.length) { toast('Este enlace no es de Google Sheets: ' + badU[0], true); return }
      try { await A.setAjustes({ sheets: urls }); S.aj.sheets = urls; toast('Hoja vinculada'); vHoja(); if (urls.length) runSync() } catch (err) { toast(A.errMsg(err), true) }
    }
    else if (D.act === 'sync') runSync();
    else if (D.act === 'apply') applyDiff();
    else if (D.act === 'tpl') xlsxSave('plantilla-catalogo.xlsx', TPL);
    else if (D.act === 'exp') xlsxSave('productos-catalogo.xlsx', toAoa(A.ALL));
    else if (D.act === 'seed') { t.disabled = true; try { await mutate('Jacky Form', () => A.SEED.filter(p => p.marca === 'Jacky Form').map(({ marca, ...p }) => p)); toast('Jacky Form cargada') } catch (err) { t.disabled = false; toast(A.errMsg(err), true) } }
    else if (D.expb) xlsxSave(`productos-${A.slug(D.expb)}.xlsx`, toAoa(A.ALL.filter(p => p.marca === D.expb)));
    else if (D.delb) {
      if (delArm !== D.delb) { delArm = D.delb; t.classList.add('go'); t.textContent = `Confirmar: quitar ${A.ALL.filter(p => p.marca === D.delb).length} modelos`; return }
      delArm = ''; try { await A.deleteBrand(D.delb); toast('Marca quitada') } catch (err) { toast(A.errMsg(err), true) }
    }
    else if (D.up || D.down) {
      const bs = brands(), i = bs.indexOf(D.up || D.down), j = D.up ? i - 1 : i + 1; [bs[i], bs[j]] = [bs[j], bs[i]];
      try { for (const [n, b] of bs.entries()) { const cur = A.BR[A.slug(b)]; if (cur && cur.orden !== n + 1) await A.saveBrand(b, cur.productos || [], { orden: n + 1 }) } } catch (err) { toast(A.errMsg(err), true) }
    }
    else if (D.edit !== undefined) { S.edit = S.edit === D.edit ? null : D.edit; drawRows() }
    else if (D.bulk) bulkEdit(D.bulk);
    else if (D.qtag) { const f = t.closest('form'), inp = f.querySelector('[name=etiquetas]'); const cur = inp.value.split(/\s*[,;]\s*/).filter(Boolean); const i = cur.indexOf(D.qtag); i >= 0 ? cur.splice(i, 1) : cur.push(D.qtag); inp.value = cur.join(', '); t.classList.toggle('on', i < 0) }
    else if (D.del !== undefined || D.star !== undefined) {
      const i = +(D.del ?? D.star), code = D.code;
      await mutate(S.brand, ps => ps.map(p => { if (String(p.codigo) !== code) return p; const im = [...(p.imgs || [])]; const [x] = im.splice(i, 1); if (D.star !== undefined) im.unshift(x); return { ...p, imgs: im } })).catch(err => toast(A.errMsg(err), true));
    }
  });
  root.addEventListener('submit', ev => { const f = ev.target.closest('form[data-save]'); if (f) { ev.preventDefault(); saveEditor(f) } });
  root.addEventListener('change', ev => {
    if (ev.target.id === 'sheetFile' && ev.target.files[0]) { runSync(ev.target.files[0]); ev.target.value = '' }
    if (ev.target.id === 'dPrune' && S.diff) S.diff.prune = ev.target.checked;
    if (ev.target.classList.contains('bsel')) S.brand = ev.target.value;
  });
  document.addEventListener('paste', ev => {
    if (root.hidden) return; const fs = [...(ev.clipboardData?.files || [])].filter(isImg); if (!fs.length) return;
    ev.preventDefault();
    if (S.tab === 'productos' && S.active) addTo(S.active, fs); else bulk(fs);
  });
  addEventListener('keydown', ev => { if (ev.key === 'Escape' && !root.hidden && !document.querySelector('dialog[open]')) close() });
}

// ======================= plantilla y estilos =======================
const SHELL = `
<div class="pbar"><b class="pt">Panel</b><nav class="tabs">
  <button data-tab="inicio">Inicio</button><button data-tab="hoja">Hoja de Google</button><button data-tab="fotos">Fotos</button><button data-tab="productos">Modelos</button><button data-tab="marcas">Marcas</button>
</nav><span class="note who" id="who"></span><button class="btn ghost" id="pLogout">Salir</button><button class="btn" id="pClose">Ver catálogo</button></div>
<div class="main"><div class="inner">
  <section class="pv" id="v-inicio"></section><section class="pv" id="v-hoja" hidden></section><section class="pv" id="v-fotos" hidden></section>
  <section class="pv" id="v-productos" hidden></section><section class="pv" id="v-marcas" hidden></section>
</div></div><div class="toast" id="toast" role="status"></div>`;
const CSS = `
#panel{position:fixed;inset:0;z-index:50;background:var(--bg);display:flex;flex-direction:column}
#panel[hidden]{display:none}
#panel .pbar{flex:none;display:flex;align-items:center;gap:10px;padding:10px 20px;background:var(--wine);color:#fff;flex-wrap:wrap}
#panel .pt{font:600 26px "Cormorant Garamond",serif;color:#f1cf8c;margin-right:6px}
#panel .tabs{display:flex;gap:2px;overflow-x:auto;flex:1}
#panel .tabs button{flex:none;border:0;background:none;color:#f6dce3;min-height:44px;padding:0 14px;border-radius:999px;font-weight:500;white-space:nowrap}
#panel .tabs button[aria-current=page]{background:#fff;color:#7b1d3a}
#panel .pbar .btn{background:#fff;color:#7b1d3a;border-color:#fff}#panel .pbar .btn.ghost{background:none;color:#fff;border-color:#f6dce3}
#panel .who{color:#f0cdd6}
#panel .main{flex:1;min-height:0;overflow:auto}#panel .inner{max-width:1100px;margin:0 auto;padding:24px 20px 60px}
#panel h2{font-size:38px;margin-bottom:14px}#panel h3{font:600 18px Jost,sans-serif;margin:0}
#panel .card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 20px;margin:14px 0;display:flex;flex-direction:column;gap:12px}
#panel details.card{display:block}#panel details summary{cursor:pointer;min-height:30px}
#panel .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}#panel .row.sb{justify-content:space-between}#panel .row.center{justify-content:center}
#panel .note{color:var(--mute);font-size:14px;margin:0}#panel .lbl{font-size:13px;color:var(--mute);font-weight:500;margin:0}
#panel .ok{color:var(--ok)}#panel .bad{color:var(--bad);margin:0}#panel .warn{color:var(--gold);margin:0}#panel .mute{color:var(--mute)}
#panel textarea,#panel .inp,#panel .sel{border:1px solid var(--line);border-radius:12px;background:var(--bg);padding:10px 12px;font-size:16px;color:var(--ink)}
#panel textarea{width:100%;font:14px/1.4 ui-monospace,monospace}#panel .sel,#panel .inp{min-height:44px}#panel .inp{flex:1;min-width:180px}
#panel .chk{display:flex;gap:8px;align-items:center;font-size:14px;min-height:44px}#panel .chk input{width:20px;height:20px;accent-color:var(--wine)}
#panel .ol{margin:0;padding-left:20px;color:var(--mute);font-size:15px}
#panel .lnk{color:var(--wine);font-weight:500}#panel .lnkb{border:0;background:none;color:var(--wine);text-decoration:underline;padding:0;font-size:14px}
#panel label.btn input,#panel label.up input,#panel .addf input{display:none}
#panel .up{border:1px dashed var(--line);border-radius:999px;min-height:44px;padding:0 16px;display:inline-flex;align-items:center;color:var(--mute);font-size:14px;cursor:pointer}
#panel .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:18px}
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
#panel .tools .sel{min-width:160px}
#panel .plist{display:flex;flex-direction:column;gap:8px;margin-top:10px}
#panel .prow{display:grid;grid-template-columns:minmax(150px,260px) 1fr;gap:14px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;outline:0}
#panel .prow.act{border-color:var(--wine);box-shadow:0 0 0 1px var(--wine)}#panel .prow.over{background:var(--blush);border-style:dashed;border-color:var(--wine)}
#panel .pinfo{display:flex;flex-direction:column}#panel .pinfo .cd{font-size:13px;color:var(--gold);font-weight:600}#panel .pinfo small{color:var(--mute)}
#panel .pimgs{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#panel .pimgs figure{margin:0;position:relative;width:64px;height:80px;border-radius:10px;overflow:hidden;background:var(--blush)}
#panel .pimgs figure:first-child{box-shadow:0 0 0 2px var(--gold)}
#panel .pimgs img{width:100%;height:100%;object-fit:cover}
#panel .pimgs figure button{position:absolute;top:3px;width:24px;height:24px;border-radius:50%;border:0;background:rgba(0,0,0,.6);color:#fff;font-size:12px;line-height:1;padding:0}
#panel .pimgs figure button[data-star]{left:3px;color:#f1cf8c}#panel .pimgs figure button[data-del]{right:3px}#panel .pimgs figure button:disabled{display:none}
#panel .addf{min-height:44px;padding:0 14px;border-radius:12px;border:1px dashed var(--wine);color:var(--wine);display:inline-flex;align-items:center;cursor:pointer;font-weight:500;font-size:14px}
#panel .addf.cam{border-color:var(--line);color:var(--mute)}@media(hover:hover){#panel .addf.cam{display:none}}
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
#panel .prow{grid-template-columns:auto minmax(150px,280px) 1fr}#panel .prow.hid{opacity:.6}
#panel .pick input{width:22px;height:22px;accent-color:var(--wine)}#panel .selall{margin-top:6px}
#panel .badges{display:flex;gap:4px;flex-wrap:wrap;margin:3px 0}#panel .bdg{font-size:12px;padding:1px 8px;border-radius:999px;background:var(--blush);color:var(--wine);font-weight:500}
#panel .bdg.auto{background:none;border:1px dashed var(--line);color:var(--mute)}#panel .bdg.pr{background:none;border:1px solid var(--line);color:var(--ink)}#panel .bdg.out{background:var(--ink);color:var(--bg)}#panel .bdg.hidb{background:var(--gold);color:#fff}
#panel .edb{border-style:solid;border-color:var(--line);color:var(--ink);background:none}
#panel .ped{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;border-top:1px solid var(--line);padding-top:12px}
#panel .ped label{display:flex;flex-direction:column;gap:4px}#panel .ped .chk{flex-direction:row}#panel .ped .wide{grid-column:1/-1}
#panel .qtags{display:flex;gap:6px;flex-wrap:wrap}#panel .tgb{border:1px solid var(--line);background:none;border-radius:999px;padding:0 10px;min-height:32px;font-size:13px;color:var(--mute)}#panel .tgb.on{background:var(--wine);border-color:var(--wine);color:var(--on)}
#panel .offs{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}#panel .offc{flex-direction:row!important;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:4px 10px;font-size:13px;cursor:pointer}#panel .offc input{accent-color:var(--bad)}
#panel .bulk{position:sticky;top:0;z-index:2;display:flex;gap:10px;flex-wrap:wrap;align-items:center;background:var(--card);border:1px solid var(--wine);border-radius:14px;padding:10px 12px;margin:10px 0;box-shadow:0 8px 20px -12px rgba(0,0,0,.3)}
#panel .bulk .bg{display:flex;gap:4px;align-items:center}#panel .btn.sm{min-height:38px;padding:0 12px;font-size:14px}#panel .inp.sm{min-height:38px;min-width:0;width:130px;padding:6px 10px;font-size:15px}
@media(max-width:700px){#panel .prow{grid-template-columns:auto 1fr}#panel .pimgs{grid-column:1/-1}}
#panel .toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,40px);opacity:0;background:var(--ink);color:var(--bg);padding:12px 18px;border-radius:12px;font-size:15px;transition:.25s;pointer-events:none;max-width:90vw}
#panel .toast.show{opacity:1;transform:translate(-50%,0)}#panel .toast.badbg{background:var(--bad);color:#fff}
@media(max-width:700px){#panel .pbar{padding:8px 12px}#panel .tabs{order:3;flex-basis:100%}#panel .who{display:none}#panel .prow{grid-template-columns:1fr}#panel h2{font-size:30px}#panel .qi{grid-template-columns:24px 1fr}#panel .qm{grid-column:2}}
`;

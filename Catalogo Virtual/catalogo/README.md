# Catálogo multimarca 2026

Catálogo web de lencería con varias marcas. Los clientes filtran por marca, línea, color y talla, y arman su pedido. Tú lo administras desde el mismo sitio: subes una hoja de Excel o Google Sheets con los productos y las fotos, que se optimizan solas.

**Cómo funciona (todo con planes gratuitos):**

| Pieza | Servicio | Para qué |
|---|---|---|
| Código | GitHub | Guarda estos archivos |
| Sitio web | Cloudflare Pages | Publica el catálogo y lo actualiza solo cuando cambias algo en GitHub |
| Productos | Firebase Firestore | Guarda marcas y productos (una ficha por marca) |
| Ingreso | Firebase Authentication | Solo tus correos de Google pueden administrar |
| Fotos | Cloudinary | Guarda y entrega todas las fotos, ya optimizadas en WebP |

Tiempo total aproximado: **30–40 minutos**, una sola vez.

---

## Paso 1 · Firebase (datos e ingreso)

1. Entra a **https://console.firebase.google.com** con tu cuenta de Google y pulsa **Crear un proyecto**. Ponle un nombre, por ejemplo `catalogo-2026`. Puedes desactivar Google Analytics. Pulsa **Crear proyecto**.
2. **Base de datos:** en el menú izquierdo entra a **Compilación → Firestore Database** y pulsa **Crear base de datos**.
   - Ubicación: elige la más cercana a tus clientes, por ejemplo `southamerica-east1 (São Paulo)`. Esta elección no se puede cambiar después.
   - Elige **Iniciar en modo de producción** y pulsa **Crear**.
3. **Reglas de seguridad:** dentro de Firestore abre la pestaña **Reglas**. Borra todo lo que haya, pega el contenido del archivo **`firestore.rules`** y cambia `tucorreo@gmail.com` por tu correo de Google. Si son varios administradores: `['ana@gmail.com', 'luis@gmail.com']`. Pulsa **Publicar**.
4. **Ingreso con Google:** entra a **Compilación → Authentication**, pulsa **Comenzar**, elige **Google**, actívalo, selecciona tu correo de asistencia y pulsa **Guardar**.
5. **Datos de conexión:** pulsa el engranaje ⚙ → **Configuración del proyecto**. En **Tus apps** pulsa el ícono **`</>`** (Web), ponle un apodo, *no* marques Firebase Hosting y pulsa **Registrar app**. Verás un bloque `firebaseConfig` con `apiKey`, `authDomain`, etc. **Déjalo abierto**, lo usarás en el paso 3.

> Estos datos de `firebaseConfig` son públicos por diseño. La seguridad la dan las reglas del punto 3.

## Paso 2 · Cloudinary (fotos)

1. Crea una cuenta gratis en **https://cloudinary.com** (no pide tarjeta).
2. En el **Dashboard** copia tu **Cloud name**.
3. Pulsa el engranaje ⚙ **Settings → Upload → Upload presets → Add upload preset**:
   - **Signing mode:** `Unsigned`
   - **Folder:** `catalogo`
   - Si aparece **Allowed formats**, pon `webp, jpg, png`.
   - Pulsa **Save** y copia el **nombre del preset**.

> El nombre del preset queda visible en el sitio. Si algún día ves fotos extrañas en tu Cloudinary, cambia el nombre del preset y actualízalo en `config.js`.

## Paso 3 · Completar `config.js`

Abre **`config.js`** con el Bloc de notas y reemplaza cada `PEGA_AQUI`:

- `firebase`: los 6 valores del bloque `firebaseConfig` del paso 1.5.
- `admins`: tu correo de Google, el mismo que pusiste en las reglas.
- `cloudinary`: tu **Cloud name** y el **nombre del preset**.
- `whatsapp` (opcional): tu número con código de país, sin `+` ni espacios, por ejemplo `51987654321`. Así aparece el botón **Enviar por WhatsApp** en el pedido.

Guarda el archivo.

## Paso 4 · GitHub (guardar los archivos)

1. Crea una cuenta en **https://github.com**.
2. Pulsa **+ → New repository**. Nombre: `catalogo`. Elige **Public** o **Private** (Cloudflare funciona con ambos). Pulsa **Create repository**.
3. Pulsa el enlace **uploading an existing file**, arrastra los 8 archivos de esta carpeta (`index.html`, `app.js`, `admin.js`, `config.js`, `data.json`, `_headers`, `firestore.rules`, `README.md`) y pulsa **Commit changes**.

## Paso 5 · Cloudflare Pages (publicar)

1. Crea una cuenta gratis en **https://dash.cloudflare.com**.
2. Entra a **Workers & Pages → Create → Pages → Connect to Git**.
3. Autoriza a Cloudflare a ver tu GitHub y elige el repositorio **catalogo**. Pulsa **Begin setup**.
4. Configuración de compilación:
   - **Framework preset:** `None`
   - **Build command:** déjalo vacío
   - **Build output directory:** `/`
5. Pulsa **Save and Deploy**. En un minuto tendrás tu enlace, por ejemplo `https://catalogo-xyz.pages.dev`.

Desde ahora, **cada cambio que hagas en GitHub se publica solo**.

## Paso 6 · Autorizar tu enlace en Firebase

Sin esto, el botón **Ingresar** no funciona.

1. En Firebase ve a **Authentication → Settings (Configuración) → Dominios autorizados**.
2. Pulsa **Agregar dominio** y escribe tu dominio de Cloudflare **sin `https://`**, por ejemplo `catalogo-xyz.pages.dev`. Si luego conectas un dominio propio, agrégalo también.

## Paso 7 · Primer uso

1. Abre tu enlace, pulsa **Ingresar** y elige tu cuenta de Google.
2. Pulsa **Administrar**: se abre el **Panel**. A la izquierda (abajo en el celular) tienes 5 secciones: **Inicio, Modelos, Fotos, Hoja de Google y Marcas**.
   - **Inicio** te dice qué falta: modelos sin foto, categorías por revisar o modelos sin precio. Cada aviso tiene un botón que te lleva directo.
   - Arriba hay un **buscador**: escribe un código o nombre y abre el modelo al instante.
   - Todo se **guarda solo**. Arriba a la derecha verás «Guardando…» y luego «✓ Guardado».
   - Si te equivocas, el aviso de abajo tiene **Deshacer**.
3. En **Marcas** pulsa **Cargar Jacky Form** si aún no la tienes.

## Paso 8 · Vincular tu hoja de Google Sheets

1. Prepara tu hoja: en el panel, sección **Hoja de Google**, usa **Descarga la plantilla** o **exporta los productos actuales**. Luego, en Google Sheets, usa **Archivo → Importar → Subir**.
2. En Google Sheets pulsa **Compartir → Acceso general → Cualquier persona con el enlace → Lector**. Después pulsa **Copiar enlace**.
3. En el panel, pega el enlace y pulsa **Guardar y sincronizar**. Puedes vincular varias hojas, una por línea (por ejemplo, una por marca).
4. Verás qué modelos son **nuevos**, cuáles **cambian** y cuáles **ya no están** en la hoja. Revisa y pulsa **Aplicar cambios**.
5. Cada vez que edites la hoja, vuelve al panel y pulsa **Sincronizar**.

> Los modelos que ya no están en la hoja solo se quitan si marcas esa casilla. Las fotos se conservan siempre.

## Paso 9 · Subir fotos rápido

Tienes dos caminos y puedes usar ambos:

**A. En bloque (sección Fotos).** Suelta fotos, una carpeta o un **.zip**. Cada foto se vincula sola a su modelo por el nombre del archivo:
- con el **SKU** o el código de la columna **Imagen** de tu hoja: `JF10026TS-Aza.jpg` → modelo 10026, color Azalea;
- con el **código del modelo**: `10370.jpg`, `10370_2.jpg`, `LM-10_negro.jpg` o una carpeta llamada `10370`;
- si el nombre trae un color del modelo («negro», «Aza»), la foto queda asociada a ese color.

¿Tus fotos están en Google Drive? Abre la carpeta, pulsa **Descargar** (Drive la baja como .zip) y suelta el .zip tal cual. Las que no se reconozcan aparecen con un menú para asignarlas a mano.

**C. Una carpeta de Google Drive por marca (la más cómoda).** En **Fotos → Carpetas de Google Drive por marca** pegas el enlace de la carpeta de cada marca y pulsas **Guardar enlaces**. Luego, cada vez que agregues fotos a Drive, pulsa **Buscar fotos nuevas**: el panel revisa la carpeta y sus subcarpetas, reconoce el modelo por el nombre del archivo o de su carpeta (mismas reglas que en A), te muestra cuántas son nuevas y cuáles no reconoció (puedes asignarlas a mano), y con **Importar** las trae ya reducidas. Las que ya importaste no se repiten.

Necesita una clave de Google (una sola vez):
1. En **console.cloud.google.com** elige tu proyecto de Firebase.
2. Busca **Google Drive API** → **Habilitar**.
3. **APIs y servicios → Credenciales → Crear credenciales → Clave de API**.
4. Edita la clave: en **Restricciones de aplicaciones** elige **Sitios web** y agrega `https://TU-SITIO.pages.dev/*`; en **Restricciones de API** elige solo **Google Drive API**. Guarda.
5. Copia la clave (empieza con «AIza») y pégala en el panel, en la misma sección. (También puedes ponerla en `config.js` como `driveApiKey: "AIza…",`.)

Las carpetas deben estar compartidas como **Cualquier persona con el enlace → Lector**.

**B. Desde los enlaces de tu hoja.** Si una columna tiene enlaces públicos de Google Drive o de imágenes web, al sincronizar verás «Importar N fotos desde los enlaces». Se suben solas a Cloudinary (hasta 3 por modelo) y quedan asociadas al color de esa fila. Los archivos de Drive deben estar compartidos como «Cualquier persona con el enlace».

**Modelo por modelo (sección Modelos).** Arrastra una foto sobre la tarjeta, o ábrelo y pulsa **+ Agregar** (o pega con **Ctrl + V**). En el celular aparece **Cámara**. Con ‹ › cambias el orden (la primera es la principal) y ✕ la quita.

En el catálogo, al elegir un color se muestra la foto de ese color si la tiene.

Las fotos que subes (caminos A y modelo por modelo) se reducen a WebP antes de subir (de 3–5 MB a unos 50–150 KB). Las que vienen de enlaces se guardan en su tamaño original, pero al cliente siempre le llega una versión liviana. Para que también ocupen poco espacio en Cloudinary: **Settings → Upload → tu preset `catalogo_pg` → Edit → Transform → Incoming transformation** → escribe `c_limit,w_1600,q_auto` y guarda.

---

## Columnas de la hoja

| Columna | Obligatoria | Ejemplo |
|---|---|---|
| marca | ✔ | Jacky Form |
| codigo | ✔ | 10370 |
| nombre | ✔ | Strapless de encaje |
| linea | | Sensual |
| categoria | | Brasier, Tanga, Faja… Vacía = se detecta sola por el nombre |
| etiquetas | | Encaje; Sin aro; Algodón |
| conjunto | | 10370 (mismo valor en las prendas que van juntas) |
| descripcion | | Copa sin realce \| Varillas laterales (separa con `\|`) |
| tallas | | 32-34-36-38 o S-M-L |
| colores | | Blanco; Negro; Vino Oscuro #5c1d2a (el código de color es opcional) |
| precio | | 59.90 |
| precio_mayor | | 45 |
| agotado | | `sí` (todo el modelo) · `Negro; XL` (solo esos colores o tallas) · `no` |
| oculto | | `sí` lo esconde del catálogo sin borrarlo |
| orden | | 1, 2, 3… |
| fotos | | Enlaces públicos separados por espacio o «;» |

- Sincronizar la hoja **actualiza** los productos y **conserva sus fotos**.
- Si una celda de **categoria, etiquetas, precio, precio_mayor, agotado u oculto** está vacía, se conserva lo que editaste en el panel. Si tiene datos, manda la hoja.

## Categorías, etiquetas y modelos similares

- Cada modelo tiene una **categoría** (tipo de prenda) y **etiquetas** (encaje, sin aro, control…). Si no las pones, se detectan solas por el nombre y la descripción. En el panel aparecen marcadas como «auto».
- En el catálogo, los clientes filtran por **Tipo de prenda** y **Características** (todas las marcas juntas). En cada ficha ven **Modelos similares**: primero los de la misma categoría con más etiquetas, colores y tallas en común.
- Para corregirlas: en el panel, sección **Modelos**:
  - **Toca un modelo** y se abre su ficha a la derecha. Toca la categoría correcta o **Confirmar**, y activa o desactiva etiquetas con un toque. Con ‹ › pasas al modelo anterior o siguiente sin cerrar.
  - En la misma ficha cambias precio, disponibilidad (toca un color o talla para marcarlo agotado), visibilidad, nombre, línea, tallas, descripción y colores. También puedes **Duplicar** o **Eliminar** el modelo.
  - **Varios a la vez**: marca las casillas ☐ (o «Seleccionar los…») y usa la barra que aparece abajo: categoría, etiqueta, precio, agotar, disponible, ocultar, mostrar o eliminar.
  - Los filtros **Sin foto, Por revisar, Sin precio, Agotados y Ocultos** te muestran lo pendiente.
  - **+ Nuevo modelo** crea uno a mano (también de una marca nueva) sin usar la hoja.

## Ofertas, fotos por color, buscador y guía de tallas

- **Ofertas:** marca un modelo «En oferta» en su ficha del panel (puedes ponerle un texto: *2x1*, *Liquidación*, *-30%*), o usa la columna **oferta** de tu hoja, o selecciona varios y elige **Poner en oferta**. Aparece la pestaña **Ofertas** arriba y una etiqueta naranja en la tarjeta.
- **Tarjetas:** al pasar el cursor se ve la segunda foto. Si las fotos tienen color (por ejemplo `10290_vino-oscuro_1.jpg`), al tocar la bolita de ese color la tarjeta cambia a esa foto.
- **Buscador:** mientras escribes aparecen los modelos con foto, los tipos de prenda y las marcas. Usa ↑ ↓ y Enter.
- **Guía de tallas:** en cada ficha, junto a «Talla», hay un enlace a una tabla de medidas según el tipo de prenda y el público, con las tallas del modelo resaltadas. Si una marca tiene su propia tabla, súbela como foto en **Panel → Marcas**.
- **Precios:** el catálogo es de uso interno y no muestra precios. Si algún día los quieres, agrega `precios: true,` en `config.js`.

## Conjuntos

La pestaña **Conjuntos** (arriba, junto a Mujer / Varón / Niñas / Niños) muestra cada conjunto como una tarjeta propia («CONJUNTO · MARCA», con los códigos «10204 · 10251»). Cada prenda sigue teniendo también su tarjeta individual.

Un mismo código puede estar en **varios conjuntos**. Al buscar ese código salen todas las opciones: el modelo solo y cada conjunto del que forma parte. La ficha del modelo muestra «Forma conjunto con» y la tarjeta indica «◇ En N conjuntos».

Hay tres formas de crear conjuntos (puedes combinarlas):

1. **Hoja, columna `conjunto`:** escribe los códigos unidos con guion y separa cada conjunto con `;`. Ejemplo para el 10307: `10307-10314; 10306-10307`. Si pones la misma palabra o número en varias filas (forma antigua), también se agrupan.
2. **Panel → Modelos → abrir un modelo → Conjuntos:** escribe el código de la otra prenda y pulsa **Crear conjunto**. Desde ahí también puedes ponerle fotos propias (**+ Foto**) o quitarlo.
3. **Fotos con dos códigos en el nombre:** en Fotos (subida en bloque o .zip), un archivo `10204-10251_1.jpg` o una carpeta `10204-10251/` se guarda como foto del conjunto y lo crea si no existía.

Si un conjunto no tiene fotos propias, usa la foto de la primera prenda.

## Uso en tablet y como app

El catálogo se adapta a tablet en vertical y en horizontal, y también a celular y computadora.

- **App instalable (Android y Windows):**
  - **Tablet o celular Android (Chrome):** toca el botón **Instalar** arriba, o el menú ⋮ → «Instalar app» / «Agregar a pantalla principal».
  - **Windows (Chrome o Edge):** botón **Instalar** arriba, o el ícono de instalar en la barra de direcciones. Queda en el menú Inicio y la barra de tareas, en su propia ventana.
  - Guarda las fotos ya vistas para que carguen rápido aunque el wifi falle. Necesita `manifest.webmanifest`, `sw.js` y la carpeta `icons/` junto a `index.html`.
- **Botón «atrás» de Android:** cierra lo que esté abierto (foto ampliada, ficha, filtros, selección, editor o panel) en vez de salir del catálogo.
- **Windows:** la tecla `/` o `Ctrl + K` lleva al buscador; las flechas ← → pasan de modelo dentro de la ficha y `Esc` la cierra.
- **Modo mostrador** (botón con ícono de pantalla): oculta la portada y los botones de administración, pone fotos grandes y la ficha a pantalla completa con flechas para pasar de modelo. Mientras está activo, la pantalla no se apaga sola. Si nadie lo toca durante 4 minutos, vuelve solo al inicio. Se sale con «Salir del modo mostrador».
- **Fotos de las tarjetas:** con el dedo se deslizan hacia los lados para ver hasta 4 fotos del modelo. Con mouse, la segunda foto aparece al pasar el cursor.
- **Ficha:** deslizar la foto cambia de foto; deslizar el texto pasa al modelo anterior o siguiente; arrastrar la foto hacia abajo cierra la ficha. Tocar la foto la amplía: se puede pellizcar o tocar dos veces para acercar.
- **Tamaño de las fotos:** los tres botones junto a «Orden» cambian entre fotos grandes, normal y compacta. La tablet recuerda la elección.
- **Filtros:** en pantallas anchas puedes ocultar la barra lateral con «Ocultar filtros» para ver 4 columnas. En vertical, los filtros se abren como panel lateral (se cierra deslizando a la izquierda).
- **Mi selección fija al costado:** en tablet horizontal o computadora, «Fijar al costado» deja el pedido a la vista mientras sigues agregando.
- **Panel de administración:** en tablet usa un menú lateral angosto con íconos. En horizontal, la lista de modelos sigue visible junto al editor.

## Vincular una foto a un color

Hay tres formas (se pueden combinar):
1. **En el editor del modelo:** en cada foto aparece una píldora «Color…». Tócala y elige el color (por ejemplo «Negro»); para quitarlo elige «Sin color». Se guarda al instante.
2. **Por el nombre del archivo** al subir en bloque o en .zip: `10204 Negro.jpg`, `10204-negro-2.jpg` o el SKU (`JF10204T32-Neg.jpg`).
3. **En la hoja de Google:** una foto en la columna de fotos de la fila de ese color.

Qué hace en el catálogo:
- En la ficha, al elegir un color se muestra su foto; y al pasar a una foto con color, ese color queda elegido. La foto muestra su color arriba a la izquierda y las miniaturas llevan un puntito del color.
- En la lista, los puntitos de color de cada tarjeta cambian la foto.
- Si filtras por un color (por ejemplo «Negro»), las tarjetas muestran la foto de ese color cuando existe.

## Ficha de la prenda (diseño inmersivo)

Al abrir un modelo:
- **Foto grande a la izquierda**, con el contador «2 / 5», flechas ‹ › para pasar de foto y las miniaturas flotando abajo. Arriba a la derecha están «Ampliar» (zoom) y, si existe, «Pág. N» para ver la página del catálogo impreso.
- **A la derecha:** marca y línea, botones ‹ «3 de 120» › para pasar de modelo, «Ref.», el nombre en letra serif y las etiquetas de estado (Disponible / No disponible, Oferta, Conjunto, temporada).
- **Pestañas:** **Descripción**, **Detalles** (marca, línea, tipo, público, colores, tallas y etiquetas) y **Ajuste** (tallas y guía de tallas).
- **Colores en píldoras con su muestra**, tallas en casillas, cantidad, botón **Agregar a mi selección** y el **corazón ♡** para guardar en Favoritos.
- **Modelo anterior y siguiente a los costados:** en computadora y tablet horizontal aparecen dos tarjetas fuera de la ficha («‹ Anterior» y «Siguiente ›») con foto, nombre y código; en tablet vertical y celular quedan como una barra fija abajo. Siguen el orden y los filtros de la lista que estabas viendo.
- **Completa tu conjunto:** los conjuntos donde aparece la prenda, con botón «Ver conjunto».
- **Favoritos:** los modelos con ♡ aparecen arriba de la lista, junto a «Vistos recientemente». Se guardan en cada equipo.

## Rendimiento y funciones nuevas (auditoría)

Pruebas con 3 000 modelos y el procesador frenado 4 veces (como una tablet):
- **Abrir el editor de un modelo:** de 316 ms a unos 130 ms.
- **Escribir en el buscador (sugerencias):** de 107 ms a unos 30 ms.
- **Guardar un cambio en el editor:** de 960 ms a unos 600 ms.
- **Primera carga del catálogo:** de 1,03 s a unos 0,8 s.

Qué se cambió:
- Se recuerdan los cálculos repetidos (texto sin tildes, tipo de prenda y etiquetas automáticas, familias de color) en vez de rehacerlos en cada clic.
- Los contadores de los filtros se calculan en una sola pasada.
- El buscador espera a que termines de escribir antes de redibujar la lista.
- Las listas de categorías y etiquetas del panel se calculan una vez por cambio.
- Al guardar, la marca se convierte a texto una sola vez.
- Abrir la ficha o el editor ya no espera a la entrada del historial (botón atrás).

Funciones nuevas:
- **Búsqueda por palabras en cualquier orden**, en el catálogo y en el panel: «tanga negro» o «negro tanga».
- **Panel:** si un código no está en la marca elegida, aparece «También aparece en: Marca (N)» para saltar a esa marca.
- **Vistos recientemente:** fila con los últimos modelos abiertos, sobre la lista, con botón «Borrar».
- **Aviso sin internet:** «Sin internet: estás viendo lo último guardado».
- **Teclado en el panel (Windows):** ← → pasan de modelo en el editor.
- **Aviso al cerrar la pestaña** si todavía hay cambios guardándose.

## Velocidad de fotos

- **Ordenar fotos en el editor:** las flechas ‹ › cambian el orden al instante. Se guarda una sola vez, un segundo después del último toque. En la computadora también puedes **arrastrar** una foto a otra posición.
- **Fotos más livianas:** las fotos de Cloudinary se piden en formato automático (AVIF o WebP según el equipo). Suelen pesar entre 30 % y 50 % menos. La primera vez que se ve cada foto, Cloudinary la convierte; desde la segunda carga ya sale rápida.
- **Menos descargas:** en las tarjetas solo baja la foto principal. Las demás bajan cuando tocas, deslizas o pasas el mouse por la tarjeta. Las 6 primeras fotos de la lista se piden con prioridad.
- **Ficha:** muestra primero la miniatura (ya descargada) y la cambia por la foto grande cuando termina de bajar. Al tocar una tarjeta, la foto grande empieza a bajar antes de que se abra la ficha.
- **App instalada:** las fotos ya vistas quedan guardadas en el equipo y la siguiente vez cargan sin internet.

**Eliminar o desvincular un conjunto:** en Modelos, abre el modelo y ve a la sección **Conjuntos**. Cada conjunto tiene dos opciones:
- **Eliminar conjunto:** deja de aparecer en el catálogo, aunque venga de la hoja (columna `conjunto`) o de una foto. Volver a sincronizar la hoja no lo trae de vuelta.
- **Desvincular este modelo** (solo en conjuntos de 3 o más prendas): saca solo ese código y el conjunto sigue con las demás prendas.

**Pestaña Conjuntos (panel):** en el menú lateral, debajo de Modelos, ves todos los conjuntos de la marca en una sola pantalla. Puedes buscarlos por código o nombre y filtrarlos (con o sin fotos propias, eliminados). Desde ahí creas uno nuevo («+ Nuevo conjunto», con códigos separados por coma), le pones nombre, subes, ordenas o quitas fotos, lo eliminas o lo restauras. Al tocar el código de una prenda se abre su ficha de edición.

**Fotos del conjunto:** en la misma sección, cada conjunto muestra sus fotos propias con ‹ › para ordenarlas (la primera es la principal) y ✕ para quitar la que no va (aparece «Deshacer» por unos segundos). «+ Foto» funciona también en los conjuntos que vienen de la hoja.

Los conjuntos eliminados quedan en «N conjuntos eliminados con este modelo», con el botón **Restaurar**. Justo después de eliminar también aparece **Deshacer**.

## Dónde se ve el SKU

- **Panel → Modelos → abrir un modelo → «Disponibilidad y SKU»:** tabla de colores × tallas con el SKU de cada combinación y su estado en Bsale (✓ disponible, ✕ no disponible, ? sin dato todavía). Si el modelo no tiene SKU, lo indica y explica cómo cargarlos.
- **Buscadores:** puedes escribir un SKU (o parte) en «Buscar un modelo» del panel y en el buscador del catálogo.
- **Ficha de la prenda:** al elegir color y talla aparece «SKU …» con el botón «Copiar» (para buscarlo en Bsale).
- **Mi selección:** cada prenda muestra su SKU y el texto del pedido (WhatsApp / copiar) lo incluye.

Los SKU vienen de la columna **Sku** de tu hoja de una fila por talla y color; se guardan al sincronizar.

## Vincular SKU por marca o modelo

Si tu hoja no trae los SKU, hay tres formas de vincularlos (Panel → Hoja de Google → «Vincular SKU por marca o modelo»):

1. **Buscar en Bsale:** elige la marca y pulsa «Buscar en Bsale». Usa los SKU ya leídos del stock (si no hay, primero «Sincronizar todo el stock ahora» en Inicio) y reconoce cada uno por su forma: código del modelo + talla + color abreviado (ej. `JF10026TS-Neg` → 10026, talla S, Negro).
2. **Subir archivo** (.xlsx o .csv) con la columna **Sku** y, si los tienes, **Código**, **Color** y **Talla** (también **Marca**). Si solo trae el SKU, se reconoce por su forma.
3. **Un solo modelo** (Modelos → abrir el modelo → «Disponibilidad y SKU»):
   - **📋 Pegar o subir SKU:** pega los SKU (uno por línea, o celdas copiadas de Excel con SKU, color y talla) o sube un archivo, y pulsa «Reconocer». Aparece una tabla con el color y la talla de cada SKU para revisar o completar (los que faltan quedan en rosa) y «Guardar N SKU». Puedes agregar a los que ya tiene o reemplazarlos.
   - **✎ Editar uno por uno:** una casilla por color y talla; se guarda al salir de cada casilla (vacía = quitar).

Antes de vincular verás cuántos SKU se reconocieron, cuáles encontraron su modelo pero no el color o la talla, cuáles no corresponden a ningún modelo y qué modelos siguen sin SKU. Puedes **agregar** a los SKU que ya tienen o **reemplazarlos**. Se guarda un respaldo y se puede deshacer.

## Agregar modelos sin volver a subir todo

Al sincronizar la hoja o subir un archivo (.xlsx / .csv), el panel pregunta **«¿Qué quieres hacer?»**:

- **Agregar y actualizar** (lo normal para archivos): agrega los modelos nuevos y actualiza los que vienen en el archivo. **No quita ninguno.** Sirve para subir un archivo solo con los modelos nuevos: si tenías 16 y el archivo trae 2 nuevos, quedas con 18.
- **Solo agregar modelos nuevos:** suma los modelos cuyo código aún no existe; los que ya están no se tocan aunque vengan en el archivo.
- **Actualizar la marca completa:** el archivo es la lista completa de la marca: agrega, actualiza y quita los que no estén (los que tienen fotos se conservan). Pide confirmar si parece incompleto.

Cada marca del archivo tiene su casilla: desmarca las que no quieras cambiar (así puedes **actualizar el catálogo por marca** aunque la hoja tenga varias). Cada tarjeta muestra «hoy 16 → 18 modelos». Siempre se guarda un respaldo y se puede deshacer.

## Cantidades de stock solo para el equipo

Los clientes ven solo Disponible / No disponible. Quien inicie sesión con un correo autorizado ve las cantidades:
- **Ficha:** debajo de cada talla del color elegido: «6+» (verde), «2–5 unid.» (ámbar), «1 unid.» (rojo) o «agotado».
- **Tarjetas:** etiqueta «Quedan N» cuando al modelo le queda poco en total.
- **Mi selección:** aviso «⚠ Solo quedan 2» si se piden más unidades de las que hay.
- **Panel:** la tabla «Disponibilidad y SKU» muestra la cantidad de cada SKU.

Configuración (Panel → Inicio → Stock de Bsale → «🔒 Cantidades para el equipo»):
- **Mostrar «N+» desde:** el tope (6 por defecto). Las cantidades se guardan ya con ese tope, así nunca queda guardado el stock real completo.
- **Correos del equipo:** uno por línea. Esas personas entran con «Acceso del equipo» (al pie del catálogo) o con la dirección `…/#equipo`. Solo ven cantidades; no pueden editar. En el encabezado les aparece «🔒 Equipo» (tocar dos veces para cerrar sesión).

Para que funcione:
1. Publica el `firestore.rules` nuevo (bloques `stockq` y `esEquipo`).
2. Sube la carpeta `functions` nueva a la **raíz** del repositorio (reemplaza `functions/api/stock.js` y `functions/api/bsale-webhook.js`): ahora traen la cantidad de Bsale y el aviso de cada venta también actualiza las cantidades.
3. En Inicio pulsa «Sincronizar todo el stock ahora» una vez para cargar las cantidades.

## Subida segura de modelos

Cada sincronización de la hoja (y «Volver a cargar desde cero») trabaja con red de seguridad:

1. **Revisión antes de aplicar.** El resumen muestra un recuadro «⚠ Revisa antes de aplicar» cuando:
   - la hoja trae muchos menos modelos de una marca que los que ya hay (por ejemplo 3 de 120: falta una parte de la hoja o hay un filtro activo);
   - un modelo cambia de nombre por completo;
   - a un modelo se le quitan colores o tallas;
   - un mismo SKU aparece en dos modelos;
   - se quitarían 20 modelos o más (o más del 10 %).
   En los casos graves hay que marcar «Revisé los avisos…» para poder aplicar.
2. **Respaldo automático.** Justo antes de aplicar se guarda una copia de cada marca que va a cambiar. Si el respaldo no se puede guardar, no se cambia nada.
3. **Deshacer.** Al terminar aparece «↩ Deshacer», y en Hoja de Google queda el recuadro «🛡 Respaldo de la última sincronización» con el botón «Deshacer esa sincronización» (pide tocar dos veces). Devuelve las marcas a como estaban y quita las marcas que esa sincronización había creado. Se guarda el respaldo de la última sincronización.

Requiere las reglas de Firestore actualizadas (bloque `respaldos`): copia `firestore.rules` en Firebase → Firestore → Reglas → Publicar.

## Estado de la web: Año Nuevo (u otra temporada)

En **Panel → Inicio → Estado de la web** activas una temporada. Al activarla aparece en el catálogo una pestaña **✦ Año Nuevo** y una franja amarilla con el acceso directo; al apagarla desaparecen.

Entran en la pestaña:
- los modelos cuya columna **Estado** (columna C de tu hoja) contenga el texto que elijas (por defecto «año nuevo»; por ejemplo «Subido, Año Nuevo»);
- si marcas la casilla, los modelos que tengan **color amarillo** (amarillo, mostaza, dorado, canario…), mostrando su foto amarilla si la tiene;
- los que agregues a mano desde la ficha del modelo o en grupo («Agregar a la temporada»). También puedes quitar uno a mano.

**Fotos propias de la temporada:** cada modelo puede tener fotos solo para la pestaña Año Nuevo. En la vista normal se sigue viendo su foto principal; en la pestaña Año Nuevo se ve la foto de temporada. Se agregan en la ficha del modelo (sección ✦ Año Nuevo: «Agregar», «Usar una existente», ordenar ‹ › y quitar ✕) o en bloque en **Fotos**, marcando «Subir como fotos de la pestaña Año Nuevo». Si un modelo no tiene foto de temporada, se usa su foto amarilla o la principal. Dentro de la pestaña, el **amarillo va primero** entre los colores y viene seleccionado.

Puedes cambiar el nombre de la pestaña (por ejemplo «Navidad» o «Día de la Madre») y el texto a buscar, y reutilizarlo para otras campañas.

**Importante:** esta función usa una regla nueva de Firestore. Copia otra vez `firestore.rules` en Firebase → Firestore → Reglas → Publicar.


**Cuenta regresiva:** la franja muestra «Faltan 10 días para Año Nuevo». El 31 de diciembre dice «¡Mañana es Año Nuevo!» y, desde el mediodía, «¡Faltan 5 h 35 min!» (se actualiza solo). El 1 de enero muestra «¡Feliz Año Nuevo!». Si la temporada se llama Año Nuevo, la fecha es automática (1 de enero); para otra temporada pon la fecha en «Fecha de la celebración». Se puede apagar con la casilla «Mostrar cuenta regresiva».

**Fotos de temporada desde las existentes:** en el editor del modelo, «Usar una existente» deja elegir varias fotos a la vez (con ✓) y luego «Agregar N fotos». El editor ya no vuelve arriba al hacer cambios.

**Filtro «Público» en las pestañas especiales:** en Año Nuevo, Ofertas y Conjuntos el primer filtro de la columna izquierda es **Público** (Mujer, Varón, Niñas, Niños), con la cantidad de modelos de cada uno. En las pestañas normales no aparece, porque el género ya se elige en la barra de arriba.

**Franja fija:** en Inicio → Estado de la web, la casilla «Mantener la franja amarilla visible arriba al bajar» deja la franja pegada bajo el menú mientras se recorre el catálogo; al bajar se vuelve más delgada. Desmárcala si prefieres que se vaya con el scroll.
## Stock de Bsale (Disponible / No disponible)

El catálogo muestra cada **SKU** (color + talla) como disponible o no disponible según el stock de la sucursal **TIENDAS PG** en Bsale, y se actualiza **con cada venta**. Las tallas y colores sin stock salen tachados; si un modelo no tiene stock en nada, sale «No disponible».

Funciona así: el SKU de tu hoja (columna **Sku**, por ejemplo `JF10026TS-Aza`) debe ser el mismo **código de la variante** en Bsale.

### Instalación (una sola vez)

1. **GitHub:** sube la carpeta `functions` a la **raíz del repositorio** (al mismo nivel que `Catalogo Virtual`), con `api/stock.js` y `api/bsale-webhook.js` dentro. Si en Cloudflare pusiste *Root directory* = `Catalogo Virtual/catalogo`, va dentro de esa carpeta.
2. **Token de Bsale:** pídelo en Bsale (Configuración → API, o a ayuda@bsale.app). No lo compartas por chat.
3. **Cuenta de servicio de Firebase** (para que las ventas escriban el stock): Firebase → ⚙ Configuración del proyecto → **Cuentas de servicio** → **Generar nueva clave privada**. Se descarga un archivo .json; ábrelo con el Bloc de notas y copia todo su contenido.
4. **Cloudflare:** tu proyecto → **Settings → Variables and Secrets → Add**, tipo **Secret**, en *Production*:
   - `BSALE_TOKEN` = tu token de Bsale
   - `FIREBASE_SERVICE_ACCOUNT` = todo el contenido del .json
   - (opcional, tipo Text) `BSALE_SUCURSAL` = `TIENDAS PG` (es el valor por defecto)
   Luego ve a **Deployments** y pulsa **Retry deployment** en el último, para que tome las variables.
5. **Comprueba:** abre `https://TU-SITIO.pages.dev/api/bsale-webhook`. Debe decir `"bsale":true,"firebase":true`.
6. **Firestore:** copia otra vez `firestore.rules` en Firebase → Firestore → Reglas → Publicar.
7. **Panel → Inicio → Stock de Bsale → «Sincronizar todo el stock ahora»** (carga el stock completo la primera vez).
8. **Avisos de Bsale por cada venta:** escribe a **ayuda@bsale.app** pidiendo activar el webhook del tópico **Stock** (acciones POST y PUT) hacia `https://TU-SITIO.pages.dev/api/bsale-webhook`, indicando tu RUC o cpnId. Desde ahí, cada venta actualiza el catálogo en segundos.

Si algún SKU de tu hoja no existe en Bsale, el panel te lo indica y ese SKU se muestra como disponible. Puedes volver a pulsar «Sincronizar todo el stock» cuando quieras (por ejemplo, después de un inventario).

## Volver a cargar desde cero

En **Panel → Hoja de Google → 🔄 Volver a cargar desde cero** puedes vaciar el catálogo y dejar solo lo que hay en tu hoja (útil si quedaron datos viejos o duplicados):
1. Revisa o cambia el enlace y pulsa **Leer la hoja para empezar de cero**.
2. Verás cuántas marcas y modelos quedarán y cuántos se borrarán.
3. Elige si **conservas las fotos** de los modelos que siguen en la hoja (recomendado) y si descargas una **copia de seguridad**.
4. Escribe **BORRAR** y confirma. Los textos y guías de tallas de las marcas se conservan.

## Cómo navegan tus clientes

- **Menú desplegable:** al pasar el cursor por Mujer, Varón, Niñas o Niños (o tocarlo en el celular) se abre un menú con los tipos de prenda agrupados (Brasieres, Calzones, Fajas y bodies, Ropa y más), las características más comunes y las marcas. Se arma solo con tus modelos.
- **Filtros a la izquierda** (en el celular, botón **Filtrar**): marca, tipo de prenda, talla (letras, copas y números), color por familias, características y línea. Se pueden marcar varias opciones y cada una muestra cuántos modelos tiene.
- **Colores por familias:** «Azalea» o «Palo rosa» se filtran como *Rosa*; «Vino oscuro» como *Vino*, etc.
- **Ruta y título:** arriba de los modelos se ve dónde estás (Inicio / Mujer / Brasieres) y un título. Si eligen una sola marca, aparece su **texto de presentación**, que escribes en el panel → **Marcas**.

## Público (Mujer, Varón, Niñas, Niños)

- Arriba del catálogo hay una barra **Todo · Mujer · Varón · Niñas · Niños**. Al elegir uno, todo el catálogo (marcas, tipos de prenda, filtros y modelos similares) muestra solo ese público. Solo aparecen los públicos que tienen modelos.
- Se detecta solo: primero por el nombre y la categoría de tu hoja («Top Niña», «Ropa Interior Hombre», «Boxer Niño»…), y si no dice nada, por la columna **Genero**. Si no hay ninguna pista, queda como Mujer.
- Para corregirlo: en el panel abre el modelo y toca **Público**, o selecciona varios y usa **Cambiar público** en la barra de abajo. En **Modelos** también puedes filtrar por público.

## Descontinuados «(D)»

- Si en tu hoja un nombre, código o color lleva **(D)** (también «( D )»), ese color o talla queda marcado como **descontinuado**. «Tanga Soñadora» y «Tanga Soñadora (D)» se unen en un solo modelo.
- Si todas las filas de un modelo tienen (D), el modelo entero queda descontinuado. En el catálogo sale **al final**, con la etiqueta «Descontinuado». Los colores y tallas descontinuados se ven con la marca «descont.».
- La columna **Estado** con «Descontinuado» funciona igual que (D).
- En **Inicio** verás cuántos modelos descontinuados se están mostrando, con un botón para **ocultarlos** todos de una vez (se puede deshacer).

## Hojas con una fila por talla y color

Si tu hoja es de inventario (columnas como **Sku**, **Variante** y **Minimo** con «Talla S Negro»), no tienes que cambiarla. El panel la reconoce sola y:
- agrupa las filas por **marca + código de modelo** (`cod / modelo`);
- toma el nombre de **Variante** (le quita la marca y el código);
- saca la talla y el color de **Minimo**, o de la columna cuyo contenido parece talla;
- importa las fotos de los enlaces públicos que encuentre (Google Drive o imágenes web), hasta 3 por modelo.

La primera vez que sincronices verás «N ya no están»: son las fichas antiguas creadas por cada SKU. Deja marcada la casilla **Quitar del catálogo…** y pulsa **Aplicar cambios**. Los modelos que ya tienen fotos nunca se borran solos.

## Precios y agotados

- El precio aparece en la tarjeta y en la ficha (el precio por mayor, debajo). El pedido suma el total.
- Los colores y tallas agotados se ven tachados y no se pueden elegir. Un modelo completamente agotado muestra «Agotado» y no se puede agregar.
- La moneda es **S/** por defecto. Para cambiarla, agrega `moneda: "US$",` dentro de `config.js`.

## Cambiar algo después

- **Productos:** edita tu Google Sheets y pulsa **Sincronizar** en el panel.
- **Fotos:** desde el panel, secciones **Fotos** o **Modelos**.
- **Configuración** (WhatsApp, administradores): edita `config.js` en GitHub con el lápiz ✏️ → **Commit changes**. Cloudflare publica solo en 1–2 minutos. Si agregas un administrador, agrégalo también en las **Reglas** de Firestore.
- **Dominio propio:** en Cloudflare Pages → tu proyecto → **Custom domains**. Luego agrégalo en Firebase (paso 6).

## Problemas comunes

| Síntoma | Solución |
|---|---|
| Sale la franja «Modo demostración» | Falta completar algún `PEGA_AQUI` en `config.js` |
| «Ingresar» no hace nada o da error `unauthorized-domain` | Falta el paso 6 |
| Ingreso pero no aparece «Administrar» | Tu correo no está en `admins` de `config.js` |
| «Tu correo no está autorizado en las reglas» al guardar | Tu correo no está en las Reglas de Firestore (paso 1.3) |
| «Cloudinary rechazó la foto» | Revisa el Cloud name y que el preset sea **Unsigned** |
| Fotos HEIC del iPhone no se suben | Súbelas desde Safari, o conviértelas a JPG |
| «No pude leer la hoja» | Comparte la hoja como «Cualquier persona con el enlace → Lector» |
| «No pude leer los ajustes» en el panel | Pega las reglas nuevas de `firestore.rules` en Firebase |
| Una foto de Drive no se importa | El archivo debe estar compartido con «Cualquier persona con el enlace» |
| Un modelo no aparece en el catálogo | Revisa si está **Oculto** en el panel o con `oculto: sí` en la hoja |
| «Demasiados productos para una sola ficha» | Una marca admite unos 1.500 productos; divídela en dos marcas |

## Archivos

Desde esta versión, además de los 5 archivos de siempre, súbelos también: `manifest.webmanifest`, `sw.js` y la carpeta `icons/` (3 imágenes).


| Archivo | Qué es |
|---|---|
| `index.html` | La página |
| `app.js` | El funcionamiento del catálogo |
| `admin.js` | El panel de administración (solo se carga para administradores) |
| `config.js` | **Tus datos de conexión** (lo único que editas) |
| `data.json` | Datos iniciales de Jacky Form (120 modelos, sin fotos) |
| `firestore.rules` | Reglas de seguridad para pegar en Firebase |
| `_headers` | Hace que los cambios de configuración se vean al momento |


## Ficha: talla primero, stock del equipo y pantalla completa

- **Talla primero:** al abrir una prenda no hay color elegido (salvo que tenga uno solo). Tocas la talla y los colores muestran cuáles hay en esa talla; los que no hay salen tenues con «sin 34». También funciona al revés: si eliges primero el color, las tallas que no hay en ese color salen tenues. Si tocas una opción tenue, cambia a esa y se quita la que no combina.
- **Equipo (con sesión):** cada talla y cada color muestra su semáforo (● verde 6+, ámbar 2–5, rojo 1, gris agotado) con la cantidad. Debajo del botón Agregar aparece la tabla **Stock por talla y color**; al tocar una casilla se eligen ese color y esa talla. Los clientes no ven nada de esto.
- **Si no ves cantidades** (con sesión), la ficha te dice el motivo: faltan las reglas de Firestore, el modelo no tiene SKU vinculados, aún no se sincronizó el stock, o los SKU no coinciden con Bsale.
- **Tablet, celular y pantallas de hasta 1400 px:** la ficha ocupa toda la pantalla (también si la tablet tiene teclado o mouse Bluetooth). En vertical la foto usa menos de la mitad y anterior/siguiente van dentro de la ficha, sin tapar los colores. En horizontal la foto va a la izquierda y la talla y el color a la derecha, arriba, sin hacer scroll; anterior y siguiente van arriba de la ficha. La descripción, los detalles y el ajuste pasan debajo del botón Agregar.

## Carrito encendido / apagado

En **Panel → Inicio**, arriba (debajo de los números), está el interruptor **Carrito «Mi selección»**. Si lo apagas, el catálogo deja de mostrar el botón «Agregar», el contador y el panel Mi selección. Los clientes siguen viendo prendas, tallas, colores y favoritos. Lo que ya estaba guardado en el carrito no se borra y vuelve a aparecer cuando lo enciendas. El ajuste se guarda en `publico/web` (campo `carrito`), así que vale para todos los dispositivos.

## Cantidad por color

Los colores de los SKU ahora se reconocen aunque estén escritos distinto que en la ficha (mayúsculas, guiones o abreviados como «Vino Osc.»). Sin talla elegida, cada color muestra el total de todas sus tallas; con talla elegida, muestra lo que hay de ese color en esa talla. Si los SKU no indican el color, la ficha lo avisa al equipo.

## Cerrar sesión en la tablet

Al final del catálogo, cuando hay una sesión iniciada, aparece **«Cerrar sesión · tu correo»**. Tócalo dos veces (la primera pide confirmar). Arriba, la etiqueta **🔒 Equipo** indica que ese dispositivo está viendo cantidades; ahora sale también con la cuenta de administrador. Tocarla dos veces también cierra la sesión.

## Duplicar un modelo y cambiar su código

- **Duplicar:** en el editor del modelo, abajo, toca «Duplicar modelo». Escribe el **código nuevo** y el **nombre nuevo** y elige si copiar las fotos. Luego toca «Crear copia». Se copian colores, tallas, descripción, categoría y etiquetas. Los **SKU no se copian**, porque cada SKU de Bsale pertenece a un solo modelo; vincula los del nuevo en «Disponibilidad y SKU».
- **Cambiar el código** de cualquier modelo: en «Datos del modelo», escribe el código nuevo y toca «Cambiar» (o Enter). Los conjuntos donde estaba se actualizan solos. Si el modelo viene de tu hoja, cambia el código también en la hoja; si no, la próxima sincronización volverá a crear el código viejo.

## Stock automático cada minuto (sin webhook)

La función `functions/api/stock-sync.js` mantiene el stock al día aunque el webhook de Bsale no funcione. Un servicio gratuito (cron-job.org) la visita cada minuto:

- **En cada visita (revisión rápida):** busca en Bsale las ventas, devoluciones y notas de crédito nuevas de TIENDAS PG y actualiza solo esas prendas. Una venta se ve descontada en 1 a 2 minutos.
- **Cada 30 minutos (completa, en tandas):** recorre todo el stock de la sucursal para recoger recepciones, traslados y ajustes.

**Instalación (una sola vez):**
1. Cloudflare → Workers & Pages → catalogo-virtual → **Settings → Variables and Secrets → Add**. Tipo **Secret**, nombre `SYNC_KEY`, y como valor una clave larga que inventes: solo letras y números, sin espacios ni símbolos. Guarda. No la compartas con nadie.
2. Sube la carpeta `functions` a la raíz del repositorio. Así Cloudflare publica de nuevo con la clave.
3. Prueba en el navegador: `https://catalogo-virtual-b1v.pages.dev/api/stock-sync?key=TU_CLAVE`. Debe responder `"ok":true`.
4. En **cron-job.org** (gratis), crea un cronjob con esa misma dirección, programado **cada 1 minuto**.

En **Panel → Inicio → Stock de Bsale** se ve «revisión automática hace X». Si pasa más de 5 minutos sin revisar, aparece ⚠.
La clave solo sirve para pedir una actualización: no deja ver ni cambiar ningún dato.

**Pensado para más de 10 000 SKU:**
- El stock se guarda repartido en 8 documentos (`stock/s0…s7` y `stockq/s0…s7`). Cada venta cambia solo uno pequeño, de unos 50 KB con 12 000 SKU, y las tablets no descargan todo de nuevo. Cada documento admite hasta ~1 MB, así que el sistema aguanta más de 100 000 SKU.
- Solo se escriben los SKU que cambiaron. El servidor recuerda la última cantidad de cada uno en `stocksync/pg`, que solo lee él.
- La completa se hace en tandas de unos 1 900 SKU por minuto: con 12 000 SKU tarda unos 7 minutos. Mientras tanto, la revisión rápida de ventas sigue corriendo en cada visita.
- El botón «Sincronizar todo el stock ahora» del panel usa esta misma función (con tu sesión), así que funciona aunque todavía no hayas creado `SYNC_KEY`.
- Al terminar la primera pasada completa, se vacían los documentos viejos `stock/pg` y `stockq/pg`; el tope «6+» sigue en `stockq/pg`. El webhook también guarda ya en el formato repartido.
- Si cambias el tope en el panel, se lanza sola una sincronización completa para aplicarlo.

## Stock en vivo al abrir una prenda (equipo)

Cuando alguien del equipo (o el administrador) abre una prenda con la sesión iniciada, la app consulta a Bsale en ese momento el stock exacto de sus SKU (`functions/api/stock-live.js`) y lo muestra en 1 a 3 segundos. Arriba de la tabla de stock aparece «Consultando Bsale…» y después «● En vivo · consultado recién». Lo consultado se guarda para todos. La misma prenda se vuelve a consultar como mucho cada 15 segundos.

La revisión de cada minuto ahora es más liviana: pide la lista de ventas del día sin detalle, y el detalle solo de las ventas nuevas. Su memoria de cantidades solo se lee y guarda cuando hubo cambios.

En tablet vertical, la foto ocupa hasta el 70 % de la pantalla, con «Anterior / Siguiente» en sus esquinas de abajo. Las miniaturas van en su propia fila debajo de la foto, así no se tapan. Si la prenda tiene muchos colores (dos filas), la foto se achica lo justo para que la talla y todos los colores se vean sin hacer scroll. Con más de 5 colores, los botones de color son un poco más compactos. Favoritos y descripción aparecen al hacer scroll.

**Completa tu conjunto en la primera pantalla:** en la ficha de una prenda, a la derecha de las tallas (a la altura de «Guía de tallas»), aparece una tarjeta compacta con la foto y el nombre de la prenda que hace conjunto, y «Ver conjunto ›». Si hay varios conjuntos, las tarjetas van una debajo de otra. En celular, la tarjeta va debajo de las tallas. En tablet vertical, la foto se ajusta para que esta tarjeta también entre sin hacer scroll.

## Mi tienda (Panel → Mi tienda)

Datos de tu tienda que se muestran en el catálogo. Se guardan en `publico/web` (campo `tienda`), así que valen para todos los dispositivos:
- **Identidad:** nombre (encabezado, pestaña del navegador, pie de página y panel), frase corta y logo. El logo se sube a Cloudinary; mejor en PNG transparente. También se usa como ícono de la pestaña. Puedes elegir si el encabezado muestra logo y nombre, solo logo o solo nombre.
- **Portada:** barra de aviso de arriba (vacía = oculta; separa frases con « · »), texto pequeño, título grande (la última palabra va en cursiva) y texto de bienvenida.
- **Contacto:** WhatsApp para pedidos (reemplaza al de config.js), Instagram, Facebook, TikTok, dirección y horario. Aparecen al pie de página.
- **Color principal:** 6 colores sugeridos o cualquier otro.

Arriba hay una vista previa en vivo. Los cambios se aplican al tocar «Guardar cambios». El catálogo recuerda estos datos en cada dispositivo, así carga directo con tu nombre y logo.
El nombre de la app instalada (ícono en la pantalla de inicio) sale de `manifest.webmanifest`; cámbialo ahí si quieres que también diga el nombre de tu tienda.

## Celular: más espacio para las prendas

- El encabezado (logo, búsqueda y pestañas) se esconde al deslizar hacia abajo y vuelve apenas deslizas hacia arriba. Queda fija solo una barra delgada con «Filtrar», el número de modelos y el orden.
- La franja amarilla de temporada no queda fija en el celular (en tablet y computadora sí) y es más compacta.
- En el celular no se muestra el selector de tamaño de fotos; quedan 2 columnas.
- El aviso para instalar la app en iPhone o iPad sale una sola vez, después de 45 segundos de uso, en una línea, y se va solo a los 12 segundos.

## Revisión de diseño (v62)

- Se quitó la sección «Estilo» de Mi tienda: vuelve a usarse el estilo original.
- En la ficha, el conjunto va al lado de las tallas solo si la columna de información es ancha. Si es angosta, va debajo, para que las tallas no se partan en dos filas.
- En la portada, las cifras (marcas, modelos, tipos) quedan siempre en una sola fila.
- En el panel en celular: los números de Inicio van de 2 en 2, el menú de abajo usa nombres cortos (Hoja, Sets, Tienda) y el interruptor del carrito ya no aprieta el texto.
- Con teclado, el elemento enfocado se marca con un borde de color.

## Varias categorías por modelo

En el editor del modelo, en «Categoría», puedes marcar varias, por ejemplo Brasier y Strapless. La marcada con ★ es la principal: es la que se muestra en la ficha y la que se usa para ordenar.
- Para quitar una categoría extra, tócala y espera 3 segundos.
- Para hacerla principal, tócala dos veces seguidas.

El modelo aparece al filtrar por cualquiera de sus categorías, también en «Modelos similares» y en la búsqueda. Las categorías extra se guardan en el campo `cats2` y se conservan al sincronizar la hoja.

## Fotos más rápidas en el editor

- Al quitar una foto, desaparece al instante. Se guarda casi un segundo después, junto con los cambios de orden, en un solo guardado. «Deshacer» la recupera.
- Al subir fotos, cada una aparece apenas termina de subir a Cloudinary, sin esperar a que se guarde en Firestore.
- La lista de códigos para «Crear conjunto» se arma una vez por marca, no en cada cambio.
Motivo: cada guardado reescribe el documento completo de la marca, que creció con los SKU vinculados. Por eso conviene agrupar los cambios y mostrarlos antes de que termine de guardarse.

## Scroll en tablet y «Siguiente» con filtros

- Cuando llegan novedades (stock cada minuto, cantidades, cambios del panel), el catálogo ya no redibuja la grilla mientras tienes el dedo en la pantalla o acabas de deslizar. Espera a que sueltes. Antes, ese redibujo cortaba el scroll al tocar una foto.
- Las fotos de las tarjetas ya no abren el menú de mantener presionado ni se pueden arrastrar.
- En la ficha, «Anterior / Siguiente» y el contador («7 de 32») recorren solo los modelos que se ven en la grilla en ese momento, con los filtros, la búsqueda, la pestaña y el orden que tengas.

## Auditoría (v69)

- **Seguridad del webhook:** el aviso de Bsale solo puede hacer que el servidor consulte `api.bsale.io` (stocks o variants). Antes, un aviso falso con otra dirección podía hacer que el servidor enviara tu token de Bsale a esa dirección.
- **Clave del cron:** `/api/stock-sync` también acepta la clave en el encabezado `x-sync-key`, así no queda escrita en la dirección.
- **Espacio por marca:** en Panel → Marcas cada marca muestra cuánto ocupa de los 1 024 KB que admite Firestore. La barra se pone ámbar desde el 65 % y roja desde el 85 %.
- `_headers`: `sw.js` sin caché, para que las actualizaciones lleguen enseguida.

## Precios de Bsale (solo con sesión)

- Los precios salen de tu **lista de precios de Bsale**, con impuestos incluidos. Los trae la misma función `/api/stock-sync` que llama cron-job.org: cada 6 horas, en tandas, cuando no está corriendo la sincronización completa del stock.
  - Por defecto usa la primera lista activa. Para elegir otra, agrega en Cloudflare `BSALE_LISTA` (parte del nombre) o `BSALE_LISTA_ID`.
  - Para traerlos ya: abre `…/api/stock-sync?key=TU_CLAVE&mode=prices` varias veces, hasta que diga «terminado».
- Se guardan en documentos **privados** (`precio/s0…s7`). Solo el administrador y el equipo pueden leerlos: los clientes no los ven, ni con herramientas técnicas. **Hay que publicar las reglas nuevas** de `firestore.rules` (bloque `precio`).
- Con la sesión iniciada, la tarjeta muestra «🔒 desde S/ 24.90» y la ficha muestra el precio. Al elegir talla y color, la ficha muestra el precio exacto de ese SKU.
- Los precios de la hoja (`precio`) siguen funcionando como antes, solo si config.js tiene `precios: true`.

## SKU o código de barras

El stock y los precios se reconocen por el **SKU (código)** de la variante en Bsale **y también por su código de barras**. Si en tu hoja o en «Disponibilidad y SKU» vinculas un modelo con códigos de barras en vez de SKU, funciona igual. Esto vale para la revisión de cada minuto, la sincronización completa, el webhook y la consulta en vivo al abrir una prenda.

## Año Nuevo: filtros rápidos (v72)
- En la pestaña **Año Nuevo** (y también en Ofertas y Conjuntos) aparece, debajo del título, una fila de botones **Varón · Mujer · Niño · Niña**. Se ven solo los que tienen modelos; el número es cuántos hay.
- En **Año Nuevo** los colores que se ofrecen son solo **Amarillo, Rojo y Verde**, cada uno con todas sus variantes por nombre (rojo hot, carmín, cereza…; verde botella, verde pino, esmeralda, olivo, jade, menta…; amarillo, mostaza, dorado, limón, canario, ámbar…). Están en la misma fila y en el panel Filtrar.
- Al filtrar por color, la **foto principal** de cada tarjeta pasa a ser la foto de ese color (primero la foto de temporada etiquetada con ese color, luego cualquier foto etiquetada con ese color). Para que funcione, la foto debe tener su color asignado en el panel.

## Año Nuevo: rojo estricto y colores que coinciden (v73)
- En Año Nuevo cada color cuenta **solo si su nombre lo incluye**: Rojo = nombres con "rojo" (Rojo, Rojo Hot, Negro/Rojo…); Verde = nombres con "verde" o la abreviatura "V." (Verde Botella, V. Pino…); Amarillo = nombres con "amarillo". Coral, carmín, mostaza, esmeralda, etc. no entran si no dicen el color en el nombre. En las demás pestañas siguen los grupos generales.
- Al filtrar por color, cada tarjeta muestra debajo de las tallas **el nombre del color que coincidió** (por ejemplo "Rojo Hot") y ese color sale primero, con un anillo. Si un modelo aparece sin tener ese color, ese texto dice qué nombre de color lo hizo coincidir, y se corrige en el panel.

## Tallas rápidas y solo modelos con stock (v75)
- En la fila rápida de Año Nuevo, Ofertas y Conjuntos hay botones **Talla: S · M · L · XL** (solo los que existen en esa pestaña). El número es cuántos modelos tienen stock en esa talla con los demás filtros. Si da 0, el botón se ve tachado y no se puede tocar.
- **Con filtro de talla y/o color, solo quedan los modelos que aún tienen stock** en esa talla, en ese color o en la combinación (por ejemplo Rojo + M). Se usa el stock de Bsale y también lo marcado como agotado en el panel. Si un modelo no tiene datos de stock, se muestra (no se oculta por falta de datos).
- Esto aplica en todo el catálogo, también a los filtros de talla y color del panel «Filtrar».

## Tarjetas contenedoras (v76)
- Cada modelo se ve dentro de una tarjeta blanca con esquinas redondeadas, borde suave y sombra ligera. La foto ocupa todo el ancho de arriba y el texto va con margen dentro de la tarjeta.
- En celular con 3 columnas la tarjeta se compacta (puntos de color y precio más pequeños, sin la palabra «desde») para que el precio entre en una línea.

## Tablets Android y celulares (v77)
- Probado en los tamaños de pantalla de **Honor Pad X8b, Redmi Pad 2 y Lenovo Tab 12** (vertical y horizontal) y en celulares de 360 a 430 px.
- Tablet vertical angosta (600–760 px, como la Honor/Redmi con letra grande): **3 columnas** en vez de 2.
- Tablet en horizontal o pantalla táctil de menos de 1200 px: el panel lateral de filtros queda **oculto por defecto** (se usa el botón «Filtrar»), así entran 4–5 columnas.
- Celulares pequeños (≤380 px): tarjetas un poco más compactas.
- **Diagnóstico:** abre el catálogo con `?diag` al final de la dirección (ej. `…pages.dev/?diag`) y abajo a la izquierda aparece el tamaño real de pantalla de ese equipo. Sirve para ajustar un modelo específico.

## Sincronización: sin «Timeout» en cron-job.org (v77b)
- cron-job.org corta la llamada a los 30 s. Cuando Bsale respondía lento, la tanda de stock o de precios (unas 40 consultas seguidas) pasaba de ese tiempo y aparecía «Cronjob failed · Timeout».
- Ahora `/api/stock-sync` deja de pedir a Bsale a los ~18 s, guarda el avance y continúa en la siguiente visita. Además pide 4 páginas a la vez y cada consulta a Bsale tiene un límite de 9 s.

## Título de la ficha con código (v78)
- Al abrir un modelo, el título ahora es **«10024 - Tanga Soñadora»** (código y nombre juntos). Se quitó la línea pequeña «REF. 10024». Si el nombre ya empieza con el código, no se repite.

## Precio del conjunto con descuento (v79)
- Al tocar **Completa tu conjunto → Ver conjunto**, la vista del conjunto muestra **«S/ precio 1 + S/ precio 2 = S/ suma»** (la suma tachada) y al costado la etiqueta **−10%** con el **precio del conjunto**.
- Si ya elegiste talla y color de cada prenda, se usan los precios exactos de esas tallas/colores; si no, el precio más bajo de cada una («desde»).
- Usa los mismos precios que el resto: los de Bsale solo los ve el equipo con sesión iniciada. Es solo informativo (el pedido/carrito no aplica el descuento automáticamente).
- El porcentaje es 10% por defecto (`publico/web` → `tienda.cjDesc` lo puede cambiar; 0 lo oculta).

## Descuentos (v80)
- Nueva sección del panel **Descuentos**:
  - **Conjuntos:** el porcentaje que se descuenta al ver un conjunto completo (0 = sin descuento). Se guarda en `publico/web` → `desc.cj`.
  - **Modelos en oferta:** lista de todos los modelos en oferta. Para cada uno pones **un porcentaje** o **un precio final** (si pones los dos, manda el precio final). Se guarda al salir de la casilla. También puedes poner un modelo en oferta escribiendo su código y aplicar un mismo % a todas las ofertas.
- En el catálogo, el modelo en oferta muestra el **precio rebajado**, el normal **tachado** y la etiqueta **−X%** (en la tarjeta y en la ficha). Con talla y color elegidos, el % se aplica al precio exacto; el precio final es fijo.
- La suma del conjunto usa los precios normales (no se suman dos descuentos).
- Los precios siguen la regla de siempre: los de Bsale solo los ve el equipo con sesión.
- Los campos `ofPct` y `ofFin` se conservan al sincronizar con la hoja de Google.

## Solo modelos con stock (v81)
- En **Inicio** del panel hay un interruptor **📦 Solo modelos con stock** (se guarda en `publico/web` → `soloStock`).
  - **Encendido:** el catálogo muestra solo los modelos con stock. Se oculta un modelo cuando está marcado «Agotado», cuando Bsale dice 0 en todas sus variantes o cuando todos sus colores están agotados. Vuelve a aparecer solo cuando entra stock.
  - **Apagado (por defecto):** se muestran todos los modelos, también los agotados.
- En los dos casos nunca se muestran los modelos ocultos ni los que están fuera del catálogo. Un modelo sin datos de stock (sin SKU vinculados) se sigue mostrando.

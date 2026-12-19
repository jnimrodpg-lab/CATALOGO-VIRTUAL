# Catálogo multimarca 2026.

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
3. Pulsa el enlace **uploading an existing file**, arrastra los 7 archivos de esta carpeta (`index.html`, `app.js`, `config.js`, `data.json`, `_headers`, `firestore.rules`, `README.md`) y pulsa **Commit changes**.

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

1. Abre tu enlace y pulsa **Ingresar** → elige tu cuenta de Google.
2. Aparece el botón **Administrar** → pestaña **Marcas** → **Cargar Jacky Form inicial (120 modelos)**. Se cargan los textos, tallas y colores; las fotos se suben en la pestaña **2 · Fotos**, igual que para cualquier marca.
3. Para cada marca nueva:
   - **Pestaña 1:** descarga la plantilla, llénala y súbela, o pega las celdas copiadas. Revisa la vista previa y pulsa **Guardar**.
   - **Pestaña 2:** elige la marca y suelta las fotos nombradas con el código: `A-201.jpg`, y si hay más fotos, `A-201_2.jpg`.

Los cambios se ven al instante para todos los clientes, sin volver a publicar nada.

---

## Columnas de la hoja

| Columna | Obligatoria | Ejemplo |
|---|---|---|
| marca | ✔ | Jacky Form |
| codigo | ✔ | 10370 |
| nombre | ✔ | Strapless de encaje |
| linea | | Sensual |
| conjunto | | 10370 (mismo valor en las prendas que van juntas) |
| descripcion | | Copa sin realce \| Varillas laterales (separa con `\|`) |
| tallas | | 32-34-36-38 o S-M-L |
| colores | | Blanco; Negro; Vino Oscuro #5c1d2a (el código de color es opcional) |
| orden | | 1, 2, 3… |

Volver a subir la hoja **actualiza** los productos y **conserva sus fotos**.

## Cambiar algo después

- **Productos y fotos:** desde **Administrar**, en el mismo sitio.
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
| «Demasiados productos para una sola ficha» | Una marca admite unos 1.500 productos; divídela en dos marcas |

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La página |
| `app.js` | El funcionamiento del catálogo |
| `config.js` | **Tus datos de conexión** (lo único que editas) |
| `data.json` | Datos iniciales de Jacky Form (120 modelos, sin fotos) |
| `firestore.rules` | Reglas de seguridad para pegar en Firebase |
| `_headers` | Hace que los cambios de configuración se vean al momento |

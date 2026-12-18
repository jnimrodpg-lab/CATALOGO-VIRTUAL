// ==========================================================
//  CONFIGURACIÓN DEL CATÁLOGO
//  Rellena los datos que dice la guía (README.md) y guarda.
//  Mientras queden textos "PEGA_AQUI", el catálogo funciona
//  en modo demostración (solo Jacky Form, sin Administrar).
// ==========================================================
window.CATALOGO_CONFIG = {

  // 1) Firebase → Configuración del proyecto → Tus apps → Web → "firebaseConfig"
  firebase: {
    apiKey: "PEGA_AQUI",
    authDomain: "PEGA_AQUI",
    projectId: "PEGA_AQUI",
    storageBucket: "PEGA_AQUI",
    messagingSenderId: "PEGA_AQUI",
    appId: "PEGA_AQUI"
  },

  // 2) Correos de Google que pueden administrar (los mismos que pongas en las reglas de Firestore)
  admins: ["tucorreo@gmail.com"],

  // 3) Cloudinary → Settings → Upload → Upload presets (modo "Unsigned")
  cloudinary: {
    cloudName: "PEGA_AQUI",
    uploadPreset: "PEGA_AQUI",
    folder: "catalogo"
  },

  // 4) (Opcional) WhatsApp para recibir pedidos: código de país + número, sin espacios ni +
  //    Ejemplo Perú: "51987654321". Déjalo vacío "" para ocultar el botón.
  whatsapp: ""
};

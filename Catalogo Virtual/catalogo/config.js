// ==========================================================
//  CONFIGURACIÓN DEL CATÁLOGO
//  Rellena los datos que dice la guía (README.md) y guarda.
//  Mientras queden textos "PEGA_AQUI", el catálogo funciona
//  en modo demostración (solo Jacky Form, sin Administrar).
// ==========================================================
window.CATALOGO_CONFIG = {

  // 1) Firebase → Configuración del proyecto → Tus apps → Web → "firebaseConfig"
  firebaseConfig = {
  apiKey: "AIzaSyBFDGpbccLnWkp1czaJnrVpcNrvisYHwPo",
  authDomain: "catalogo-virtual-pgtienda.firebaseapp.com",
  projectId: "catalogo-virtual-pgtienda",
  storageBucket: "catalogo-virtual-pgtienda.firebasestorage.app",
  messagingSenderId: "223369260748",
  appId: "1:223369260748:web:4c9399d9ecd820a68e1c69",
  measurementId: "G-9KBFZL6FHF"
},

  // 2) Correos de Google que pueden administrar (los mismos que pongas en las reglas de Firestore)
  admins: ["j.nimrod.pg@gmail.com"],

  // 3) Cloudinary → Settings → Upload → Upload presets (modo "Unsigned")
  cloudinary: {
    cloudName: "sht3gwoc",
    uploadPreset: "catalogo_pg",
    folder: "catalogo"
  },

  // 4) (Opcional) WhatsApp para recibir pedidos: código de país + número, sin espacios ni +
  //    Ejemplo Perú: "51987654321". Déjalo vacío "" para ocultar el botón.
  whatsapp: "51929752508"
};

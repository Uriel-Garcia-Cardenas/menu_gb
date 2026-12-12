import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

// Configuración de tu proyecto Firebase
const firebaseConfig = {
  apiKey: "AIzaSyAtkiFt4ZrkmkgEE-NV_MW-a8QqpnGJTbo",
  authDomain: "menu-66862.firebaseapp.com",
  projectId: "menu-66862",
  storageBucket: "menu-66862.firebasestorage.app",
  messagingSenderId: "81940778180",
  appId: "1:81940778180:web:09903b72ed58deb5c78d91"
};

// Inicializamos la app de Firebase
const app = initializeApp(firebaseConfig);

// Exportamos los servicios
export const db = getFirestore(app);
export const auth = getAuth(app);

// ============================================
// HELPER: Conversión de links de Google Drive
// ============================================
// El admin pega el link compartido de Drive (ej: /file/d/ID/view)
// y esta función lo transforma en una URL directa que funciona en <img>.

export function convertirLinkImagen(url) {
  if (!url) return "";
  const limpio = url.trim();

  // Busca el patrón /file/d/ID/  o  ?id=ID
  const coincidencia =
    limpio.match(/\/d\/([a-zA-Z0-9_-]+)/) ||
    limpio.match(/[?&]id=([a-zA-Z0-9_-]+)/);

  if (coincidencia) {
    // URL directa que funciona para insertar en <img src="...">
    return `https://lh3.googleusercontent.com/d/${coincidencia[1]}`;
  }

  // Si no es un link de Drive, se devuelve tal cual (por si usan otra fuente)
  return limpio;
}
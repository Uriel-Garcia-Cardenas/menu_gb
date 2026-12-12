// ============================================
// LÓGICA DE LOGIN — Firebase Auth
// ============================================

import { auth } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

// Elementos del DOM
const form    = document.getElementById("form-login");
const emailInp = document.getElementById("email");
const passInp  = document.getElementById("password");
const boton    = document.getElementById("btn-login");
const mensaje  = document.getElementById("mensaje");

// Si ya hay sesión activa, ir directo al admin
onAuthStateChanged(auth, (user) => {
  if (user) {
    window.location.href = "admin.html";
  }
});

// Mostrar mensajes de estado
function mostrarMensaje(texto, tipo = "error") {
  mensaje.textContent = texto;
  mensaje.className = "login-mensaje " + tipo;
}

// Manejo del formulario
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = emailInp.value.trim();
  const password = passInp.value;

  if (!email || !password) {
    mostrarMensaje("Por favor, completa todos los campos.");
    return;
  }

  // Bloquear botón mientras se procesa
  boton.disabled = true;
  boton.textContent = "Verificando...";
  mostrarMensaje("", "");

  try {
    await signInWithEmailAndPassword(auth, email, password);
    mostrarMensaje("Acceso correcto. Redirigiendo…", "exito");
    // La redirección la hace onAuthStateChanged
  } catch (error) {
    console.error("Error de login:", error.code);

    // Traducir errores comunes a español
    let texto = "No se pudo iniciar sesión.";
    switch (error.code) {
      case "auth/invalid-email":         texto = "El correo no es válido."; break;
      case "auth/user-not-found":        texto = "No existe una cuenta con ese correo."; break;
      case "auth/wrong-password":        texto = "Contraseña incorrecta."; break;
      case "auth/invalid-credential":    texto = "Correo o contraseña incorrectos."; break;
      case "auth/too-many-requests":     texto = "Demasiados intentos. Espera un momento."; break;
      case "auth/network-request-failed":texto = "Revisa tu conexión a internet."; break;
    }
    mostrarMensaje(texto);

    boton.disabled = false;
    boton.textContent = "Ingresar →";
  }
});
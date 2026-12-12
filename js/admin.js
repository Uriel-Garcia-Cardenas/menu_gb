// ============================================
// LÓGICA DEL PANEL ADMIN
// ============================================

import { auth, db, convertirLinkImagen } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, serverTimestamp, getDoc, setDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ---- Referencias del DOM ----
const lista       = document.getElementById("lista-platos");
const btnNuevo    = document.getElementById("btn-nuevo");
const btnLogout   = document.getElementById("btn-logout");
const inputBuscar = document.getElementById("input-buscar");

// Modales
const modal       = document.getElementById("modal");
const modalConfig = document.getElementById("modal-config");

// Formulario Platillo
const modalTitulo = document.getElementById("modal-titulo");
const form        = document.getElementById("form-plato");
const btnCancelar = document.getElementById("btn-cancelar");
const btnGuardar  = document.getElementById("btn-guardar");
const inpId          = document.getElementById("plato-id");
const inpNombre      = document.getElementById("nombre");
const inpDescripcion = document.getElementById("descripcion");
const inpPrecio      = document.getElementById("precio");
const inpGrupo       = document.getElementById("grupo");
const inpCategoria   = document.getElementById("categoria");
const inpImagen      = document.getElementById("imagen");
const preview        = document.getElementById("preview-imagen");

// Formulario Configuración (Portada + WhatsApp)
const btnConfig       = document.getElementById("btn-config");
const formConfig      = document.getElementById("form-config");
const urlPortada      = document.getElementById("url-portada");
const previewPortada  = document.getElementById("preview-portada");
const whatsappNumero  = document.getElementById("whatsapp-numero");
const btnCancelarConfig = document.getElementById("btn-cancelar-config");
const btnGuardarConfig  = document.getElementById("btn-guardar-config");

const platosRef = collection(db, "platos");
const configRef = doc(db, "configuracion", "general"); 

// ---- 1. Verificar sesión ----
onAuthStateChanged(auth, (user) => {
  if (!user) window.location.href = "login.html";
});

btnLogout.addEventListener("click", async (e) => {
  e.preventDefault();
  await signOut(auth);
  window.location.href = "login.html";
});

// ---- 2. Lógica de Búsqueda ----
inputBuscar.addEventListener("input", (e) => {
  renderizar(e.target.value.toLowerCase());
});

// ---- 3. Escuchar cambios en Firestore ----
let platosCache = [];

onSnapshot(platosRef, (snapshot) => {
  platosCache = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  platosCache.sort((a, b) => {
    const grupoA = a.grupo || "Comida";
    const grupoB = b.grupo || "Comida";
    if (grupoA !== grupoB) return grupoA.localeCompare(grupoB);
    const catA = a.categoria || "";
    const catB = b.categoria || "";
    if (catA !== catB) return catA.localeCompare(catB);
    return (a.nombre || "").localeCompare(b.nombre || "");
  });
  renderizar(inputBuscar.value.toLowerCase());
});

// ---- 4. Renderizar lista ----
function renderizar(filtro = "") {
  const platosFiltrados = platosCache.filter(p => (p.nombre || "").toLowerCase().includes(filtro));

  if (platosFiltrados.length === 0) {
    lista.innerHTML = `<p class="estado-vacio">No se encontraron platillos ${filtro ? 'con ese nombre' : ''}.</p>`;
    return;
  }

  lista.innerHTML = "";

  platosFiltrados.forEach((plato) => {
    const card = document.createElement("div");
    card.className = "plato-card";
    const imgSrc = plato.imagen ? convertirLinkImagen(plato.imagen) : "";
    const precioFormateado = Number(plato.precio || 0).toFixed(2);

    card.innerHTML = `
      <img class="thumb" src="${imgSrc || ''}" alt="${escapeHtml(plato.nombre || '')}" onerror="this.style.opacity='0.2'" />
      <div class="info">
        <span class="categoria-badge">${escapeHtml(plato.grupo || 'Comida')} / ${escapeHtml(plato.categoria || '')}</span>
        <h4>${escapeHtml(plato.nombre || '')}</h4>
        <p>${escapeHtml(plato.descripcion || 'Sin descripción')}</p>
      </div>
      <span class="precio">$${precioFormateado}</span>
      <div class="acciones">
        <button class="btn-editar" title="Editar" data-id="${plato.id}">✏️</button>
        <button class="btn-borrar" title="Eliminar" data-id="${plato.id}">🗑️</button>
      </div>
    `;
    lista.appendChild(card);
  });

  lista.querySelectorAll(".btn-editar").forEach((b) => b.addEventListener("click", () => abrirModalEditar(b.dataset.id)));
  lista.querySelectorAll(".btn-borrar").forEach((b) => b.addEventListener("click", () => borrarPlato(b.dataset.id)));
}

function escapeHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

// ---- 5. CRUD DE PLATILLOS ----
btnNuevo.addEventListener("click", () => {
  form.reset();
  inpId.value = "";
  modalTitulo.textContent = "Nuevo plato";
  preview.classList.remove("visible");
  preview.src = "";
  modal.classList.remove("oculto");
});

function abrirModalEditar(id) {
  const plato = platosCache.find((p) => p.id === id);
  if (!plato) return;

  inpId.value = plato.id;
  inpNombre.value = plato.nombre || "";
  inpDescripcion.value = plato.descripcion || "";
  inpPrecio.value = plato.precio || "";
  inpGrupo.value = plato.grupo || "Comida";
  inpCategoria.value = plato.categoria || "Burguers";
  inpImagen.value = plato.imagen || "";

  modalTitulo.textContent = "Editar plato";
  const src = convertirLinkImagen(inpImagen.value);
  if (src) { preview.src = src; preview.classList.add("visible"); } 
  else { preview.classList.remove("visible"); preview.src = ""; }
  modal.classList.remove("oculto");
}

btnCancelar.addEventListener("click", () => modal.classList.add("oculto"));
modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("oculto"); });

inpImagen.addEventListener("input", () => {
  const src = convertirLinkImagen(inpImagen.value);
  if (src) { preview.src = src; preview.classList.add("visible"); } 
  else { preview.classList.remove("visible"); }
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const datos = {
    nombre: inpNombre.value.trim(),
    descripcion: inpDescripcion.value.trim(),
    precio: parseFloat(inpPrecio.value),
    grupo: inpGrupo.value,
    categoria: inpCategoria.value,
    imagen: inpImagen.value.trim(),
  };

  btnGuardar.disabled = true;
  btnGuardar.textContent = "Guardando…";

  try {
    if (inpId.value) {
      await updateDoc(doc(db, "platos", inpId.value), { ...datos, actualizado: serverTimestamp() });
    } else {
      await addDoc(platosRef, { ...datos, creado: serverTimestamp() });
    }
    modal.classList.add("oculto");
  } catch (error) {
    console.error("Error al guardar:", error);
    alert("No se pudo guardar.");
  } finally {
    btnGuardar.disabled = false;
    btnGuardar.textContent = "💾 Guardar";
  }
});

async function borrarPlato(id) {
  const plato = platosCache.find((p) => p.id === id);
  if (!confirm(`¿Eliminar "${plato?.nombre || 'este plato'}"?`)) return;
  try { await deleteDoc(doc(db, "platos", id)); } catch (e) { console.error(e); }
}

// ---- 6. CONFIGURACIÓN GENERAL (PORTADA + WHATSAPP) ----
btnConfig.addEventListener("click", async (e) => {
  e.preventDefault();
  modalConfig.classList.remove("oculto");
  urlPortada.value = "";
  whatsappNumero.value = "";
  previewPortada.classList.remove("visible");
  
  const snap = await getDoc(configRef);
  if (snap.exists()) {
    const data = snap.data();
    if (data.heroImagen) {
      urlPortada.value = data.heroImagen;
      previewPortada.src = convertirLinkImagen(data.heroImagen);
      previewPortada.classList.add("visible");
    }
    if (data.whatsappNumero) {
      whatsappNumero.value = data.whatsappNumero;
    }
  }
});

urlPortada.addEventListener("input", () => {
  const src = convertirLinkImagen(urlPortada.value);
  if (src) { previewPortada.src = src; previewPortada.classList.add("visible"); } 
  else { previewPortada.classList.remove("visible"); }
});

btnCancelarConfig.addEventListener("click", () => modalConfig.classList.add("oculto"));
modalConfig.addEventListener("click", (e) => { if (e.target === modalConfig) modalConfig.classList.add("oculto"); });

formConfig.addEventListener("submit", async (e) => {
  e.preventDefault();
  btnGuardarConfig.disabled = true;
  btnGuardarConfig.textContent = "Guardando…";

  // Limpiamos el número de WhatsApp de espacios o guiones
  const numeroLimpio = whatsappNumero.value.replace(/\D/g, '');

  try {
    await setDoc(configRef, { 
      heroImagen: urlPortada.value.trim(),
      whatsappNumero: numeroLimpio
    }, { merge: true });
    alert("¡Configuración guardada con éxito!");
    modalConfig.classList.add("oculto");
  } catch (error) {
    console.error("Error al guardar configuración:", error);
    alert("No se pudo guardar la configuración.");
  } finally {
    btnGuardarConfig.disabled = false;
    btnGuardarConfig.textContent = "💾 Guardar";
  }
});
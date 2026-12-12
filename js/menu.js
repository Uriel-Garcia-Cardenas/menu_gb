// ============================================
// MENÚ PÚBLICO — Lectura de Firestore y Portada
// ============================================

import { db, convertirLinkImagen } from "./firebase-config.js";
import { collection, onSnapshot, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const contenedor = document.getElementById("contenedor-platos");
const heroBg     = document.getElementById("hero-bg");
const platosRef  = collection(db, "platos");
const configRef  = doc(db, "configuracion", "general");

// ---- 1. Cargar Imagen de Portada ----
async function cargarPortada() {
  try {
    const snap = await getDoc(configRef);
    if (snap.exists() && snap.data().heroImagen) {
      const urlFinal = convertirLinkImagen(snap.data().heroImagen);
      heroBg.style.backgroundImage = `url('${urlFinal}')`;
    }
  } catch (error) {
    console.error("Error al cargar la portada:", error);
  }
}

// Ejecutar la carga de portada al iniciar
cargarPortada();

// ---- 2. Cargar Menú ----
const ORDEN_GRUPOS = ["Comida", "Bebidas"];
const ORDEN_SUBCATEGORIAS = {
  "Comida": ["Burguers", "Hamburguesas de Pollo", "Hot-Dogs"],
  "Bebidas": ["Micheladas", "Tequila", "Ron", "Vodka", "Gin"]
};

onSnapshot(platosRef, (snapshot) => {
  const platos = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderizarMenu(platos);
}, (error) => {
  console.error("Error al cargar el menú:", error);
  contenedor.innerHTML = `<p class="estado-vacio">No se pudo cargar el menú.</p>`;
});

function renderizarMenu(platos) {
  if (platos.length === 0) {
    contenedor.innerHTML = `<p class="estado-vacio">El menú se está actualizando…</p>`;
    return;
  }

  const grupos = {};
  platos.forEach((p) => {
    const grupo = p.grupo || "Comida";
    if (!grupos[grupo]) grupos[grupo] = {};
    const categoria = p.categoria || "Otros";
    if (!grupos[grupo][categoria]) grupos[grupo][categoria] = [];
    grupos[grupo][categoria].push(p);
  });

  contenedor.innerHTML = "";

  ORDEN_GRUPOS.forEach((nombreGrupo) => {
    if (!grupos[nombreGrupo]) return;

    const seccionGrupo = document.createElement("section");
    seccionGrupo.className = "grupo-principal fade-in";
    
    const h2 = document.createElement("h2");
    h2.className = "grupo-titulo";
    h2.textContent = nombreGrupo;
    seccionGrupo.appendChild(h2);

    const subcatsDelGrupo = ORDEN_SUBCATEGORIAS[nombreGrupo] || [];
    const subcatsExtra = Object.keys(grupos[nombreGrupo]).filter(c => !subcatsDelGrupo.includes(c));
    const subcatsOrdenadas = [...subcatsDelGrupo.filter(c => grupos[nombreGrupo][c]), ...subcatsExtra];

    subcatsOrdenadas.forEach((nombreCat) => {
      const seccionCat = document.createElement("div");
      seccionCat.className = "categoria";

      const h3 = document.createElement("h3");
      h3.textContent = nombreCat;
      seccionCat.appendChild(h3);

      grupos[nombreGrupo][nombreCat]
        .sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""))
        .forEach((plato) => {
          const articulo = document.createElement("article");
          articulo.className = "plato-publico";

          const imgSrc = plato.imagen ? convertirLinkImagen(plato.imagen) : "";
          const precio = Number(plato.precio || 0).toFixed(2);

          articulo.innerHTML = `
            ${imgSrc ? `<img class="foto" src="${imgSrc}" alt="${escapeHtml(plato.nombre || '')}" loading="lazy" onerror="this.style.display='none'" />` : ""}
            <div class="cuerpo">
              <div class="fila">
                <span class="nombre">${escapeHtml(plato.nombre || '')}</span>
                <span class="puntos"></span>
                <span class="precio">$${precio}</span>
              </div>
              ${plato.descripcion ? `<p class="descripcion">${escapeHtml(plato.descripcion)}</p>` : ""}
            </div>
          `;
          seccionCat.appendChild(articulo);
        });

      seccionGrupo.appendChild(seccionCat);
    });

    contenedor.appendChild(seccionGrupo);
  });

  activarAnimaciones();
}

function escapeHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

function activarAnimaciones() {
  const secciones = document.querySelectorAll(".categoria");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  secciones.forEach((s) => observer.observe(s));
}
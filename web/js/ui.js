// Piezas de interfaz compartidas: diálogos, avisos y fragmentos de HTML que se repiten.
import { $, estado, escapar, tipoInfo, duracion, ESTADOS_RUTA, ESTADOS_RECURSO } from "./nucleo.js";
import { buscarArea } from "./modelo.js";

// ---------- diálogos ----------
// abrirDialogo({ html, ancho, alAbrir(form), alEnviar(form, boton) → false para no cerrar, segundo })
// El HTML lleva su propio .dialogo-cuerpo y .dialogo-pie; los botones con value="ok" envían.
export function abrirDialogo({ html, ancho = false, alAbrir, alEnviar, alCerrar, segundo = false }) {
  const dlg = $(segundo ? "#dialogo-2" : "#dialogo");
  if (dlg.open) {
    // Se reemplaza un diálogo abierto: su alCerrar corre ya, y el evento "close" que llega después se ignora.
    const previo = dlg._alCerrar;
    dlg._alCerrar = null;
    dlg.close("reemplazo");
    previo?.("reemplazo");
  }
  // Un formulario nuevo cada vez: así no se acumulan los oyentes de diálogos anteriores.
  const viejo = dlg.querySelector("form");
  const form = document.createElement("form");
  form.method = "dialog";
  form.id = viejo.id;
  viejo.replaceWith(form);
  dlg.classList.toggle("ancho", !!ancho);
  form.innerHTML = html;
  const enviar = async (e) => {
    const boton = e.submitter;
    if (!boton || boton.value !== "ok") return; // cancelar / cerrar
    e.preventDefault();
    try {
      const r = alEnviar ? await alEnviar(form, boton) : true;
      if (r !== false) dlg.close("ok");
    } catch (err) {
      const caja = form.querySelector(".error-form");
      if (caja) caja.textContent = err.message || String(err);
      else toast(err.message || String(err));
    }
  };
  form.onsubmit = enviar;
  dlg._alCerrar = alCerrar || null;
  dlg.onclose = () => {
    if (dlg.open) return; // evento atrasado de un diálogo reemplazado
    const fin = dlg._alCerrar;
    dlg._alCerrar = null;
    fin?.(dlg.returnValue);
  };
  dlg.showModal();
  alAbrir?.(form, dlg);
  return { dlg, form, cerrar: () => dlg.close() };
}

export function confirmar(texto, { si = "Sí", no = "Cancelar", peligro = false } = {}) {
  return new Promise((resolve) => {
    let ok = false;
    abrirDialogo({
      segundo: true,
      html: `<div class="dialogo-cuerpo"><p style="margin:0">${escapar(texto)}</p></div>
        <div class="dialogo-pie"><button class="boton" value="no">${escapar(no)}</button><button class="boton ${peligro ? "peligro" : "primario"}" value="ok">${escapar(si)}</button></div>`,
      alEnviar: () => { ok = true; },
      alCerrar: () => resolve(ok),
    });
  });
}

export function pedirTexto(titulo, { valor = "", ayuda = "", multilinea = false, boton = "Guardar" } = {}) {
  return new Promise((resolve) => {
    let resultado = null;
    abrirDialogo({
      segundo: true,
      html: `<div class="dialogo-cuerpo"><h2>${escapar(titulo)}</h2>
        <label class="campo">${multilinea ? `<textarea name="t">${escapar(valor)}</textarea>` : `<input type="text" name="t" value="${escapar(valor)}" autocomplete="off">`}
        ${ayuda ? `<p class="ayuda">${escapar(ayuda)}</p>` : ""}</label></div>
        <div class="dialogo-pie"><button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">${escapar(boton)}</button></div>`,
      alAbrir: (f) => f.t.focus(),
      alEnviar: (f) => { resultado = f.t.value.trim(); },
      alCerrar: () => resolve(resultado),
    });
  });
}

// ---------- aviso flotante ----------
let temporizadorToast = null;
export function toast(texto, { accion, alAccion, ms = 3200 } = {}) {
  const t = $("#toast");
  t.innerHTML = `<span>${escapar(texto)}</span>${accion ? `<button type="button">${escapar(accion)}</button>` : ""}`;
  clearTimeout(t._sale);
  t.classList.remove("mv-sale", "oculto"); // 0.10 · entra subiendo (clase mv-aviso, base común)
  if (accion) t.querySelector("button").onclick = () => { ocultarToast(t); alAccion?.(); };
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => ocultarToast(t), ms);
}
// Sale bajando y se apaga; con el movimiento apagado (o sin la base común) se esconde de una.
function ocultarToast(t) {
  if (t.classList.contains("oculto")) return;
  if (!window.Movimiento || Movimiento.nivel() === "apagado") { t.classList.add("oculto"); return; }
  t.classList.add("mv-sale");
  clearTimeout(t._sale);
  t._sale = setTimeout(() => { t.classList.add("oculto"); t.classList.remove("mv-sale"); }, 260);
}

// ---------- fragmentos ----------
export function chipsAreas(ids = []) {
  return ids.map((id) => buscarArea(estado.datos, id)).filter(Boolean)
    .map((a) => `<span class="chip-area"><span class="punto-area" style="--color:${a.color}"></span>${escapar(a.nombre)}</span>`).join("");
}
export const barraProgreso = (porcentaje) => `<div class="barra-progreso" role="progressbar" aria-valuenow="${porcentaje}" aria-valuemin="0" aria-valuemax="100"><i class="mv-llena" style="width:${porcentaje}%"></i></div>`;
export const iconoTipo = (t) => `<span class="icono-tipo" title="${escapar(tipoInfo(t).nombre)}">${tipoInfo(t).icono}</span>`;
export const insigniaRuta = (e) => `<span class="insignia-estado" data-estado="${e}">${escapar(ESTADOS_RUTA[e] || e)}</span>`;
export const insigniaRecurso = (e) => `<span class="insignia-estado" data-estado="${e}">${escapar(ESTADOS_RECURSO[e] || e)}</span>`;
export const textoDuracion = (min) => (min ? `⏱ ${duracion(min)}` : "");

export function portadaHTML(r) {
  if (r?.portada) return `<span class="portada" style="background-image:url('${escapar(r.portada)}')"></span>`;
  return `<span class="portada">${tipoInfo(r?.tipo).icono}</span>`;
}

export function opcionesAreas(seleccionadas = []) {
  return estado.datos.areas.filter((a) => !a.archivada).map((a) => `<label class="casilla"><input type="checkbox" name="areas" value="${a.id}" ${seleccionadas.includes(a.id) ? "checked" : ""}>
    <span class="punto-area" style="--color:${a.color}"></span>${escapar(a.nombre)}</label>`).join("");
}

// 0.9 · Listas largas por tandas: se pinta lo primero y el resto se agrega al acercarse al final
// (o con «Mostrar más» si el navegador no sabe avisar). Cada lista recuerda cuánto se mostró, así
// un repintado (al guardar o sincronizar) no la corta ni mueve la página.
const TANDA = 80;
const mostrados = new Map();
const pendientes = new Map();

export function listaPorTandas(clave, lista, fila, { tanda = TANDA } = {}) {
  const n = Math.min(lista.length, Math.max(tanda, mostrados.get(clave) || 0));
  mostrados.set(clave, n);
  pendientes.set(clave, { lista, fila, tanda });
  const resto = lista.length - n;
  return lista.slice(0, n).map(fila).join("") + (resto > 0 ? marcaMas(clave, resto) : "");
}

const marcaMas = (clave, resto) => `<button type="button" class="boton fantasma mas-lista" data-mas-lista="${escapar(clave)}">Mostrar ${Math.min(resto, TANDA)} más (quedan ${resto})</button>`;

function mostrarMas(boton) {
  const clave = boton.dataset.masLista;
  const p = pendientes.get(clave);
  if (!p) return;
  const desde = mostrados.get(clave) || 0;
  const hasta = Math.min(p.lista.length, desde + p.tanda);
  mostrados.set(clave, hasta);
  const resto = p.lista.length - hasta;
  boton.insertAdjacentHTML("beforebegin", p.lista.slice(desde, hasta).map(p.fila).join(""));
  if (resto > 0) {
    boton.outerHTML = marcaMas(clave, resto);
    vigilarTandas(document);
  } else boton.remove();
}

let vigia = null;
export function vigilarTandas(raiz = document) {
  const botones = raiz.querySelectorAll?.("[data-mas-lista]") || [];
  if (!botones.length) return;
  if (!vigia && typeof IntersectionObserver === "function") {
    vigia = new IntersectionObserver((entradas) => {
      for (const e of entradas) if (e.isIntersecting) { vigia.unobserve(e.target); mostrarMas(e.target); }
    }, { rootMargin: "600px 0px" });
  }
  for (const b of botones) {
    if (vigia) vigia.observe(b);
    if (!b.dataset.conClic) { b.dataset.conClic = "1"; b.addEventListener("click", () => mostrarMas(b)); }
  }
}

// Si se cambia de filtro, la lista vuelve a empezar desde la primera tanda.
export const reiniciarTandas = (clave) => mostrados.delete(clave);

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
  t.classList.remove("oculto");
  if (accion) t.querySelector("button").onclick = () => { t.classList.add("oculto"); alAccion?.(); };
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => t.classList.add("oculto"), ms);
}

// ---------- fragmentos ----------
export function chipsAreas(ids = []) {
  return ids.map((id) => buscarArea(estado.datos, id)).filter(Boolean)
    .map((a) => `<span class="chip-area"><span class="punto-area" style="--color:${a.color}"></span>${escapar(a.nombre)}</span>`).join("");
}
export const barraProgreso = (porcentaje) => `<div class="barra-progreso" role="progressbar" aria-valuenow="${porcentaje}" aria-valuemin="0" aria-valuemax="100"><i style="width:${porcentaje}%"></i></div>`;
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

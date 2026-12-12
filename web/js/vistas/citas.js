// Citar un recurso (APA 7 y BibTeX) y exportar el catálogo en BibTeX para Zotero o LaTeX.
import { estado, escapar, preferencia, guardarPreferencia, toast } from "../nucleo.js";
import { abrirDialogo } from "../ui.js";
import { buscarRecurso } from "../modelo.js";
import { referenciaAPA, referenciaHTML, citaEnTexto, entradaBib, bibtex, esCitable, autoresDe } from "../citas.js";

const idiomaCitas = () => preferencia("idiomaCitas", "es");

// Copia texto; si hay HTML, lo copia también, para que al pegar en Word o Docs se conserven las cursivas.
async function copiar(texto, html) {
  try {
    if (html && globalThis.ClipboardItem && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([texto], { type: "text/plain" }), "text/html": new Blob([html], { type: "text/html" }) })]);
    } else await navigator.clipboard.writeText(texto);
    toast("Copiada");
  } catch {
    toast("No pude copiar; selecciona el texto y cópialo a mano.");
  }
}

export function abrirCitar(recursoId) {
  const r = buscarRecurso(estado.datos, recursoId);
  if (!r) return;
  const pintarCuerpo = (form) => {
    const idioma = idiomaCitas();
    const op = { idioma };
    const faltan = [!r.autor && "autor", !String(r.anio || "").match(/\d{4}/) && "año", !r.editorial && !r.url && !r.doi && "editorial, revista o enlace"].filter(Boolean);
    const varios = autoresDe(r.autor).length;
    form.querySelector("[data-citas]").innerHTML = `
      <p class="etiqueta">Referencia (lista final)</p>
      <div class="tarjeta cita-apa">${referenciaHTML(r, op)}</div>
      <div class="botones-fila"><button type="button" class="boton chico primario" data-copiar="apa">Copiar referencia</button></div>
      <p class="etiqueta" style="margin-top:14px">Cita en el texto</p>
      <div class="cita-texto"><code>${escapar(citaEnTexto(r, op))}</code><button type="button" class="boton chico" data-copiar="parentetica">Copiar</button></div>
      <div class="cita-texto"><code>${escapar(citaEnTexto(r, { ...op, narrativa: true }))}</code><button type="button" class="boton chico" data-copiar="narrativa">Copiar</button></div>
      ${varios >= 3 ? `<p class="ayuda">Con tres autores o más, APA 7 usa «et al.» desde la primera cita.</p>` : ""}
      <details style="margin-top:14px"><summary>BibTeX (para Zotero o LaTeX)</summary><pre class="cita-bib">${escapar(entradaBib(r))}</pre>
        <button type="button" class="boton chico" data-copiar="bib">Copiar BibTeX</button></details>
      ${faltan.length ? `<p class="ayuda" style="margin-top:12px">Falta ${faltan.join(", ")}: complétalo en «Datos del recurso» y la cita sale completa. Si el autor tiene dos apellidos, escríbelo como «García Márquez, Gabriel».</p>` : `<p class="ayuda" style="margin-top:12px">Revísala antes de entregar: Paideia arma la cita con los datos que tiene. Si el autor tiene dos apellidos, escríbelo en «Datos del recurso» como «García Márquez, Gabriel».</p>`}`;
  };
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>Citar</h2><p class="ayuda" style="margin-top:0">${escapar(r.titulo)} · APA 7</p>
      <div class="chips" role="group" aria-label="Idioma de la cita"><button type="button" class="chip" data-idioma="es">En español</button><button type="button" class="chip" data-idioma="en">En inglés</button></div>
      <div data-citas></div></div>
      <div class="dialogo-pie"><button type="button" class="boton fantasma" onclick="this.closest('dialog').close()">Cerrar</button></div>`,
    alAbrir: (form) => {
      const marcar = () => form.querySelectorAll("[data-idioma]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.idioma === idiomaCitas())));
      marcar(); pintarCuerpo(form);
      form.addEventListener("click", (e) => {
        const i = e.target.closest("[data-idioma]");
        if (i) { guardarPreferencia("idiomaCitas", i.dataset.idioma); marcar(); pintarCuerpo(form); return; }
        const c = e.target.closest("[data-copiar]");
        if (!c) return;
        const op = { idioma: idiomaCitas() };
        if (c.dataset.copiar === "apa") copiar(referenciaAPA(r, op), referenciaHTML(r, op));
        else if (c.dataset.copiar === "parentetica") copiar(citaEnTexto(r, op));
        else if (c.dataset.copiar === "narrativa") copiar(citaEnTexto(r, { ...op, narrativa: true }));
        else copiar(entradaBib(r));
      });
    },
  });
}

// Exporta en un .bib los recursos de la lista que se está viendo (con sus filtros), o todo el catálogo.
export function abrirExportarBib(visibles) {
  const todos = estado.datos.recursos.filter(esCitable);
  const filtrados = (visibles || []).filter(esCitable);
  const hayFiltro = filtrados.length && filtrados.length < todos.length;
  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><h2>Exportar a BibTeX</h2>
      <p class="ayuda">Un archivo <code>.bib</code> con tus recursos, para importarlo en Zotero (Archivo → Importar) o usarlo en LaTeX. Quedan fuera las actividades propias de las rutas.</p>
      ${hayFiltro ? `<label class="casilla"><input type="radio" name="cuales" value="filtro" checked> Los ${filtrados.length} de la lista que estás viendo</label>
        <label class="casilla"><input type="radio" name="cuales" value="todos"> Todo el catálogo (${todos.length})</label>` : `<p>${todos.length} ${todos.length === 1 ? "recurso" : "recursos"}.</p>`}
      </div>
      <div class="dialogo-pie"><button type="button" class="boton izquierda" data-copiar-bib>Copiar</button><button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok" ${todos.length ? "" : "disabled"}>Descargar .bib</button></div>`,
    alAbrir: (form) => form.querySelector("[data-copiar-bib]").addEventListener("click", () => copiar(texto(form))),
    alEnviar: (form) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([texto(form)], { type: "application/x-bibtex" }));
      a.download = `paideia-${new Date().toISOString().slice(0, 10)}.bib`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
  });
  function texto(form) { return bibtex(hayFiltro && form.cuales?.value === "filtro" ? filtrados : todos); }
}

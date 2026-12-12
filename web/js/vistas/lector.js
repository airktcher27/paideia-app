// 0.8 · Leer un PDF dentro de Paideia (pdf.js): página a página, con el texto de la página para copiar o guardar
// como cita en la ficha, la página donde ibas y un modo enfocado sin menú. En el escritorio abre los PDF de tu carpeta
// de lecturas; en la web y el celular, un PDF que elijas del equipo o el enlace del recurso si es un PDF.
import { estado, escapar, guardar, preferencia, guardarPreferencia, toast } from "../nucleo.js";
import { buscarRecurso } from "../modelo.js";
import { agregarCitas, fichaDe } from "../estudio.js";
import { puedeLeerPdfAqui, leerPdfLocal, pedir } from "../plataforma.js";
import { carpetaLecturas } from "./lecturas.js";

let pdfjs = null;
async function cargarPdfjs() {
  if (pdfjs) return pdfjs;
  pdfjs = await import("../vendor/pdfjs/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  return pdfjs;
}

const esPdf = (rel) => /\.pdf$/i.test(rel || "");
export const pdfsDe = (r) => (r?.archivos || []).filter(esPdf);
export const urlPdf = (r) => (/\.pdf(\?|#|$)/i.test(r?.url || "") ? r.url : "");
// ¿Mostrar «Leer aquí» para este recurso?
export const sePuedeLeerAqui = (r) => !!r && ((puedeLeerPdfAqui() && pdfsDe(r).length > 0) || !!urlPdf(r) || ["libro", "capítulo", "artículo", "paper"].includes(r.tipo));

const actual = { recursoId: null, doc: null, pagina: 1, escala: null, texto: "" };
const claveMarca = (id) => `pagina-${id}`;

export function pintarLector(raiz, id) {
  // Al guardar, la app repinta: si ya está abierto este lector, no se toca (se perdería el documento cargado).
  if (raiz.querySelector(`[data-lector="${CSS.escape(id || "")}"]`)) return;
  const d = estado.datos;
  const r = buscarRecurso(d, id);
  if (!r) { raiz.innerHTML = `<p class="vacio">No encuentro ese recurso.</p>`; return; }
  actual.recursoId = r.id; actual.doc = null; actual.texto = "";
  actual.pagina = Number(preferencia(claveMarca(r.id), 1)) || 1;
  const locales = puedeLeerPdfAqui() ? pdfsDe(r) : [];
  raiz.innerHTML = `<div class="lector" data-lector="${escapar(r.id)}">
    <div class="lector-barra">
      <a class="enlace" href="#ficha/${escapar(r.id)}">← Ficha</a>
      <b class="lector-titulo" title="${escapar(r.titulo)}">${escapar(r.titulo)}</b>
      <span class="espaciador"></span>
      <button type="button" class="boton chico" data-lector-ir="-1" aria-label="Página anterior">‹</button>
      <label class="lector-pagina"><input type="number" min="1" value="${actual.pagina}" data-lector-pagina aria-label="Página"> <span data-lector-total>/ …</span></label>
      <button type="button" class="boton chico" data-lector-ir="1" aria-label="Página siguiente">›</button>
      <button type="button" class="boton chico fantasma" data-lector-zoom="-1" aria-label="Alejar">−</button>
      <button type="button" class="boton chico fantasma" data-lector-zoom="1" aria-label="Acercar">+</button>
      <button type="button" class="boton chico fantasma" data-lector-enfoque aria-pressed="${document.body.dataset.enfoque === "si"}">Enfocado</button>
    </div>
    <div class="lector-cuerpo">
      <div class="lector-hoja" data-lector-hoja>${elegirFuente(r, locales)}</div>
      <aside class="lector-notas">
        <details data-lector-texto-caja><summary>Texto de esta página</summary><div class="lector-texto" data-lector-texto tabindex="0"></div>
          <button type="button" class="boton chico" data-lector-citar>Guardar lo seleccionado como cita</button></details>
        <label class="campo"><span>Nota en esta página</span><textarea rows="3" data-lector-nota placeholder="Una idea, una duda…"></textarea></label>
        <button type="button" class="boton chico primario" data-lector-anotar>Guardar en la ficha</button>
        <p class="ayuda">Va a la ficha de lectura con el número de página, junto a tus subrayados de KOReader.</p>
        <div data-lector-citas>${citasPagina(r.id)}</div>
      </aside>
    </div></div>`;
  conectar(raiz, r, locales);
  if (locales.length === 1) abrirLocal(raiz, r, locales[0]);
  else if (!locales.length && urlPdf(r)) abrirUrl(raiz, r, urlPdf(r));
}

function elegirFuente(r, locales) {
  if (locales.length > 1) return `<div class="lector-elegir"><p>Este recurso tiene varios PDF:</p>${locales.map((rel) => `<button type="button" class="boton chico" data-lector-local="${escapar(rel)}">${escapar(rel.split("/").pop())}</button>`).join(" ")}</div>`;
  if (locales.length || urlPdf(r)) return `<p class="ayuda">Abriendo…</p>`;
  return `<div class="lector-elegir"><p>Elige el PDF de «${escapar(r.titulo)}» en este equipo. No se sube a ningún lado: se lee aquí mismo.</p>
    <label class="boton primario">Elegir PDF<input type="file" accept="application/pdf,.pdf" hidden data-lector-archivo></label>
    ${puedeLeerPdfAqui() && !carpetaLecturas() ? `<p class="ayuda">Si eliges tu carpeta de lecturas en Ajustes, Paideia encuentra los PDF sola.</p>` : ""}</div>`;
}

function citasPagina(recursoId) {
  const citas = (fichaDe(estado.datos, recursoId)?.citas || []).filter((c) => c.pagina === actual.pagina);
  if (!citas.length) return "";
  return `<p class="etiqueta" style="margin-top:12px">En esta página</p><ul class="lista-ayuda">${citas.map((c) => `<li>${escapar(c.texto)}${c.nota ? ` <span class="ayuda">· ${escapar(c.nota)}</span>` : ""}</li>`).join("")}</ul>`;
}

async function abrirLocal(raiz, r, rel) {
  try { await abrirBytes(raiz, r, await leerPdfLocal(carpetaLecturas(), rel)); }
  catch (e) { hoja(raiz).innerHTML = `<p class="ayuda">${escapar(String(e?.message || e))}</p>`; }
}
async function abrirUrl(raiz, r, url) {
  try {
    const resp = await pedir(url);
    if (!resp.ok) throw new Error(`El sitio respondió ${resp.status}`);
    await abrirBytes(raiz, r, new Uint8Array(await resp.arrayBuffer()));
  } catch {
    hoja(raiz).innerHTML = elegirFuente({ ...r, url: "" }, []);
    toast("No pude bajar el PDF del enlace; elígelo de tu equipo.");
  }
}

const hoja = (raiz) => raiz.querySelector("[data-lector-hoja]");

async function abrirBytes(raiz, r, bytes) {
  const lib = await cargarPdfjs();
  actual.doc = await lib.getDocument({ data: bytes, isEvalSupported: false }).promise;
  raiz.querySelector("[data-lector-total]").textContent = `/ ${actual.doc.numPages}`;
  actual.pagina = Math.min(Math.max(1, actual.pagina), actual.doc.numPages);
  await pintarPagina(raiz, r);
}

let pintando = null;
async function pintarPagina(raiz, r) {
  if (!actual.doc) return;
  const n = actual.pagina;
  const pagina = await actual.doc.getPage(n);
  const contenedor = hoja(raiz);
  const ancho = Math.max(280, contenedor.clientWidth - 8);
  const base = pagina.getViewport({ scale: 1 });
  if (!actual.escala) actual.escala = Math.min(2, ancho / base.width);
  const vista = pagina.getViewport({ scale: actual.escala });
  const ratio = window.devicePixelRatio || 1;
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.floor(vista.width * ratio); lienzo.height = Math.floor(vista.height * ratio);
  lienzo.style.width = `${Math.floor(vista.width)}px`; lienzo.style.height = `${Math.floor(vista.height)}px`;
  lienzo.setAttribute("role", "img"); lienzo.setAttribute("aria-label", `Página ${n}`);
  pintando?.cancel?.();
  pintando = pagina.render({ canvasContext: lienzo.getContext("2d"), viewport: vista, transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : null });
  try { await pintando.promise; } catch { return; }
  if (actual.pagina !== n) return;
  contenedor.replaceChildren(lienzo);
  raiz.querySelector("[data-lector-pagina]").value = n;
  guardarPreferencia(claveMarca(r.id), n);
  const contenido = await pagina.getTextContent();
  actual.texto = contenido.items.map((x) => x.str + (x.hasEOL ? "\n" : "")).join("").replace(/[ \t]+/g, " ").trim();
  raiz.querySelector("[data-lector-texto]").textContent = actual.texto || "(Esta página no tiene texto: quizá es una imagen escaneada.)";
  raiz.querySelector("[data-lector-citas]").innerHTML = citasPagina(r.id);
}

function conectar(raiz, r, locales) {
  const lector = raiz.querySelector("[data-lector]");
  const ir = (n) => { if (!actual.doc) return; actual.pagina = Math.min(Math.max(1, n), actual.doc.numPages); pintarPagina(raiz, r); };
  lector.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lector-ir]");
    if (b) { ir(actual.pagina + Number(b.dataset.lectorIr)); return; }
    const z = e.target.closest("[data-lector-zoom]");
    if (z) { actual.escala = Math.min(4, Math.max(0.4, (actual.escala || 1) * (Number(z.dataset.lectorZoom) > 0 ? 1.2 : 1 / 1.2))); pintarPagina(raiz, r); return; }
    const l = e.target.closest("[data-lector-local]");
    if (l) { abrirLocal(raiz, r, l.dataset.lectorLocal); return; }
    const en = e.target.closest("[data-lector-enfoque]");
    if (en) { const si = document.body.dataset.enfoque !== "si"; document.body.dataset.enfoque = si ? "si" : ""; en.setAttribute("aria-pressed", String(si)); return; }
    if (e.target.closest("[data-lector-anotar]")) {
      const ta = lector.querySelector("[data-lector-nota]");
      const texto = ta.value.trim();
      if (!texto) { ta.focus(); return; }
      agregarCitas(estado.datos, r.id, [{ texto, pagina: actual.pagina, color: "gris" }]);
      guardar(); ta.value = "";
      lector.querySelector("[data-lector-citas]").innerHTML = citasPagina(r.id);
      toast(`Guardado en la ficha · página ${actual.pagina}`);
      return;
    }
    if (e.target.closest("[data-lector-citar]")) {
      const sel = String(getSelection() || "").trim();
      if (!sel) { toast("Selecciona primero un trozo del texto de la página."); return; }
      const nota = lector.querySelector("[data-lector-nota]").value.trim();
      const n = agregarCitas(estado.datos, r.id, [{ texto: sel, nota, pagina: actual.pagina, color: "morado" }]);
      guardar();
      lector.querySelector("[data-lector-citas]").innerHTML = citasPagina(r.id);
      toast(n ? `Cita guardada · página ${actual.pagina}` : "Esa cita ya estaba en la ficha");
    }
  });
  lector.addEventListener("change", (e) => {
    if (e.target.matches("[data-lector-pagina]")) ir(Number(e.target.value));
    if (e.target.matches("[data-lector-archivo]")) {
      const a = e.target.files[0];
      if (a) a.arrayBuffer().then((b) => abrirBytes(raiz, r, new Uint8Array(b))).catch(() => toast("No pude abrir ese PDF."));
    }
  });
  const teclas = (e) => {
    if (!document.body.contains(lector)) { document.removeEventListener("keydown", teclas); document.body.dataset.enfoque = ""; return; }
    if (e.target.closest("input, textarea, select") || document.querySelector("dialog[open]")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); ir(actual.pagina + 1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); ir(actual.pagina - 1); }
    if (e.key === "Escape" && document.body.dataset.enfoque === "si") { document.body.dataset.enfoque = ""; lector.querySelector("[data-lector-enfoque]").setAttribute("aria-pressed", "false"); }
  };
  document.addEventListener("keydown", teclas);
  if (!locales.length) void 0;
}

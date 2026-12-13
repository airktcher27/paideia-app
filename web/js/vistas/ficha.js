// Ficha de lectura de un recurso: resumen, ideas, dudas, subrayados (de KOReader o pegados), notas de video,
// y de ahí al glosario o al repaso.
import { estado, escapar, guardar, pintar, tipoInfo, fechaCorta, hoyISO } from "../nucleo.js";
import { abrirCitar } from "./citas.js";
import { esCitable } from "../citas.js";
import { buscarRecurso, agregarRecurso } from "../modelo.js";
import { fichaDe, COLORES_SUBRAYADO, leerSubrayados, emparejarRecurso, agregarCitas, textoMinuto, idYoutube, conceptoPorTermino } from "../estudio.js";
import { abrirDialogo, toast, portadaHTML, chipsAreas } from "../ui.js";
import { abrirEnlace } from "../plataforma.js";
import { botonesArchivo } from "./lecturas.js";
import { sePuedeLeerAqui } from "./lector.js";
import { editarConcepto } from "./glosario.js";
import { editarTarjeta } from "./repaso.js";
import { abrirRecurso } from "./recursos.js";
import { abrirEnviar } from "./enviar.js";

let filtroColor = "";

export function pintarFicha(raiz, recursoId) {
  const d = estado.datos;
  const r = buscarRecurso(d, recursoId);
  if (!r) { raiz.innerHTML = `<p class="vacio">Ese recurso ya no existe. <a href="#recursos">Volver a recursos</a></p>`; return; }
  const f = fichaDe(d, r.id) || { resumen: "", ideas: "", preguntas: "", citas: [], marcas: [] };
  const conceptos = d.conceptos.filter((c) => c.fuentes.includes(r.id));
  const tarjetas = d.tarjetas.filter((t) => t.recursoId === r.id).length;
  const yt = idYoutube(r.url);
  const colores = [...new Set(f.citas.map((c) => c.color))];
  const citas = f.citas.filter((c) => !filtroColor || c.color === filtroColor);
  const candidatas = f.citas.filter((c) => !c.destino && COLORES_SUBRAYADO[c.color]?.sugiere).length;

  raiz.innerHTML = `<a class="volver" href="#recursos">← Recursos</a>
    <div class="cabeza-ficha">${portadaHTML(r)}<div class="titulos"><p class="etiqueta">${tipoInfo(r.tipo).nombre} · ficha de lectura</p><h1>${escapar(r.titulo)}</h1>
      <div class="meta">${[r.autor, r.editorial, r.anio].filter(Boolean).map((t) => `<span>${escapar(t)}</span>`).join("")}${chipsAreas(r.areas)}</div>
      <div class="botones-fila" style="margin-top:10px">${botonesArchivo(r)}${sePuedeLeerAqui(r) ? `<a class="boton chico" href="#leer/${escapar(r.id)}">Leer aquí</a>` : ""}${r.url ? `<button type="button" class="boton chico${r.archivos?.length ? "" : " primario"}" data-abrir="${escapar(r.url)}">${r.archivos?.length ? "Abrir en la web" : "Abrir"}</button>` : ""}
        <button type="button" class="boton chico" data-accion="importar-subrayados" data-recurso-destino="${r.id}">Importar subrayados</button>
        ${esCitable(r) ? `<button type="button" class="boton chico fantasma" data-citar="${r.id}">Citar</button>` : ""}
        <button type="button" class="boton chico fantasma" data-ver-ficha-recurso="${r.id}">Datos del recurso</button>
        <button type="button" class="boton chico fantasma" data-enviar-ficha="${r.id}" title="A Notas, Referencias o Tesis">Enviar a…</button>
        <button type="button" class="boton chico fantasma" data-exportar-ficha="${r.id}">Copiar en Markdown</button></div></div></div>

    <div class="rejilla-ficha">
      ${campoFicha("resumen", "Resumen", "De qué trata, en 5–10 líneas, sin mirar el texto.", f.resumen)}
      ${campoFicha("ideas", "Ideas centrales", "Una por línea. Lo que te llevarías si olvidaras todo lo demás.", f.ideas)}
      ${campoFicha("preguntas", "Preguntas y dudas", "Lo que no entendiste, lo que discutirías con el autor, lo que conecta con otras lecturas.", f.preguntas)}
    </div>

    ${yt || f.marcas.length ? `<p class="subtitulo">Notas del video</p><div class="tarjeta">${f.marcas.length ? `<ul class="marcas">${f.marcas.map((m) => `<li>
        <button type="button" class="enlace minuto" data-ir-minuto="${m.t}">${textoMinuto(m.t)}</button><span>${escapar(m.texto)}</span>
        <button type="button" class="boton-icono chico" data-borrar-marca="${m.id}" aria-label="Borrar">✕</button></li>`).join("")}</ul>` : `<p class="ayuda" style="margin:0">Mientras ves el video desde su paso, marca minutos con notas: aparecen aquí.</p>`}</div>` : ""}

    <p class="subtitulo">Subrayados${f.citas.length ? ` · ${f.citas.length}` : ""}</p>
    ${f.citas.length ? `${candidatas ? `<p class="ayuda">${candidatas} ${candidatas === 1 ? "subrayado sugiere" : "subrayados sugieren"} pasar al glosario (amarillos) o al repaso (morados y rojos).</p>` : ""}
      ${colores.length > 1 ? `<div class="chips"><button type="button" class="chip" data-color-cita="" aria-pressed="${!filtroColor}">Todos</button>${colores.map((c) => `<button type="button" class="chip" data-color-cita="${c}" aria-pressed="${filtroColor === c}"><span class="punto-area" style="--color:${COLORES_SUBRAYADO[c]?.css}"></span> ${COLORES_SUBRAYADO[c]?.nombre || c}</button>`).join("")}</div>` : ""}
      <div class="citas">${citas.map((c) => filaCita(r, c)).join("")}</div>`
      : `<div class="tarjeta"><p class="ayuda" style="margin:0">Importa los subrayados que exporta KOReader (JSON o Markdown) o pega pasajes. Con tu código de colores: los <b style="color:${COLORES_SUBRAYADO.amarillo.css}">amarillos</b> se proponen para el glosario y los <b style="color:${COLORES_SUBRAYADO.morado.css}">morados</b> y <b style="color:${COLORES_SUBRAYADO.rojo.css}">rojos</b> para tarjetas.</p></div>`}

    ${conceptos.length || tarjetas ? `<p class="subtitulo">De aquí salieron</p><div class="tarjeta">
      ${conceptos.length ? `<div class="terminos">${conceptos.map((c) => `<button type="button" class="chip" data-concepto="${c.id}">${escapar(c.termino)}</button>`).join("")}</div>` : ""}
      ${tarjetas ? `<p class="ayuda" style="margin:${conceptos.length ? "8px 0 0" : 0}">${tarjetas} ${tarjetas === 1 ? "tarjeta" : "tarjetas"} de repaso con texto de este recurso.</p>` : ""}</div>` : ""}`;

  // Guardado automático de los textos (sin repintar, para no perder el foco).
  raiz.querySelectorAll("textarea[data-campo-ficha]").forEach((ta) => ta.addEventListener("input", () => {
    clearTimeout(ta._t);
    ta._t = setTimeout(() => {
      const ficha = fichaDe(estado.datos, r.id, true);
      ficha[ta.dataset.campoFicha] = ta.value;
      ficha.editada = Date.now();
      guardar();
      const aviso = ta.closest(".tarjeta")?.querySelector(".guardado");
      // 0.10 · un check que se dibuja (efecto 12 de la base común)
      if (aviso) { aviso.innerHTML = `<svg class="check-guardado" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path class="mv-trazo" pathLength="1" d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg> Guardado`; clearTimeout(aviso._t); aviso._t = setTimeout(() => (aviso.textContent = ""), 1800); }
    }, 600);
  }));
  raiz.querySelectorAll("[data-color-cita]").forEach((b) => b.addEventListener("click", () => { filtroColor = b.dataset.colorCita; pintar(); }));
}

const campoFicha = (campo, titulo, ayuda, valor) => `<div class="tarjeta campo-ficha"><div class="cabeza-campo"><b>${titulo}</b><span class="guardado ayuda"></span></div>
  <textarea data-campo-ficha="${campo}" rows="6" placeholder="${escapar(ayuda)}">${escapar(valor || "")}</textarea></div>`;

function filaCita(r, c) {
  const col = COLORES_SUBRAYADO[c.color] || COLORES_SUBRAYADO.otro;
  const sugiere = !c.destino && col.sugiere;
  return `<div class="cita mv-aparece" style="--color:${col.css}">
    <blockquote>${escapar(c.texto)}</blockquote>
    ${c.nota ? `<p class="nota-cita">✎ ${escapar(c.nota)}</p>` : ""}
    <div class="meta"><span>${col.nombre}</span>${c.pagina ? `<span>p. ${escapar(c.pagina)}</span>` : ""}${c.capitulo ? `<span>${escapar(c.capitulo)}</span>` : ""}
      ${c.destino ? `<span class="insignia-estado" data-estado="hecho">${{ concepto: "En el glosario", tarjeta: "En el repaso", descartada: "Descartado" }[c.destino]}</span>` : ""}<span class="espaciador"></span>
      ${c.destino !== "concepto" ? `<button type="button" class="boton chico ${sugiere === "concepto" ? "primario" : "fantasma"}" data-cita-concepto="${c.id}">→ Glosario</button>` : ""}
      ${c.destino !== "tarjeta" ? `<button type="button" class="boton chico ${sugiere === "tarjeta" ? "primario" : "fantasma"}" data-cita-tarjeta="${c.id}">→ Tarjeta</button>` : ""}
      ${sugiere ? `<button type="button" class="boton chico fantasma" data-cita-descartar="${c.id}">Descartar</button>` : ""}
      <button type="button" class="boton-icono chico" data-cita-borrar="${c.id}" aria-label="Borrar subrayado">✕</button></div></div>`;
}

// Un término probable para una definición subrayada: lo que va antes de ":" o " es " / " son ".
function terminoProbable(texto) {
  const m = texto.match(/^\s*([^:.;]{2,60}?)\s*(?::|\s(?:es|son|se define como|consiste en|refiere a)\s)/i);
  return m ? m[1].replace(/^(el|la|los|las|un|una)\s+/i, "").trim() : "";
}

export function manejarClicFicha(e) {
  const d = estado.datos;
  const enFicha = location.hash.startsWith("#ficha/");
  const rid = enFicha ? decodeURIComponent(location.hash.slice(7)) : null;
  const ab = e.target.closest("[data-abrir]");
  if (ab && enFicha) { abrirEnlace(ab.dataset.abrir); return true; }
  const vr = e.target.closest("[data-ver-ficha-recurso]");
  if (vr) { abrirRecurso(vr.dataset.verFichaRecurso); return true; }
  const ci = e.target.closest("[data-citar]");
  if (ci) { abrirCitar(ci.dataset.citar); return true; }
  const ex = e.target.closest("[data-exportar-ficha]");
  if (ex) { copiarFicha(ex.dataset.exportarFicha); return true; }
  const en = e.target.closest("[data-enviar-ficha]");
  if (en) { abrirEnviar(en.dataset.enviarFicha); return true; }
  if (!enFicha) return false;
  const r = buscarRecurso(d, rid);
  const f = fichaDe(d, rid);
  const cita = (id) => f?.citas.find((c) => c.id === id);

  const im = e.target.closest("[data-ir-minuto]");
  if (im) { const yt = idYoutube(r?.url); if (yt) abrirEnlace(`https://www.youtube.com/watch?v=${yt}&t=${im.dataset.irMinuto}s`); return true; }
  const bm = e.target.closest("[data-borrar-marca]");
  if (bm) { f.marcas = f.marcas.filter((m) => m.id !== bm.dataset.borrarMarca); guardar(); pintar(); return true; }
  const cc = e.target.closest("[data-cita-concepto]");
  if (cc) {
    const c = cita(cc.dataset.citaConcepto);
    const termino = terminoProbable(c.texto);
    const ya = termino ? conceptoPorTermino(d, termino) : null;
    editarConcepto(ya?.id || null, { datos: { termino, definicion: "", cita: c.texto, areas: [...(r.areas || [])], fuentes: [r.id], citaId: c.id, recursoId: r.id },
      alGuardar: () => { c.destino = "concepto"; guardar(); pintar(); } });
    return true;
  }
  const ct = e.target.closest("[data-cita-tarjeta]");
  if (ct) {
    const c = cita(ct.dataset.citaTarjeta);
    editarTarjeta(null, { datos: { tipo: "cita", frente: "", reverso: c.texto, extra: [r.titulo, c.pagina ? `p. ${c.pagina}` : ""].filter(Boolean).join(", "), areas: [...(r.areas || [])], recursoId: r.id, citaId: c.id },
      alGuardar: () => { c.destino = "tarjeta"; guardar(); pintar(); } });
    toast("Escribe en el frente una pregunta cuya respuesta sea el subrayado.", { ms: 4500 });
    return true;
  }
  const cd = e.target.closest("[data-cita-descartar]");
  if (cd) { cita(cd.dataset.citaDescartar).destino = "descartada"; guardar(); pintar(); return true; }
  const cb = e.target.closest("[data-cita-borrar]");
  if (cb) {
    const c = cita(cb.dataset.citaBorrar);
    f.citas = f.citas.filter((x) => x.id !== c.id);
    guardar(); pintar();
    toast("Subrayado borrado", { accion: "Deshacer", alAccion: () => { f.citas.push(c); guardar(); pintar(); } });
    return true;
  }
  return false;
}

// ---------- importar subrayados ----------
export function importarSubrayados(recursoDestino = null) {
  const d = estado.datos;
  let libros = [];
  const recursos = [...d.recursos].sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>Importar subrayados</h2>
      <p class="ayuda" style="margin-top:0">KOReader: <i>Subrayados → Exportar</i> en JSON o Markdown (la Estación del lector también deja esos archivos). O pega pasajes separados por una línea en blanco.</p>
      <div class="botones-fila"><label class="boton">Elegir archivo<input type="file" name="archivo" accept=".json,.md,.txt,application/json,text/markdown,text/plain" multiple hidden></label></div>
      <label class="campo" style="margin-top:10px"><span>…o pega aquí</span><textarea name="texto" rows="5" placeholder="Un pasaje por párrafo"></textarea></label>
      <div id="vista-previa"></div><p class="error-form"></p></div>
      <div class="dialogo-pie"><button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok" id="boton-importar" disabled>Importar</button></div>`,
    alAbrir: (f) => {
      const previa = f.querySelector("#vista-previa");
      const mostrar = () => {
        previa.innerHTML = libros.length ? `<p class="subtitulo">Encontré</p>${libros.map((l, i) => {
          const sugerido = recursoDestino && libros.length === 1 ? recursoDestino : emparejarRecurso(d, l)?.id || "";
          return `<div class="libro-importado"><div><b>${escapar(l.titulo || "Sin título")}</b>${l.autor ? ` · ${escapar(Array.isArray(l.autor) ? l.autor.join(", ") : l.autor)}` : ""}<div class="meta"><span>${l.citas.length} subrayados</span>${[...new Set(l.citas.map((c) => c.color).filter(Boolean))].slice(0, 5).map((c) => `<span>${escapar(c)}</span>`).join("")}</div></div>
            <select class="selector" data-libro="${i}"><option value="__nuevo">＋ Crear recurso nuevo</option><option value="__omitir">No importar</option>
            ${recursos.map((r) => `<option value="${r.id}" ${r.id === sugerido ? "selected" : ""}>${escapar(r.titulo)}</option>`).join("")}</select></div>`;
        }).join("")}` : "";
        f.querySelector("#boton-importar").disabled = !libros.length;
      };
      f.archivo.addEventListener("change", async () => {
        libros = [];
        for (const a of f.archivo.files) libros.push(...leerSubrayados(await a.text(), a.name));
        if (!libros.length) f.querySelector(".error-form").textContent = "No encontré subrayados en ese archivo.";
        else f.querySelector(".error-form").textContent = "";
        mostrar();
      });
      f.texto.addEventListener("input", () => {
        clearTimeout(f._t);
        f._t = setTimeout(() => {
          const r = recursoDestino ? buscarRecurso(d, recursoDestino) : null;
          libros = leerSubrayados(f.texto.value, r?.titulo || "Pasajes pegados");
          mostrar();
        }, 300);
      });
    },
    alEnviar: (f) => {
      let total = 0, destino = null;
      f.querySelectorAll("[data-libro]").forEach((sel) => {
        const l = libros[Number(sel.dataset.libro)];
        if (sel.value === "__omitir") return;
        let rid = sel.value;
        if (rid === "__nuevo") {
          rid = agregarRecurso(d, { tipo: "libro", titulo: l.titulo || "Lectura sin título", autor: Array.isArray(l.autor) ? l.autor.join(", ") : l.autor || "", enBandeja: true, origen: "subrayados", estado: "en-curso" }).recurso.id;
        }
        total += agregarCitas(d, rid, l.citas);
        destino = rid;
      });
      guardar();
      toast(total ? `${total} ${total === 1 ? "subrayado nuevo" : "subrayados nuevos"}` : "Esos subrayados ya estaban.");
      if (destino && f.querySelectorAll("[data-libro]").length === 1) location.hash = `#ficha/${destino}`; else pintar();
    },
  });
}

// ---------- exportar ----------
export function fichaMarkdown(d, recursoId) {
  const r = buscarRecurso(d, recursoId);
  const f = fichaDe(d, recursoId);
  if (!r) return "";
  const l = [`# ${r.titulo}`, [r.autor, r.editorial, r.anio].filter(Boolean).join(" · "), ""];
  if (f?.resumen?.trim()) l.push("## Resumen", f.resumen.trim(), "");
  if (f?.ideas?.trim()) l.push("## Ideas centrales", ...f.ideas.trim().split(/\n+/).map((x) => `- ${x.replace(/^[-•]\s*/, "")}`), "");
  if (f?.preguntas?.trim()) l.push("## Preguntas", f.preguntas.trim(), "");
  if (f?.marcas?.length) l.push("## Notas del video", ...f.marcas.map((m) => `- **${textoMinuto(m.t)}** ${m.texto}`), "");
  if (f?.citas?.length) l.push("## Subrayados", ...f.citas.flatMap((c) => [`> ${c.texto}`, `> — ${[COLORES_SUBRAYADO[c.color]?.nombre, c.pagina ? `p. ${c.pagina}` : ""].filter(Boolean).join(", ")}${c.nota ? `\n\n${c.nota}` : ""}`, ""]));
  const conceptos = d.conceptos.filter((c) => c.fuentes.includes(r.id) && c.definicion);
  if (conceptos.length) l.push("## Conceptos", ...conceptos.map((c) => `- **${c.termino}**: ${c.definicion}`), "");
  l.push(`_Exportado de Paideia el ${fechaCorta(hoyISO())}_`);
  return l.join("\n");
}

async function copiarFicha(recursoId) {
  const md = fichaMarkdown(estado.datos, recursoId);
  try { await navigator.clipboard.writeText(md); toast("Ficha copiada en Markdown"); }
  catch {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    a.download = `${(buscarRecurso(estado.datos, recursoId)?.titulo || "ficha").replace(/[^\p{L}\p{N} _-]+/gu, "").slice(0, 60)}.md`;
    a.click();
  }
}

export const accionesFicha = {
  "importar-subrayados": (b) => importarSubrayados(b.dataset.recursoDestino || null),
};

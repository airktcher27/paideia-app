// Recursos: el catálogo (libros, papers, videos, cursos…), la bandeja, añadir con datos automáticos y la ficha de cada uno.
import { estado, escapar, guardar, pintar, normalizar, TIPOS_INFO, ESTADOS_RECURSO, MOTIVOS_ABANDONO, preferencia, guardarPreferencia, duracion, hoyISO } from "../nucleo.js";
import { abrirExportarBib } from "./citas.js";
import { buscarRecurso, agregarRecurso, recursosEnBandeja, todosLosPasos, buscarArea } from "../modelo.js";
import { TIPOS_RECURSO } from "../rutas-md.js";
import { buscarDatos, queEs } from "../metadatos.js";
import { abrirDialogo, confirmar, toast, chipsAreas, portadaHTML, insigniaRecurso, opcionesAreas, textoDuracion, listaPorTandas, vigilarTandas, reiniciarTandas } from "../ui.js";
import { abrirEnlace } from "../plataforma.js";

let filtros = preferencia("filtros-recursos", { grupo: "todos", area: "", tipo: "" });

export function pintarRecursos(raiz, grupo) {
  const d = estado.datos;
  if (grupo && grupo !== filtros.grupo) reiniciarTandas("recursos");
  if (grupo) filtros.grupo = grupo;
  const enBandeja = recursosEnBandeja(d).length;
  const grupos = [["todos", "Todos"], ["bandeja", `Bandeja${enBandeja ? ` · ${enBandeja}` : ""}`], ["por-ver", "Por ver"], ["en-curso", "En curso"], ["hecho", "Hechos"], ["abandonado", "Abandonados"]];
  let lista = d.recursos.filter((r) => {
    if (filtros.grupo === "bandeja") return r.enBandeja;
    if (filtros.grupo !== "todos" && r.estado !== filtros.grupo) return false;
    if (filtros.area && !r.areas.includes(filtros.area)) return false;
    if (filtros.tipo && r.tipo !== filtros.tipo) return false;
    return true;
  });
  ultimaLista = lista = lista.sort((a, b) => (b.editado || 0) - (a.editado || 0) || a.titulo.localeCompare(b.titulo, "es"));
  const usos = contarUsos();
  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Recursos</h1><p class="bajada">${d.recursos.length} en el catálogo.</p></div>
      <div class="botones-fila"><button type="button" class="boton fantasma" data-accion="exportar-bib">Exportar BibTeX</button><button type="button" class="boton" data-accion="importar-subrayados">Importar subrayados</button><button type="button" class="boton primario" data-accion="nuevo-recurso">+ Añadir</button></div></div>
    <div class="chips">${grupos.map(([g, n]) => `<a class="chip" href="#recursos/${g}" aria-pressed="${filtros.grupo === g}">${n}</a>`).join("")}</div>
    <div class="filtros"><select class="selector" data-filtro-recurso="area" aria-label="Área"><option value="">Todas las áreas</option>${d.areas.map((a) => `<option value="${a.id}" ${filtros.area === a.id ? "selected" : ""}>${escapar(a.nombre)}</option>`).join("")}</select>
      <select class="selector" data-filtro-recurso="tipo" aria-label="Tipo"><option value="">Todos los tipos</option>${TIPOS_RECURSO.map((t) => `<option value="${t}" ${filtros.tipo === t ? "selected" : ""}>${TIPOS_INFO[t].nombre}</option>`).join("")}</select></div>
    ${filtros.grupo === "bandeja" && lista.length ? `<div class="aviso"><p>Lo que guardas al vuelo (por ejemplo, con Compartir en el celular) espera aquí. Ábrelo para darle área y sacarlo de la bandeja.</p></div>` : ""}
    ${lista.length ? `<div class="lista-recursos">${listaPorTandas("recursos", lista, (r) => filaRecurso(r, usos.get(r.id) || 0))}</div>` : `<p class="vacio">${filtros.grupo === "bandeja" ? "La bandeja está vacía." : "No hay recursos con estos filtros."}</p>`}`;
  vigilarTandas(raiz);
}

function contarUsos() {
  const m = new Map();
  for (const ruta of estado.datos.rutas) for (const { paso } of todosLosPasos(ruta)) if (paso.recursoId) m.set(paso.recursoId, (m.get(paso.recursoId) || 0) + 1);
  return m;
}

export function filaRecurso(r, usos = 0) {
  return `<button type="button" class="recurso mv-aparece" data-recurso="${r.id}">${portadaHTML(r)}<div class="cuerpo">
    <div class="recurso-titulo">${escapar(r.titulo || "(sin título)")}</div>
    <div class="meta">${[r.autor, r.editorial, r.anio].filter(Boolean).map((t) => `<span>${escapar(t)}</span>`).join("")}${chipsAreas(r.areas)}</div>
    <div class="meta">${insigniaRecurso(r.estado)}${r.enBandeja ? `<span class="insignia">bandeja</span>` : ""}${usos ? `<span>en ${usos} ${usos === 1 ? "paso" : "pasos"}</span>` : ""}${r.valoracion ? `<span>${"★".repeat(r.valoracion)}</span>` : ""}${r.estado === "abandonado" && r.motivo ? `<span>${escapar(r.motivo)}</span>` : ""}</div></div></button>`;
}

export function manejarCambioRecursos(e) {
  const s = e.target.closest("[data-filtro-recurso]");
  if (!s) return false;
  filtros[s.dataset.filtroRecurso] = s.value;
  reiniciarTandas("recursos");
  guardarPreferencia("filtros-recursos", filtros);
  pintar();
  return true;
}

let ultimaLista = [];
export const accionesRecursos = { "nuevo-recurso": () => nuevoRecurso(), "exportar-bib": () => abrirExportarBib(ultimaLista) };

// ---------- añadir ----------
export function nuevoRecurso({ entrada = "", bandeja = false } = {}) {
  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><h2>Añadir recurso</h2>
      <label class="campo"><span>Enlace, DOI, ISBN o título</span><div class="botones-fila" style="flex-wrap:nowrap"><input type="text" name="entrada" value="${escapar(entrada)}" placeholder="https://… · 10.1037/… · 978… · Vigilar y castigar" autocomplete="off">
        <button type="button" class="boton" data-buscar>Buscar datos</button></div><p class="ayuda" id="que-es"></p></label>
      <div class="candidatos" id="candidatos"></div>
      <div id="formulario-recurso">${camposRecurso({ tipo: "libro", areas: [] })}</div>
      <label class="casilla"><input type="checkbox" name="bandeja" ${bandeja ? "checked" : ""}> Dejarlo en la bandeja para clasificarlo después</label>
      <p class="error-form"></p></div>
      <div class="dialogo-pie"><button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alAbrir: (f) => {
      const describir = () => {
        const q = queEs(f.entrada.value);
        f.querySelector("#que-es").textContent = { doi: "Es un DOI: los datos vienen de Crossref.", isbn: "Es un ISBN: los datos vienen de Open Library.", youtube: "Es un video de YouTube.", url: "Es un enlace.", texto: "Es un título: te muestro opciones de Open Library y OpenAlex." }[q.clase] || "";
      };
      const buscar = async () => {
        const v = f.entrada.value.trim();
        if (!v) return;
        const b = f.querySelector("[data-buscar]");
        b.disabled = true; b.textContent = "Buscando…";
        try {
          const { datos, candidatos } = await buscarDatos(v, { claves: estado.datos.ajustes.claves });
          if (datos) llenar(f, datos);
          const caja = f.querySelector("#candidatos");
          caja.innerHTML = (candidatos || []).map((c, i) => `<button type="button" class="candidato" data-candidato="${i}">${portadaHTML(c)}<span><b>${escapar(c.titulo)}</b><br>
            <span class="ayuda">${escapar([c.autor, c.anio, c.editorial, c.fuente].filter(Boolean).join(" · "))}</span></span></button>`).join("") || (candidatos ? `<p class="ayuda">Sin resultados; llena los datos a mano.</p>` : "");
          caja.onclick = (e) => { const c = e.target.closest("[data-candidato]"); if (c) { llenar(f, candidatos[+c.dataset.candidato]); caja.innerHTML = ""; } };
        } catch {
          f.querySelector(".error-form").textContent = "No pude traer los datos (¿sin internet?). Puedes llenarlos a mano.";
        } finally { b.disabled = false; b.textContent = "Buscar datos"; }
      };
      f.entrada.addEventListener("input", describir);
      f.entrada.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); buscar(); } });
      f.querySelector("[data-buscar]").addEventListener("click", buscar);
      describir();
      if (entrada) buscar(); else f.entrada.focus();
    },
    alEnviar: (f) => {
      const datos = leerCampos(f);
      if (!datos.titulo) {
        if (f.entrada.value.trim() && queEs(f.entrada.value).clase === "texto") datos.titulo = f.entrada.value.trim();
        else throw new Error("Falta el título.");
      }
      const { recurso, nuevo } = agregarRecurso(estado.datos, { ...datos, enBandeja: f.bandeja.checked, origen: "manual" });
      guardar(); pintar();
      toast(nuevo ? (f.bandeja.checked ? "Guardado en la bandeja" : "Recurso añadido") : "Ya estaba en el catálogo: lo actualicé", { accion: "Ver", alAccion: () => abrirRecurso(recurso.id) });
    },
  });
}

// Guardado al vuelo (Compartir en el celular): va directo a la bandeja y los datos se completan solos.
export async function guardarCompartido({ url = "", titulo = "", texto = "" }) {
  const enlace = url || (texto.match(/https?:\/\/\S+/) || [])[0] || "";
  const base = { titulo: titulo || (enlace ? "" : texto), url: enlace, tipo: "web", enBandeja: true, origen: "compartido" };
  const { recurso } = agregarRecurso(estado.datos, base);
  recurso.enBandeja = true;
  guardar(); pintar();
  toast("Guardado en la bandeja", { accion: "Ver", alAccion: () => abrirRecurso(recurso.id) });
  if (!enlace) return;
  try {
    const { datos } = await buscarDatos(enlace, { claves: estado.datos.ajustes.claves });
    if (datos) {
      for (const [k, v] of Object.entries(datos)) if (v && (!recurso[k] || (k === "titulo" && !titulo) || k === "tipo")) recurso[k] = v;
      recurso.editado = Date.now();
      guardar(); pintar();
    }
  } catch {}
}

function camposRecurso(r) {
  return `<div class="fila-campos"><label class="campo"><span>Tipo</span><select name="tipo">${TIPOS_RECURSO.map((t) => `<option value="${t}" ${r.tipo === t ? "selected" : ""}>${TIPOS_INFO[t].icono} ${TIPOS_INFO[t].nombre}</option>`).join("")}</select></label>
    <label class="campo"><span>Año</span><input type="text" name="anio" value="${escapar(r.anio || "")}" inputmode="numeric"></label></div>
    <label class="campo"><span>Título</span><input type="text" name="titulo" value="${escapar(r.titulo || "")}"></label>
    <div class="fila-campos"><label class="campo"><span>Autor</span><input type="text" name="autor" value="${escapar(r.autor || "")}"></label>
      <label class="campo"><span>Editorial o revista</span><input type="text" name="editorial" value="${escapar(r.editorial || "")}"></label></div>
    <label class="campo"><span>Enlace</span><input type="url" name="url" value="${escapar(r.url || "")}" placeholder="https://"></label>
    <div class="fila-campos tres"><label class="campo"><span>ISBN</span><input type="text" name="isbn" value="${escapar(r.isbn || "")}"></label>
      <label class="campo"><span>DOI</span><input type="text" name="doi" value="${escapar(r.doi || "")}"></label>
      <label class="campo"><span>Duración (min)</span><input type="number" name="minutos" min="0" value="${r.minutos || ""}"></label></div>
    <div class="fila-campos"><label class="campo"><span>Idioma</span><input type="text" name="idioma" value="${escapar(r.idioma || "")}" placeholder="español, inglés…"></label>
      <label class="campo"><span>Dificultad</span><select name="dificultad"><option value="">—</option>${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${r.dificultad === n ? "selected" : ""}>${n} · ${["muy fácil", "fácil", "media", "difícil", "muy difícil"][n - 1]}</option>`).join("")}</select></label></div>
    <input type="hidden" name="portada" value="${escapar(r.portada || "")}">
    <div class="campo"><span>Áreas</span>${opcionesAreas(r.areas || [])}</div>`;
}

function llenar(f, datos) {
  for (const k of ["titulo", "autor", "editorial", "anio", "url", "isbn", "doi", "idioma", "portada"]) if (datos[k] && f[k]) f[k].value = datos[k];
  if (datos.tipo && f.tipo) f.tipo.value = datos.tipo;
  if (datos.minutos && f.minutos) f.minutos.value = datos.minutos;
}

function leerCampos(f) {
  return {
    tipo: f.tipo.value, titulo: f.titulo.value.trim(), autor: f.autor.value.trim(), editorial: f.editorial.value.trim(), anio: f.anio.value.trim(),
    url: f.url.value.trim(), isbn: f.isbn.value.trim(), doi: f.doi.value.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, ""),
    idioma: f.idioma.value.trim(), minutos: Number(f.minutos.value) || null, dificultad: Number(f.dificultad.value) || null, portada: f.portada.value,
    areas: [...f.querySelectorAll('input[name="areas"]:checked')].map((x) => x.value),
  };
}

// ---------- ficha ----------
export function abrirRecurso(id) {
  const d = estado.datos;
  const r = buscarRecurso(d, id);
  if (!r) return;
  const pasos = [];
  for (const ruta of d.rutas) for (const { paso, modulo } of todosLosPasos(ruta)) if (paso.recursoId === r.id) pasos.push({ ruta, modulo, paso });
  const minutos = d.sesiones.filter((s) => s.recursoId === r.id).reduce((n, s) => n + s.minutos, 0);
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo"><div class="ficha-recurso" style="margin-top:0">${portadaHTML(r)}<div class="cuerpo"><h2 style="margin:0">${escapar(r.titulo || "(sin título)")}</h2>
        <div class="meta">${[TIPOS_INFO[r.tipo]?.nombre, r.autor, r.editorial, r.anio].filter(Boolean).map((t) => `<span>${escapar(t)}</span>`).join("")}${minutos ? `<span>estudiado ${duracion(minutos)}</span>` : ""}</div>
        <div class="botones-fila" style="margin-top:8px">${r.url ? `<button type="button" class="boton chico primario" data-abrir="${escapar(r.url)}">Abrir</button>` : ""}${r.doi ? `<button type="button" class="boton chico" data-abrir="https://doi.org/${escapar(r.doi)}">DOI</button>` : ""}
          <button type="button" class="boton chico" data-ir-eco="${escapar([r.titulo, r.autor].filter(Boolean).join(" "))}">En tus lecturas</button>
          <button type="button" class="boton chico" data-ir-ficha="${r.id}">Ficha de lectura${(() => { const fi = (d.fichas || []).find((x) => x.id === r.id); const n = (fi?.citas?.length || 0); return fi ? ` · ${n ? `${n} subrayados` : "con notas"}` : ""; })()}</button></div></div></div>
      ${r.resumen ? `<p class="resumen-recurso">${escapar(r.resumen)}</p>` : ""}
      ${pasos.length ? `<p class="subtitulo" style="margin-top:4px">En tus rutas</p>${pasos.map((x) => `<p class="paso-nota" style="margin:2px 0">• <a href="#ruta/${x.ruta.id}">${escapar(x.ruta.nombre)}</a> · ${escapar(x.modulo.nombre)}${x.paso.nota ? ` · ${escapar(x.paso.nota)}` : ""}</p>`).join("")}` : ""}
      <p class="subtitulo">Estado</p>
      <div class="fila-campos"><label class="campo"><span>Estado</span><select name="estado">${Object.entries(ESTADOS_RECURSO).map(([k, v]) => `<option value="${k}" ${r.estado === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
        <label class="campo" data-motivo><span>Motivo del abandono</span><select name="motivo"><option value="">Elige…</option>${MOTIVOS_ABANDONO.map((m) => `<option ${r.motivo === m ? "selected" : ""}>${m}</option>`).join("")}<option value="otro" ${r.motivo && !MOTIVOS_ABANDONO.includes(r.motivo) ? "selected" : ""}>Otro…</option></select>
        <input type="text" name="motivoOtro" value="${escapar(r.motivo && !MOTIVOS_ABANDONO.includes(r.motivo) ? r.motivo : "")}" placeholder="¿Por qué?" style="margin-top:6px"></label></div>
      <div class="campo"><span>Valoración</span><div class="estrellas">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-estrella="${n}" aria-pressed="${(r.valoracion || 0) >= n}">★</button>`).join("")}</div></div>
      <label class="campo"><span>Reseña corta</span><textarea name="resena" placeholder="¿Para qué sirve, a quién se lo recomendarías?">${escapar(r.resena || "")}</textarea></label>
      <label class="casilla"><input type="checkbox" name="bandeja" ${r.enBandeja ? "checked" : ""}> En la bandeja</label>
      <details><summary class="enlace" style="cursor:pointer">Editar datos</summary><div style="margin-top:10px">${camposRecurso(r)}</div></details>
      <p class="error-form"></p></div>
      <div class="dialogo-pie"><button class="boton izquierda peligro" value="ok" data-borrar>Borrar</button><button class="boton" value="no">Cerrar</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alAbrir: (f, dlg) => {
      let valoracion = r.valoracion || null;
      f._valoracion = () => valoracion;
      const motivo = () => {
        f.querySelector("[data-motivo]").classList.toggle("oculto", f.estado.value !== "abandonado");
        f.motivoOtro.classList.toggle("oculto", f.motivo.value !== "otro");
      };
      f.estado.addEventListener("change", motivo); f.motivo.addEventListener("change", motivo); motivo();
      f.addEventListener("click", (e) => {
        const s = e.target.closest("[data-estrella]");
        if (s) { valoracion = valoracion === +s.dataset.estrella ? null : +s.dataset.estrella; f.querySelectorAll("[data-estrella]").forEach((b) => b.setAttribute("aria-pressed", String((valoracion || 0) >= +b.dataset.estrella))); }
        const ab = e.target.closest("[data-abrir]");
        if (ab) abrirEnlace(ab.dataset.abrir);
        const fi = e.target.closest("[data-ir-ficha]");
        if (fi) { dlg.close(); location.hash = `#ficha/${fi.dataset.irFicha}`; }
        const ec = e.target.closest("[data-ir-eco]");
        if (ec) { dlg.close(); location.hash = `#eco/${encodeURIComponent(ec.dataset.irEco)}`; }
      });
    },
    alEnviar: async (f, boton) => {
      if (boton.hasAttribute("data-borrar")) {
        const aviso = pasos.length ? ` Aparece en ${pasos.length} ${pasos.length === 1 ? "paso" : "pasos"}: los pasos se quedan, sin el vínculo.` : "";
        if (!(await confirmar(`¿Borrar “${r.titulo}” del catálogo?${aviso}`, { si: "Borrar", peligro: true }))) return false;
        for (const x of pasos) delete x.paso.recursoId;
        estado.datos.recursos = estado.datos.recursos.filter((x) => x.id !== r.id);
        estado.datos.fichas = estado.datos.fichas.filter((x) => x.id !== r.id);
        for (const t of estado.datos.tarjetas) if (t.recursoId === r.id) delete t.recursoId;
        guardar(); pintar();
        toast("Recurso borrado");
        return;
      }
      const datos = leerCampos(f);
      const motivo = f.estado.value === "abandonado" ? (f.motivo.value === "otro" ? f.motivoOtro.value.trim() : f.motivo.value) : "";
      if (f.estado.value === "abandonado" && !motivo) throw new Error("Elige o escribe el motivo: sirve para mejorar las rutas siguientes.");
      // Al darle área a algo que estaba en la bandeja, sale solo de la bandeja.
      const clasificado = r.enBandeja && !r.areas.length && datos.areas.length > 0;
      if (f.estado.value === "hecho" && r.estado !== "hecho") r.terminadoEn = hoyISO();
      if (f.estado.value === "abandonado" && r.estado !== "abandonado") r.abandonadoEn = hoyISO();
      Object.assign(r, datos, { estado: f.estado.value, motivo, valoracion: f._valoracion(), resena: f.resena.value.trim(), enBandeja: clasificado ? false : f.bandeja.checked, editado: Date.now() });
      if (!r.titulo) r.titulo = "(sin título)";
      guardar(); pintar();
    },
  });
}

export function buscarEnRecursos(q) {
  const n = normalizar(q);
  return estado.datos.recursos.filter((r) => normalizar([r.titulo, r.autor, r.editorial, r.resena].join(" ")).includes(n));
}
export { buscarArea };

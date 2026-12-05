// Rutas: la lista, una ruta abierta, importar rutas en texto y editar módulos y pasos.
import { estado, escapar, guardar, pintar, nuevoId, normalizar, duracion, fechaCorta, ESTADOS_RUTA, NIVELES, TIPOS_INFO, preferencia, guardarPreferencia } from "../nucleo.js";
import {
  resumenRuta, buscarRuta, buscarRecurso, pasoHecho, marcarPaso, crearRutaDesde, fechaEstimada, rutasActivas, areaPorNombre, agregarRecurso, todosLosPasos,
} from "../modelo.js";
import { leerRutaMarkdown, escribirRutaMarkdown, TIPOS, esTipoRecurso } from "../rutas-md.js";
import { SEMILLAS } from "../semillas.js";
import { abrirDialogo, confirmar, toast, chipsAreas, barraProgreso, iconoTipo, insigniaRuta, textoDuracion, opcionesAreas } from "../ui.js";

let filtro = preferencia("filtro-rutas", "activa");
const plegados = new Set(preferencia("modulos-plegados", []));
let edicion = false;

// ---------- lista ----------
export function pintarRutas(raiz) {
  const d = estado.datos;
  const cuenta = (e) => d.rutas.filter((r) => r.estado === e).length;
  const filtros = [["activa", "Activas"], ["por-empezar", "Por empezar"], ["pausa", "En pausa"], ["terminada", "Terminadas"], ["archivada", "Archivadas"], ["todas", "Todas"]]
    .filter(([e]) => e === "todas" || e === "activa" || cuenta(e));
  if (!filtros.some(([e]) => e === filtro)) filtro = "todas";
  const lista = d.rutas.filter((r) => (filtro === "todas" ? r.estado !== "archivada" : r.estado === filtro));
  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Rutas</h1><p class="bajada">${rutasActivas(d).length} activas de ${d.rutas.length}.</p></div>
      <div class="botones-fila"><button type="button" class="boton" data-accion="semillas">Rutas iniciales</button><button type="button" class="boton primario" data-accion="importar">+ Importar ruta</button></div></div>
    <div class="chips">${filtros.map(([e, n]) => `<button type="button" class="chip" data-filtro-rutas="${e}" aria-pressed="${filtro === e}">${n}${e !== "todas" ? ` · ${cuenta(e)}` : ""}</button>`).join("")}</div>
    ${lista.length ? `<div class="rejilla">${lista.map(tarjetaRuta).join("")}</div>` : `<p class="vacio">${d.rutas.length ? "No hay rutas en este grupo." : "Todavía no tienes rutas. Importa las rutas iniciales o pega una ruta escrita en texto."}</p>`}`;
}

function tarjetaRuta(r) {
  const res = resumenRuta(estado.datos, r);
  const fin = r.estado === "activa" ? fechaEstimada(estado.datos, r) : null;
  return `<a class="tarjeta tarjeta-clic" href="#ruta/${r.id}" style="text-decoration:none">
    <div class="meta" style="justify-content:space-between">${insigniaRuta(r.estado)}<span>${chipsAreas(r.areas)}</span></div>
    <p class="nombre-ruta" style="margin:8px 0 2px">${escapar(r.nombre)}</p>
    ${r.objetivo ? `<p class="paso-nota" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${escapar(r.objetivo)}</p>` : ""}
    ${barraProgreso(res.porcentaje)}
    <div class="meta"><span>${res.hechos}/${res.total} pasos</span>${res.minutosRestantes ? `<span>faltan ~${duracion(res.minutosRestantes)}</span>` : ""}${fin ? `<span>terminas ~${fechaCorta(fin)}</span>` : ""}</div></a>`;
}

// ---------- una ruta ----------
export function pintarRuta(raiz, id) {
  const d = estado.datos;
  const r = buscarRuta(d, id);
  if (!r) { raiz.innerHTML = `<p class="vacio">No encuentro esa ruta.</p><a class="boton" href="#rutas">Volver a rutas</a>`; return; }
  const res = resumenRuta(d, r);
  const fin = r.estado === "activa" ? fechaEstimada(d, r) : null;
  const sig = res.siguiente?.paso.id;
  raiz.innerHTML = `<a class="enlace volver" href="#rutas">← Rutas</a>
    <div class="cabeza-vista"><div class="titulos"><div class="meta">${insigniaRuta(r.estado)}${chipsAreas(r.areas)}${r.nivel ? `<span>Nivel ${escapar(r.nivel)}</span>` : ""}</div>
      <h1 style="margin-top:6px">${escapar(r.nombre)}</h1>${r.objetivo ? `<p class="bajada">${escapar(r.objetivo)}</p>` : ""}</div>
      <div class="botones-fila">
        <select class="selector" data-estado-ruta="${r.id}" aria-label="Estado">${Object.entries(ESTADOS_RUTA).map(([k, v]) => `<option value="${k}" ${r.estado === k ? "selected" : ""}>${v}</option>`).join("")}</select>
        <button type="button" class="boton" data-accion="editar-ruta" data-ruta="${r.id}">Editar</button>
        <button type="button" class="boton" data-accion="exportar-ruta" data-ruta="${r.id}">Exportar</button>
        <button type="button" class="boton fantasma" data-accion="modo-edicion" aria-pressed="${edicion}">${edicion ? "Listo" : "Ordenar"}</button>
      </div></div>
    <div class="tarjeta">${barraProgreso(res.porcentaje)}<div class="meta"><span><b>${res.porcentaje}%</b> · ${res.hechos} de ${res.total} pasos${res.opcionales ? ` (+${res.opcionales} opcionales)` : ""}</span>
      ${res.minutosRestantes ? `<span>faltan ~${duracion(res.minutosRestantes)}</span>` : ""}${fin ? `<span>a tu ritmo terminas ~${fechaCorta(fin)}</span>` : r.estado === "activa" ? `<span>la fecha estimada aparece cuando tengas una o dos semanas de ritmo</span>` : ""}</div>
      ${res.siguiente ? `<div class="botones-fila" style="margin-top:10px"><button type="button" class="boton primario" data-paso="${sig}">Seguir: ${escapar(res.siguiente.paso.titulo.slice(0, 60))}${res.siguiente.paso.titulo.length > 60 ? "…" : ""}</button></div>` : r.estado !== "terminada" && res.total ? `<div class="botones-fila" style="margin-top:10px"><button type="button" class="boton primario" data-accion="terminar-ruta" data-ruta="${r.id}">Marcar la ruta como terminada</button></div>` : ""}
    </div>
    ${r.descripcion ? `<p class="descripcion" style="margin-top:14px">${escapar(r.descripcion)}</p>` : ""}
    ${r.modulos.map((m, mi) => moduloHTML(r, m, mi, sig)).join("")}
    <div class="botones-fila" style="margin-top:18px"><button type="button" class="boton" data-accion="nuevo-modulo" data-ruta="${r.id}">+ Módulo</button>
      <button type="button" class="boton fantasma peligro" data-accion="borrar-ruta" data-ruta="${r.id}">Borrar ruta</button></div>
    ${r.fuente ? `<p class="ayuda" style="margin-top:14px">${escapar(r.fuente)}</p>` : ""}`;
}

function moduloHTML(r, m, mi, sig) {
  const hechos = m.pasos.filter((p) => pasoHecho(estado.datos, p.id)).length;
  const abierto = !plegados.has(m.id);
  const min = m.pasos.filter((p) => !p.opcional).reduce((n, p) => n + (p.minutos || 0), 0);
  return `<section class="modulo" data-abierto="${abierto}">
    <button type="button" class="modulo-cabeza" data-plegar="${m.id}"><span class="plegar">▶</span><h2>${escapar(m.nombre)}</h2>
      <span class="cuenta">${hechos}/${m.pasos.length}${min ? ` · ${duracion(min)}` : ""}</span></button>
    ${abierto ? `${m.objetivo ? `<p class="objetivo-modulo">${escapar(m.objetivo)}</p>` : ""}
      <div class="pasos">${m.pasos.map((p, pi) => pasoHTML(r, m, p, mi, pi, sig)).join("")}
      <div class="botones-fila"><button type="button" class="enlace" data-accion="nuevo-paso" data-ruta="${r.id}" data-modulo="${m.id}">+ Paso</button>
      ${edicion ? `<button type="button" class="enlace" data-accion="editar-modulo" data-ruta="${r.id}" data-modulo="${m.id}">Editar módulo</button>` : ""}</div></div>` : ""}
  </section>`;
}

function pasoHTML(r, m, p, mi, pi, sig) {
  const hecho = pasoHecho(estado.datos, p.id);
  const rec = p.recursoId ? buscarRecurso(estado.datos, p.recursoId) : null;
  const sub = [rec?.autor, rec?.editorial].filter(Boolean).join(" · ");
  return `<div class="paso ${hecho ? "hecho" : ""} ${p.id === sig ? "siguiente" : ""}">
    <input type="checkbox" data-marcar="${p.id}" ${hecho ? "checked" : ""} aria-label="Hecho">
    ${iconoTipo(p.tipo)}
    <button type="button" class="paso-cuerpo" data-paso="${p.id}"><div class="paso-titulo">${escapar(p.titulo)}</div>
      ${p.nota ? `<div class="paso-nota">${escapar(p.nota)}</div>` : ""}
      <div class="paso-meta">${sub ? `<span>${escapar(sub)}</span>` : ""}${p.minutos ? `<span>${textoDuracion(p.minutos)}</span>` : ""}${p.opcional ? `<span class="etiqueta-opcional">opcional</span>` : ""}
      ${estado.datos.progreso[p.id]?.comprension ? `<span>entendido: ${"●".repeat(estado.datos.progreso[p.id].comprension)}${"○".repeat(4 - estado.datos.progreso[p.id].comprension)}</span>` : ""}</div></button>
    ${edicion ? `<div class="acciones-paso"><button type="button" title="Subir" data-mover="${p.id}" data-dir="-1">↑</button><button type="button" title="Bajar" data-mover="${p.id}" data-dir="1">↓</button>
      <button type="button" title="Editar" data-accion="editar-paso" data-ruta="${r.id}" data-modulo="${m.id}" data-paso-editar="${p.id}">✎</button>
      <button type="button" title="Quitar" data-accion="quitar-paso" data-ruta="${r.id}" data-modulo="${m.id}" data-paso-editar="${p.id}">✕</button></div>` : ""}
  </div>`;
}

// ---------- acciones ----------
export function manejarClicRutas(e) {
  const d = estado.datos;
  const f = e.target.closest("[data-filtro-rutas]");
  if (f) { filtro = f.dataset.filtroRutas; guardarPreferencia("filtro-rutas", filtro); pintar(); return true; }
  const pl = e.target.closest("[data-plegar]");
  if (pl) { const id = pl.dataset.plegar; plegados.has(id) ? plegados.delete(id) : plegados.add(id); guardarPreferencia("modulos-plegados", [...plegados]); pintar(); return true; }
  const mv = e.target.closest("[data-mover]");
  if (mv) { moverPaso(mv.dataset.mover, Number(mv.dataset.dir)); return true; }
  return false;
}

export function manejarCambioRutas(e) {
  const c = e.target.closest("[data-marcar]");
  if (c) {
    marcarPaso(estado.datos, c.dataset.marcar, c.checked);
    guardar(); pintar();
    if (c.checked) toast("Paso hecho", { accion: "Deshacer", alAccion: () => { marcarPaso(estado.datos, c.dataset.marcar, false); guardar(); pintar(); } });
    return true;
  }
  const s = e.target.closest("[data-estado-ruta]");
  if (s) { cambiarEstado(buscarRuta(estado.datos, s.dataset.estadoRuta), s.value); return true; }
  return false;
}

export async function cambiarEstado(r, nuevo) {
  const d = estado.datos;
  if (nuevo === "activa" && r.estado !== "activa" && rutasActivas(d).length >= (d.ajustes.limiteActivas || 3)) {
    const ok = await confirmar(`Ya tienes ${rutasActivas(d).length} rutas activas. Con muchas a la vez cada una avanza más lento. ¿Activarla igual?`, { si: "Activar" });
    if (!ok) { pintar(); return; }
  }
  r.estado = nuevo;
  r.editada = Date.now();
  guardar(); pintar();
}

function moverPaso(pasoId, dir) {
  for (const r of estado.datos.rutas) for (const m of r.modulos) {
    const i = m.pasos.findIndex((p) => p.id === pasoId);
    if (i < 0) continue;
    const j = i + dir;
    if (j < 0 || j >= m.pasos.length) return;
    [m.pasos[i], m.pasos[j]] = [m.pasos[j], m.pasos[i]];
    r.editada = Date.now();
    guardar(); pintar();
    return;
  }
}

export const accionesRutas = {
  "modo-edicion": () => { edicion = !edicion; pintar(); },
  importar: () => abrirImportar(),
  semillas: () => abrirSemillas(),
  "editar-ruta": (b) => editarRuta(buscarRuta(estado.datos, b.dataset.ruta)),
  "exportar-ruta": (b) => exportarRuta(buscarRuta(estado.datos, b.dataset.ruta)),
  "terminar-ruta": (b) => cambiarEstado(buscarRuta(estado.datos, b.dataset.ruta), "terminada"),
  "borrar-ruta": async (b) => {
    const r = buscarRuta(estado.datos, b.dataset.ruta);
    if (!(await confirmar(`¿Borrar la ruta “${r.nombre}”? Su avance se pierde; los recursos del catálogo se quedan.`, { si: "Borrar", peligro: true }))) return;
    for (const { paso } of todosLosPasos(r)) delete estado.datos.progreso[paso.id];
    estado.datos.rutas = estado.datos.rutas.filter((x) => x.id !== r.id);
    if (r.semilla) estado.datos.ajustes.semillas = estado.datos.ajustes.semillas.filter((s) => s !== r.semilla);
    guardar(); location.hash = "#rutas";
    toast("Ruta borrada");
  },
  "nuevo-modulo": (b) => editarModulo(buscarRuta(estado.datos, b.dataset.ruta), null),
  "editar-modulo": (b) => { const r = buscarRuta(estado.datos, b.dataset.ruta); editarModulo(r, r.modulos.find((m) => m.id === b.dataset.modulo)); },
  "nuevo-paso": (b) => { const r = buscarRuta(estado.datos, b.dataset.ruta); editarPaso(r, r.modulos.find((m) => m.id === b.dataset.modulo), null); },
  "editar-paso": (b) => { const r = buscarRuta(estado.datos, b.dataset.ruta); const m = r.modulos.find((x) => x.id === b.dataset.modulo); editarPaso(r, m, m.pasos.find((p) => p.id === b.dataset.pasoEditar)); },
  "quitar-paso": async (b) => {
    const r = buscarRuta(estado.datos, b.dataset.ruta);
    const m = r.modulos.find((x) => x.id === b.dataset.modulo);
    const p = m.pasos.find((x) => x.id === b.dataset.pasoEditar);
    if (!(await confirmar(`¿Quitar “${p.titulo}” de la ruta?`, { si: "Quitar", peligro: true }))) return;
    m.pasos = m.pasos.filter((x) => x.id !== p.id);
    delete estado.datos.progreso[p.id];
    r.editada = Date.now();
    guardar(); pintar();
  },
};

// ---------- importar ----------
export function abrirImportar() {
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>Importar una ruta en texto</h2>
      <p class="ayuda" style="margin:0 0 10px">Pega una ruta escrita en el formato de Paideia (por ejemplo, una que te armó Claude en el chat) o elige un archivo .md. Los libros, papers y videos se agregan solos al catálogo.</p>
      <label class="campo"><span>Ruta en Markdown</span><textarea name="md" class="codigo" placeholder="# Nombre de la ruta&#10;área: Filosofía&#10;objetivo: …&#10;&#10;## Módulo 1 · …&#10;- [libro] Título — capítulos 1 a 3 · 3 h · autor: …"></textarea></label>
      <div class="botones-fila"><label class="boton">Elegir archivo .md<input type="file" name="archivo" accept=".md,.txt,text/markdown,text/plain" hidden></label>
        <label class="casilla" style="margin:0"><input type="checkbox" name="activar"> Activarla ya</label></div>
      <p class="ayuda" id="vista-previa"></p><p class="error-form"></p></div>
      <div class="dialogo-pie"><button class="boton izquierda fantasma" value="formato" type="button" data-ver-formato>Ver el formato</button><button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Importar</button></div>`,
    alAbrir: (f) => {
      const previa = () => {
        const { ruta, avisos } = leerRutaMarkdown(f.md.value);
        const n = ruta.modulos.reduce((k, m) => k + m.pasos.length, 0);
        f.querySelector("#vista-previa").textContent = f.md.value.trim() ? `${ruta.nombre || "(sin título)"} · ${ruta.modulos.length} módulos · ${n} pasos${avisos.length ? ` · ${avisos.join(" ")}` : ""}` : "";
      };
      f.md.addEventListener("input", previa);
      f.archivo.addEventListener("change", async () => { const a = f.archivo.files[0]; if (a) { f.md.value = await a.text(); previa(); } });
      f.querySelector("[data-ver-formato]").addEventListener("click", () => { f.md.value = EJEMPLO; previa(); });
    },
    alEnviar: (f) => {
      const { ruta, avisos } = leerRutaMarkdown(f.md.value);
      if (!ruta.nombre || !ruta.modulos.length) throw new Error(avisos.join(" ") || "No pude leer la ruta.");
      const { ruta: nueva, recursosNuevos } = crearRutaDesde(estado.datos, ruta, { estado: f.activar.checked ? "activa" : "por-empezar" });
      guardar();
      location.hash = `#ruta/${nueva.id}`;
      toast(`Ruta importada · ${recursosNuevos} recursos nuevos en el catálogo`);
    },
  });
}

const EJEMPLO = `# Genealogía del poder
área: Filosofía, Política
nivel: intermedio
objetivo: Entender qué es una genealogía y cómo Foucault la usa.

## Módulo 1 · Puerta de entrada
objetivo: Saber qué busca una genealogía.
- [enciclopedia] SEP, "Nietzsche's Moral and Political Philosophy" — secciones 1 a 3 · 1 h · url:https://plato.stanford.edu/entries/nietzsche-moral-political/ · idioma: inglés
- [libro] La genealogía de la moral — tratado primero · 2 h · autor: Friedrich Nietzsche · ed: Alianza
- [actividad] Explica en 200 palabras qué hace una genealogía · 30 min
- [repaso] resentimiento, moral de señores, moral de esclavos
- [control] ¿Por qué "bueno" no significa lo mismo para el noble que para el esclavo?
`;

export async function abrirSemillas() {
  const d = estado.datos;
  let textos;
  try {
    textos = await Promise.all(SEMILLAS.map(async (s) => ({ ...s, md: await (await fetch(s.archivo, { cache: "no-cache" })).text() })));
  } catch {
    toast("No pude leer las rutas iniciales. Revisa tu conexión e intenta de nuevo.");
    return;
  }
  const filas = textos.map((s) => {
    const { ruta } = leerRutaMarkdown(s.md);
    const pasos = ruta.modulos.reduce((n, m) => n + m.pasos.length, 0);
    const horas = Math.round(ruta.modulos.flatMap((m) => m.pasos).filter((p) => !p.opcional).reduce((n, p) => n + (p.minutos || 0), 0) / 60);
    const ya = d.rutas.some((r) => r.semilla === s.id);
    return { s, ruta, pasos, horas, ya };
  });
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>Rutas iniciales</h2>
      <p class="ayuda" style="margin:0 0 12px">Nueve rutas, una por área, armadas por Claude con recursos verificados. Elige cuáles importar y cómo empiezan.</p>
      <div class="lista-semillas">${filas.map(({ s, ruta, pasos, horas, ya }) => `<label class="semilla"><input type="checkbox" name="semilla" value="${s.id}" ${ya ? "disabled" : "checked"}>
        <span style="flex:1;min-width:0"><b>${escapar(ruta.nombre)}</b><br><span class="ayuda">${escapar(ruta.areas.join(", "))} · ${ruta.modulos.length} módulos · ${pasos} pasos · ~${horas} h${ya ? " · ya la tienes" : ""}</span></span>
        ${ya ? "" : `<select class="selector" name="estado-${s.id}"><option value="activa" ${s.activa ? "selected" : ""}>Activa</option><option value="por-empezar" ${s.activa ? "" : "selected"}>Por empezar</option></select>`}</label>`).join("")}</div></div>
      <div class="dialogo-pie"><button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Importar</button></div>`,
    alEnviar: (f) => {
      const elegidas = [...f.querySelectorAll('input[name="semilla"]:checked')].map((x) => x.value);
      let rutas = 0; let recursos = 0;
      for (const { s, ruta } of filas.filter((x) => elegidas.includes(x.s.id) && !x.ya)) {
        const r = crearRutaDesde(estado.datos, ruta, { estado: f[`estado-${s.id}`]?.value || "por-empezar", semilla: s.id });
        rutas++; recursos += r.recursosNuevos;
        if (!estado.datos.ajustes.semillas.includes(s.id)) estado.datos.ajustes.semillas.push(s.id);
      }
      guardar();
      location.hash = "#hoy";
      pintar();
      toast(`${rutas} ${rutas === 1 ? "ruta importada" : "rutas importadas"} · ${recursos} recursos en el catálogo`);
    },
  });
}

// ---------- editar ----------
function editarRuta(r) {
  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><h2>Editar ruta</h2>
      <label class="campo"><span>Nombre</span><input type="text" name="nombre" value="${escapar(r.nombre)}" required></label>
      <label class="campo"><span>Objetivo</span><input type="text" name="objetivo" value="${escapar(r.objetivo)}"></label>
      <label class="campo"><span>Nivel</span><select name="nivel"><option value="">—</option>${NIVELES.map((n) => `<option ${r.nivel === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="campo"><span>Descripción</span><textarea name="descripcion">${escapar(r.descripcion)}</textarea></label>
      <div class="campo"><span>Áreas</span>${opcionesAreas(r.areas)}</div></div>
      <div class="dialogo-pie"><button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alEnviar: (f) => {
      Object.assign(r, { nombre: f.nombre.value.trim() || r.nombre, objetivo: f.objetivo.value.trim(), nivel: f.nivel.value, descripcion: f.descripcion.value.trim(),
        areas: [...f.querySelectorAll('input[name="areas"]:checked')].map((x) => x.value), editada: Date.now() });
      guardar(); pintar();
    },
  });
}

function editarModulo(r, m) {
  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><h2>${m ? "Editar módulo" : "Nuevo módulo"}</h2>
      <label class="campo"><span>Nombre</span><input type="text" name="nombre" value="${escapar(m?.nombre || "")}" required></label>
      <label class="campo"><span>Objetivo</span><input type="text" name="objetivo" value="${escapar(m?.objetivo || "")}"></label></div>
      <div class="dialogo-pie">${m ? `<button class="boton izquierda peligro" value="ok" data-borrar>Borrar módulo</button>` : ""}<button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alAbrir: (f) => f.nombre.focus(),
    alEnviar: async (f, boton) => {
      if (boton.hasAttribute("data-borrar")) {
        if (m.pasos.length && !(await confirmar(`El módulo tiene ${m.pasos.length} pasos. ¿Borrarlo con todo?`, { si: "Borrar", peligro: true }))) return false;
        r.modulos = r.modulos.filter((x) => x.id !== m.id);
      } else if (m) Object.assign(m, { nombre: f.nombre.value.trim(), objetivo: f.objetivo.value.trim() });
      else r.modulos.push({ id: nuevoId(), nombre: f.nombre.value.trim(), objetivo: f.objetivo.value.trim(), pasos: [] });
      r.editada = Date.now();
      guardar(); pintar();
    },
  });
}

function editarPaso(r, m, p) {
  const rec = p?.recursoId ? buscarRecurso(estado.datos, p.recursoId) : null;
  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><h2>${p ? "Editar paso" : "Nuevo paso"}</h2>
      <div class="fila-campos"><label class="campo"><span>Tipo</span><select name="tipo">${TIPOS.map((t) => `<option value="${t}" ${(p?.tipo || "libro") === t ? "selected" : ""}>${TIPOS_INFO[t].icono} ${TIPOS_INFO[t].nombre}</option>`).join("")}</select></label>
      <label class="campo"><span>Duración (minutos)</span><input type="number" name="minutos" min="0" step="5" value="${p?.minutos || ""}"></label></div>
      <label class="campo"><span>Título</span><input type="text" name="titulo" value="${escapar(p?.titulo || "")}" required></label>
      <label class="campo"><span>Nota o tramo</span><input type="text" name="nota" value="${escapar(p?.nota || "")}" placeholder="capítulos 1 a 3, minutos 0 a 35…"></label>
      <div data-solo-recurso><div class="fila-campos"><label class="campo"><span>Autor</span><input type="text" name="autor" value="${escapar(rec?.autor || "")}"></label>
        <label class="campo"><span>Editorial</span><input type="text" name="editorial" value="${escapar(rec?.editorial || "")}"></label></div>
        <label class="campo"><span>Enlace, ISBN o DOI</span><input type="text" name="ref" value="${escapar(rec?.url || rec?.isbn || rec?.doi || "")}"></label></div>
      <label class="casilla"><input type="checkbox" name="opcional" ${p?.opcional ? "checked" : ""}> Opcional (no cuenta para el avance)</label></div>
      <div class="dialogo-pie"><button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alAbrir: (f) => {
      const mostrar = () => f.querySelector("[data-solo-recurso]").classList.toggle("oculto", !esTipoRecurso(f.tipo.value));
      f.tipo.addEventListener("change", mostrar); mostrar(); f.titulo.focus();
    },
    alEnviar: (f) => {
      const datos = { tipo: f.tipo.value, titulo: f.titulo.value.trim(), nota: f.nota.value.trim(), minutos: Number(f.minutos.value) || null, opcional: f.opcional.checked };
      const paso = p || { id: nuevoId() };
      Object.assign(paso, datos);
      if (esTipoRecurso(datos.tipo)) {
        const ref = f.ref.value.trim();
        const extra = /^https?:/.test(ref) ? { url: ref } : /^10\./.test(ref) ? { doi: ref } : ref.replace(/[^0-9X]/gi, "").length >= 10 ? { isbn: ref } : {};
        if (rec) Object.assign(rec, { tipo: datos.tipo, titulo: rec.titulo || datos.titulo, autor: f.autor.value.trim(), editorial: f.editorial.value.trim(), ...extra, editado: Date.now() });
        else paso.recursoId = agregarRecurso(estado.datos, { tipo: datos.tipo, titulo: datos.titulo, autor: f.autor.value.trim(), editorial: f.editorial.value.trim(), areas: [...r.areas], origen: "ruta", ...extra }).recurso.id;
      } else delete paso.recursoId;
      if (datos.tipo === "repaso") paso.terminos = datos.titulo.split(/\s*,\s*/).filter(Boolean);
      if (!p) m.pasos.push(paso);
      r.editada = Date.now();
      guardar(); pintar();
    },
  });
}

function exportarRuta(r) {
  const md = escribirRutaMarkdown(r, {
    recursoDe: (id) => buscarRecurso(estado.datos, id),
    nombresAreas: (ids) => ids.map((id) => estado.datos.areas.find((a) => a.id === id)?.nombre).filter(Boolean),
  });
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>Exportar ruta</h2>
      <p class="ayuda" style="margin:0 0 10px">Este texto se puede volver a importar, guardar como .md o pegar en un chat con Claude para pedirle cambios.</p>
      <label class="campo"><textarea name="md" class="codigo" readonly>${escapar(md)}</textarea></label></div>
      <div class="dialogo-pie"><button class="boton izquierda" value="descargar" type="button" data-descargar>Descargar .md</button><button class="boton" value="no">Cerrar</button><button class="boton primario" value="ok">Copiar</button></div>`,
    alAbrir: (f) => f.querySelector("[data-descargar]").addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
      a.download = `${normalizar(r.nombre).replace(/[^a-z0-9]+/g, "-").slice(0, 60)}.md`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }),
    alEnviar: async () => { await navigator.clipboard.writeText(md); toast("Ruta copiada"); },
  });
}

// Para la búsqueda global.
export function buscarEnRutas(q) {
  const n = normalizar(q);
  const out = [];
  for (const r of estado.datos.rutas) {
    if (normalizar(r.nombre + " " + r.objetivo).includes(n)) out.push({ tipo: "ruta", ruta: r });
    for (const { paso, modulo } of todosLosPasos(r)) if (normalizar(paso.titulo + " " + paso.nota).includes(n)) out.push({ tipo: "paso", ruta: r, modulo, paso });
  }
  return out;
}
export { areaPorNombre };

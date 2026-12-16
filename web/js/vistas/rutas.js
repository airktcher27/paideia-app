// Rutas: la lista, una ruta abierta, importar rutas en texto y editar módulos y pasos.
import { estado, escapar, guardar, pintar, nuevoId, normalizar, duracion, fechaCorta, ESTADOS_RUTA, NIVELES, TIPOS_INFO, preferencia, guardarPreferencia } from "../nucleo.js";
import { bloqueSintesisRuta, hayPruebaEntrada } from "./sintesis.js";
import {
  resumenRuta, buscarRuta, buscarRecurso, pasoHecho, marcarPaso, crearRutaDesde, fechaEstimada, rutasActivas, areaPorNombre, agregarRecurso, todosLosPasos,
  rutaDesactualizada, actualizarRutaDesde, firmaRuta,
} from "../modelo.js";
import { leerRutaMarkdown, escribirRutaMarkdown, TIPOS, esTipoRecurso } from "../rutas-md.js";
import { SEMILLAS, SEMILLAS_ANTIGUAS, semillaPorId, siguienteSemilla } from "../semillas.js";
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
  const orden = (r) => { const x = semillaPorId(r.semilla); return x ? SEMILLAS.indexOf(x) : 999; };
  const lista = d.rutas.filter((r) => (filtro === "todas" ? r.estado !== "archivada" : r.estado === filtro))
    .sort((a, b) => (a.estado === "activa" ? 0 : 1) - (b.estado === "activa" ? 0 : 1) || orden(a) - orden(b));
  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Rutas</h1><p class="bajada">${rutasActivas(d).length} activas de ${d.rutas.length}.</p></div>
      <div class="botones-fila"><button type="button" class="boton" data-accion="semillas">Rutas iniciales</button><button type="button" class="boton primario" data-accion="importar">+ Importar ruta</button></div></div>
    <div class="chips">${filtros.map(([e, n]) => `<button type="button" class="chip" data-filtro-rutas="${e}" aria-pressed="${filtro === e}">${n}${e !== "todas" ? ` · ${cuenta(e)}` : ""}</button>`).join("")}</div>
    ${lista.length ? `<div class="rejilla">${lista.map(tarjetaRuta).join("")}</div>` : `<p class="vacio">${d.rutas.length ? "No hay rutas en este grupo." : "Todavía no tienes rutas. Importa las rutas iniciales o pega una ruta escrita en texto."}</p>`}`;
}

function tarjetaRuta(r) {
  const res = resumenRuta(estado.datos, r);
  const fin = r.estado === "activa" ? fechaEstimada(estado.datos, r) : null;
  return `<a class="tarjeta tarjeta-clic mv-vivo mv-vivo" href="#ruta/${r.id}" style="text-decoration:none">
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
    <div data-aviso-version="${r.id}"></div>
    ${bloqueSerie(r)}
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
    ${avisoPrueba(r, res)}
    ${indiceModulos(r)}
    ${r.modulos.map((m, mi) => moduloHTML(r, m, mi, sig)).join("")}
    <div class="botones-fila" style="margin-top:18px"><button type="button" class="boton" data-accion="nuevo-modulo" data-ruta="${r.id}">+ Módulo</button>
      <button type="button" class="boton fantasma peligro" data-accion="borrar-ruta" data-ruta="${r.id}">Borrar ruta</button></div>
    ${bloqueSintesisRuta(r)}
    ${r.fuente || r.revisada || r.referencias?.length ? `<p class="ayuda" style="margin-top:14px">${[r.fuente && escapar(r.fuente), r.revisada && `Revisada: ${escapar(r.revisada)}`, r.referencias?.length && `Basada en: ${r.referencias.map(escapar).join("; ")}`].filter(Boolean).join(" · ")}</p>` : ""}`;
  if (r.semilla && semillaPorId(r.semilla)) comprobarVersion(r);
}

// Antes de empezar una parte que pide otras: cinco minutos para ver qué conviene repasar.
function avisoPrueba(r, res) {
  if (!r.requiere?.length || res.hechos > 2 || !hayPruebaEntrada(r)) return "";
  const p = r.pruebaEntrada;
  return `<div class="aviso"><p>${p ? `Prueba de entrada: sabías ${p.bien} de ${p.total}${p.repasar?.length ? `. Conviene repasar ${p.repasar.length} ${p.repasar.length === 1 ? "módulo" : "módulos"} de la parte anterior.` : "."}`
    : `Esta parte se apoya en ${r.requiere.map((x) => `«${escapar(x)}»`).join(" y ")}. Una prueba corta te dice si conviene repasar algo antes.`}</p>
    <button type="button" class="boton ${p ? "fantasma" : "primario"}" data-prueba-entrada="${r.id}">${p ? "Repetir la prueba" : "Hacer la prueba"}</button></div>`;
}

// 0.10 · Índice de módulos que se queda pegado arriba y marca solo el módulo que estás viendo
// (efecto S9 de la base común). Los enlaces no cambian la dirección: los maneja app.js.
function indiceModulos(r) {
  if (r.modulos.length < 3) return "";
  return `<nav class="indice-ruta mv-indice" aria-label="Módulos de la ruta">${r.modulos.map((m, mi) => `<a href="#mod-${escapar(m.id)}" title="${escapar(m.nombre)}">${mi + 1}. ${escapar(m.nombre.length > 34 ? `${m.nombre.slice(0, 32)}…` : m.nombre)}</a>`).join("")}</nav>`;
}

function moduloHTML(r, m, mi, sig) {
  const hechos = m.pasos.filter((p) => pasoHecho(estado.datos, p.id)).length;
  const abierto = !plegados.has(m.id);
  const min = m.pasos.filter((p) => !p.opcional).reduce((n, p) => n + (p.minutos || 0), 0);
  return `<section class="modulo" id="mod-${escapar(m.id)}" data-abierto="${abierto}">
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
      <div class="paso-meta">${sub ? `<span>${escapar(sub)}</span>` : ""}${p.minutos ? `<span>${textoDuracion(p.minutos)}</span>` : ""}${p.opcional ? `<span class="etiqueta-opcional">opcional</span>` : ""}${p.preguntas?.length ? `<span title="Preguntas para recordar">${p.preguntas.length} preguntas</span>` : ""}${p.clave ? `<span title="Tiene respuesta de referencia">con clave</span>` : ""}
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
  const sig = nuevo === "terminada" ? siguienteSemilla(r.semilla) : null;
  if (sig && !d.rutas.some((x) => x.semilla === sig.id)) {
    toast(`¡Terminaste ${r.nombre.split(" · ")[0]}! ¿Seguimos con la parte ${sig.parte}?`, { accion: "Agregarla activa", alAccion: () => agregarSiguiente(r, "activa"), ms: 9000 });
  }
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
  "agregar-siguiente": (b) => agregarSiguiente(buscarRuta(estado.datos, b.dataset.ruta)),
  "agregar-faltantes": (b) => agregarFaltantes(buscarRuta(estado.datos, b.dataset.ruta)),
  "actualizar-ruta": (b) => actualizarDesdeSemilla(buscarRuta(estado.datos, b.dataset.ruta)),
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

const cacheSemillas = new Map();
async function leerSemillas(lista) {
  return Promise.all(lista.map(async (s) => {
    if (!cacheSemillas.has(s.id)) {
      const resp = await fetch(s.archivo, { cache: "no-cache" });
      if (!resp.ok) throw new Error(`No pude leer ${s.archivo}`);
      cacheSemillas.set(s.id, leerRutaMarkdown(await resp.text()).ruta);
    }
    const ruta = cacheSemillas.get(s.id);
    const pasos = ruta.modulos.reduce((n, m) => n + m.pasos.length, 0);
    const horas = Math.round(ruta.modulos.flatMap((m) => m.pasos).filter((p) => !p.opcional).reduce((n, p) => n + (p.minutos || 0), 0) / 60);
    return { s, ruta, pasos, horas };
  }));
}

// ---------- versiones nuevas de las rutas iniciales ----------
async function comprobarVersion(r) {
  let leida;
  try { [{ ruta: leida }] = await leerSemillas([semillaPorId(r.semilla)]); } catch { return; }
  if (!rutaDesactualizada(r, leida)) return;
  // Rutas importadas antes de que existiera la huella: si el contenido es igual, solo se anota la huella.
  if (!r.semillaFirma && mismosPasos(r, leida)) { r.semillaFirma = firmaRuta(leida); guardar(); return; }
  const caja = document.querySelector(`[data-aviso-version="${r.id}"]`);
  if (!caja) return;
  caja.innerHTML = `<div class="aviso" style="margin:10px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap">
    <span style="flex:1;min-width:200px"><b>Hay una versión nueva de esta ruta.</b> Tu avance se conserva en los pasos que siguen igual.</span>
    <button type="button" class="boton chico primario" data-accion="actualizar-ruta" data-ruta="${r.id}">Actualizar</button></div>`;
}

const mismosPasos = (r, leida) => JSON.stringify(r.modulos.map((m) => m.pasos.map((p) => [p.tipo, p.titulo, p.minutos || null])))
  === JSON.stringify(leida.modulos.map((m) => m.pasos.map((p) => [p.tipo, p.titulo, p.minutos || null])));

async function actualizarDesdeSemilla(r) {
  if (!r) return;
  let leida;
  try { [{ ruta: leida }] = await leerSemillas([semillaPorId(r.semilla)]); } catch { toast("No pude leer la versión nueva. ¿Hay internet?"); return; }
  const ok = await confirmar("¿Actualizar a la versión nueva? Los pasos que siguen igual conservan tu avance, tus notas y tus tarjetas. Los que tenían avance y ya no están se guardan en un módulo «De la versión anterior». Los pasos que agregaste tú sin avance se quitan.", { si: "Actualizar" });
  if (!ok) return;
  const x = actualizarRutaDesde(estado.datos, r, leida);
  guardar(); pintar();
  toast(`Ruta actualizada · ${x.conservados} pasos conservados, ${x.nuevos} nuevos${x.guardados ? ` · ${x.guardados} guardados aparte` : ""}`, { ms: 5000 });
}

// Actualiza varias rutas a la vez (desde el diálogo de rutas iniciales).
function actualizarVarias(filas, ids) {
  let n = 0;
  for (const x of filas.filter((y) => ids.includes(y.s.id))) {
    const r = estado.datos.rutas.find((y) => y.semilla === x.s.id);
    if (r && rutaDesactualizada(r, x.ruta)) { actualizarRutaDesde(estado.datos, r, x.ruta); n++; }
  }
  return n;
}

// Importa una semilla (si no está ya). Devuelve la ruta creada o la que ya existía.
function importarSemilla({ s, ruta }, estadoInicial) {
  const d = estado.datos;
  const ya = d.rutas.find((r) => r.semilla === s.id);
  if (ya) return { ruta: ya, recursosNuevos: 0, nueva: false };
  const r = crearRutaDesde(d, ruta, { estado: estadoInicial, semilla: s.id });
  if (!d.ajustes.semillas.includes(s.id)) d.ajustes.semillas.push(s.id);
  return { ...r, nueva: true };
}

// Rutas de la versión 0.3: sin avance se borran; con avance se archivan (su avance y sus notas se conservan).
function reemplazarAntiguas() {
  const d = estado.datos;
  let borradas = 0; let archivadas = 0;
  for (const r of [...d.rutas]) {
    if (!SEMILLAS_ANTIGUAS.includes(r.semilla)) continue;
    const conAvance = todosLosPasos(r).some(({ paso }) => d.progreso[paso.id]);
    if (conAvance) { r.estado = "archivada"; r.semilla = `${r.semilla}-v03`; archivadas++; }
    else { d.rutas = d.rutas.filter((x) => x.id !== r.id); borradas++; }
    d.ajustes.semillas = d.ajustes.semillas.filter((x) => x !== r.semilla.replace(/-v03$/, ""));
  }
  return { borradas, archivadas };
}

export async function abrirSemillas() {
  const d = estado.datos;
  let filas;
  try {
    filas = await leerSemillas(SEMILLAS);
  } catch {
    toast("No pude leer las rutas iniciales. Revisa tu conexión e intenta de nuevo.");
    return;
  }
  const antiguas = d.rutas.filter((r) => SEMILLAS_ANTIGUAS.includes(r.semilla));
  const series = [...new Set(SEMILLAS.map((x) => x.area))];
  const tiene = (id) => d.rutas.some((r) => r.semilla === id);
  const fila = ({ s, ruta, pasos, horas }) => {
    const ya = tiene(s.id);
    const vieja = ya && d.rutas.find((r) => r.semilla === s.id);
    const desact = vieja && rutaDesactualizada(vieja, ruta) && !(!vieja.semillaFirma && mismosPasos(vieja, ruta));
    const marcada = !ya && (s.parte === 1 || tiene(SEMILLAS.find((x) => x.area === s.area && x.parte === s.parte - 1)?.id));
    return `<label class="semilla semilla-parte"><input type="checkbox" name="semilla" value="${s.id}" ${ya ? "disabled checked" : marcada ? "checked" : ""}>
      <span class="numero-parte">${s.parte}</span>
      <span style="flex:1;min-width:0"><b>${escapar(ruta.nombre.replace(/^[^·]+·\s*/, ""))}</b><br><span class="ayuda">${escapar(ruta.nivel)} · ${ruta.modulos.length} módulos · ${pasos} pasos · ~${horas} h${ya ? " · ya la tienes" : ""}</span>${desact ? `<br><label class="casilla" style="margin:4px 0 0"><input type="checkbox" name="actualizar" value="${s.id}" checked> Hay versión nueva: actualizarla conservando tu avance</label>` : ""}</span>
      ${ya ? "" : `<select class="selector" name="estado-${s.id}" aria-label="Cómo empieza"><option value="activa" ${s.activa ? "selected" : ""}>Activa</option><option value="por-empezar" ${s.activa ? "" : "selected"}>Por empezar</option></select>`}</label>`;
  };
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>Rutas iniciales</h2>
      <p class="ayuda" style="margin:0 0 12px">Nueve áreas, cada una en partes encadenadas de principiante a muy avanzado (cuatro por área; Psicología tiene diez y Programación suma la serie Telefonía IP, de cinco partes). Vienen marcadas las primeras partes; las demás puedes agregarlas ahora o cuando termines la anterior.</p>
      ${antiguas.length ? `<div class="aviso" style="margin-bottom:12px"><label class="casilla" style="margin:0"><input type="checkbox" name="reemplazar" checked>
        Reemplazar ${antiguas.length === 1 ? "tu ruta" : `tus ${antiguas.length} rutas`} de la versión anterior (las que no tienen avance se borran; las que tienen avance se archivan con sus notas)</label></div>` : ""}
      ${series.map((area) => {
        const del = filas.filter((x) => x.s.area === area);
        const horas = del.reduce((n, x) => n + x.horas, 0);
        return `<details class="serie-semillas" ${del.some((x) => !tiene(x.s.id)) ? "open" : ""}><summary><b>${escapar(del[0].s.serie)}</b> <span class="ayuda">· ${del.length} partes · ~${horas} h</span></summary>
          <div class="lista-semillas">${del.map(fila).join("")}</div></details>`;
      }).join("")}</div>
      <div class="dialogo-pie"><button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Importar</button></div>`,
    alEnviar: (f) => {
      const elegidas = [...f.querySelectorAll('input[name="semilla"]:checked:not(:disabled)')].map((x) => x.value);
      const quitadas = f.reemplazar?.checked ? reemplazarAntiguas() : null;
      const actualizadas = actualizarVarias(filas, [...f.querySelectorAll('input[name="actualizar"]:checked')].map((x) => x.value));
      let rutas = 0; let recursos = 0;
      for (const x of filas.filter((y) => elegidas.includes(y.s.id))) {
        const r = importarSemilla(x, f[`estado-${x.s.id}`]?.value || "por-empezar");
        if (r.nueva) { rutas++; recursos += r.recursosNuevos; }
      }
      guardar();
      location.hash = "#rutas";
      pintar();
      toast(`${rutas} ${rutas === 1 ? "ruta importada" : "rutas importadas"} · ${recursos} recursos en el catálogo${actualizadas ? ` · ${actualizadas} actualizadas` : ""}${quitadas ? ` · ${quitadas.borradas + quitadas.archivadas} anteriores reemplazadas` : ""}`, { ms: 5000 });
    },
  });
}

// Agrega la parte siguiente de una serie (desde la ruta o al terminarla).
export async function agregarSiguiente(r, estadoInicial = "por-empezar") {
  const sig = siguienteSemilla(r.semilla);
  if (!sig) return null;
  let leida;
  try { [leida] = await leerSemillas([sig]); } catch { toast("No pude leer la parte siguiente. ¿Hay internet?"); return null; }
  const { ruta, nueva } = importarSemilla(leida, estadoInicial);
  guardar(); pintar();
  if (nueva) toast(`Agregada: ${ruta.nombre}`, { accion: "Ver", alAccion: () => { location.hash = `#ruta/${ruta.id}`; } });
  return ruta;
}

// 2.3 · Agrega de una vez todas las partes de la serie que aún no tienes (las que ya están no se tocan).
export async function agregarFaltantes(r) {
  const s = semillaPorId(r?.semilla);
  if (!s) return 0;
  const d = estado.datos;
  const faltan = SEMILLAS.filter((x) => x.area === s.area && !d.rutas.some((y) => y.semilla === x.id));
  if (!faltan.length) return 0;
  let leidas;
  try { leidas = await leerSemillas(faltan); } catch { toast("No pude leer las partes que faltan. ¿Hay internet?"); return 0; }
  let n = 0;
  for (const x of leidas) if (importarSemilla(x, "por-empezar").nueva) n++;
  guardar(); pintar();
  toast(n === 1 ? "Agregué 1 parte por empezar" : `Agregué ${n} partes por empezar`);
  return n;
}

// Tarjeta «parte n de N» con enlaces a la anterior y la siguiente.
function bloqueSerie(r) {
  const s = semillaPorId(r.semilla);
  if (!s) return "";
  const d = estado.datos;
  const ant = SEMILLAS.find((x) => x.area === s.area && x.parte === s.parte - 1);
  const sig = siguienteSemilla(s.id);
  const rAnt = ant && d.rutas.find((x) => x.semilla === ant.id);
  const rSig = sig && d.rutas.find((x) => x.semilla === sig.id);
  return `<div class="serie-ruta"><span class="etiqueta">${escapar(s.serie)} · parte ${s.parte} de ${s.partes}</span>
    <div class="partes">${Array.from({ length: s.partes }, (_, i) => i + 1).map((n) => {
      const x = d.rutas.find((y) => y.semilla === `${s.area}-${n}`);
      return `<${x ? `a href="#ruta/${x.id}"` : "span"} class="parte ${n === s.parte ? "actual" : ""} ${x?.estado === "terminada" ? "terminada" : ""} ${x ? "" : "falta"}" title="${x ? escapar(x.nombre) : "Todavía no la agregas"}">${n}</${x ? "a" : "span"}>`;
    }).join("")}</div>
    <span class="espaciador"></span>
    ${SEMILLAS.filter((x) => x.area === s.area && !d.rutas.some((y) => y.semilla === x.id)).length > 1 ? `<button type="button" class="boton chico fantasma" data-accion="agregar-faltantes" data-ruta="${r.id}">Agregar las que faltan</button>` : ""}
    ${rAnt ? `<a class="boton chico fantasma" href="#ruta/${rAnt.id}">← Parte ${ant.parte}</a>` : ""}
    ${rSig ? `<a class="boton chico" href="#ruta/${rSig.id}">Parte ${sig.parte} →</a>` : sig ? `<button type="button" class="boton chico" data-accion="agregar-siguiente" data-ruta="${r.id}">Agregar la parte ${sig.parte}</button>` : ""}</div>`;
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

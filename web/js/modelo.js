// Lógica de Paideia sobre el documento de datos, sin tocar la pantalla (se puede probar en Node).
import { nuevoId, normalizar, hoyISO, sumarDias, deISO, AREAS_INICIALES, COLORES } from "./nucleo.js";
import { esTipoRecurso } from "./rutas-md.js";

export const AJUSTES = () => ({ limiteActivas: 3, claves: {}, semillas: [], nuevasPorDia: 15, retencion: 0.9 });

export function datosIniciales() {
  return { esquema: 1, ajustes: AJUSTES(), areas: AREAS_INICIALES(), recursos: [], rutas: [], progreso: {}, sesiones: [], tarjetas: [], conceptos: [], fichas: [], linea: [], novedades: [] };
}

export function normalizarDatos(d) {
  if (!d || typeof d !== "object") return datosIniciales();
  d.ajustes = { ...AJUSTES(), ...(d.ajustes || {}) };
  d.ajustes.claves = d.ajustes.claves || {};
  d.ajustes.semillas = Array.isArray(d.ajustes.semillas) ? d.ajustes.semillas : [];
  if (!Array.isArray(d.areas)) d.areas = [];
  for (const a of AREAS_INICIALES()) if (!d.areas.some((x) => x.id === a.id)) d.areas.push(a);
  for (const k of ["recursos", "rutas", "sesiones", "tarjetas", "conceptos", "fichas", "linea", "novedades"]) if (!Array.isArray(d[k])) d[k] = [];
  if (!d.progreso || typeof d.progreso !== "object") d.progreso = {};
  for (const r of d.recursos) {
    r.areas = Array.isArray(r.areas) ? r.areas : [];
    r.estado ??= "por-ver";
  }
  for (const r of d.rutas) {
    r.areas = Array.isArray(r.areas) ? r.areas : [];
    r.modulos = Array.isArray(r.modulos) ? r.modulos : [];
    r.estado ??= "por-empezar";
    for (const m of r.modulos) m.pasos = Array.isArray(m.pasos) ? m.pasos : [];
  }
  for (const t of d.tarjetas) { t.areas = Array.isArray(t.areas) ? t.areas : []; t.historial = Array.isArray(t.historial) ? t.historial : []; }
  for (const c of d.conceptos) for (const k of ["areas", "fuentes", "relacionados"]) c[k] = Array.isArray(c[k]) ? c[k] : [];
  for (const x of d.linea) x.areas = Array.isArray(x.areas) ? x.areas : [];
  if (!Array.isArray(d.ajustes.lineaOcultas)) d.ajustes.lineaOcultas = [];
  if (!Array.isArray(d.ajustes.seguir)) d.ajustes.seguir = [];
  for (const f of d.fichas) { f.citas = Array.isArray(f.citas) ? f.citas : []; f.marcas = Array.isArray(f.marcas) ? f.marcas : []; }
  d.esquema = 1;
  return d;
}

// ---------- áreas ----------
export const areasOrdenadas = (d) => [...d.areas].filter((a) => !a.archivada).sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99) || a.nombre.localeCompare(b.nombre, "es"));
export const buscarArea = (d, id) => d.areas.find((a) => a.id === id) || null;

// "Filosofía" → id de un área existente; si no existe, la crea.
export function areaPorNombre(d, nombre) {
  const n = normalizar(nombre);
  if (!n) return null;
  const ya = d.areas.find((a) => normalizar(a.nombre) === n || a.id === n);
  if (ya) return ya.id;
  const id = n.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || nuevoId();
  d.areas.push({ id, nombre: nombre.trim(), color: COLORES[d.areas.length % COLORES.length], icono: nombre.trim()[0]?.toUpperCase() || "•", orden: d.areas.length + 1 });
  return id;
}

// ---------- recursos ----------
export const buscarRecurso = (d, id) => d.recursos.find((r) => r.id === id) || null;
const limpiarISBN = (t) => String(t || "").replace(/[^0-9Xx]/g, "").toUpperCase();
const limpiarDOI = (t) => String(t || "").trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").toLowerCase();
const limpiarURL = (t) => String(t || "").trim().replace(/\/+$/, "").replace(/^http:/, "https:");

// ¿Ya está este recurso en el catálogo? (mismo ISBN, DOI o enlace; o mismo título y autor)
export function recursoIgual(d, r) {
  return d.recursos.find((x) => {
    if (r.isbn && x.isbn && limpiarISBN(r.isbn) === limpiarISBN(x.isbn)) return true;
    if (r.doi && x.doi && limpiarDOI(r.doi) === limpiarDOI(x.doi)) return true;
    if (r.url && x.url && limpiarURL(r.url) === limpiarURL(x.url) && normalizar(r.titulo) === normalizar(x.titulo)) return true;
    return normalizar(r.titulo) && normalizar(r.titulo) === normalizar(x.titulo) && normalizar(r.autor) === normalizar(x.autor);
  }) || null;
}

export function nuevoRecurso(datos = {}) {
  const ahora = Date.now();
  return {
    id: nuevoId(), tipo: "libro", titulo: "", autor: "", anio: "", editorial: "", idioma: "", url: "", isbn: "", doi: "",
    portada: "", minutos: null, dificultad: null, areas: [], estado: "por-ver", motivo: "", valoracion: null, resena: "",
    enBandeja: false, origen: "manual", creado: ahora, editado: ahora, ...datos,
  };
}

// Agrega un recurso o devuelve el que ya existe (sumándole áreas).
export function agregarRecurso(d, datos) {
  const ya = recursoIgual(d, datos);
  if (ya) {
    for (const a of datos.areas || []) if (!ya.areas.includes(a)) ya.areas.push(a);
    for (const k of ["autor", "editorial", "idioma", "url", "isbn", "doi", "anio", "portada"]) if (!ya[k] && datos[k]) ya[k] = datos[k];
    return { recurso: ya, nuevo: false };
  }
  const r = nuevoRecurso(datos);
  d.recursos.push(r);
  return { recurso: r, nuevo: true };
}

export const recursosEnBandeja = (d) => d.recursos.filter((r) => r.enBandeja);

// ---------- rutas ----------
export const buscarRuta = (d, id) => d.rutas.find((r) => r.id === id) || null;

// Convierte una ruta leída del Markdown en una ruta guardable: ids, áreas y pasos vinculados al catálogo.
export function crearRutaDesde(d, leida, { estado = "por-empezar", semilla = null } = {}) {
  const areas = (leida.areas || []).map((n) => areaPorNombre(d, n)).filter(Boolean);
  let nuevos = 0;
  const ahora = Date.now();
  const ruta = {
    id: nuevoId(), nombre: leida.nombre || "Ruta sin nombre", areas, nivel: leida.nivel || "", objetivo: leida.objetivo || "",
    descripcion: leida.descripcion || "", fuente: leida.fuente || "", estado, semilla, creada: ahora, editada: ahora,
    serie: leida.serie || "", parte: leida.parte || null, requiere: leida.requiere || [],
    modulos: (leida.modulos || []).map((m) => ({
      id: nuevoId(), nombre: m.nombre, objetivo: m.objetivo || "",
      pasos: m.pasos.map((p) => {
        const paso = { id: nuevoId(), tipo: p.tipo, titulo: p.titulo, nota: p.nota || "", minutos: p.minutos || null, opcional: !!p.opcional };
        if (p.terminos?.length) paso.terminos = p.terminos;
        if (p.cuaderno) paso.cuaderno = p.cuaderno;
        if (p.leccion) paso.leccion = p.leccion;
        if (esTipoRecurso(p.tipo)) {
          const { recurso, nuevo } = agregarRecurso(d, {
            tipo: p.tipo, titulo: p.titulo, autor: p.recurso?.autor || "", editorial: p.recurso?.editorial || "",
            idioma: p.recurso?.idioma || "", url: p.recurso?.url || "", isbn: p.recurso?.isbn || "", doi: p.recurso?.doi || "",
            anio: p.recurso?.anio || "", areas: [...areas], origen: "ruta",
          });
          if (nuevo) nuevos++;
          paso.recursoId = recurso.id;
        }
        return paso;
      }),
    })),
  };
  d.rutas.push(ruta);
  marcarLeidosPrevios(d, ruta);
  return { ruta, recursosNuevos: nuevos };
}

export const todosLosPasos = (ruta) => ruta.modulos.flatMap((m, mi) => m.pasos.map((p, pi) => ({ paso: p, modulo: m, mi, pi })));

export function buscarPaso(d, pasoId) {
  for (const ruta of d.rutas) {
    for (const m of ruta.modulos) {
      const paso = m.pasos.find((p) => p.id === pasoId);
      if (paso) return { ruta, modulo: m, paso };
    }
  }
  return null;
}

export const avance = (d, pasoId) => d.progreso[pasoId] || null;
export const pasoHecho = (d, pasoId) => !!d.progreso[pasoId]?.hecho;

export function marcarPaso(d, pasoId, hecho, extra = {}) {
  const previo = d.progreso[pasoId] || {};
  d.progreso[pasoId] = { ...previo, ...extra, hecho, hechoEn: hecho ? previo.hechoEn || hoyISO() : null };
}

// El siguiente paso que toca: el primero sin hacer que no sea opcional; si ya no quedan, el primer opcional.
export function siguientePaso(d, ruta) {
  const pasos = todosLosPasos(ruta).filter((x) => !pasoHecho(d, x.paso.id));
  return pasos.find((x) => !x.paso.opcional) || pasos[0] || null;
}

export function resumenRuta(d, ruta) {
  const pasos = todosLosPasos(ruta);
  const obligatorios = pasos.filter((x) => !x.paso.opcional);
  const hechos = obligatorios.filter((x) => pasoHecho(d, x.paso.id)).length;
  const restantes = obligatorios.filter((x) => !pasoHecho(d, x.paso.id));
  const minutosRestantes = restantes.reduce((n, x) => n + (x.paso.minutos || 0), 0);
  const minutosTotal = obligatorios.reduce((n, x) => n + (x.paso.minutos || 0), 0);
  return {
    total: obligatorios.length, hechos, opcionales: pasos.length - obligatorios.length,
    porcentaje: obligatorios.length ? Math.round((hechos / obligatorios.length) * 100) : 0,
    minutosRestantes, minutosTotal, siguiente: siguientePaso(d, ruta),
  };
}

export const rutasActivas = (d) => d.rutas.filter((r) => r.estado === "activa");

// ---------- estudio: sesiones, calendario y ritmo ----------
export function registrarSesion(d, { minutos, rutaId = null, pasoId = null, recursoId = null, nota = "", fecha = hoyISO() }) {
  const s = { id: nuevoId(), fecha, inicio: Date.now(), minutos: Math.max(1, Math.round(minutos)), rutaId, pasoId, recursoId, nota };
  d.sesiones.push(s);
  return s;
}

// Minutos estudiados por día. Cuenta las sesiones con temporizador y, para los pasos marcados sin sesión ese día,
// su duración estimada (así el calendario refleja lo hecho aunque no uses el temporizador).
export function minutosPorDia(d) {
  const mapa = new Map();
  const conSesion = new Set();
  for (const s of d.sesiones) {
    mapa.set(s.fecha, (mapa.get(s.fecha) || 0) + (s.minutos || 0));
    if (s.pasoId) conSesion.add(`${s.pasoId}|${s.fecha}`);
  }
  for (const ruta of d.rutas) {
    for (const { paso } of todosLosPasos(ruta)) {
      const p = d.progreso[paso.id];
      if (!p?.hecho || !p.hechoEn || conSesion.has(`${paso.id}|${p.hechoEn}`)) continue;
      mapa.set(p.hechoEn, (mapa.get(p.hechoEn) || 0) + (paso.minutos || 15));
    }
  }
  return mapa;
}

// Semanas de lunes a domingo para el calendario de constancia: [{ inicio, dias: [{ iso, minutos }] }]
export function calendario(d, semanas = 16, hoy = hoyISO()) {
  const mapa = minutosPorDia(d);
  const dia = deISO(hoy).getDay(); // 0 = domingo
  const lunes = sumarDias(hoy, -((dia + 6) % 7));
  const inicio = sumarDias(lunes, -7 * (semanas - 1));
  return Array.from({ length: semanas }, (_, s) => {
    const ini = sumarDias(inicio, 7 * s);
    return { inicio: ini, dias: Array.from({ length: 7 }, (_, k) => { const iso = sumarDias(ini, k); return { iso, minutos: iso > hoy ? null : mapa.get(iso) || 0, futuro: iso > hoy }; }) };
  });
}

// Minutos por semana de las últimas `semanas` semanas (para estimar cuándo terminas una ruta).
export function ritmoSemanal(d, semanas = 4, hoy = hoyISO()) {
  const mapa = minutosPorDia(d);
  const desde = sumarDias(hoy, -7 * semanas + 1);
  let total = 0;
  for (const [iso, m] of mapa) if (iso >= desde && iso <= hoy) total += m;
  return total / semanas;
}

// Fecha estimada para terminar la ruta a tu ritmo real; null si todavía no hay ritmo.
export function fechaEstimada(d, ruta, hoy = hoyISO()) {
  const ritmo = ritmoSemanal(d, 4, hoy);
  const { minutosRestantes } = resumenRuta(d, ruta);
  if (!minutosRestantes) return null;
  if (ritmo < 15) return null;
  const parte = ritmoActivo(d, ruta);
  const dias = Math.ceil((minutosRestantes / (ritmo * parte)) * 7);
  return sumarDias(hoy, dias);
}

// Si estudias varias rutas a la vez, cada una avanza con una parte de tu tiempo.
function ritmoActivo(d, ruta) {
  const activas = rutasActivas(d).length || 1;
  return ruta.estado === "activa" ? 1 / activas : 1;
}

export function minutosPorArea(d, desde = null) {
  const mapa = new Map();
  for (const s of d.sesiones) {
    if (desde && s.fecha < desde) continue;
    const ruta = s.rutaId ? buscarRuta(d, s.rutaId) : null;
    const rec = s.recursoId ? buscarRecurso(d, s.recursoId) : null;
    const areas = ruta?.areas?.length ? ruta.areas : rec?.areas || [];
    for (const a of areas.slice(0, 1)) mapa.set(a, (mapa.get(a) || 0) + s.minutos);
  }
  return mapa;
}

// Un paso corto de cualquier ruta activa, para cuando tienes poco tiempo.
export function pasoCorto(d, maxMin = 20) {
  for (const ruta of rutasActivas(d)) {
    const x = todosLosPasos(ruta).find(({ paso }) => !pasoHecho(d, paso.id) && paso.minutos && paso.minutos <= maxMin && !paso.opcional);
    if (x) return { ruta, ...x };
  }
  return null;
}

// ---------- importar rutas de Biblioteca ----------
// datosBiblioteca: { obras, ediciones, rutas } (los registros de la app Biblioteca o su respaldo JSON).
// Pasos cuyo recurso ya terminaste (por ejemplo, un libro marcado como leído en Biblioteca): quedan hechos,
// sin fecha, para que no inflen el calendario de constancia de hoy.
export function marcarLeidosPrevios(d, ruta) {
  let n = 0;
  for (const { paso } of todosLosPasos(ruta)) {
    const r = paso.recursoId ? buscarRecurso(d, paso.recursoId) : null;
    if (r?.estado !== "hecho" || d.progreso[paso.id]?.hecho) continue;
    d.progreso[paso.id] = { ...(d.progreso[paso.id] || {}), hecho: true, hechoEn: null, previo: true };
    n++;
  }
  return n;
}

// Categoría de Biblioteca → área de Paideia.
export function areaDeCategoria(d, categoria) {
  const c = normalizar(categoria);
  if (!c) return null;
  const reglas = [["filosof", "filosofia"], ["psicolog", "psicologia"], ["literat", "literatura"], ["novela", "literatura"], ["histor", "historia"],
    ["polit", "politica"], ["arte", "artes"], ["ciencia", "cbs"], ["program", "programacion"], ["informat", "programacion"], ["idioma", "idiomas"], ["portug", "idiomas"]];
  const regla = reglas.find(([k]) => c.includes(k));
  return regla && d.areas.some((a) => a.id === regla[1]) ? regla[1] : areaPorNombre(d, categoria);
}

const ESTADO_DE_BIBLIOTECA = { terminado: "hecho", leido: "hecho", leyendo: "en-curso", abandonado: "abandonado" };
const limpiarTituloLibro = (t) => String(t || "").replace(/\s+[-–]\s+\d+\.?\s*(ª\s*)?ed(ici[oó]n)?\.?\s*$/i, "").replace(/\s+:\s+/, ": ").trim();

// Trae de Biblioteca (su base local o su respaldo JSON) las obras al catálogo, con su estado de lectura y su área,
// y sus rutas de lectura. Lo ya leído marca como hechos los pasos de tus rutas que usan ese libro.
export function importarDeBiblioteca(d, bib) {
  const obras = new Map((bib.obras || []).map((o) => [o.id, o]));
  const edicionDe = (obraId) => (bib.ediciones || []).filter((e) => e.obra === obraId).sort((a, b) => (b.isbn ? 1 : 0) - (a.isbn ? 1 : 0))[0] || null;
  const isbnDe = (obraId) => edicionDe(obraId)?.isbn || obras.get(obraId)?.deseo?.isbn || "";
  const editorialDe = (obraId) => edicionDe(obraId)?.editorial || "";
  let nuevas = 0; let actualizadas = 0;
  for (const o of obras.values()) {
    const e = edicionDe(o.id);
    const area = areaDeCategoria(d, o.categoria);
    const estado = ESTADO_DE_BIBLIOTECA[normalizar(o.estado)] || "por-ver";
    const portada = /^https?:/i.test(e?.portada || "") ? e.portada : "";
    const { recurso, nuevo } = agregarRecurso(d, {
      tipo: "libro", titulo: limpiarTituloLibro(o.titulo), autor: (o.autores || [])[0] || "", anio: String(e?.anio || o.anio || ""),
      editorial: e?.editorial || "", isbn: e?.isbn || "", portada, areas: area ? [area] : [], estado, origen: "biblioteca",
    });
    if (!recurso.biblioteca) recurso.biblioteca = o.id;
    if (!recurso.portada && portada) recurso.portada = portada;
    if (e?.traductor && !recurso.traductor) recurso.traductor = e.traductor;
    // El estado de Biblioteca solo avanza el de Paideia (nunca lo devuelve a «por ver»).
    const orden = ["por-ver", "en-curso", "abandonado", "hecho"];
    if (orden.indexOf(estado) > orden.indexOf(recurso.estado)) { recurso.estado = estado; if (!nuevo) actualizadas++; }
    if (nuevo) nuevas++;
  }
  let rutas = 0;
  for (const r of bib.rutas || []) {
    if (d.rutas.some((x) => x.origenBiblioteca === r.id)) continue;
    const areaId = r.categoria ? areaDeCategoria(d, r.categoria) : null;
    const leida = {
      nombre: r.nombre, areas: [], objetivo: r.descripcion || "", fuente: "Importada de Biblioteca",
      modulos: [{ nombre: "Lecturas", objetivo: "", pasos: (r.pasos || []).map((p) => {
        if (p.tipo === "obra" && obras.has(p.ref)) {
          const o = obras.get(p.ref);
          return { tipo: "libro", titulo: limpiarTituloLibro(o.titulo), nota: p.nota || "", recurso: { autor: (o.autores || [])[0] || "", isbn: isbnDe(o.id), editorial: editorialDe(o.id) } };
        }
        return { tipo: "actividad", titulo: p.texto || p.nota || "Paso", nota: p.tipo === "archivo" ? "Archivo digital en tu Biblioteca" : "" };
      }) }],
    };
    const { ruta } = crearRutaDesde(d, leida, { estado: "por-empezar" });
    if (areaId) ruta.areas = [areaId];
    ruta.origenBiblioteca = r.id;
    for (const [i, p] of (r.pasos || []).entries()) if (p.hecho && ruta.modulos[0].pasos[i]) marcarPaso(d, ruta.modulos[0].pasos[i].id, true);
    rutas++;
  }
  let pasos = 0;
  for (const ruta of d.rutas) pasos += marcarLeidosPrevios(d, ruta);
  return { rutas, nuevas, actualizadas, pasos };
}

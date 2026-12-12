// 0.8 · Aprender, no solo leer: controles con respuesta de referencia, preguntas de cada lectura, casos clínicos,
// comentarios de texto, síntesis de fin de módulo, qué hacer cuando algo no se entendió, preguntas puente y la
// prueba de entrada de una parte. Lógica pura sobre el documento de datos: se prueba en Node (pruebas/aprendizaje.test.mjs).
import { nuevoId, normalizar, hoyISO, sumarDias } from "./nucleo.js";
import { todosLosPasos, buscarPaso, avance } from "./modelo.js";
import { nuevaTarjeta, buscarConcepto } from "./estudio.js";

// ---------- pasos que piden escribir ----------
export const PIDE_RESPUESTA = ["control", "caso"];
export const tieneClave = (paso) => !!String(paso?.clave || "").trim();

// La tarjeta de un control o un caso: al frente la pregunta, al reverso la respuesta de referencia si la ruta la trae
// (si no, la tuya), y tu respuesta como detalle para comparar cada vez.
export function tarjetaDeRespuesta(d, ruta, paso, respuesta, { activa = true } = {}) {
  let t = d.tarjetas.find((x) => x.pasoId === paso.id && x.tipo === "pregunta" && x.pregunta === undefined);
  const texto = String(respuesta || "").trim();
  if (!activa) { if (t && !t.suspendida) { t.suspendida = true; return { t, cambio: true }; } return { t, cambio: false }; }
  if (!texto && !tieneClave(paso)) return { t, cambio: false };
  const frente = paso.tipo === "caso" && paso.vineta ? `${paso.vineta}\n\n${paso.titulo}` : paso.titulo;
  const reverso = tieneClave(paso) ? paso.clave : texto;
  const extra = tieneClave(paso) && texto ? `Tu respuesta: ${texto}` : "";
  const pista = paso.tipo === "caso" ? "Caso clínico" : "Pregunta de control";
  let nueva = false;
  if (!t) { t = nuevaTarjeta(d, { tipo: "pregunta", pasoId: paso.id, areas: [...(ruta.areas || [])] }); nueva = true; }
  const cambio = nueva || t.frente !== frente || t.reverso !== reverso || (t.extra || "") !== extra || t.suspendida || t.pista !== pista;
  Object.assign(t, { frente, reverso, extra, pista, suspendida: false });
  return { t, cambio, nueva };
}

// Cuántos criterios de la ruta marcaste como cubiertos en tu respuesta.
export function notaCriterios(paso, marcados = []) {
  const total = paso?.criterios?.length || 0;
  if (!total) return null;
  const n = marcados.filter((i) => Number.isInteger(i) && i >= 0 && i < total).length;
  return { n, total, completo: n === total };
}

// ---------- preguntas de una lectura ----------
// Cada pregunta respondida (y marcada para repasar) se vuelve una tarjeta de pregunta ligada al paso.
export function guardarRespuestasLectura(d, ruta, paso, respuestas) {
  let creadas = 0, cambio = false;
  (paso.preguntas || []).forEach((q, i) => {
    const r = respuestas[i];
    if (!r) return;
    const texto = String(r.texto || "").trim();
    let t = d.tarjetas.find((x) => x.pasoId === paso.id && x.pregunta === i);
    if (r.repasar && texto) {
      if (!t) { t = nuevaTarjeta(d, { tipo: "pregunta", pasoId: paso.id, pregunta: i, areas: [...(ruta.areas || [])], recursoId: paso.recursoId || null }); creadas++; }
      if (t.frente !== q || t.reverso !== texto || t.suspendida) { Object.assign(t, { frente: q, reverso: texto, pista: "Pregunta de la lectura", suspendida: false }); cambio = true; }
    } else if (t && !t.suspendida && !r.repasar) { t.suspendida = true; cambio = true; }
  });
  const a = d.progreso[paso.id] || { hecho: false };
  const previas = JSON.stringify(a.respuestas || []);
  const nuevas = (paso.preguntas || []).map((_, i) => String(respuestas[i]?.texto || "").trim());
  if (previas !== JSON.stringify(nuevas) && nuevas.some(Boolean)) { d.progreso[paso.id] = { ...a, respuestas: nuevas }; cambio = true; }
  return { creadas, cambio: cambio || creadas > 0 };
}

// ---------- comentario de texto ----------
export const PARTES_COMENTARIO = [
  { k: "tesis", nombre: "Tesis", ayuda: "¿Qué sostiene el autor, en una frase?" },
  { k: "argumento", nombre: "Argumento", ayuda: "¿Cómo lo justifica? Los pasos, en orden." },
  { k: "objecion", nombre: "Objeción", ayuda: "La crítica más fuerte que se le puede hacer." },
  { k: "relacion", nombre: "Relación", ayuda: "¿Con qué otro autor o idea de tus rutas se conecta?" },
];
export function guardarComentario(d, pasoId, partes) {
  const a = d.progreso[pasoId] || { hecho: false };
  const limpio = Object.fromEntries(PARTES_COMENTARIO.map(({ k }) => [k, String(partes[k] || "").trim()]));
  if (JSON.stringify(a.comentario || {}) === JSON.stringify(limpio)) return false;
  d.progreso[pasoId] = { ...a, comentario: limpio };
  return true;
}
export const comentarioCompleto = (c) => !!c && PARTES_COMENTARIO.every(({ k }) => String(c[k] || "").trim());

// ---------- cuando no se entendió ----------
// Con comprensión 1 o 2 la app propone algo concreto en vez de seguir de largo.
export function accionesComprension(d, paso, comprension) {
  if (!comprension || comprension > 2) return [];
  const acciones = [{ id: "releer", texto: "Volver a leerlo en unos días", detalle: "Queda en Hoy, en «Para retomar»." }];
  if (paso.alternativas?.length) acciones.push({ id: "alternativa", texto: "Probar con otra explicación", detalle: paso.alternativas[0] });
  if (paso.preguntas?.length) acciones.push({ id: "preguntas", texto: "Responder las preguntas de la lectura", detalle: `${paso.preguntas.length} preguntas guía` });
  if (paso.terminos?.length) acciones.push({ id: "terminos", texto: "Definir primero los términos", detalle: paso.terminos.slice(0, 4).join(", ") });
  acciones.push({ id: "tutor", texto: "Preguntarle a Claude", detalle: "Copia una pregunta lista con el contexto del paso." });
  return acciones;
}
export function programarRelectura(d, pasoId, dias = 3, hoy = hoyISO()) {
  const a = d.progreso[pasoId] || { hecho: false };
  d.progreso[pasoId] = { ...a, releer: sumarDias(hoy, dias) };
}
export function quitarRelectura(d, pasoId) {
  const a = d.progreso[pasoId];
  if (a?.releer) { const { releer, ...resto } = a; d.progreso[pasoId] = resto; return true; }
  return false;
}
export function pendientesReleer(d, hoy = hoyISO()) {
  const out = [];
  for (const [pasoId, a] of Object.entries(d.progreso || {})) {
    if (!a?.releer || a.releer > hoy) continue;
    const x = buscarPaso(d, pasoId);
    if (x) out.push({ ...x, desde: a.releer });
  }
  return out.sort((a, b) => a.desde.localeCompare(b.desde));
}

// La pregunta para Claude (tutor) con el contexto del paso, para pegar en un chat o en el tutor por MCP.
export function preguntaTutor(d, pasoId, duda = "") {
  const x = buscarPaso(d, pasoId);
  if (!x) return "";
  const { ruta, modulo, paso } = x;
  const rec = paso.recursoId ? d.recursos.find((r) => r.id === paso.recursoId) : null;
  const a = avance(d, paso.id) || {};
  return [
    `Estoy estudiando «${ruta.nombre}», módulo «${modulo.nombre}».`,
    modulo.objetivo ? `Objetivo del módulo: ${modulo.objetivo}` : "",
    `Paso: ${paso.titulo}${rec ? ` (${[rec.autor, rec.titulo].filter(Boolean).join(", ")})` : ""}.`,
    a.nota ? `Mis notas: ${a.nota}` : "",
    duda ? `No entendí: ${duda}` : "No lo entendí bien.",
    "Explícamelo con un ejemplo y hazme dos preguntas para comprobar que lo entendí. No me des la respuesta de las preguntas hasta que responda.",
  ].filter(Boolean).join("\n");
}

// ---------- síntesis de fin de módulo y de parte ----------
export const PARTES_SINTESIS = [
  { k: "ideas", nombre: "Las ideas principales", ayuda: "Tres a cinco, sin mirar tus notas." },
  { k: "conexiones", nombre: "Cómo se conectan", ayuda: "Entre ellas y con lo que ya sabías." },
  { k: "dudas", nombre: "Lo que todavía no entiendo", ayuda: "Sirve para la próxima sesión." },
];
const idSintesis = (rutaId, moduloId) => (moduloId ? `${rutaId}:${moduloId}` : `${rutaId}:ruta`);
export const buscarSintesis = (d, rutaId, moduloId = null) => (d.sintesis || []).find((s) => s.id === idSintesis(rutaId, moduloId)) || null;
export function guardarSintesis(d, rutaId, moduloId, partes) {
  d.sintesis ||= [];
  const id = idSintesis(rutaId, moduloId);
  let s = d.sintesis.find((x) => x.id === id);
  const limpio = Object.fromEntries(PARTES_SINTESIS.map(({ k }) => [k, String(partes[k] || "").trim()]));
  if (!Object.values(limpio).some(Boolean)) return null;
  if (!s) { s = { id, rutaId, moduloId: moduloId || null, creada: Date.now() }; d.sintesis.push(s); }
  Object.assign(s, limpio, { editada: Date.now(), fecha: hoyISO() });
  return s;
}
// ¿Terminar este paso cierra su módulo o la ruta entera? Cuenta solo los pasos obligatorios.
export function cierraModulo(d, ruta, moduloId) {
  const m = ruta.modulos.find((x) => x.id === moduloId);
  if (!m || m.deVersionAnterior) return false;
  const obligatorios = m.pasos.filter((p) => !p.opcional);
  return obligatorios.length > 0 && obligatorios.every((p) => avance(d, p.id)?.hecho);
}
export function cierraRuta(d, ruta) {
  const pasos = todosLosPasos(ruta).filter((x) => !x.paso.opcional && !x.paso.deVersionAnterior);
  return pasos.length > 0 && pasos.every((x) => avance(d, x.paso.id)?.hecho);
}

// ---------- preguntas puente ----------
// Dos conceptos de áreas distintas que ya definiste: «¿qué tienen que ver?». Elige siempre los mismos el mismo día.
export function preguntasPuente(d, n = 1, hoy = hoyISO()) {
  const conDef = (d.conceptos || []).filter((c) => String(c.definicion || "").trim() && c.areas?.length);
  if (conDef.length < 2) return [];
  let semilla = [...hoy].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0;
  const azar = () => { semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0; return semilla / 2 ** 32; };
  const out = [];
  const usados = new Set();
  for (let intento = 0; intento < 60 && out.length < n; intento++) {
    const a = conDef[Math.floor(azar() * conDef.length)];
    const b = conDef[Math.floor(azar() * conDef.length)];
    if (a.id === b.id || usados.has(a.id) || usados.has(b.id)) continue;
    if (a.areas.some((x) => b.areas.includes(x))) continue;
    usados.add(a.id); usados.add(b.id);
    out.push({ a, b, pregunta: `¿Qué tienen que ver «${a.termino}» y «${b.termino}»?` });
  }
  return out;
}
export function guardarPuente(d, a, b, texto) {
  const t = String(texto || "").trim();
  if (!t) return null;
  const s = { id: `puente:${[a.id, b.id].sort().join(":")}`, puente: [a.id, b.id], ideas: t, fecha: hoyISO(), editada: Date.now() };
  d.sintesis ||= [];
  const i = d.sintesis.findIndex((x) => x.id === s.id);
  if (i >= 0) d.sintesis[i] = { ...d.sintesis[i], ...s }; else d.sintesis.push({ ...s, creada: Date.now() });
  for (const c of [a, b]) {
    const real = buscarConcepto(d, c.id);
    const otro = c.id === a.id ? b.id : a.id;
    if (real && !real.relacionados.includes(otro)) real.relacionados.push(otro);
  }
  return s;
}

// ---------- prueba de entrada ----------
// Antes de empezar una parte: preguntas con respuesta de referencia de las rutas que pide.
// Si una ruta requerida no tiene controles con clave, se usan sus controles sin clave (autoevaluación).
export function pruebaEntrada(d, ruta, max = 8) {
  const requeridas = (ruta.requiere || []).map((nombre) => d.rutas.find((r) => normalizar(r.nombre) === normalizar(nombre))).filter(Boolean);
  const preguntas = [];
  for (const r of requeridas) {
    const controles = todosLosPasos(r).filter((x) => PIDE_RESPUESTA.includes(x.paso.tipo));
    const conClave = controles.filter((x) => tieneClave(x.paso));
    for (const x of (conClave.length ? conClave : controles)) preguntas.push({ rutaId: r.id, ruta: r.nombre, modulo: x.modulo.nombre, moduloId: x.modulo.id, paso: x.paso });
  }
  // Repartidas entre módulos: una por módulo antes de repetir.
  const porModulo = new Map();
  for (const p of preguntas) { const k = `${p.rutaId}:${p.moduloId}`; if (!porModulo.has(k)) porModulo.set(k, []); porModulo.get(k).push(p); }
  const filas = [...porModulo.values()];
  const out = [];
  for (let i = 0; out.length < Math.min(max, preguntas.length); i++) for (const g of filas) if (g[i] && out.length < max) out.push(g[i]);
  return { requeridas, preguntas: out };
}
// Resultado: los módulos donde respondiste «no sé» o «dudo» son los que conviene repasar antes de empezar.
export function resultadoPrueba(preguntas, respuestas) {
  const repasar = new Map();
  let bien = 0;
  preguntas.forEach((p, i) => {
    const r = respuestas[i];
    if (r === "si") { bien++; return; }
    const k = `${p.rutaId}:${p.moduloId}`;
    if (!repasar.has(k)) repasar.set(k, { rutaId: p.rutaId, ruta: p.ruta, moduloId: p.moduloId, modulo: p.modulo, n: 0 });
    repasar.get(k).n++;
  });
  return { bien, total: preguntas.length, repasar: [...repasar.values()].sort((a, b) => b.n - a.n) };
}
export function guardarPrueba(d, rutaId, resultado) {
  const ruta = d.rutas.find((r) => r.id === rutaId);
  if (!ruta) return;
  ruta.pruebaEntrada = { fecha: hoyISO(), bien: resultado.bien, total: resultado.total, repasar: resultado.repasar.map((x) => x.moduloId) };
}

// ---------- tarjetas a partir de una nota con imagen o audio ----------
export function tarjetaMultimedia(d, { frente = "", reverso = "", imagen = "", audio = "", areas = [], tipo = "manual" }) {
  return nuevaTarjeta(d, { tipo, frente, reverso, imagen, audio, areas, id: nuevoId() });
}

// ---------- 3.4 · plan de hoy ----------
// Segundos que te toma una tarjeta, según tus últimos repasos con tiempo (15 s si aún no hay datos).
export function segundosPorTarjeta(d) {
  const tiempos = [];
  for (const t of d.tarjetas || []) for (const h of t.historial || []) if (h.s > 0) tiempos.push(h.s);
  if (tiempos.length < 20) return 15;
  tiempos.sort((a, b) => a - b);
  return Math.max(4, Math.min(90, tiempos[Math.floor(tiempos.length / 2)]));
}

// Un orden sugerido para hoy, corto: primero el repaso, luego lo que toca releer y el siguiente paso de tu ruta principal.
// cola = colaRepaso(d); siguiente = {ruta, modulo, paso} del primer paso pendiente. Devuelve [{tipo, texto, minutos, ...}].
export function planHoy(d, { cola, siguiente, releer = [] } = {}) {
  const plan = [];
  const cartas = cola?.total || 0;
  if (cartas) plan.push({ tipo: "repaso", texto: `Repasar ${cartas} ${cartas === 1 ? "tarjeta" : "tarjetas"}`, minutos: Math.max(1, Math.round((cartas * segundosPorTarjeta(d)) / 60)) });
  for (const x of releer.slice(0, 2)) plan.push({ tipo: "releer", texto: `Releer «${x.paso.titulo}»`, minutos: Math.min(30, Math.max(10, Math.round((x.paso.minutos || 30) / 2))), pasoId: x.paso.id });
  if (siguiente) plan.push({ tipo: "paso", texto: siguiente.paso.titulo, minutos: siguiente.paso.minutos || 0, pasoId: siguiente.paso.id, ruta: siguiente.ruta?.nombre || "" });
  return plan;
}

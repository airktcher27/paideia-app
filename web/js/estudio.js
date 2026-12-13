// Fase 2 · repaso espaciado (FSRS), glosario de conceptos, fichas de lectura, subrayados y notas de video.
// Lógica pura sobre el documento de datos: se puede probar en Node (pruebas/estudio.test.mjs).
import { fsrs, generatorParameters, createEmptyCard, State } from "./vendor/ts-fsrs.mjs";
import { nuevoId, normalizar, hoyISO, sumarDias } from "./nucleo.js";

// ---------- calificaciones y motor FSRS ----------
export const CALIFICACIONES = [
  { n: 1, nombre: "Otra vez", ayuda: "No me acordaba" },
  { n: 2, nombre: "Difícil", ayuda: "Me costó" },
  { n: 3, nombre: "Bien", ayuda: "Me acordé" },
  { n: 4, nombre: "Fácil", ayuda: "Sin pensarlo" },
];
export const ESTADOS_TARJETA = { nueva: "Nueva", aprendiendo: "Aprendiendo", repaso: "En repaso", reaprendiendo: "Reaprendiendo", suspendida: "Suspendida" };
export const ESTADOS_TARJETA_PLURAL = { nueva: "nuevas", aprendiendo: "aprendiendo", repaso: "en repaso", reaprendiendo: "reaprendiendo", suspendida: "suspendidas" };

// Un motor por combinación de retención y pesos. Los pesos propios salen de optimizar tu historial
// (scripts/optimizar-fsrs.py) y se pegan en Ajustes; sin ellos se usan los de fábrica de FSRS.
const motores = new Map();
const acotar = (r) => Math.min(0.97, Math.max(0.7, Number(r) || 0.9));
export function pesosValidos(w) {
  return Array.isArray(w) && [17, 19, 21].includes(w.length) && w.every((x) => Number.isFinite(Number(x)));
}
// Retención deseada para una tarjeta: la de su área si la fijaste, si no la general.
export function retencionDe(d, t) {
  const porArea = d.ajustes?.retencionAreas || {};
  const propias = (t?.areas || []).map((a) => porArea[a]).filter((x) => Number(x) > 0);
  return acotar(propias.length ? Math.max(...propias.map(Number)) : d.ajustes?.retencion);
}
function motor(d, t = null) {
  const retencion = retencionDe(d, t);
  const w = pesosValidos(d.ajustes?.fsrsPesos) ? d.ajustes.fsrsPesos.map(Number) : null;
  const clave = `${retencion}|${w ? w.join(",") : ""}`;
  if (!motores.has(clave)) {
    const p = { request_retention: retencion, maximum_interval: 3650, enable_fuzz: true, enable_short_term: true };
    if (w) p.w = w;
    motores.set(clave, fsrs(generatorParameters(p)));
  }
  return motores.get(clave);
}

const comoCarta = (t, ahora) => (t.fsrs ? { ...t.fsrs } : createEmptyCard(ahora));
const aJSON = (o) => JSON.parse(JSON.stringify(o));

export function estadoTarjeta(t) {
  if (t.suspendida) return "suspendida";
  if (!t.fsrs) return "nueva";
  return { [State.New]: "nueva", [State.Learning]: "aprendiendo", [State.Review]: "repaso", [State.Relearning]: "reaprendiendo" }[t.fsrs.state] || "repaso";
}

// ---------- tarjetas ----------
export function nuevaTarjeta(d, datos = {}) {
  const t = { id: nuevoId(), tipo: "manual", frente: "", reverso: "", areas: [], creada: Date.now(), fsrs: null, historial: [], suspendida: false, ...datos };
  d.tarjetas.push(t);
  return t;
}
export const buscarTarjeta = (d, id) => d.tarjetas.find((t) => t.id === id) || null;

// Lo que se muestra: las tarjetas de un concepto leen siempre el término y la definición actuales.
export function textoTarjeta(d, t) {
  if (t.conceptoId) {
    const c = buscarConcepto(d, t.conceptoId);
    if (c) return { frente: c.termino, reverso: c.definicion, extra: c.ejemplo || "", pista: "Concepto" };
  }
  if (t.tipo === "oclusion") {
    const m = maestraOclusion(d, t);
    const zonas = m?.zonas || [];
    const preguntadas = t.zona ? zonas.filter((z) => z.id === t.zona) : zonas;
    const nombres = preguntadas.map((z) => z.etiqueta).filter(Boolean);
    return {
      frente: t.frente || m?.frente || "", reverso: nombres.join(" · ") || "(mira la zona descubierta)", extra: m?.extra || "",
      pista: "Imagen con zonas", imagen: m?.imagen || "", audio: "",
      oclusion: { zonas, preguntadas: preguntadas.map((z) => z.id), todas: !t.zona },
    };
  }
  if (t.tipo === "huecos") {
    const h = leerHuecos(t.frente);
    return { frente: h.pregunta, reverso: h.respuesta, extra: [t.reverso, t.extra].filter(Boolean).join("\n"), pista: "Completa los huecos", huecos: h.huecos, imagen: t.imagen || "", audio: t.audio || "" };
  }
  const fuente = t.recursoId ? d.recursos.find((r) => r.id === t.recursoId) : null;
  return {
    frente: t.frente, reverso: t.reverso, extra: t.extra || "",
    pista: t.tipo === "cita" ? `Subrayado${fuente ? ` · ${fuente.titulo}` : ""}` : t.tipo === "pregunta" ? (t.pista || "Pregunta de control") : t.tipo === "caso" ? "Caso clínico" : fuente ? fuente.titulo : "",
    imagen: t.imagen || "", audio: t.audio || "",
  };
}

// ---------- tarjetas de imagen con zonas (oclusión, 0.9) ----------
// La tarjeta «maestra» guarda la imagen y las zonas { id, x, y, w, h, etiqueta } (en fracciones de la imagen, 0 a 1).
// Si se pregunta cada zona por separado, cada zona extra es una tarjeta hermana { tipo: "oclusion", grupo: idMaestra,
// zona } sin imagen propia: así la imagen viaja una sola vez. `zona` vacío = se tapan y preguntan todas juntas.
export const maestraOclusion = (d, t) => (t.grupo ? buscarTarjeta(d, t.grupo) : t);
export const grupoOclusion = (d, maestra) => d.tarjetas.filter((x) => x.id === maestra.id || (x.tipo === "oclusion" && x.grupo === maestra.id));

// Deja el grupo al día con las zonas de la maestra: crea las hermanas que faltan y borra las de zonas que ya no existen.
// Devuelve { nuevas, borradas }.
export function sincronizarOclusion(d, m, { porZona = true } = {}) {
  const zonas = m.zonas || [];
  const hermanas = d.tarjetas.filter((x) => x.tipo === "oclusion" && x.grupo === m.id);
  let nuevas = 0, borradas = 0;
  if (!porZona || !zonas.length) {
    m.zona = "";
    borradas = hermanas.length;
    d.tarjetas = d.tarjetas.filter((x) => !(x.tipo === "oclusion" && x.grupo === m.id));
    return { nuevas, borradas };
  }
  const ids = new Set(zonas.map((z) => z.id));
  if (!m.zona || !ids.has(m.zona)) {
    const usadas = new Set(hermanas.filter((h) => ids.has(h.zona)).map((h) => h.zona));
    m.zona = (zonas.find((z) => !usadas.has(z.id)) || zonas[0]).id;
  }
  const vistas = new Set([m.zona]);
  d.tarjetas = d.tarjetas.filter((x) => {
    if (x.tipo !== "oclusion" || x.grupo !== m.id) return true;
    if (!ids.has(x.zona) || vistas.has(x.zona)) { borradas++; return false; }
    vistas.add(x.zona);
    return true;
  });
  for (const z of zonas) {
    if (vistas.has(z.id)) continue;
    nuevaTarjeta(d, { tipo: "oclusion", grupo: m.id, zona: z.id, frente: "", reverso: "", areas: [...(m.areas || [])] });
    nuevas++;
  }
  for (const h of d.tarjetas) if (h.tipo === "oclusion" && h.grupo === m.id) h.areas = [...(m.areas || [])];
  return { nuevas, borradas };
}

// ---------- tarjetas de huecos ----------
// "La {{amígdala}} procesa el miedo" o con el formato de Anki "{{c1::amígdala::estructura}}".
export function leerHuecos(texto) {
  const huecos = [];
  const re = /\{\{(?:c\d+::)?(.+?)(?:::(.+?))?\}\}/g;
  const pregunta = String(texto || "").replace(re, (_, resp, pista) => { huecos.push(resp.trim()); return pista ? `[… ${pista.trim()}]` : "[…]"; });
  const respuesta = String(texto || "").replace(re, (_, resp) => `«${resp.trim()}»`);
  return { pregunta, respuesta, huecos };
}
export const tieneHuecos = (texto) => leerHuecos(texto).huecos.length > 0;

const util = (d, t) => {
  const x = textoTarjeta(d, t);
  if (t.tipo === "huecos") return !!x.huecos?.length;
  if (t.tipo === "oclusion") return !!(x.imagen && x.oclusion?.preguntadas.length);
  return !!((String(x.frente || "").trim() || x.imagen || x.audio) && String(x.reverso || "").trim());
};
export const vencida = (t, ahora = new Date()) => !t.suspendida && !!t.fsrs && new Date(t.fsrs.due) <= ahora;
export const nuevasIntroducidas = (d, hoy = hoyISO()) => d.tarjetas.filter((t) => t.historial?.[0]?.f === hoy).length;

// Lo que toca repasar ahora: las vencidas (las más atrasadas primero) y unas cuantas nuevas por día.
export function colaRepaso(d, ahora = new Date()) {
  const vencidas = d.tarjetas.filter((t) => vencida(t, ahora) && util(d, t)).sort((a, b) => new Date(a.fsrs.due) - new Date(b.fsrs.due));
  const cupo = Math.max(0, (d.ajustes.nuevasPorDia ?? 15) - nuevasIntroducidas(d, hoyISO(ahora)));
  const sinVer = d.tarjetas.filter((t) => !t.suspendida && !t.fsrs && util(d, t)).sort((a, b) => a.creada - b.creada);
  const nuevas = sinVer.slice(0, cupo);
  const mezclar = d.ajustes.mezclar !== false;
  return {
    vencidas: mezclar ? intercalar(vencidas, (t) => areaPrincipal(d, t)) : vencidas,
    nuevas: mezclar ? intercalar(nuevas, (t) => areaPrincipal(d, t)) : nuevas,
    total: vencidas.length + nuevas.length, nuevasEnEspera: sinVer.length - nuevas.length,
  };
}

function areaPrincipal(d, t) {
  if (t.areas?.[0]) return t.areas[0];
  const c = t.conceptoId ? buscarConcepto(d, t.conceptoId) : null;
  return c?.areas?.[0] || "";
}
// Repaso mezclado: alterna las áreas (una de cada una, por turnos) sin cambiar el orden dentro de cada área.
// Estudiar temas intercalados cuesta un poco más, pero se recuerda mejor que en bloques.
export function intercalar(lista, claveDe) {
  const grupos = new Map();
  for (const x of lista) { const k = claveDe(x); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(x); }
  if (grupos.size < 2) return lista;
  const filas = [...grupos.values()];
  const out = [];
  for (let i = 0; out.length < lista.length; i++) for (const g of filas) if (g[i]) out.push(g[i]);
  return out;
}

// Cada repaso queda en el historial de la tarjeta con la hora exacta y los segundos que tardaste:
// es lo que necesita el optimizador de FSRS para calcular pesos a la medida de tu memoria.
export const MAX_HISTORIAL = 400;
export function responder(d, t, n, ahora = new Date(), segundos = null) {
  const antes = estadoTarjeta(t);
  const { card } = motor(d, t).next(comoCarta(t, ahora), ahora, n);
  t.fsrs = aJSON(card);
  const h = { f: hoyISO(ahora), n, e: antes, t: ahora.getTime() };
  if (Number.isFinite(segundos) && segundos > 0) h.s = Math.min(600, Math.round(segundos));
  t.historial = [...(t.historial || []), h].slice(-MAX_HISTORIAL);
  return t;
}

// Historial para el optimizador: una fila por repaso, en el formato de fsrs-optimizer
// (card_id, review_time en milisegundos, review_rating, review_state, review_duration en milisegundos).
export function repasosCSV(d) {
  const ESTADO = { nueva: 0, aprendiendo: 1, repaso: 2, reaprendiendo: 3 };
  const filas = ["card_id,review_time,review_rating,review_state,review_duration"];
  for (const t of d.tarjetas) {
    for (const h of t.historial || []) {
      const ms = h.t || Date.parse(`${h.f}T12:00:00`);
      if (!Number.isFinite(ms)) continue;
      filas.push([t.id, ms, h.n, ESTADO[h.e] ?? 2, (h.s || 0) * 1000].join(","));
    }
  }
  return filas.join("\n") + "\n";
}
export const totalRepasos = (d) => d.tarjetas.reduce((n, t) => n + (t.historial?.length || 0), 0);

// Cuándo volvería a salir con cada respuesta (para los botones).
export function intervalos(d, t, ahora = new Date()) {
  const s = motor(d, t).repeat(comoCarta(t, ahora), ahora);
  return Object.fromEntries(CALIFICACIONES.map(({ n }) => [n, textoIntervalo(new Date(s[n].card.due) - ahora)]));
}

export function textoIntervalo(ms) {
  if (ms < 60000) return "<1 min";
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h`;
  const dias = Math.round(min / 1440);
  if (dias < 31) return `${dias} d`;
  const meses = dias / 30.4;
  if (meses < 12) return `${Math.round(meses)} ${Math.round(meses) === 1 ? "mes" : "meses"}`;
  const anios = dias / 365;
  return `${anios.toFixed(1).replace(".", ",").replace(",0", "")} ${anios < 1.95 ? "año" : "años"}`;
}

export function reiniciarTarjeta(t) { t.fsrs = null; t.historial = []; }

export function resumenRepaso(d, hoy = hoyISO(), ahora = new Date()) {
  const porEstado = { nueva: 0, aprendiendo: 0, repaso: 0, reaprendiendo: 0, suspendida: 0 };
  for (const t of d.tarjetas) porEstado[estadoTarjeta(t)]++;
  const desde = sumarDias(hoy, -29);
  const porDia = new Map();
  let repasos = 0, recordadas = 0;
  for (const t of d.tarjetas) {
    for (const h of t.historial || []) {
      if (h.f < desde || h.f > hoy) continue;
      porDia.set(h.f, (porDia.get(h.f) || 0) + 1);
      if (h.e === "repaso") { repasos++; if (h.n > 1) recordadas++; }
    }
  }
  const proximos = Array.from({ length: 14 }, (_, i) => ({ iso: sumarDias(hoy, i), n: 0 }));
  const fin = new Date(ahora); fin.setHours(23, 59, 59, 999);
  for (const t of d.tarjetas) {
    if (t.suspendida || !t.fsrs) continue;
    const due = new Date(t.fsrs.due);
    const i = due <= fin ? 0 : Math.ceil((due - fin) / 86400000);
    if (i < 14) proximos[i].n++;
  }
  return {
    total: d.tarjetas.length, porEstado,
    porDia: Array.from({ length: 30 }, (_, i) => { const iso = sumarDias(desde, i); return { iso, n: porDia.get(iso) || 0 }; }),
    retencion: repasos >= 10 ? Math.round((recordadas / repasos) * 100) : null, repasos30: repasos,
    proximos,
  };
}

// ---------- glosario ----------
export const buscarConcepto = (d, id) => d.conceptos.find((c) => c.id === id) || null;
export const conceptoPorTermino = (d, termino) => d.conceptos.find((c) => normalizar(c.termino) === normalizar(termino)) || null;

export function guardarConcepto(d, datos) {
  const ahora = Date.now();
  let c = datos.id ? buscarConcepto(d, datos.id) : conceptoPorTermino(d, datos.termino);
  if (!c) {
    c = { id: nuevoId(), termino: "", definicion: "", ejemplo: "", areas: [], fuentes: [], relacionados: [], repasar: true, creado: ahora };
    d.conceptos.push(c);
  }
  Object.assign(c, datos, { id: c.id, editado: ahora });
  c.termino = String(c.termino || "").trim();
  c.areas = [...new Set(c.areas || [])];
  c.fuentes = [...new Set(c.fuentes || [])];
  c.relacionados = [...new Set((c.relacionados || []).filter((x) => x !== c.id))];
  // Las relaciones van en los dos sentidos.
  for (const otro of d.conceptos) {
    if (otro.id === c.id) continue;
    const tiene = (otro.relacionados || []).includes(c.id);
    if (c.relacionados.includes(otro.id) && !tiene) otro.relacionados = [...(otro.relacionados || []), c.id];
    if (!c.relacionados.includes(otro.id) && tiene) otro.relacionados = otro.relacionados.filter((x) => x !== c.id);
  }
  sincronizarTarjetaConcepto(d, c);
  return c;
}

export function sincronizarTarjetaConcepto(d, c) {
  let t = d.tarjetas.find((x) => x.conceptoId === c.id);
  if (c.repasar && String(c.definicion || "").trim()) {
    if (!t) t = nuevaTarjeta(d, { tipo: "concepto", conceptoId: c.id });
    Object.assign(t, { suspendida: false, frente: c.termino, reverso: c.definicion, areas: [...c.areas] });
  } else if (t) t.suspendida = true;
  return t || null;
}

export function borrarConcepto(d, id) {
  d.conceptos = d.conceptos.filter((c) => c.id !== id);
  d.tarjetas = d.tarjetas.filter((t) => t.conceptoId !== id);
  for (const c of d.conceptos) if (c.relacionados?.includes(id)) c.relacionados = c.relacionados.filter((x) => x !== id);
}

// Los términos de un paso de repaso, con su concepto si ya está en el glosario.
export const terminosDePaso = (d, paso) => (paso.terminos || []).map((termino) => ({ termino, concepto: conceptoPorTermino(d, termino) }));

// ---------- fichas de lectura ----------
export function fichaDe(d, recursoId, crear = false) {
  let f = d.fichas.find((x) => x.id === recursoId);
  if (!f && crear) {
    f = { id: recursoId, resumen: "", ideas: "", preguntas: "", citas: [], marcas: [], editada: Date.now() };
    d.fichas.push(f);
  }
  return f || null;
}

export const fichaVacia = (f) => !f || (!f.resumen?.trim() && !f.ideas?.trim() && !f.preguntas?.trim() && !f.citas?.length && !f.marcas?.length);

export function agregarCitas(d, recursoId, citas) {
  const f = fichaDe(d, recursoId, true);
  const ya = new Set(f.citas.map((c) => normalizar(c.texto)));
  let nuevas = 0;
  for (const c of citas) {
    const k = normalizar(c.texto);
    if (!k || ya.has(k)) continue;
    ya.add(k);
    f.citas.push({ id: nuevoId(), texto: c.texto.trim(), nota: c.nota || "", pagina: c.pagina ?? null, capitulo: c.capitulo || "", color: normalizarColor(c.color), fecha: c.fecha || hoyISO(), destino: null });
    nuevas++;
  }
  f.editada = Date.now();
  return nuevas;
}

// Tu código de colores en KOReader.
export const COLORES_SUBRAYADO = {
  morado: { nombre: "Idea central", css: "#8b6fd6", sugiere: "tarjeta" },
  amarillo: { nombre: "Definición", css: "#e3b23c", sugiere: "concepto" },
  rojo: { nombre: "Clave", css: "#d0503c", sugiere: "tarjeta" },
  cian: { nombre: "Ejemplo", css: "#2fa3b8", sugiere: null },
  gris: { nombre: "Extra", css: "#8a8a8a", sugiere: null },
  otro: { nombre: "Sin color", css: "var(--texto-3)", sugiere: null },
};
const NOMBRES_COLOR = { purple: "morado", violet: "morado", morado: "morado", yellow: "amarillo", amarillo: "amarillo", red: "rojo", rojo: "rojo", cyan: "cian", cian: "cian", blue: "cian", gray: "gris", grey: "gris", gris: "gris" };
export const normalizarColor = (c) => NOMBRES_COLOR[normalizar(c)] || (c ? "otro" : "otro");

export function agregarMarca(d, recursoId, segundos, texto) {
  const f = fichaDe(d, recursoId, true);
  f.marcas.push({ id: nuevoId(), t: Math.max(0, Math.round(segundos)), texto: texto.trim() });
  f.marcas.sort((a, b) => a.t - b.t);
  f.editada = Date.now();
}

export function textoMinuto(s) {
  s = Math.max(0, Math.round(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
}
export function leerMinuto(t) {
  const p = String(t || "").trim().split(":").map(Number);
  if (!p.length || p.some((n) => !Number.isFinite(n))) return null;
  return p.reduce((acc, n) => acc * 60 + n, 0);
}

export function idYoutube(url) {
  const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

// ---------- leer subrayados exportados ----------
// Acepta: JSON del exportador de KOReader (un libro o varios: { documents: [...] }), el Markdown del mismo
// exportador, o texto plano (un subrayado por párrafo). Devuelve [{ titulo, autor, citas: [...] }].
export function leerSubrayados(texto, nombreArchivo = "") {
  const t = String(texto || "").trim();
  if (!t) return [];
  if (t.startsWith("{") || t.startsWith("[")) {
    try { return desdeJSON(JSON.parse(t), nombreArchivo); } catch { /* no era JSON: sigue */ }
  }
  if (/^#\s/m.test(t) && /^###\s/m.test(t)) return desdeMarkdown(t, nombreArchivo);
  const citas = t.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => ({ texto: p }));
  return [{ titulo: tituloDeArchivo(nombreArchivo), autor: "", citas }];
}

const tituloDeArchivo = (n) => String(n || "").replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").trim();
const fechaDe = (v) => {
  if (typeof v === "number") return hoyISO(new Date(v > 1e12 ? v : v * 1000));
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  return null;
};

function desdeJSON(j, nombreArchivo) {
  const libros = [];
  const visitar = (x) => {
    if (Array.isArray(x)) { x.forEach(visitar); return; }
    if (!x || typeof x !== "object") return;
    const lista = Array.isArray(x.entries) ? x.entries : Array.isArray(x.highlights) ? x.highlights : Array.isArray(x.annotations) ? x.annotations : null;
    if (lista) {
      const citas = lista.flatMap((e) => (Array.isArray(e) ? e : [e])).filter((e) => e && (e.text || e.texto)).map((e) => ({
        texto: String(e.text || e.texto).trim(), nota: String(e.note || e.nota || "").trim(), pagina: e.page ?? e.pageno ?? e.pagina ?? null,
        capitulo: e.chapter || e.capitulo || "", color: e.color || e.colour || "", fecha: fechaDe(e.time ?? e.datetime ?? e.fecha),
      }));
      libros.push({ titulo: x.title || x.titulo || tituloDeArchivo(x.file || nombreArchivo), autor: x.author || x.autor || x.authors || "", citas });
      return;
    }
    for (const k of ["documents", "books", "libros", "lecturas"]) if (x[k]) visitar(x[k]);
  };
  visitar(j);
  return libros.filter((l) => l.citas.length);
}

function desdeMarkdown(t, nombreArchivo) {
  const libros = [];
  let libro = null, capitulo = "", cita = null, parrafos = [];
  const cerrarCita = () => {
    if (cita) {
      const [texto, ...resto] = parrafos.map((p) => p.trim()).filter(Boolean);
      if (texto) libro.citas.push({ ...cita, texto: limpiarMd(texto), nota: resto.map(limpiarMd).join("\n") });
    }
    cita = null; parrafos = [];
  };
  let actual = "";
  const empujar = () => { if (actual.trim()) parrafos.push(actual); actual = ""; };
  for (const linea of t.split(/\r?\n/)) {
    if (/^#\s/.test(linea)) { empujar(); cerrarCita(); libro = { titulo: linea.replace(/^#\s+/, "").trim(), autor: "", citas: [] }; libros.push(libro); capitulo = ""; continue; }
    if (!libro) { libro = { titulo: tituloDeArchivo(nombreArchivo), autor: "", citas: [] }; libros.push(libro); }
    if (/^#####\s/.test(linea)) { libro.autor = linea.replace(/^#+\s+/, "").trim(); continue; }
    if (/^##\s/.test(linea)) { empujar(); cerrarCita(); capitulo = linea.replace(/^#+\s+/, "").trim(); continue; }
    if (/^###\s/.test(linea)) {
      empujar(); cerrarCita();
      const pag = linea.match(/(?:page|p[áa]gina|p\.)\s*(\d+)/i);
      cita = { capitulo, pagina: pag ? Number(pag[1]) : null, fecha: fechaDe((linea.match(/\d{4}-\d{2}-\d{2}/) || [])[0]) };
      continue;
    }
    if (!linea.trim()) { empujar(); continue; }
    if (cita) actual += (actual ? " " : "") + linea.trim();
  }
  empujar(); cerrarCita();
  return libros.filter((l) => l.citas.length);
}
const limpiarMd = (s) => s.replace(/^[>*_\s]+|[*_\s]+$/g, "").replace(/==|\*\*/g, "").trim();

// ¿A qué recurso del catálogo corresponde un libro de los subrayados?
export function emparejarRecurso(d, libro) {
  const t = normalizar(libro.titulo).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return null;
  const candidatos = d.recursos.map((r) => ({ r, n: normalizar(r.titulo).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim() })).filter((x) => x.n);
  return candidatos.find((x) => x.n === t)?.r
    || candidatos.find((x) => (x.n.length >= 8 && t.includes(x.n)) || (t.length >= 8 && x.n.includes(t)))?.r
    || null;
}

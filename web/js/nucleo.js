// Núcleo compartido: estado, utilidades, fechas y catálogos fijos (áreas, tipos, estados).

export const VERSION = "0.12.0";
export const ESQUEMA = 1;

export const estado = { datos: null };

// app.js conecta estas funciones al arrancar.
export const ganchos = { guardar: () => {}, pintar: () => {}, toast: () => {} };
export const guardar = () => ganchos.guardar();
export const pintar = () => ganchos.pintar();
export const toast = (texto, opciones) => ganchos.toast(texto, opciones);

// ---------- utilidades ----------
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
export const nuevoId = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const clonar = (o) => JSON.parse(JSON.stringify(o));

export function escapar(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// Sin tildes y en minúsculas, para buscar ("Psicología" = "psicologia").
export const normalizar = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function preferencia(clave, porDefecto) {
  try {
    const v = localStorage.getItem(`paideia:${clave}`);
    return v === null ? porDefecto : JSON.parse(v);
  } catch {
    return porDefecto;
  }
}
export function guardarPreferencia(clave, valor) {
  try { localStorage.setItem(`paideia:${clave}`, JSON.stringify(valor)); } catch {}
}

// ---------- fechas (hora local) ----------
export function hoyISO(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function deISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function sumarDias(iso, n) {
  const d = deISO(iso);
  d.setDate(d.getDate() + n);
  return hoyISO(d);
}
export const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export function fechaLarga(iso = hoyISO()) {
  const d = deISO(iso);
  return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES_LARGOS[d.getMonth()]}`;
}
export function fechaCorta(iso) {
  const d = deISO(iso);
  const hoy = new Date();
  return d.getFullYear() === hoy.getFullYear() ? `${d.getDate()} ${MESES[d.getMonth()]}` : `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
}
// 75 → "1 h 15 min"
export function duracion(min) {
  if (!min) return "";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

// ---------- catálogos fijos ----------
// Áreas de partida con ids fijos: dos dispositivos nuevos no las duplican.
export const AREAS_INICIALES = () => [
  { id: "filosofia", nombre: "Filosofía", color: "#8b6fd6", icono: "Φ", orden: 1 },
  { id: "psicologia", nombre: "Psicología", color: "#d0699a", icono: "Ψ", orden: 2 },
  { id: "artes", nombre: "Artes", color: "#e0894a", icono: "✎", orden: 3 },
  { id: "historia", nombre: "Historia", color: "#b08a3e", icono: "⌛", orden: 4 },
  { id: "politica", nombre: "Política", color: "#c8553d", icono: "⚖", orden: 5 },
  { id: "programacion", nombre: "Programación", color: "#3b8fd1", icono: "</>", orden: 6 },
  { id: "cbs", nombre: "CBS", color: "#2f9e8f", icono: "∿", orden: 7 },
  { id: "idiomas", nombre: "Idiomas", color: "#5aa65a", icono: "Aa", orden: 8 },
  { id: "literatura", nombre: "Literatura", color: "#9a6b4f", icono: "¶", orden: 9 },
];
export const COLORES = ["#8b6fd6", "#d0699a", "#e0894a", "#b08a3e", "#c8553d", "#3b8fd1", "#2f9e8f", "#5aa65a", "#9a6b4f", "#6b7a8f"];

export const TIPOS_INFO = {
  libro: { nombre: "Libro", icono: "📕" },
  "capítulo": { nombre: "Capítulo", icono: "📑" },
  "artículo": { nombre: "Artículo", icono: "📰" },
  paper: { nombre: "Paper", icono: "📄" },
  enciclopedia: { nombre: "Enciclopedia", icono: "🏛" },
  video: { nombre: "Video", icono: "▶" },
  curso: { nombre: "Curso", icono: "🎓" },
  podcast: { nombre: "Podcast", icono: "🎧" },
  web: { nombre: "Web", icono: "🔗" },
  obra: { nombre: "Obra de arte", icono: "🖼" },
  notebook: { nombre: "Notebook", icono: "⌨" },
  actividad: { nombre: "Actividad", icono: "✍" },
  ejercicio: { nombre: "Ejercicio", icono: "✎" },
  dibujo: { nombre: "Dibujo", icono: "✏" },
  proyecto: { nombre: "Proyecto", icono: "🛠" },
  control: { nombre: "Punto de control", icono: "?" },
  repaso: { nombre: "Repaso", icono: "↻" },
  caso: { nombre: "Caso clínico", icono: "⚕" },
  comentario: { nombre: "Comentario de texto", icono: "❡" },
};
export const tipoInfo = (t) => TIPOS_INFO[t] || TIPOS_INFO.actividad;

export const ESTADOS_RUTA = {
  "por-empezar": "Por empezar",
  activa: "Activa",
  pausa: "En pausa",
  terminada: "Terminada",
  archivada: "Archivada",
};
export const ESTADOS_RECURSO = {
  "por-ver": "Por ver",
  "en-curso": "En curso",
  hecho: "Hecho",
  abandonado: "Abandonado",
};
export const MOTIVOS_ABANDONO = ["Muy básico", "Muy avanzado", "No era lo que buscaba", "Mala calidad", "Lo retomo después"];
export const NIVELES = ["inicial", "intermedio", "avanzado", "muy avanzado"];
export const COMPRENSION = { 1: "Casi nada", 2: "A medias", 3: "Bien", 4: "Muy bien" };

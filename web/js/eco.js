// Eco en Paideia: buscar por idea en tus lecturas, subrayados, clases y notas.
//
// 1. Si Eco está abierto en este computador (127.0.0.1:47820), Paideia le pregunta a él.
// 2. Si no (por ejemplo en el celular), usa la copia cifrada del índice que Eco sube a tu repo privado
//    (carpeta movil/: un manifiesto y 64 partes) y convierte la pregunta en vector aquí mismo con
//    Transformers.js (el mismo modelo que usa Eco, en su versión pequeña).
//
// Las funciones puras (decodificar, puntuar, mezclar) se prueban en pruebas/eco.test.mjs.
import { deriveKey, decryptJson } from "./comun/crypto.js";

export const ECO_LOCAL = "http://127.0.0.1:47820";
export const MODELO_WEB = "Xenova/multilingual-e5-small";
export const TRANSFORMERS = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";
export const DIM = 384;
export const PARTES = 64;
const RRF = 60;
export const NOMBRES_FUENTE = { pdf: "Lectura", subrayado: "Subrayado", clase: "Clase", nota: "Nota", paideia: "Paideia" };

// ---------- funciones puras ----------

export function desdeBase64(b64) {
  const bin = atob(b64);
  const out = new Int8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = (bin.charCodeAt(i) << 24) >> 24;
  return out;
}

export const sinTildes = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const VACIAS = new Set("que de la el los las un una unos unas por para con sin del al lo su sus como mas pero sobre entre esta este esto eso ese esa son fue ser hay muy tambien the and for with from that this what how".split(" "));
export function palabras(q) {
  return [...new Set(sinTildes(q).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3 && !VACIAS.has(w)))];
}

// Fracción de palabras de la pregunta que aparecen en el texto (con el título contando un poco).
export function puntajePalabras(texto, titulo, terminos) {
  if (!terminos.length) return 0;
  const t = sinTildes(texto), ti = sinTildes(titulo);
  let p = 0;
  for (const w of terminos) {
    if (t.includes(w)) p += 1;
    else if (ti.includes(w)) p += 0.6;
  }
  return p / terminos.length;
}

export function hms(seg) {
  const s = Math.max(0, Math.round(Number(seg) || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const dos = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${dos(m)}:${dos(r)}` : `${m}:${dos(r)}`;
}

// Igual que donde() en Eco: «p. 12», «14:32», «§ Encabezado».
export function donde(fuente, ubic) {
  if (!ubic) return "";
  const partes = [];
  if (ubic.pagina) partes.push(`p. ${ubic.pagina}`);
  if (ubic.t != null && (fuente === "clase" || fuente === "paideia")) partes.push(hms(ubic.t));
  if (ubic.seccion) partes.push(`§ ${ubic.seccion}`);
  if (ubic.cap) partes.push(String(ubic.cap));
  return partes.join(" · ");
}

export function pasaFiltros(doc, filtros = {}) {
  if (filtros.fuente) {
    const fs = Array.isArray(filtros.fuente) ? filtros.fuente : [filtros.fuente];
    if (!fs.includes(doc.f)) return false;
  }
  if (filtros.grupo && !(doc.g === filtros.grupo || (doc.g || "").startsWith(filtros.grupo + " › "))) return false;
  if (filtros.desde && (doc.d || "") < filtros.desde) return false;
  return true;
}

// Vectores int8 de un documento, decodificados una sola vez.
function vectores(doc) {
  if (!doc._q) doc._q = desdeBase64(doc.v || "");
  return doc._q;
}

export function similitud(doc, i, qvec) {
  const q = vectores(doc);
  const base = i * DIM;
  let s = 0;
  for (let j = 0; j < DIM; j++) s += q[base + j] * qvec[j];
  return s * (doc.e?.[i] || 0);
}

// El vector (float) de un trozo, para «Parecidos a esto».
export function vectorDeTrozo(doc, i) {
  const q = vectores(doc), out = new Float32Array(DIM);
  let n = 0;
  for (let j = 0; j < DIM; j++) { out[j] = q[i * DIM + j] * (doc.e?.[i] || 0); n += out[j] * out[j]; }
  n = Math.sqrt(n) || 1;
  for (let j = 0; j < DIM; j++) out[j] /= n;
  return out;
}

export function resultadoDe(doc, i, sim) {
  const [idx, texto, ubic] = doc.z[i];
  return { id: null, clave: doc.k, trozo: i, fuente: doc.f, titulo: doc.t, ruta: doc.r || "", grupo: doc.g || "", fecha: doc.d || "",
    extra: doc.x || {}, idx, texto, ubic: ubic || {}, donde: donde(doc.f, ubic), similitud: sim == null ? null : Math.round(sim * 1000) / 1000 };
}

// Búsqueda híbrida en las partes: por idea (coseno con int8) y por palabra, mezcladas con RRF.
// qvec puede ser null (si el modelo no cargó): entonces solo por palabra.
export function buscarEnDocs(docs, qvec, consulta, { n = 20, filtros = {}, porDoc = 2, excluir = null } = {}) {
  const terminos = palabras(consulta || "");
  const porIdea = [], porPalabra = [];
  for (const doc of docs) {
    if (!pasaFiltros(doc, filtros)) continue;
    for (let i = 0; i < doc.z.length; i++) {
      if (excluir && excluir.clave === doc.k && excluir.trozo === i) continue;
      if (qvec) porIdea.push([similitud(doc, i, qvec), doc, i]);
      if (terminos.length) {
        const p = puntajePalabras(doc.z[i][1], doc.t, terminos);
        if (p > 0) porPalabra.push([p, doc, i]);
      }
    }
  }
  const puntos = new Map();
  const sumar = (lista) => {
    lista.sort((a, b) => b[0] - a[0]);
    lista.slice(0, 200).forEach(([, doc, i], pos) => {
      const k = `${doc.k}#${i}`;
      const x = puntos.get(k) || { doc, i, p: 0 };
      x.p += 1 / (RRF + pos + 1);
      puntos.set(k, x);
    });
  };
  sumar(porIdea); sumar(porPalabra);
  const ordenados = [...puntos.values()].sort((a, b) => b.p - a.p);
  const cuenta = new Map(), salida = [];
  for (const { doc, i } of ordenados) {
    const c = cuenta.get(doc.k) || 0;
    if (c >= porDoc) continue;
    cuenta.set(doc.k, c + 1);
    salida.push(resultadoDe(doc, i, qvec ? similitud(doc, i, qvec) : null));
    if (salida.length >= n) break;
  }
  return salida;
}

// ---------- configuración del índice del celular (solo en este equipo) ----------

// 0.9 · En la app nativa el token y la contraseña del índice van al llavero del sistema (cargarConfigEco al abrir);
// localStorage solo guarda { enLlavero: true }. Si el llavero falla, se queda en localStorage como antes.
const K_CONFIG = "paideia:eco";
let llavero = null;
let configLlavero = null;
const leerLocal = () => { try { return JSON.parse(localStorage.getItem(K_CONFIG) || "null"); } catch { return null; } };
const escribirLocal = (c) => { try { c ? localStorage.setItem(K_CONFIG, JSON.stringify(c)) : localStorage.removeItem(K_CONFIG); } catch {} };
export async function cargarConfigEco(secretos) {
  llavero = secretos || null;
  if (!llavero) return;
  const local = leerLocal();
  try {
    if (local?.enLlavero) configLlavero = JSON.parse((await llavero.leer(K_CONFIG)) || "null");
    else if (local?.token || local?.clave) guardarConfigEco(local);
  } catch { configLlavero = null; }
}
export function configEco() {
  const local = leerLocal();
  return local?.enLlavero ? configLlavero : local;
}
export function guardarConfigEco(c) {
  memoria = null;
  if (!llavero || !c) {
    const antes = leerLocal();
    escribirLocal(c);
    configLlavero = null;
    if (!c && antes?.enLlavero && llavero) llavero.borrar(K_CONFIG).catch(() => {});
    return;
  }
  configLlavero = c;
  escribirLocal({ enLlavero: true });
  Promise.resolve(llavero.guardar(K_CONFIG, JSON.stringify(c))).catch(() => { configLlavero = null; escribirLocal(c); });
}
export const ecoConfigurado = () => { const c = configEco(); return !!(c?.usuario && c?.repo && c?.token && c?.clave); };

// ---------- Eco en este computador ----------

const esMovil = () => /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
let localApagadoHasta = 0;

async function pedirLocal(ruta, opciones = {}, ms = 2500) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(ECO_LOCAL + ruta, { ...opciones, signal: ctl.signal, cache: "no-store" });
    if (!r.ok) throw new Error(`Eco respondió ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

export async function ecoLocalDisponible() {
  if (esMovil() || Date.now() < localApagadoHasta) return false;
  try { await pedirLocal("/estado", {}, 1500); return true; }
  catch { localApagadoHasta = Date.now() + 60000; return false; }
}

const consultaLocal = (filtros) => Object.entries(filtros || {}).filter(([, v]) => v && v.length).map(([k, v]) => `&${k}=${encodeURIComponent(Array.isArray(v) ? v.join(",") : v)}`).join("");

export async function buscarLocal(q, filtros, n = 20) {
  return (await pedirLocal(`/buscar?q=${encodeURIComponent(q)}&n=${n}${consultaLocal(filtros)}`)).resultados || [];
}
export async function parecidosLocal(id, filtros, n = 12) {
  return (await pedirLocal(`/parecidos?id=${encodeURIComponent(id)}&n=${n}${consultaLocal(filtros)}`)).resultados || [];
}
export async function gruposLocal() {
  return (await pedirLocal("/grupos")).grupos || [];
}
export async function abrirEnEcoLocal(id) {
  const j = await pedirLocal("/abrir", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: Number(id) }) }, 8000);
  if (!j.ok) throw new Error(j.mensaje || "No se pudo abrir");
  return j.mensaje || "Abierto";
}

// ---------- índice del celular ----------

let memoria = null; // { manifiesto, docs, clave }
export const indiceEnMemoria = () => !!memoria?.docs;

async function leerRepo(c, ruta) {
  const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(c.usuario)}/${encodeURIComponent(c.repo)}/contents/${ruta}`, {
    headers: { Authorization: `Bearer ${c.token}`, Accept: "application/vnd.github.raw+json" }, cache: "no-store",
  });
  if (r.status === 404) return null;
  if (r.status === 401 || r.status === 403) throw new Error("GitHub no aceptó el token del índice de Eco.");
  if (!r.ok) throw new Error(`GitHub respondió ${r.status}`);
  return JSON.parse(await r.text());
}

// Caché en IndexedDB: una entrada por parte, con su huella.
function bd() {
  return new Promise((ok, mal) => {
    const p = indexedDB.open("paideia-eco", 1);
    p.onupgradeneeded = () => p.result.createObjectStore("partes");
    p.onsuccess = () => ok(p.result);
    p.onerror = () => mal(p.error);
  });
}
async function bdLeer(clave) {
  const db = await bd();
  return new Promise((ok) => { const r = db.transaction("partes").objectStore("partes").get(clave); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); });
}
async function bdGuardar(clave, valor) {
  const db = await bd();
  return new Promise((ok) => { const t = db.transaction("partes", "readwrite"); t.objectStore("partes").put(valor, clave); t.oncomplete = () => ok(); t.onerror = () => ok(); });
}
export async function borrarCacheEco() {
  memoria = null;
  await new Promise((ok) => { const r = indexedDB.deleteDatabase("paideia-eco"); r.onsuccess = r.onerror = r.onblocked = () => ok(); });
}

// Trae el manifiesto y las partes que cambiaron desde la última vez.
export async function prepararIndice({ progreso = () => {} } = {}) {
  const c = configEco();
  if (!ecoConfigurado()) throw new Error("Falta configurar el índice de Eco en Ajustes.");
  const cifrado = await leerRepo(c, "movil/manifiesto.enc.json").catch((e) => { if (memoria) return null; throw e; });
  if (!cifrado) {
    if (memoria) return memoria; // sin conexión: lo que ya hay
    throw new Error("Todavía no hay índice para el celular. En Eco, activa «Índice para el celular» y actualiza.");
  }
  const clave = memoria?.sal === cifrado.salt && memoria?.claveTexto === c.clave ? memoria.clave : await deriveKey(c.clave, cifrado.salt, cifrado.iter);
  const manifiesto = await decryptJson(clave, cifrado);
  if (memoria && memoria.manifiesto.actualizado === manifiesto.actualizado) return memoria;
  const ids = Object.keys(manifiesto.partes || {}).sort();
  const docs = [];
  let hechas = 0;
  const trabajar = async (id) => {
    let guardada = await bdLeer(id);
    if (!guardada || guardada.huella !== manifiesto.partes[id]) {
      const archivo = await leerRepo(c, `movil/${id}.enc.json`);
      const parte = archivo ? await decryptJson(clave, archivo) : { docs: [] };
      guardada = { huella: manifiesto.partes[id], docs: parte.docs || [] };
      await bdGuardar(id, guardada);
    }
    docs.push(...guardada.docs);
    progreso(`Preparando el índice… ${++hechas} de ${ids.length}`);
  };
  const cola = [...ids];
  await Promise.all(Array.from({ length: 6 }, async () => { while (cola.length) await trabajar(cola.shift()); }));
  memoria = { manifiesto, docs, clave, sal: cifrado.salt, claveTexto: c.clave };
  return memoria;
}

let extractor = null;
export async function vectorDePregunta(q, { progreso = () => {} } = {}) {
  if (!extractor) {
    progreso("Cargando el modelo (la primera vez baja unos 120 MB)…");
    const { pipeline } = await import(/* sin empaquetador */ TRANSFORMERS);
    extractor = await pipeline("feature-extraction", MODELO_WEB, { dtype: "q8" });
  }
  const salida = await extractor(`query: ${q}`, { pooling: "mean", normalize: true });
  return Float32Array.from(salida.data);
}

// ---------- la búsqueda que usan las vistas ----------

// → { origen: "pc" | "celular" | null, resultados, aviso }
export async function buscarPorIdea(q, { filtros = {}, n = 20, progreso } = {}) {
  if (await ecoLocalDisponible()) {
    try { return { origen: "pc", resultados: await buscarLocal(q, filtros, n) }; }
    catch { /* sigue con el índice del celular */ }
  }
  if (!ecoConfigurado()) return { origen: null, resultados: [] };
  const { docs } = await prepararIndice({ progreso });
  let qvec = null, aviso = "";
  try { qvec = await vectorDePregunta(q, { progreso }); }
  catch { aviso = "No pude cargar el modelo: busqué solo por palabras."; }
  return { origen: "celular", resultados: buscarEnDocs(docs, qvec, q, { n, filtros }), aviso };
}

export async function parecidosA(r, { filtros = {}, n = 12 } = {}) {
  if (r.id != null) return parecidosLocal(r.id, filtros, n);
  const { docs } = await prepararIndice();
  const doc = docs.find((d) => d.k === r.clave);
  if (!doc) return [];
  return buscarEnDocs(docs, vectorDeTrozo(doc, r.trozo), "", { n, filtros, excluir: { clave: r.clave, trozo: r.trozo } });
}

export async function gruposEco(origen) {
  if (origen === "pc") return gruposLocal().catch(() => []);
  return memoria?.manifiesto?.grupos || [];
}

// Puente con KOReader: tiempo de lectura (statistics.sqlite3) y subrayados (metadata.*.lua de cada libro).
// Lógica pura sobre el documento de datos, sin DOM: se prueba en Node (pruebas/koreader.test.mjs).
// La lectura de archivos vive en plataforma.js (escritorio) y la vista en vistas/koreader.js.
import { normalizar, hoyISO } from "./nucleo.js";
import { agregarCitas } from "./estudio.js";
import { todosLosPasos } from "./modelo.js";
import { nfc } from "./archivos.js";

// ---------- leer las tablas de Lua que guarda KOReader ----------
// KOReader guarda los metadatos de cada libro como `return { ["clave"] = valor, ... }` (su módulo dump.lua).
// Este lector entiende constructores de tablas, cadenas (con sus escapes y cadenas largas), números,
// booleanos, nil y comentarios. Las tablas que solo tienen claves 1..n se devuelven como listas.
export function leerLua(texto) {
  const s = String(texto || "");
  let i = 0;
  const fallo = (m) => { throw new Error(`Lua: ${m} (posición ${i})`); };
  const espacio = () => {
    for (;;) {
      while (i < s.length && /\s/.test(s[i])) i++;
      if (s.startsWith("--", i)) {
        i += 2;
        const larga = /^\[(=*)\[/.exec(s.slice(i, i + 20));
        if (larga) { const fin = s.indexOf(`]${larga[1]}]`, i); i = fin < 0 ? s.length : fin + larga[1].length + 2; }
        else { while (i < s.length && s[i] !== "\n") i++; }
        continue;
      }
      return;
    }
  };
  const cadenaLarga = () => {
    const m = /^\[(=*)\[/.exec(s.slice(i, i + 40));
    if (!m) return null;
    i += m[0].length;
    if (s[i] === "\r") i++;
    if (s[i] === "\n") i++;
    const cierre = `]${m[1]}]`;
    const fin = s.indexOf(cierre, i);
    if (fin < 0) fallo("cadena larga sin cerrar");
    const v = s.slice(i, fin);
    i = fin + cierre.length;
    return v;
  };
  const cadena = () => {
    const q = s[i++];
    const bytes = [];
    const texto = (t) => { for (const b of new TextEncoder().encode(t)) bytes.push(b); };
    while (i < s.length && s[i] !== q) {
      const c = s[i];
      if (c !== "\\") {
        // Copia de corrido hasta el próximo escape o el cierre.
        let j = i;
        while (j < s.length && s[j] !== "\\" && s[j] !== q) j++;
        texto(s.slice(i, j)); i = j; continue;
      }
      const e = s[i + 1]; i += 2;
      const simples = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, "\\": 92, '"': 34, "'": 39, "\n": 10 };
      if (e in simples) { bytes.push(simples[e]); if (e === "\n" && s[i] === "\r") i++; }
      else if (e === "\r") { bytes.push(10); if (s[i] === "\n") i++; }
      else if (e === "x") { bytes.push(parseInt(s.slice(i, i + 2), 16)); i += 2; }
      else if (e === "z") { while (i < s.length && /\s/.test(s[i])) i++; }
      else if (e === "u") { const m = /^\{([0-9a-fA-F]+)\}/.exec(s.slice(i)); if (!m) fallo("escape \\u"); texto(String.fromCodePoint(parseInt(m[1], 16))); i += m[0].length; }
      else if (/[0-9]/.test(e)) { const m = /^[0-9]{0,2}/.exec(s.slice(i)); bytes.push(Number(e + m[0]) & 255); i += m[0].length; }
      else fallo(`escape \\${e}`);
    }
    if (s[i] !== q) fallo("cadena sin cerrar");
    i++;
    // Los escapes \ddd de Lua son bytes: se rearma el texto como UTF-8.
    return new TextDecoder().decode(new Uint8Array(bytes));
  };
  const numero = () => {
    const m = /^-?(0[xX][0-9a-fA-F]+|(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)/.exec(s.slice(i));
    if (!m) fallo("número");
    i += m[0].length;
    return Number(m[0]);
  };
  const nombre = () => {
    const m = /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*/.exec(s.slice(i));
    if (!m) fallo("se esperaba un valor");
    i += m[0].length;
    return m[0];
  };
  const valor = () => {
    espacio();
    const c = s[i];
    if (c === "{") return tabla();
    if (c === '"' || c === "'") return cadena();
    if (c === "[") { const v = cadenaLarga(); if (v !== null) return v; }
    if (c === "-" && s[i + 1] === "m") { i++; const n = nombre(); return n === "math.huge" ? -Infinity : fallo(n); }
    if (c === "-" || c === "." || /[0-9]/.test(c || "")) return numero();
    const n = nombre();
    if (n === "true") return true;
    if (n === "false") return false;
    if (n === "nil") return null;
    if (n === "math.huge") return Infinity;
    return fallo(`nombre inesperado ${n}`);
  };
  const tabla = () => {
    i++; // {
    const pares = [];
    let posicional = 1;
    for (;;) {
      espacio();
      if (s[i] === "}") { i++; break; }
      let clave;
      if (s[i] === "[" && cadenaLarga() === null) {
        i++; clave = valor(); espacio();
        if (s[i] !== "]") fallo("se esperaba ]");
        i++; espacio();
        if (s[i] !== "=") fallo("se esperaba =");
        i++;
        pares.push([clave, valor()]);
      } else {
        const antes = i;
        const id = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i));
        if (id) {
          i += id[0].length; espacio();
          if (s[i] === "=" && s[i + 1] !== "=") { i++; pares.push([id[0], valor()]); }
          else { i = antes; pares.push([posicional++, valor()]); }
        } else pares.push([posicional++, valor()]);
      }
      espacio();
      if (s[i] === "," || s[i] === ";") i++;
      else if (s[i] !== "}") fallo("se esperaba , o }");
    }
    const lista = pares.length > 0 && pares.every(([k], n) => k === n + 1);
    if (lista) return pares.map(([, v]) => v);
    const o = {};
    for (const [k, v] of pares) if (v !== null) o[String(k)] = v;
    return o;
  };
  espacio();
  if (s.startsWith("return", i)) i += 6;
  const v = valor();
  return v;
}

// ---------- subrayados de un libro ----------
const fechaKo = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);
const listaDe = (x) => (Array.isArray(x) ? x : x && typeof x === "object" ? Object.keys(x).sort((a, b) => Number(a) - Number(b)).map((k) => x[k]) : []);

// De la tabla de metadatos de KOReader a { md5, ruta, titulo, autor, estado, citas }.
// KOReader 2024+ guarda `annotations`; las versiones anteriores, `highlight` (por página) y `bookmarks` (las notas).
export function libroDeMetadatos(m) {
  if (!m || typeof m !== "object") return null;
  const props = m.doc_props || {};
  let citas = [];
  const anotaciones = listaDe(m.annotations);
  if (anotaciones.length) {
    // Los subrayados llevan `drawer` (cómo se marcó); los marcadores de página sin subrayado no.
    citas = anotaciones.filter((a) => a && a.drawer && typeof a.text === "string" && a.text.trim())
      .map((a) => ({ texto: a.text.trim(), nota: String(a.note || "").trim(), pagina: Number.isFinite(a.pageno) ? a.pageno : Number.isFinite(a.page) ? a.page : null, capitulo: a.chapter || "", color: a.color || "", fecha: fechaKo(a.datetime) }));
  } else if (m.highlight) {
    const notas = new Map(listaDe(m.bookmarks).filter((b) => b?.datetime && b.text).map((b) => [b.datetime, String(b.text)]));
    for (const [pagina, marcas] of Object.entries(m.highlight)) {
      for (const h of listaDe(marcas)) {
        if (!h?.text?.trim()) continue;
        const nota = notas.get(h.datetime) || "";
        citas.push({ texto: h.text.trim(), nota: nota && nota !== h.text ? nota.trim() : "", pagina: Number(pagina) || null, capitulo: h.chapter || "", color: h.color || "", fecha: fechaKo(h.datetime) });
      }
    }
  }
  return {
    md5: m.partial_md5_checksum || null,
    ruta: m.doc_path ? nfc(String(m.doc_path).replace(/\\/g, "/")) : "",
    titulo: String(props.title || "").trim(),
    autor: String(props.authors || "").replace(/\n/g, ", ").trim(),
    estado: m.summary?.status || "",
    citas,
  };
}

// ---------- a qué recurso del catálogo corresponde un libro ----------
const limpio = (t) => normalizar(t).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const sinExtension = (n) => String(n || "").replace(/\.[a-z0-9]{2,5}$/i, "");

// Índice para emparejar: por archivo vinculado (ruta relativa a la carpeta de lecturas), por nombre de archivo
// sin extensión («Autor - Título») y por título exacto del recurso. Nada de parecidos: una lectura de la
// universidad con un título cercano no debe sumar tiempo a Paideia.
export function indiceRecursos(d) {
  const porArchivo = []; const porNombre = new Map(); const porTitulo = new Map();
  for (const r of d.recursos) {
    for (const a of r.archivos || []) {
      const rel = nfc(a);
      porArchivo.push([rel, r]);
      const n = limpio(sinExtension(rel.split("/").pop()));
      if (n) porNombre.set(n, r);
    }
    const t = limpio(r.titulo);
    if (t.length >= 6) porTitulo.set(t, porTitulo.has(t) ? null : r); // títulos repetidos: ambiguo
  }
  porArchivo.sort((a, b) => b[0].length - a[0].length);
  return { porArchivo, porNombre, porTitulo };
}

export function recursoDeLibro(indice, libro, porMd5 = new Map()) {
  if (libro.md5 && porMd5.has(libro.md5)) return porMd5.get(libro.md5);
  const ruta = nfc(libro.ruta || "");
  if (ruta) {
    const x = indice.porArchivo.find(([rel]) => ruta === rel || ruta.endsWith(`/${rel}`));
    if (x) return x[1];
    const n = limpio(sinExtension(ruta.split("/").pop()));
    if (indice.porNombre.has(n)) return indice.porNombre.get(n);
  }
  // KOReader usa el nombre del archivo como título cuando el PDF no trae uno.
  const t = limpio(sinExtension(libro.titulo));
  if (t && indice.porNombre.has(t)) return indice.porNombre.get(t);
  if (t && indice.porTitulo.get(t)) return indice.porTitulo.get(t);
  return null;
}

// ---------- tiempo de lectura (statistics.sqlite3) ----------
// SQL es el módulo de sql.js ya iniciado; bytes, el contenido del archivo. Devuelve
// [{ md5, titulo, autor, dias: Map(fecha → { segundos, inicio }) }] con la fecha local de este equipo.
export function leerEstadisticas(SQL, bytes) {
  const db = new SQL.Database(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
  try {
    const libros = new Map();
    const res = db.exec("SELECT b.id, b.md5, b.title, b.authors, p.start_time, p.duration FROM page_stat_data p JOIN book b ON b.id = p.id_book WHERE p.duration > 0");
    for (const [id, md5, titulo, autor, inicio, duracion] of res[0]?.values || []) {
      if (!libros.has(id)) libros.set(id, { md5: md5 || null, titulo: String(titulo || ""), autor: String(autor || "").replace(/\n/g, ", "), dias: new Map() });
      const fecha = hoyISO(new Date(inicio * 1000));
      const dia = libros.get(id).dias.get(fecha) || { segundos: 0, inicio: inicio * 1000 };
      dia.segundos += duracion;
      dia.inicio = Math.min(dia.inicio, inicio * 1000);
      libros.get(id).dias.set(fecha, dia);
    }
    return [...libros.values()];
  } finally { db.close(); }
}

// El paso de una ruta que usa ese recurso (de preferencia en una ruta activa y sin terminar), para que el
// calendario no sume dos veces el mismo día (la sesión y la duración estimada del paso).
function pasoDeRecurso(d, recursoId) {
  let mejor = null;
  for (const ruta of d.rutas) {
    for (const { paso } of todosLosPasos(ruta)) {
      if (paso.recursoId !== recursoId) continue;
      const puntos = (ruta.estado === "activa" ? 2 : 0) + (d.progreso[paso.id]?.hecho ? 0 : 1);
      if (!mejor || puntos > mejor.puntos) mejor = { ruta, paso, puntos };
    }
  }
  return mejor;
}

// Convierte el tiempo de KOReader en sesiones del calendario. Cada sesión tiene un id fijo por libro y día
// («ko-<huella>-<fecha>»), así volver a traer los datos no duplica nada y los equipos no chocan al sincronizar.
// Solo cuenta los libros que son recursos de Paideia. Menos de un minuto en el día no se cuenta.
export function aplicarTiempo(d, libros, porMd5 = new Map()) {
  const indice = indiceRecursos(d);
  const res = { minutosNuevos: 0, dias: new Set(), recursos: new Set(), sinRecurso: [] };
  const existentes = new Map(d.sesiones.filter((s) => s.origen === "koreader").map((s) => [s.id, s]));
  for (const libro of libros) {
    const r = recursoDeLibro(indice, libro, porMd5);
    if (!r) { if (libro.titulo) res.sinRecurso.push(libro.titulo); continue; }
    const clave = libro.md5 || limpio(libro.titulo).replace(/ /g, "-").slice(0, 60);
    const p = pasoDeRecurso(d, r.id);
    for (const [fecha, dia] of libro.dias) {
      const minutos = Math.round(dia.segundos / 60);
      if (minutos < 1) continue;
      const id = `ko-${clave}-${fecha}`;
      const ya = existentes.get(id);
      if (ya) {
        // La base de KOReader solo crece; si una copia vieja trae menos, se queda lo que ya había.
        if (minutos > ya.minutos) { res.minutosNuevos += minutos - ya.minutos; ya.minutos = minutos; res.dias.add(fecha); res.recursos.add(r.id); }
        continue;
      }
      const s = { id, fecha, inicio: dia.inicio, minutos, rutaId: p?.ruta.id || null, pasoId: p?.paso.id || null, recursoId: r.id, nota: "Lectura en KOReader", origen: "koreader" };
      d.sesiones.push(s); existentes.set(id, s);
      res.minutosNuevos += minutos; res.dias.add(fecha); res.recursos.add(r.id);
    }
  }
  return { minutosNuevos: res.minutosNuevos, dias: res.dias.size, recursos: res.recursos.size, sinRecurso: [...new Set(res.sinRecurso)] };
}

// Pasa los subrayados de cada libro a la ficha de su recurso (sin repetir los que ya estaban).
// Los amarillos quedan propuestos para el glosario y los morados y rojos para tarjetas, como al importarlos a mano.
export function aplicarSubrayados(d, libros) {
  const indice = indiceRecursos(d);
  let nuevas = 0; const recursos = new Set(); const porMd5 = new Map();
  for (const libro of libros) {
    const r = recursoDeLibro(indice, libro);
    if (!r) continue;
    if (libro.md5) porMd5.set(libro.md5, r);
    if (!libro.citas.length) continue;
    const n = agregarCitas(d, r.id, libro.citas);
    if (n) { nuevas += n; recursos.add(r.id); }
  }
  return { nuevas, recursos: recursos.size, porMd5 };
}

// ---------- qué archivos de una carpeta sirven ----------
// De la lista [{ rel, mtime }] de la carpeta de KOReader (o de un respaldo con varias copias por fecha):
// la base de estadísticas más reciente y, por libro, su archivo de metadatos más reciente.
export function elegirArchivosKoreader(lista) {
  const esEstadistica = (rel) => /(^|\/)statistics\.sqlite3$/i.test(rel);
  const esMetadato = (rel) => /\.sdr\/metadata\.[a-z0-9]+\.lua$/i.test(rel);
  const estadisticas = lista.filter((x) => esEstadistica(x.rel)).sort((a, b) => b.mtime - a.mtime)[0] || null;
  const porLibro = new Map();
  for (const x of lista.filter((y) => esMetadato(y.rel))) {
    // docsettings/ab/<huella>.sdr/… o <carpeta del libro>/<nombre>.sdr/…: la carpeta .sdr identifica al libro.
    const sdr = x.rel.split("/").slice(-2, -1)[0];
    const clave = /^[0-9a-f]{32}\.sdr$/i.test(sdr) ? sdr.toLowerCase() : x.rel.replace(/^.*?(docsettings|Lecturas)\//i, "");
    const ya = porLibro.get(clave);
    if (!ya || x.mtime > ya.mtime) porLibro.set(clave, x);
  }
  return { estadisticas, metadatos: [...porLibro.values()] };
}

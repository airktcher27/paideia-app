// Novedades: lo nuevo de los temas, autores y canales que sigues.
// Lo usan la app (botón «Buscar ahora») y la revisión semanal de GitHub Actions (revisor/novedades.mjs).
// No toca la pantalla: recibe las funciones para pedir datos, así se puede probar en Node.
//
// Fuentes:
//   · tema   → los papers recientes de OpenAlex más relacionados con el tema
//   · autor  → papers recientes de esa persona en OpenAlex (se elige al seguirla, para no confundir homónimos)
//   · youtube → videos nuevos del canal, por su RSS público
import { nuevoId, normalizar, hoyISO, sumarDias } from "./nucleo.js";
import { agregarRecurso, recursoIgual } from "./modelo.js";

export const TIPOS_FUENTE = {
  tema: { nombre: "Tema", icono: "◎", ayuda: "Los papers recientes más relacionados (OpenAlex). Mejor en inglés: «reinforcement learning», «mentalization»." },
  autor: { nombre: "Autor o autora", icono: "✦", ayuda: "Sus papers nuevos (OpenAlex)." },
  youtube: { nombre: "Canal de YouTube", icono: "▶", ayuda: "Sus videos nuevos. Pega el enlace del canal o su @nombre." },
};
export const POR_FUENTE = 5;
export const POR_REVISION = 40;
const OPENALEX = "https://api.openalex.org";
const DIA = 864e5;

// ---------- lo que sigues ----------
export function nuevaFuente({ tipo, valor, nombre = "", area = "", ref = "" }) {
  return { id: nuevoId(), tipo, valor: String(valor || "").trim(), nombre: String(nombre || "").trim(), area, ref, creado: Date.now() };
}
export const fuentes = (d) => d.ajustes.seguir || [];
export const nombreFuente = (f) => f.nombre || f.valor;

export const novedadesNuevas = (d) => d.novedades.filter((n) => n.estado === "nueva").sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "") || b.encontrada - a.encontrada);
export const ultimaRevision = (d) => d.novedades.reduce((m, n) => Math.max(m, n.encontrada || 0), 0) || null;

// Desde qué fecha de publicación buscar: lo encontrado la última vez (con 3 días de margen), y nunca más de 45 días atrás.
export function desdeCuando(d, hoy = hoyISO()) {
  const ult = ultimaRevision(d);
  const base = ult ? sumarDias(hoyISO(new Date(ult)), -3) : sumarDias(hoy, -14);
  const tope = sumarDias(hoy, -45);
  return base < tope ? tope : base > hoy ? hoy : base;
}

// ---------- OpenAlex ----------
const conClave = (url, clave) => (clave ? `${url}&api_key=${encodeURIComponent(clave)}` : url);
const CAMPOS = "id,doi,display_name,publication_date,authorships,primary_location,open_access,abstract_inverted_index,type";

export function urlOpenAlex(fuente, desde, clave = "") {
  const filtros = [`from_publication_date:${desde}`, "type:article|preprint|review"];
  let url;
  if (fuente.tipo === "autor") {
    const id = String(fuente.ref || "").replace(/^https:\/\/openalex\.org\//, "");
    url = `${OPENALEX}/works?filter=authorships.author.id:${id},${filtros.join(",")}&sort=publication_date:desc`;
  } else {
    // Búsqueda normal de OpenAlex (título, resumen y texto), ordenada por relevancia.
    url = `${OPENALEX}/works?search=${encodeURIComponent(fuente.valor)}&filter=${filtros.join(",")}`;
  }
  return conClave(`${url}&per_page=${POR_FUENTE}&select=${CAMPOS}`, clave);
}

// El resumen viene como índice invertido (palabra → posiciones): se rearma y se recorta.
export function resumenDeIndice(indice, max = 320) {
  if (!indice) return "";
  const palabras = [];
  for (const [p, pos] of Object.entries(indice)) for (const i of pos) palabras[i] = p;
  const texto = palabras.filter(Boolean).join(" ").replace(/\s+([.,;:])/g, "$1");
  return texto.length > max ? texto.slice(0, max).replace(/\s+\S*$/, "") + "…" : texto;
}

export function leerOpenAlex(json, fuente) {
  return (json?.results || []).filter((w) => w.display_name).map((w) => {
    const autores = (w.authorships || []).map((a) => a.author?.display_name).filter(Boolean);
    const doi = (w.doi || "").replace(/^https:\/\/doi\.org\//, "");
    return {
      id: `oa-${String(w.id).split("/").pop()}`,
      tipo: "paper",
      titulo: w.display_name.replace(/<[^>]+>/g, ""),
      autor: autores.length > 3 ? `${autores[0]} y otros` : autores.join(", "),
      fecha: w.publication_date || "",
      anio: (w.publication_date || "").slice(0, 4),
      donde: w.primary_location?.source?.display_name || (w.type === "preprint" ? "Preprint" : ""),
      url: w.open_access?.oa_url || (doi ? `https://doi.org/${doi}` : w.primary_location?.landing_page_url || w.id),
      doi,
      acceso: w.open_access?.is_oa ? "abierto" : "",
      resumen: resumenDeIndice(w.abstract_inverted_index),
      fuente: fuente.id,
      area: fuente.area || "",
    };
  });
}

// Personas en OpenAlex con ese nombre, para elegir a la correcta al seguirla.
export async function buscarAutores(nombre, { pedirJSON, clave = "" }) {
  const j = await pedirJSON(conClave(`${OPENALEX}/authors?search=${encodeURIComponent(nombre)}&per_page=6&select=id,display_name,works_count,last_known_institutions,topics`, clave));
  return (j.results || []).map((a) => ({
    ref: String(a.id).split("/").pop(),
    nombre: a.display_name,
    obras: a.works_count || 0,
    institucion: a.last_known_institutions?.[0]?.display_name || "",
    temas: (a.topics || []).slice(0, 2).map((t) => t.display_name).join(" · "),
  }));
}

// ---------- YouTube ----------
export function idCanal(texto) {
  const m = String(texto || "").match(/(?:channel\/|channel_id=|^)(UC[\w-]{22})\b/);
  return m ? m[1] : "";
}
export const urlRSS = (canal) => `https://www.youtube.com/feeds/videos.xml?channel_id=${canal}`;
export function urlCanal(texto) {
  const t = String(texto || "").trim();
  if (/^https?:\/\//i.test(t)) return t;
  if (t.startsWith("@")) return `https://www.youtube.com/${t}`;
  return `https://www.youtube.com/@${t.replace(/^@/, "")}`;
}

// El canal por su página: el id viene en el enlace canónico o en los metadatos.
export function canalDePagina(html) {
  const m = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/)
    || html.match(/"(?:channelId|externalId|browseId)":"(UC[\w-]{22})"/)
    || html.match(/itemprop="(?:channelId|identifier)" content="(UC[\w-]{22})"/);
  const nombre = (html.match(/<meta property="og:title" content="([^"]*)"/) || [])[1] || "";
  return m ? { canal: m[1], nombre: desescapar(nombre) } : null;
}

export async function resolverCanal(texto, { pedirTexto }) {
  const ya = idCanal(texto);
  if (ya) return { canal: ya, nombre: "" };
  return canalDePagina(await pedirTexto(urlCanal(texto)));
}

const desescapar = (t) => String(t || "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'");
const etiqueta = (bloque, nombre) => desescapar((bloque.match(new RegExp(`<${nombre}[^>]*>([\\s\\S]*?)</${nombre}>`)) || [])[1] || "").trim();

export function leerRSS(xml, fuente, desde) {
  const canal = etiqueta(xml.split("<entry>")[0], "title");
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
    const video = etiqueta(e, "yt:videoId");
    const fecha = etiqueta(e, "published").slice(0, 10);
    const desc = etiqueta(e, "media:description");
    const corto = /youtube\.com\/shorts\//.test(e);
    return {
      id: `yt-${video}`, tipo: "video", titulo: etiqueta(e, "title"), autor: etiqueta(e, "name") || canal,
      fecha, anio: fecha.slice(0, 4), donde: canal, url: `https://www.youtube.com/watch?v=${video}`, doi: "",
      resumen: desc.length > 320 ? desc.slice(0, 320).replace(/\s+\S*$/, "") + "…" : desc,
      fuente: fuente.id, area: fuente.area || "", corto,
    };
  }).filter((n) => n.titulo && n.id !== "yt-" && (!desde || n.fecha >= desde) && !n.corto && !/#shorts/i.test(n.titulo))
    .map(({ corto, ...n }) => n).slice(0, POR_FUENTE);
}

// ---------- revisar ----------
// Busca en todas las fuentes. Devuelve { nuevas, errores }. `pedirJSON(url)` y `pedirTexto(url)` los pone quien llama.
export async function buscarNovedades(d, { pedirJSON, pedirTexto, ahora = new Date(), clave = "", soloWeb = false } = {}) {
  const desde = desdeCuando(d, hoyISO(ahora));
  const conocidas = new Set(d.novedades.map((n) => n.id));
  const nuevas = [];
  const errores = [];
  for (const f of fuentes(d)) {
    if (f.pausada) continue;
    try {
      let lista = [];
      if (f.tipo === "youtube") {
        if (soloWeb) { errores.push({ fuente: f.id, nombre: nombreFuente(f), motivo: "web" }); continue; }
        const canal = f.ref || (await resolverCanal(f.valor, { pedirTexto }))?.canal;
        if (!canal) throw new Error("canal no encontrado");
        lista = leerRSS(await pedirTexto(urlRSS(canal)), f, desde);
      } else if (f.tipo === "autor" && !f.ref) {
        const [a] = await buscarAutores(f.valor, { pedirJSON, clave });
        if (!a) throw new Error("autor no encontrado");
        lista = leerOpenAlex(await pedirJSON(urlOpenAlex({ ...f, ref: a.ref }, desde, clave)), f);
      } else {
        lista = leerOpenAlex(await pedirJSON(urlOpenAlex(f, desde, clave)), f);
      }
      for (const n of lista) {
        if (conocidas.has(n.id) || recursoIgual(d, { ...n, isbn: "" })) continue;
        conocidas.add(n.id);
        nuevas.push({ ...n, estado: "nueva", encontrada: ahora.getTime() });
      }
    } catch (e) {
      errores.push({ fuente: f.id, nombre: nombreFuente(f), motivo: String(e?.message || e).slice(0, 80) });
    }
  }
  return { nuevas: nuevas.slice(0, POR_REVISION), errores, desde };
}

export function incorporar(d, nuevas) {
  for (const n of nuevas) if (!d.novedades.some((x) => x.id === n.id)) d.novedades.push(n);
  return nuevas.length;
}

// Lo que ya se decidió queda como una marca pequeña (para no volver a proponerlo); sin el resumen.
const marca = (n, estado, extra = {}) => ({ id: n.id, estado, tipo: n.tipo, titulo: n.titulo, fecha: n.fecha, fuente: n.fuente, encontrada: n.encontrada, decidida: Date.now(), ...extra });

export function aceptarNovedad(d, id, { area } = {}) {
  const i = d.novedades.findIndex((n) => n.id === id);
  if (i < 0) return null;
  const n = d.novedades[i];
  const areas = [area ?? n.area].filter(Boolean);
  const { recurso } = agregarRecurso(d, {
    tipo: n.tipo, titulo: n.titulo, autor: n.autor, anio: n.anio, url: n.url, doi: n.doi, editorial: n.donde,
    idioma: "", areas, enBandeja: true, origen: "novedades", resumen: n.resumen || "",
  });
  recurso.enBandeja = true;
  d.novedades[i] = marca(n, "agregada", { recursoId: recurso.id });
  return recurso;
}

export function descartarNovedad(d, id) {
  const i = d.novedades.findIndex((n) => n.id === id);
  if (i < 0) return false;
  d.novedades[i] = marca(d.novedades[i], "descartada");
  return true;
}

// Para que el documento no crezca: las decididas se olvidan a los 120 días y las nuevas sin tocar, a los 60.
export function podar(d, ahora = Date.now()) {
  const fuera = d.novedades.filter((n) => (n.estado === "nueva" ? ahora - (n.encontrada || 0) > 60 * DIA : ahora - (n.decidida || n.encontrada || 0) > 120 * DIA));
  if (fuera.length) d.novedades = d.novedades.filter((n) => !fuera.includes(n));
  return fuera.map((n) => n.id);
}

export const resumenFuentes = (d) => {
  const por = new Map();
  for (const n of novedadesNuevas(d)) por.set(n.fuente, (por.get(n.fuente) || 0) + 1);
  return por;
};

export const coincide = (n, q) => normalizar(`${n.titulo} ${n.autor} ${n.donde}`).includes(normalizar(q));

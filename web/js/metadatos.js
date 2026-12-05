// Completa los datos de un recurso a partir de lo que pegues: enlace, DOI, ISBN o título.
// Fuentes: Open Library (libros), Crossref (DOI), OpenAlex (papers), oEmbed de YouTube/noembed (videos).
import { pedir, pedirJSON } from "./plataforma.js";

const DOI = /\b(10\.\d{4,9}\/[^\s"<>]+)/i;
const ISBN = /^(?:isbn[:\s]*)?([0-9][0-9\- ]{8,15}[0-9Xx])$/i;
const esURL = (t) => /^https?:\/\//i.test(t);
const limpiarISBN = (t) => t.replace(/[^0-9Xx]/g, "").toUpperCase();

export function queEs(entrada) {
  const t = String(entrada || "").trim();
  if (!t) return { clase: "vacio" };
  const doi = t.match(DOI);
  if (doi && (!esURL(t) || /doi\.org/i.test(t))) return { clase: "doi", valor: doi[1].replace(/[.,;)]+$/, "") };
  const isbn = t.match(ISBN);
  if (isbn && [10, 13].includes(limpiarISBN(isbn[1]).length)) return { clase: "isbn", valor: limpiarISBN(isbn[1]) };
  if (esURL(t)) {
    if (/youtube\.com|youtu\.be/i.test(t)) return { clase: "youtube", valor: t };
    if (doi) return { clase: "doi", valor: doi[1] };
    return { clase: "url", valor: t };
  }
  return { clase: "texto", valor: t };
}

// Devuelve { datos, candidatos }: `datos` cuando la respuesta es única; `candidatos` cuando hay que elegir.
export async function buscarDatos(entrada, { claves = {} } = {}) {
  const q = queEs(entrada);
  switch (q.clase) {
    case "isbn": return { datos: await porISBN(q.valor) };
    case "doi": return { datos: await porDOI(q.valor) };
    case "youtube": return { datos: await porYouTube(q.valor, claves.youtube) };
    case "url": return { datos: await porURL(q.valor) };
    case "texto": return { candidatos: await porTexto(q.valor, claves.openalex) };
    default: return {};
  }
}

async function porISBN(isbn) {
  const j = await pedirJSON(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
  const b = j[`ISBN:${isbn}`];
  if (!b) return { tipo: "libro", isbn, titulo: "" };
  return {
    tipo: "libro", isbn, titulo: [b.title, b.subtitle].filter(Boolean).join(": "),
    autor: (b.authors || []).map((a) => a.name).join(", "), editorial: (b.publishers || []).map((p) => p.name).join(", "),
    anio: (b.publish_date || "").match(/\d{4}/)?.[0] || "", portada: b.cover?.medium || `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`,
    url: b.url || "",
  };
}

async function porDOI(doi) {
  const j = await pedirJSON(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
  const m = j.message || {};
  const autores = (m.author || []).map((a) => [a.given, a.family].filter(Boolean).join(" ")).filter(Boolean);
  const anio = m.issued?.["date-parts"]?.[0]?.[0] || m.published?.["date-parts"]?.[0]?.[0] || "";
  const tipo = /book-chapter/.test(m.type) ? "capítulo" : /book/.test(m.type) ? "libro" : "paper";
  return {
    tipo, doi, titulo: (m.title || [""])[0], autor: autores.length > 3 ? `${autores[0]} y otros` : autores.join(", "),
    anio: String(anio || ""), editorial: (m["container-title"] || [m.publisher || ""])[0] || "", url: `https://doi.org/${doi}`,
    idioma: m.language === "es" ? "español" : m.language === "en" ? "inglés" : m.language || "",
  };
}

const segundosISO = (iso) => {
  const m = String(iso || "").match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
};
const idYouTube = (url) => url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/)?.[1] || null;
const idLista = (url) => url.match(/[?&]list=([\w-]+)/)?.[1] || null;

async function porYouTube(url, clave) {
  let o = null;
  for (const api of [`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`, `https://noembed.com/embed?url=${encodeURIComponent(url)}`]) {
    try { o = await pedirJSON(api); if (o && !o.error) break; } catch {}
  }
  const datos = { tipo: idLista(url) && !idYouTube(url) ? "curso" : "video", url, titulo: o?.title || "", autor: o?.author_name || "", portada: o?.thumbnail_url || "" };
  const id = idYouTube(url);
  if (clave && id) {
    try {
      const j = await pedirJSON(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${id}&key=${encodeURIComponent(clave)}`);
      const s = segundosISO(j.items?.[0]?.contentDetails?.duration);
      if (s) datos.minutos = Math.max(1, Math.round(s / 60));
    } catch {}
  }
  return datos;
}

async function porURL(url) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const datos = { tipo: /\.pdf($|\?)/i.test(url) ? "artículo" : "web", url, titulo: "", autor: "" };
  if (/plato\.stanford\.edu|iep\.utm\.edu/.test(host)) datos.tipo = "enciclopedia";
  if (/arxiv\.org|psyarxiv|osf\.io|scielo|redalyc/.test(host)) datos.tipo = "paper";
  // Título de la página: en la app nativa se puede leer el HTML; en la web, noembed para los sitios que conoce.
  try {
    const r = await pedir(url, { headers: { Accept: "text/html" } });
    if (r.ok && /html/.test(r.headers.get("content-type") || "")) {
      const html = (await r.text()).slice(0, 200000);
      const meta = (p) => html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]+content=["']([^"']+)`, "i"))?.[1];
      datos.titulo = meta("og:title") || html.match(/<title[^>]*>([^<]+)/i)?.[1]?.trim() || "";
      datos.autor = meta("author") || meta("og:site_name") || "";
      datos.portada = meta("og:image") || "";
    }
  } catch {}
  if (!datos.titulo) {
    try { const o = await pedirJSON(`https://noembed.com/embed?url=${encodeURIComponent(url)}`); if (!o.error) Object.assign(datos, { titulo: o.title || "", autor: o.author_name || "", portada: o.thumbnail_url || "" }); } catch {}
  }
  if (!datos.titulo) datos.titulo = host;
  datos.titulo = decodificar(datos.titulo);
  return datos;
}

function decodificar(t) {
  return String(t).replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

async function porTexto(texto, claveOpenAlex) {
  const q = encodeURIComponent(texto);
  const [libros, papers] = await Promise.allSettled([
    pedirJSON(`https://openlibrary.org/search.json?q=${q}&limit=5&fields=title,author_name,first_publish_year,isbn,cover_i,publisher,language`),
    pedirJSON(`https://api.openalex.org/works?search=${q}&per_page=5&select=id,doi,display_name,publication_year,authorships,primary_location,type${claveOpenAlex ? `&api_key=${encodeURIComponent(claveOpenAlex)}` : ""}`),
  ]);
  const out = [];
  if (libros.status === "fulfilled") {
    for (const b of libros.value.docs || []) {
      out.push({ fuente: "Open Library", tipo: "libro", titulo: b.title, autor: (b.author_name || []).slice(0, 3).join(", "), anio: String(b.first_publish_year || ""),
        isbn: (b.isbn || []).find((x) => x.length === 13) || (b.isbn || [])[0] || "", editorial: (b.publisher || [])[0] || "",
        portada: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : "" });
    }
  }
  if (papers.status === "fulfilled") {
    for (const w of papers.value.results || []) {
      const autores = (w.authorships || []).map((a) => a.author?.display_name).filter(Boolean);
      out.push({ fuente: "OpenAlex", tipo: /book-chapter/.test(w.type) ? "capítulo" : /book/.test(w.type) ? "libro" : "paper", titulo: w.display_name,
        autor: autores.length > 3 ? `${autores[0]} y otros` : autores.join(", "), anio: String(w.publication_year || ""),
        doi: (w.doi || "").replace(/^https:\/\/doi\.org\//, ""), editorial: w.primary_location?.source?.display_name || "", url: w.doi || "" });
    }
  }
  return out;
}

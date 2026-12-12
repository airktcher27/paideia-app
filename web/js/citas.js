// Citas APA 7 y BibTeX de los recursos. Lógica pura (se prueba en Node, pruebas/citas.test.mjs).
// Paideia guarda el autor en un solo texto («Donald W. Winnicott», «Winnicott, D. W.», «Freud y Breuer»…) y la
// editorial o revista en otro; con eso arma la referencia lo mejor que puede. En español (por defecto) usa «y»
// y «s. f.», como la edición en español de las normas; en inglés, «&» y «n.d.».

const PARTICULAS = new Set(["de", "del", "la", "las", "los", "da", "das", "do", "dos", "van", "von", "der", "den", "di", "du", "le", "y", "e", "ter", "ten", "zu"]);

const INSTITUCION = /\b(associat|asociaci|organi[sz]a|instit|universi|minist|societ|sociedad|fundaci|foundation|cent(er|re|ro)\b|council|consejo|comit|department|departamento|academ|gobierno|government|federaci|federation|colegio|college|agenc|oficina|office|naciones|nations|group|grupo|servicio|service|press\b|editorial)/i;

// «Donald Woods Winnicott» → { apellido: "Winnicott", nombres: "Donald Woods" }. Con coma, el orden es «Apellido, Nombres».
// Un nombre de una sola palabra o con siglas en mayúscula (OMS, APA) se trata como autor institucional.
export function partirNombre(texto) {
  let t = String(texto || "").replace(/\s+/g, " ").trim();
  if (/\.$/.test(t) && !/(^|[\s.-])\p{Lu}\.$/u.test(t)) t = t.slice(0, -1); // «Freud.» → «Freud», pero «Winnicott, D. W.» queda
  if (!t) return null;
  if (t.includes(",")) {
    const [apellido, ...resto] = t.split(",");
    return { apellido: apellido.trim(), nombres: resto.join(",").trim() };
  }
  const p = t.split(" ");
  if (p.length === 1 || INSTITUCION.test(t) || /^(\p{Lu}{2,}|\p{Lu}\.(\p{Lu}\.)+)$/u.test(t)) return { apellido: t, nombres: "", grupo: true };
  // Apellido = la última palabra y las partículas en minúscula que la anteceden («Ludwig van Beethoven» → «van Beethoven»).
  let i = p.length - 1;
  while (i > 1 && PARTICULAS.has(p[i - 1].toLowerCase()) && p[i - 1] === p[i - 1].toLowerCase()) i--;
  return { apellido: p.slice(i).join(" "), nombres: p.slice(0, i).join(" ") };
}

// Varios autores en un texto: separados por «;», « y », « & », « and », o por comas cuando cada parte tiene nombre y apellido.
export function autoresDe(texto) {
  const t = String(texto || "").replace(/\s+/g, " ").trim();
  if (!t) return [];
  let partes = t.split(/\s*;\s*|\s+(?:y|&|and|e)\s+/i).filter(Boolean);
  // «Freud, Breuer» o «Ana Pérez, Luis Gómez» (sin «Apellido, Inicial»): la coma separa autores.
  if (partes.length === 1 && t.includes(",")) {
    const trozos = t.split(/\s*,\s*/);
    // «Apellido(s), Nombre(s)» si son dos trozos y uno de los dos es una sola palabra o el segundo son iniciales;
    // «Ana Pérez, Luis Gómez» (dos palabras a cada lado) son dos autores.
    const palabras = (x) => x.split(" ").length;
    const pareceInvertido = trozos.length === 2 && (/^(\p{Lu}\.\s?-?)+$/u.test(trozos[1]) || palabras(trozos[0]) === 1 || palabras(trozos[1]) === 1);
    if (!pareceInvertido && trozos.length > 1 && !trozos.slice(1).some((x) => /^(\p{Lu}\.\s?)+$/u.test(x))) partes = trozos;
  } else if (partes.length > 1) {
    // «Pérez, A., Gómez, L. y Ruiz, M.»: la primera parte trae varios «Apellido, I.» seguidos.
    // «Kandel, Schwartz & Jessell»: con varios autores, una coma sin iniciales detrás separa apellidos.
    const conIniciales = /[^,]+,\s*(?:\p{Lu}\.\s?(?:-\p{Lu}\.)?\s?)+/gu;
    partes = partes.flatMap((x) => {
      const m = x.match(conIniciales);
      if (m?.length > 1) return m;
      if (x.includes(",") && !m) return x.split(/\s*,\s*/);
      return [x];
    });
  }
  return partes.map((x) => partirNombre(x.replace(/^,\s*|,\s*$/g, ""))).filter(Boolean);
}

// «Donald Woods» → «D. W.»; «Jean-Paul» → «J.-P.»; «D. W.» se queda igual.
export function iniciales(nombres) {
  return String(nombres || "").split(/\s+/).filter(Boolean).map((n) => n.split("-").map((s) => (s[0] ? `${s[0].toUpperCase()}.` : "")).join("-")).join(" ");
}

const autorAPA = (a) => (a.grupo || !a.nombres ? a.apellido : `${a.apellido}, ${iniciales(a.nombres)}`);
const IDIOMA = { es: { y: "y", sf: "s. f.", ed: "ed.", etal: "et al." }, en: { y: "&", sf: "n.d.", ed: "ed.", etal: "et al." } };

export function listaAutoresAPA(autores, idioma = "es") {
  const L = IDIOMA[idioma] || IDIOMA.es;
  const n = autores.map(autorAPA);
  if (!n.length) return "";
  if (n.length === 1) return n[0];
  // En inglés va coma antes de «&» («Freud, S., & Breuer, J.»); en español no va antes de «y».
  const antes = idioma === "en" ? "," : "";
  if (n.length <= 20) return `${n.slice(0, -1).join(", ")}${antes} ${L.y} ${n.at(-1)}`;
  return `${n.slice(0, 19).join(", ")}, … ${n.at(-1)}`;
}

const anioDe = (r, L) => (String(r.anio || "").match(/\d{4}[a-z]?/)?.[0] || L.sf);
const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
const limpiarDOI = (t) => String(t || "").trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "");
const enlaceDe = (r) => (r.doi ? `https://doi.org/${limpiarDOI(r.doi)}` : r.url || "");

const DESCRIPTOR = {
  es: { video: "Video", podcast: "Episodio de pódcast", curso: "Curso", obra: "Obra de arte", notebook: "Cuaderno de programación", enciclopedia: "Entrada de enciclopedia" },
  en: { video: "Video", podcast: "Audio podcast episode", curso: "Course", obra: "Artwork", notebook: "Computer software", enciclopedia: "Encyclopedia entry" },
};
// Tipos cuyo título va en cursiva (obras que se sostienen solas). Artículos, capítulos y entradas van en redonda,
// y en cursiva lo que los contiene (la revista o el libro), que en Paideia está en «Editorial o revista».
const TITULO_EN_CURSIVA = new Set(["libro", "video", "curso", "podcast", "web", "obra", "notebook"]);
const CONTENEDOR_EN_CURSIVA = new Set(["artículo", "paper", "capítulo", "enciclopedia"]);

// Devuelve la referencia en partes: [{ t: texto, i: cursiva }]. Así se puede copiar como texto o como HTML con cursivas.
export function partesAPA(r, { idioma = "es" } = {}) {
  const L = IDIOMA[idioma] || IDIOMA.es;
  const autores = autoresDe(r.autor);
  const anio = anioDe(r, L);
  const titulo = String(r.titulo || "").trim() || (idioma === "en" ? "Untitled" : "Sin título");
  const descriptor = DESCRIPTOR[idioma]?.[r.tipo] || DESCRIPTOR.es[r.tipo];
  const contenedor = String(r.editorial || "").trim();
  const partes = [];
  const add = (t, i = false) => t && partes.push({ t, i });
  // Sin autor, el título pasa al lugar del autor (norma APA).
  if (autores.length) add(`${punto(listaAutoresAPA(autores, idioma))} (${anio}). `);
  if (TITULO_EN_CURSIVA.has(r.tipo) || !CONTENEDOR_EN_CURSIVA.has(r.tipo)) {
    add(titulo, true);
    add(descriptor ? ` [${descriptor}]. ` : /[.?!]$/.test(titulo) ? " " : ". ");
  } else {
    add(punto(titulo) + " ");
  }
  if (!autores.length) add(`(${anio}). `);
  if (contenedor) {
    if (r.tipo === "capítulo") { add(idioma === "en" ? "In " : "En "); add(contenedor, true); add(". "); }
    else if (CONTENEDOR_EN_CURSIVA.has(r.tipo)) { add(contenedor, true); add(". "); }
    else if (!autores.length || autores.map(autorAPA).join() !== contenedor) add(`${punto(contenedor)} `); // la editorial no se repite si es el mismo autor
  }
  add(enlaceDe(r));
  // Junta texto contiguo con el mismo estilo y quita el espacio final.
  const juntas = [];
  for (const p of partes) { const u = juntas.at(-1); if (u && u.i === p.i) u.t += p.t; else juntas.push({ ...p }); }
  if (juntas.length) juntas[juntas.length - 1].t = juntas.at(-1).t.trimEnd();
  return juntas;
}

export const referenciaAPA = (r, op) => partesAPA(r, op).map((p) => p.t).join("");
export const referenciaMarkdown = (r, op) => partesAPA(r, op).map((p) => (p.i ? `*${p.t}*` : p.t)).join("");
const escaparHTML = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const referenciaHTML = (r, op) => partesAPA(r, op).map((p) => (p.i ? `<i>${escaparHTML(p.t)}</i>` : escaparHTML(p.t))).join("");

// Cita en el texto: (Winnicott, 1971) · Winnicott (1971). Con tres o más autores, «et al.» desde la primera cita.
export function citaEnTexto(r, { idioma = "es", narrativa = false, pagina = "" } = {}) {
  const L = IDIOMA[idioma] || IDIOMA.es;
  const a = autoresDe(r.autor);
  const titulo = String(r.titulo || "").trim();
  const corto = titulo.split(/[:.]/)[0].split(" ").slice(0, 4).join(" ");
  const nombre = !a.length ? (TITULO_EN_CURSIVA.has(r.tipo) ? corto : `«${corto}»`)
    : a.length === 1 ? a[0].apellido
    : a.length === 2 ? `${a[0].apellido} ${narrativa ? L.y : idioma === "en" ? "&" : "y"} ${a[1].apellido}`
    : `${a[0].apellido} ${L.etal}`;
  const anio = anioDe(r, L);
  const p = pagina ? `, p. ${pagina}` : "";
  return narrativa ? `${nombre} (${anio}${p})` : `(${nombre}, ${anio}${p})`;
}

// ---------- BibTeX ----------
const TIPO_BIB = { libro: "book", "capítulo": "incollection", "artículo": "article", paper: "article", enciclopedia: "inreference", video: "online", podcast: "online", web: "online", curso: "online", obra: "misc", notebook: "software" };
const VACIAS = new Set(["el", "la", "los", "las", "un", "una", "de", "del", "y", "the", "a", "an", "of", "and", "on", "in", "en", "por", "para", "sobre", "lo", "le", "les", "die", "der", "das"]);
const ascii = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^A-Za-z0-9]/g, "").toLowerCase();

export function claveBib(r) {
  const a = autoresDe(r.autor)[0];
  const palabra = String(r.titulo || "").split(/[\s:,.;¿?¡!()«»"'-]+/).find((w) => w && !VACIAS.has(w.toLowerCase())) || "obra";
  return `${ascii(a ? (a.grupo ? a.apellido.split(" ")[0] : a.apellido) : "anonimo").slice(0, 24) || "anonimo"}${String(r.anio || "").match(/\d{4}/)?.[0] || ""}${ascii(palabra)}`;
}

// En BibTeX, los caracteres especiales de LaTeX se escapan; el resto (tildes, ñ) va en UTF-8, que biber y Zotero leen bien.
const escBib = (t) => String(t).replace(/\\/g, "\\textbackslash{}").replace(/([&%$#_{}])/g, "\\$1").replace(/~/g, "\\textasciitilde{}").replace(/\^/g, "\\textasciicircum{}");
const autorBib = (a) => (a.grupo ? `{${escBib(a.apellido)}}` : a.nombres ? `${escBib(a.apellido)}, ${escBib(a.nombres)}` : escBib(a.apellido));

export function entradaBib(r, clave = claveBib(r)) {
  const tipo = TIPO_BIB[r.tipo] || "misc";
  const campos = [];
  const add = (k, v) => { if (String(v || "").trim()) campos.push([k, v]); };
  const autores = autoresDe(r.autor);
  add("author", autores.map(autorBib).join(" and "));
  add("title", `{${escBib(r.titulo || "")}}`); // las llaves conservan las mayúsculas del título
  add("year", String(r.anio || "").match(/\d{4}/)?.[0]);
  const ed = r.editorial ? escBib(r.editorial) : "";
  if (tipo === "article") add("journaltitle", ed);
  else if (tipo === "incollection" || tipo === "inreference") add("booktitle", ed);
  else if (tipo === "online") add("organization", ed);
  else add("publisher", ed);
  add("isbn", r.isbn);
  add("doi", limpiarDOI(r.doi));
  if (!r.doi) add("url", r.url);
  add("langid", { es: "spanish", en: "english", fr: "french", de: "german", pt: "portuguese", it: "italian" }[String(r.idioma || "").slice(0, 2).toLowerCase()] || "");
  return `@${tipo}{${clave},\n${campos.map(([k, v]) => `  ${k} = {${v}}`).join(",\n")}\n}`;
}

// Todo un catálogo en un .bib; las claves repetidas reciben a, b, c… (winnicott1971playinga).
export function bibtex(recursos) {
  const vistas = new Map();
  const claves = recursos.map((r) => { const k = claveBib(r); vistas.set(k, (vistas.get(k) || 0) + 1); return k; });
  const usadas = new Map();
  return recursos.map((r, i) => {
    let k = claves[i];
    if (vistas.get(k) > 1) { const n = usadas.get(k) || 0; usadas.set(k, n + 1); k += String.fromCharCode(97 + (n % 26)) + (n >= 26 ? Math.floor(n / 26) : ""); }
    return entradaBib(r, k);
  }).join("\n\n") + "\n";
}

// Recursos que tiene sentido citar: los que no son actividades propias de una ruta.
const NO_CITABLES = new Set(["actividad", "ejercicio", "dibujo", "proyecto", "control", "repaso"]);
export const esCitable = (r) => !!r && !NO_CITABLES.has(r.tipo) && !!String(r.titulo || "").trim();

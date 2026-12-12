// Rutas escritas en texto (Markdown) ↔ rutas de Paideia.
//
// Formato:
//   # Nombre de la ruta
//   área: Filosofía, Política
//   nivel: intermedio
//   objetivo: una frase
//   fuente: de dónde salió
//
//   Párrafos libres = descripción.
//
//   ## Nombre del módulo
//   objetivo: una frase
//   - [tipo] Título — nota o tramo · 45 min · autor: … · ed: … · url:https://… · isbn:… · doi:… · idioma: … · opcional
//     (y, en pasos prácticos: cuaderno: rescorla-wagner · lección: jspsych)
//     Debajo de un paso, líneas con sangría (dos espacios o más) agregan detalles:
//       clave: respuesta de referencia (controles y casos)
//       criterios: lo que debe tener una buena respuesta, separado por ;
//       pregunta: una pregunta para recordar lo leído (se puede repetir)
//       viñeta: el relato de un caso clínico ([caso])
//       alternativa: otro lugar donde conseguir la lectura (se puede repetir)
//
//   En la cabecera también: revisada: 2026-12 · referencias: Manual X; Programa Y
//
// Tipos de paso: los de RECURSO (libro, capítulo, artículo, paper, enciclopedia, video, curso, podcast, web, obra,
// notebook) apuntan a un recurso del catálogo; los de ACTIVIDAD (actividad, ejercicio, dibujo, proyecto, control,
// repaso) son trabajo tuyo. Es independiente del navegador para poder probarlo en Node.

export const TIPOS_RECURSO = ["libro", "capítulo", "artículo", "paper", "enciclopedia", "video", "curso", "podcast", "web", "obra", "notebook"];
export const TIPOS_ACTIVIDAD = ["actividad", "ejercicio", "dibujo", "proyecto", "control", "repaso", "caso", "comentario"];
export const TIPOS = [...TIPOS_RECURSO, ...TIPOS_ACTIVIDAD];

const sinTildes = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Acepta variantes sin tilde o en inglés ("capitulo", "articulo", "book", "quiz"…).
const ALIAS = {
  capitulo: "capítulo", articulo: "artículo", enciclopedia: "enciclopedia", book: "libro", chapter: "capítulo",
  article: "artículo", course: "curso", sitio: "web", pagina: "web", link: "web", enlace: "web", obra: "obra",
  cuaderno: "notebook", jupyter: "notebook", tarea: "ejercicio", practica: "ejercicio", quiz: "control",
  pregunta: "control", tarjetas: "repaso", conceptos: "repaso", boceto: "dibujo",
  "caso clinico": "caso", vineta: "caso", "comentario de texto": "comentario",
};
export function normalizarTipo(t) {
  const s = sinTildes(t);
  if (ALIAS[s]) return ALIAS[s];
  const directo = TIPOS.find((x) => sinTildes(x) === s);
  return directo || "actividad";
}
export const esTipoRecurso = (t) => TIPOS_RECURSO.includes(t);

const CLAVES_RUTA = { area: "areas", areas: "areas", nivel: "nivel", objetivo: "objetivo", fuente: "fuente", requiere: "requiere", serie: "serie", parte: "parte",
  revisada: "revisada", referencias: "referencias" };
// Detalles de un paso, en líneas con sangría debajo de él. Las de lista se pueden repetir.
const CLAVES_DETALLE = { clave: "clave", respuesta: "clave", criterios: "criterios", criterio: "criterios",
  pregunta: "preguntas", preguntas: "preguntas", vineta: "vineta", caso: "vineta", alternativa: "alternativas", alternativas: "alternativas" };
const DETALLE_LISTA = { criterios: ";", preguntas: null, alternativas: null };
const CLAVES_ATRIBUTO = { autor: "autor", autores: "autor", ed: "editorial", editorial: "editorial", ano: "anio", anio: "anio", "año": "anio",
  idioma: "idioma", url: "url", isbn: "isbn", doi: "doi" };
// Del paso mismo (no del recurso): un cuaderno de Python de web/cuadernos/ o una lección interactiva de Paideia.
const CLAVES_PASO = { cuaderno: "cuaderno", leccion: "leccion" };

// "45 min", "1 h", "1,5 h", "2 h 30 min" → minutos
export function leerDuracion(t) {
  const s = sinTildes(t).replace(",", ".");
  const m = s.match(/^(?:(\d+(?:\.\d+)?)\s*h(?:oras?)?)?\s*(?:(\d+)\s*min(?:utos)?(?:\/dia)?)?$/);
  if (!m || (!m[1] && !m[2])) return null;
  return Math.round((parseFloat(m[1] || 0) * 60) + parseInt(m[2] || 0, 10));
}

function lineaClave(linea) {
  const m = linea.match(/^([A-Za-zÁÉÍÓÚáéíóúñÑ\-]+)\s*:\s*(.*)$/);
  if (!m) return null;
  return { clave: sinTildes(m[1]).replace(/-/g, ""), valor: m[2].trim() };
}

// Separa por " · " sin romper URLs.
function partes(texto) {
  return texto.split(/\s+·\s+/).map((x) => x.trim()).filter(Boolean);
}

export function leerPaso(linea) {
  const m = linea.match(/^\s*[-*]\s+\[([^\]]+)\]\s+(.*)$/);
  if (!m) return null;
  const tipo = normalizarTipo(m[1]);
  const [cabeza, ...resto] = partes(m[2]);
  let titulo = cabeza;
  let nota = "";
  const corte = cabeza.search(/\s+[—–]\s+/);
  if (corte >= 0) {
    titulo = cabeza.slice(0, corte).trim();
    nota = cabeza.slice(corte).replace(/^\s+[—–]\s+/, "").trim();
  }
  const paso = { tipo, titulo, nota, minutos: null, opcional: false, recurso: {} };
  for (const p of resto) {
    const d = leerDuracion(p);
    if (d !== null) { paso.minutos = d; continue; }
    if (sinTildes(p) === "opcional") { paso.opcional = true; continue; }
    const kv = p.match(/^([A-Za-zñÑáéíóú]+)\s*:\s*(.+)$/);
    if (kv && CLAVES_PASO[sinTildes(kv[1])]) { paso[CLAVES_PASO[sinTildes(kv[1])]] = kv[2].trim(); continue; }
    if (kv) {
      const clave = CLAVES_ATRIBUTO[sinTildes(kv[1])];
      if (clave) { paso.recurso[clave] = kv[2].trim(); continue; }
    }
    paso.nota = paso.nota ? `${paso.nota} · ${p}` : p;
  }
  if (tipo === "repaso") paso.terminos = (paso.titulo + (paso.nota ? `, ${paso.nota}` : "")).replace(/^t[ée]rminos\s*:\s*/i, "").split(/\s*,\s*/).filter(Boolean);
  return paso;
}

function agregarDetalle(paso, destino, valor) {
  if (!valor) return;
  if (destino in DETALLE_LISTA) {
    const sep = DETALLE_LISTA[destino];
    const nuevos = sep ? valor.split(new RegExp(`\\s*${sep}\\s*`)).filter(Boolean) : [valor];
    paso[destino] = [...(paso[destino] || []), ...nuevos];
  } else {
    paso[destino] = paso[destino] ? `${paso[destino]} ${valor}` : valor; // una línea larga partida en dos
  }
}

// Texto → { ruta, avisos }. ruta = { nombre, areas[], nivel, objetivo, fuente, requiere[], serie, parte, descripcion, modulos[] }
export function leerRutaMarkdown(texto) {
  const lineas = String(texto ?? "").replace(/\r/g, "").split("\n");
  const avisos = [];
  const ruta = { nombre: "", areas: [], nivel: "", objetivo: "", fuente: "", requiere: [], serie: "", parte: null, revisada: "", referencias: [], descripcion: "", modulos: [] };
  let modulo = null;
  let enCabecera = false; // justo después de un título: se leen "clave: valor"
  const descripcion = [];

  lineas.forEach((cruda, i) => {
    const linea = cruda.trimEnd();
    if (!linea.trim()) { if (!modulo) descripcion.push(""); return; }
    const h1 = linea.match(/^#\s+(.+)$/);
    if (h1) {
      if (ruta.nombre) avisos.push(`Línea ${i + 1}: hay más de un título de ruta; se usa el primero.`);
      else ruta.nombre = h1[1].replace(/^ruta\s*:\s*/i, "").trim();
      enCabecera = true;
      return;
    }
    const h2 = linea.match(/^##\s+(.+)$/);
    if (h2) {
      modulo = { nombre: h2[1].replace(/^m[oó]dulo\s*\d*\s*[·:.\-–—]\s*/i, "").trim(), objetivo: "", pasos: [] };
      ruta.modulos.push(modulo);
      enCabecera = true;
      return;
    }
    if (enCabecera) {
      const kv = lineaClave(linea.trim());
      if (kv) {
        if (modulo) {
          if (kv.clave === "objetivo") { modulo.objetivo = kv.valor; return; }
        } else if (CLAVES_RUTA[kv.clave]) {
          const destino = CLAVES_RUTA[kv.clave];
          if (destino === "areas") ruta.areas = kv.valor.split(/\s*,\s*/).filter(Boolean);
          else if (destino === "requiere") ruta.requiere = kv.valor.split(/\s*;\s*/).filter(Boolean); // los nombres pueden tener comas
          else if (destino === "parte") ruta.parte = Number.parseInt(kv.valor, 10) || null;
          else if (destino === "referencias") ruta.referencias = kv.valor.split(/\s*;\s*/).filter(Boolean);
          else ruta[destino] = kv.valor;
          return;
        }
      }
    }
    // Detalle con sangría debajo del último paso: "  clave: …"
    if (/^\s{2,}\S/.test(linea) && !/^\s*[-*]\s+/.test(linea) && modulo?.pasos.length) {
      const kv = lineaClave(linea.trim());
      const destino = kv && CLAVES_DETALLE[kv.clave];
      if (destino) {
        agregarDetalle(modulo.pasos[modulo.pasos.length - 1], destino, kv.valor);
        return;
      }
    }
    const paso = leerPaso(linea);
    if (paso) {
      enCabecera = false;
      if (!modulo) {
        modulo = { nombre: "General", objetivo: "", pasos: [] };
        ruta.modulos.push(modulo);
      }
      modulo.pasos.push(paso);
      return;
    }
    enCabecera = false;
    if (!modulo) descripcion.push(linea.replace(/^>\s?/, ""));
    else if (/^\s*[-*]\s+/.test(linea)) avisos.push(`Línea ${i + 1}: un paso sin [tipo]; se agrega como actividad.`) || modulo.pasos.push({ ...leerPaso(linea.replace(/^(\s*[-*]\s+)/, "$1[actividad] ")) });
  });

  ruta.descripcion = descripcion.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!ruta.nombre) avisos.push("Falta el título de la ruta (una línea que empiece con # ).");
  if (!ruta.modulos.length) avisos.push("La ruta no tiene pasos.");
  return { ruta, avisos };
}

// Ruta de Paideia → texto Markdown (para exportar o para pedirle cambios a Claude).
// `recursoDe(id)` devuelve el recurso del catálogo vinculado a un paso, si lo hay.
export function escribirRutaMarkdown(ruta, { recursoDe = () => null, nombresAreas = (ids) => ids } = {}) {
  const l = [`# ${ruta.nombre}`];
  const areas = nombresAreas(ruta.areas || []);
  if (areas.length) l.push(`área: ${areas.join(", ")}`);
  if (ruta.serie) l.push(`serie: ${ruta.serie}`);
  if (ruta.parte) l.push(`parte: ${ruta.parte}`);
  if (ruta.nivel) l.push(`nivel: ${ruta.nivel}`);
  if (ruta.objetivo) l.push(`objetivo: ${ruta.objetivo}`);
  if (ruta.requiere?.length) l.push(`requiere: ${ruta.requiere.join("; ")}`);
  if (ruta.fuente) l.push(`fuente: ${ruta.fuente}`);
  if (ruta.revisada) l.push(`revisada: ${ruta.revisada}`);
  if (ruta.referencias?.length) l.push(`referencias: ${ruta.referencias.join("; ")}`);
  if (ruta.descripcion) l.push("", ruta.descripcion);
  for (const m of ruta.modulos || []) {
    l.push("", `## ${m.nombre}`);
    if (m.objetivo) l.push(`objetivo: ${m.objetivo}`);
    for (const p of m.pasos || []) {
      const r = (p.recursoId && recursoDe(p.recursoId)) || {};
      const titulo = p.titulo || r.titulo || "";
      const trozos = [`- [${p.tipo}] ${titulo}${p.nota ? ` — ${p.nota}` : ""}`];
      if (p.minutos) trozos.push(p.minutos >= 60 && p.minutos % 30 === 0 ? `${String(p.minutos / 60).replace(".", ",")} h` : `${p.minutos} min`);
      if (r.autor) trozos.push(`autor: ${r.autor}`);
      if (r.editorial) trozos.push(`ed: ${r.editorial}`);
      if (r.isbn) trozos.push(`isbn:${r.isbn}`);
      if (r.doi) trozos.push(`doi:${r.doi}`);
      if (r.url) trozos.push(`url:${r.url}`);
      if (r.idioma) trozos.push(`idioma: ${r.idioma}`);
      if (p.cuaderno) trozos.push(`cuaderno: ${p.cuaderno}`);
      if (p.leccion) trozos.push(`lección: ${p.leccion}`);
      if (p.opcional) trozos.push("opcional");
      l.push(trozos.join(" · "));
      if (p.vineta) l.push(`  viñeta: ${p.vineta}`);
      for (const q of p.preguntas || []) l.push(`  pregunta: ${q}`);
      if (p.clave) l.push(`  clave: ${p.clave}`);
      if (p.criterios?.length) l.push(`  criterios: ${p.criterios.join("; ")}`);
      for (const a of p.alternativas || []) l.push(`  alternativa: ${a}`);
    }
  }
  return l.join("\n") + "\n";
}

// Paideia → tus otras apps: el recurso como referencia en Biblioteca (y en un proyecto de Tesis) y la ficha como nota en Notas.
// Lógica pura (se prueba en Node, pruebas/conexiones.test.mjs). La escritura la hace vistas/enviar.js con otras-apps.js,
// y referencias.js es el mismo módulo de citas de Biblioteca y Tesis (copia idéntica: un arreglo vale en las tres).
import { autoresDe } from "./citas.js";
import { nuevaReferencia, duplicadoDe } from "./referencias.js";

// Dirección pública de Paideia web: la app nativa vive en otro «origen» y le pasa los envíos por aquí.
export const PAIDEIA_WEB = "https://airktcher27.github.io/paideia-app/";

// Tipo de Paideia → tipo de Referencias. Video, pódcast, curso, obra y cuaderno quedan como «otro» con su descriptor.
const TIPO_REF = { libro: "libro", "capítulo": "capitulo", "artículo": "articulo", paper: "articulo", enciclopedia: "capitulo", web: "web" };
const DESCRIPTOR = { video: "Video", podcast: "Episodio de pódcast", curso: "Curso", obra: "Obra de arte", notebook: "Cuaderno de programación" };
const IDIOMAS = { "español": "es", "ingles": "en", "inglés": "en", "portugués": "pt", "portugues": "pt", "francés": "fr", "frances": "fr", "alemán": "de", "aleman": "de", "italiano": "it" };

export function idiomaCodigo(texto) {
  const t = String(texto || "").trim().toLowerCase();
  if (/^[a-z]{2}$/.test(t)) return t;
  return IDIOMAS[t] || "";
}

// Datos de una referencia nueva (sin id ni clave) a partir de un recurso de Paideia.
export function referenciaDeRecurso(r) {
  const tipo = TIPO_REF[r.tipo] || "otro";
  const contenedor = String(r.editorial || "").trim();
  const titulo = String(r.titulo || "").trim();
  const datos = {
    tipo,
    titulo: DESCRIPTOR[r.tipo] && !/\[[^\]]+\]$/.test(titulo) ? `${titulo} [${DESCRIPTOR[r.tipo]}]` : titulo,
    autores: autoresDe(r.autor),
    anio: String(r.anio || "").match(/\d{4}/)?.[0] || "",
    doi: r.doi || "", isbn: r.isbn || "", url: r.url || "", idioma: idiomaCodigo(r.idioma),
    etiquetas: ["paideia"], paideia: r.id,
  };
  if (tipo === "articulo") datos.revista = contenedor;
  else if (tipo === "capitulo") datos.libro = contenedor;
  else if (tipo === "web") datos.sitio = contenedor;
  else datos.editorial = contenedor;
  return datos;
}

// Colección de un proyecto de Tesis en Biblioteca (el mismo id y nombre que usa Tesis: tesis-app/js/biblio.js).
export const coleccionDeProyecto = (p) => p.coleccion || `tesis-${p.id}`;
export const nombreColeccion = (p) => `Tesis: ${p.titulo}`.slice(0, 80);

// Registros que hay que escribir en Biblioteca. Si la referencia ya existe (ya enviada desde Paideia, o mismo DOI, ISBN
// o título y año), solo se le suma la colección del proyecto y el enlace a Paideia; nada de lo que llenaste se pisa.
// → { registros, ref, nueva }
export function envioAReferencias(recurso, refs, { proyecto = null, colecciones = [], id, ahora = new Date().toISOString() } = {}) {
  const datos = referenciaDeRecurso(recurso);
  const col = proyecto ? coleccionDeProyecto(proyecto) : null;
  const existente = refs.find((x) => x.paideia === recurso.id) || duplicadoDe(datos, refs);
  let ref;
  if (existente) {
    ref = { ...existente, paideia: existente.paideia || recurso.id, actualizado: ahora };
    if (col) ref.colecciones = [...new Set([...(existente.colecciones || []), col])];
    if (!(ref.etiquetas || []).includes("paideia")) ref.etiquetas = [...(ref.etiquetas || []), "paideia"];
  } else {
    ref = nuevaReferencia({ ...datos, colecciones: col ? [col] : [] }, { id, existentes: refs, origen: "paideia", ahora });
  }
  const { col: _c, updatedAt: _u, dev: _d, deleted: _x, ...limpia } = ref;
  const registros = [{ ...limpia, col: "referencias" }];
  if (proyecto && !colecciones.some((c) => c.id === col)) {
    registros.push({ col: "colecciones", id: col, nombre: nombreColeccion(proyecto), proyecto: proyecto.id, creada: ahora });
  }
  return { registros, ref: limpia, nueva: !existente };
}

// La ficha como nota de Notas. Id fijo por recurso: enviarla otra vez reemplaza la misma nota en vez de duplicarla.
export const idNotaDeFicha = (recursoId) => `paideia-ficha-${recursoId}`;
export function notaDeFicha({ recurso, md, cuadernoId = "aprendiendo", existente = null, enlace = PAIDEIA_WEB, ahora = Date.now() }) {
  const vuelta = `${enlace}#ficha/${encodeURIComponent(recurso.id)}`;
  return {
    col: "notas", id: idNotaDeFicha(recurso.id),
    titulo: `Ficha: ${recurso.titulo || "Sin título"}`.slice(0, 120),
    md: `${String(md || "").trim()}\n\n[Abrir la ficha en Paideia](${vuelta})\n`,
    cuadernoId: existente?.cuadernoId && !existente.papelera ? existente.cuadernoId : cuadernoId,
    etiquetas: [...new Set([...(existente?.etiquetas || []), "paideia", "ficha"])],
    fijada: existente?.fijada || false, creada: existente?.creada || ahora, editada: ahora,
    recordatorio: existente?.recordatorio || null, papelera: null,
  };
}

// ---------- de la app nativa a Paideia web ----------
// La app nativa no puede abrir la base de Notas ni la de Biblioteca (otro origen), así que abre Paideia web con
// #enviar=<paquete> y Paideia web hace la escritura después de que confirmas. El paquete lleva solo lo necesario.
const b64url = (bytes) => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const deB64url = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const CAMPOS_RECURSO = ["id", "tipo", "titulo", "autor", "anio", "editorial", "idioma", "url", "isbn", "doi"];

export function paqueteEnvio({ destino, recurso, md = "" }) {
  const r = {};
  for (const k of CAMPOS_RECURSO) if (recurso[k]) r[k] = recurso[k];
  return { v: 1, destino, recurso: r, ...(md ? { md } : {}) };
}

async function transformar(bytes, Clase, formato) {
  const flujo = new Blob([bytes]).stream().pipeThrough(new Clase(formato));
  return new Uint8Array(await new Response(flujo).arrayBuffer());
}

// → "z.<…>" comprimido (si el navegador sabe) o "j.<…>" sin comprimir.
export async function codificarPaquete(p) {
  const bytes = new TextEncoder().encode(JSON.stringify(p));
  if (typeof CompressionStream !== "undefined") {
    try { return `z.${b64url(await transformar(bytes, CompressionStream, "deflate-raw"))}`; } catch {}
  }
  return `j.${b64url(bytes)}`;
}

export async function decodificarPaquete(texto) {
  const [modo, cuerpo] = String(texto || "").split(".");
  if (!cuerpo) throw new Error("Paquete vacío");
  let bytes = deB64url(cuerpo);
  if (modo === "z") bytes = await transformar(bytes, DecompressionStream, "deflate-raw");
  else if (modo !== "j") throw new Error("Formato desconocido");
  const p = JSON.parse(new TextDecoder().decode(bytes));
  if (p?.v !== 1 || !["notas", "referencias"].includes(p.destino) || !p.recurso?.id) throw new Error("Paquete no válido");
  return p;
}

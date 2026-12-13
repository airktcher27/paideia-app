// Paideia · revisión semanal de enlaces de las rutas iniciales (web/rutas/*.md).
// La corre «Publicar web» los lunes: prueba cada url de las rutas y deja web/enlaces.json, que se publica con la web.
// La app lo lee para avisar en un paso cuando su enlace no respondía y sugerir las alternativas.
// 0.9 · También revisa los DOI (en doi.org, que conoce los de todas las agencias) y los ISBN (que el número sea válido
// y que Open Library o Google Books lo conozcan). Un ISBN que ningún catálogo conoce queda como «dudoso», no roto.
// El aviso por ntfy de los rotos que tocan tus rutas lo manda revisor/avisar.mjs (necesita tus datos).
// No usa tus datos ni secretos: las rutas son públicas.
import { readFileSync, readdirSync, writeFileSync, appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { leerRutaMarkdown } from "../web/js/rutas-md.js";

const NAVEGADOR = { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "Accept-Language": "es-CO,es;q=0.9,en;q=0.8" };
// Muchos sitios responden 403 o 429 a los robots aunque la página exista: eso queda como «dudoso», no como roto.
const DUDOSOS = new Set([401, 403, 405, 406, 429, 999]);

export function extraerEnlaces(archivos) {
  const enlaces = new Map();
  for (const [archivo, texto] of archivos) {
    const { ruta } = leerRutaMarkdown(texto);
    for (const m of ruta.modulos) for (const p of m.pasos) {
      const urls = [p.recurso?.url, ...(p.alternativas || []).map((a) => a.match(/https?:\/\/\S+/)?.[0])].filter(Boolean);
      const uso = { archivo, ruta: ruta.nombre, paso: p.titulo };
      for (const url of urls) {
        if (!enlaces.has(url)) enlaces.set(url, { url, usos: [] });
        enlaces.get(url).usos.push(uso);
      }
      const doi = limpiarDoi(p.recurso?.doi);
      if (doi) {
        const k = `doi:${doi}`;
        if (!enlaces.has(k)) enlaces.set(k, { url: `https://doi.org/${doi}`, doi, usos: [] });
        enlaces.get(k).usos.push(uso);
      }
      const isbn = limpiarIsbn(p.recurso?.isbn);
      if (isbn) {
        const k = `isbn:${isbn}`;
        if (!enlaces.has(k)) enlaces.set(k, { url: `https://openlibrary.org/isbn/${isbn}`, isbn, usos: [] });
        enlaces.get(k).usos.push(uso);
      }
    }
  }
  return [...enlaces.values()];
}

// ---------- DOI e ISBN ----------
export const limpiarDoi = (d) => String(d || "").trim().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, "").replace(/[.,;]+$/, "");
export const limpiarIsbn = (i) => String(i || "").replace(/[^0-9Xx]/g, "").toUpperCase();
export function isbnValido(isbn) {
  const s = limpiarIsbn(isbn);
  if (/^\d{9}[\dX]$/.test(s)) {
    const suma = [...s].reduce((n, c, i) => n + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
    return suma % 11 === 0;
  }
  if (/^\d{13}$/.test(s)) {
    const suma = [...s].reduce((n, c, i) => n + Number(c) * (i % 2 ? 3 : 1), 0);
    return suma % 10 === 0;
  }
  return false;
}

async function pedirConTiempo(fetchFn, url, ms, opciones = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetchFn(url, { redirect: "follow", headers: { "User-Agent": "Paideia (revision de enlaces; github.com/airktcher27/paideia-app)", Accept: "application/json" }, signal: ctl.signal, ...opciones }); }
  finally { clearTimeout(t); }
}

export async function probarDoi(doi, { fetchFn = fetch, ms = 15000 } = {}) {
  try {
    const r = await pedirConTiempo(fetchFn, `https://doi.org/api/handles/${encodeURIComponent(doi).replace(/%2F/g, "/")}`, ms);
    if (r.status === 404) return { estado: "roto", codigo: 404, error: "el DOI no existe" };
    if (!r.ok) return { estado: "dudoso", codigo: r.status };
    const j = await r.json().catch(() => null);
    if (j && j.responseCode === 1) return { estado: "ok", codigo: 200 };
    if (j && j.responseCode === 100) return { estado: "roto", codigo: 404, error: "el DOI no existe" };
    return { estado: "dudoso", codigo: r.status };
  } catch (e) {
    return { estado: "dudoso", codigo: 0, error: e.name === "AbortError" ? "doi.org no respondió a tiempo" : "no se pudo conectar con doi.org" };
  }
}

export async function probarIsbn(isbn, { fetchFn = fetch, ms = 15000 } = {}) {
  if (!isbnValido(isbn)) return { estado: "roto", codigo: 0, error: "el ISBN no es válido (revisa los dígitos)" };
  try {
    const r = await pedirConTiempo(fetchFn, `https://openlibrary.org/isbn/${isbn}.json`, ms);
    if (r.ok) return { estado: "ok", codigo: r.status };
  } catch {}
  try {
    const r = await pedirConTiempo(fetchFn, `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}&fields=totalItems`, ms);
    if (r.ok) {
      const j = await r.json().catch(() => null);
      if (j?.totalItems > 0) return { estado: "ok", codigo: 200 };
      return { estado: "dudoso", codigo: 404, error: "ningún catálogo conoce ese ISBN" };
    }
  } catch {}
  return { estado: "dudoso", codigo: 0, error: "no se pudo revisar el ISBN" };
}

export async function probar(url, { fetchFn = fetch, ms = 15000 } = {}) {
  const intentar = async (method) => {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try { return await fetchFn(url, { method, redirect: "follow", headers: NAVEGADOR, signal: ctl.signal }); }
    finally { clearTimeout(t); }
  };
  try {
    let r = await intentar("HEAD");
    if (!r.ok && !DUDOSOS.has(r.status) && r.status !== 404 && r.status !== 410) r = await intentar("GET");
    else if (r.status === 405 || r.status === 403) r = await intentar("GET");
    if (r.ok) return { estado: "ok", codigo: r.status };
    return { estado: DUDOSOS.has(r.status) ? "dudoso" : "roto", codigo: r.status };
  } catch (e) {
    return { estado: "roto", codigo: 0, error: e.name === "AbortError" ? "no respondió a tiempo" : "no se pudo conectar" };
  }
}

export async function revisar(enlaces, { fetchFn = fetch, paralelo = 6, ms } = {}) {
  const out = [];
  let i = 0;
  const trabajador = async () => {
    while (i < enlaces.length) {
      const e = enlaces[i++];
      const r = e.doi ? await probarDoi(e.doi, { fetchFn, ms }) : e.isbn ? await probarIsbn(e.isbn, { fetchFn, ms }) : await probar(e.url, { fetchFn, ms });
      out.push({ ...e, ...r });
    }
  };
  await Promise.all(Array.from({ length: paralelo }, trabajador));
  return out.sort((a, b) => a.url.localeCompare(b.url));
}

export function informe(resultados, fecha = new Date().toISOString().slice(0, 10)) {
  const rotos = resultados.filter((r) => r.estado === "roto").map(({ url, doi, isbn, codigo, error, usos }) => ({ url, ...(doi ? { doi } : {}), ...(isbn ? { isbn } : {}), codigo, error: error || "", usos }));
  const cuenta = (f) => resultados.filter(f).length;
  return {
    fecha, revisados: resultados.length, rotos, dudosos: cuenta((r) => r.estado === "dudoso"),
    doi: cuenta((r) => r.doi), isbn: cuenta((r) => r.isbn),
  };
}

export function resumenMarkdown(inf) {
  const l = [`### Enlaces de las rutas · ${inf.fecha}`, "", `${inf.revisados} revisados (${inf.doi || 0} DOI, ${inf.isbn || 0} ISBN) · ${inf.rotos.length} rotos · ${inf.dudosos} dudosos (el sitio no deja revisar o el catálogo no lo conoce).`];
  if (inf.rotos.length) {
    l.push("", "| Enlace | Respuesta | Dónde |", "|---|---|---|");
    for (const r of inf.rotos) l.push(`| ${r.doi ? `DOI ${r.doi}` : r.isbn ? `ISBN ${r.isbn}` : r.url} | ${r.error || r.codigo} | ${r.usos.map((u) => `${u.archivo}: ${u.paso}`).join("<br>")} |`);
  }
  return l.join("\n") + "\n";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = new URL("../web/rutas/", import.meta.url);
  const archivos = readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => [f, readFileSync(new URL(f, dir), "utf8")]);
  const inf = informe(await revisar(extraerEnlaces(archivos)));
  writeFileSync(new URL("../web/enlaces.json", import.meta.url), JSON.stringify(inf, null, 1));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumenMarkdown(inf));
  console.log(`${inf.revisados} enlaces · ${inf.rotos.length} rotos · ${inf.dudosos} dudosos`);
}

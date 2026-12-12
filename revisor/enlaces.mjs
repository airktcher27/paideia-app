// Paideia · revisión semanal de enlaces de las rutas iniciales (web/rutas/*.md).
// La corre «Publicar web» los lunes: prueba cada url de las rutas y deja web/enlaces.json, que se publica con la web.
// La app lo lee para avisar en un paso cuando su enlace no respondía y sugerir las alternativas.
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
      for (const url of urls) {
        if (!enlaces.has(url)) enlaces.set(url, { url, usos: [] });
        enlaces.get(url).usos.push({ archivo, ruta: ruta.nombre, paso: p.titulo });
      }
    }
  }
  return [...enlaces.values()];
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
      out.push({ ...e, ...(await probar(e.url, { fetchFn, ms })) });
    }
  };
  await Promise.all(Array.from({ length: paralelo }, trabajador));
  return out.sort((a, b) => a.url.localeCompare(b.url));
}

export function informe(resultados, fecha = new Date().toISOString().slice(0, 10)) {
  const rotos = resultados.filter((r) => r.estado === "roto").map(({ url, codigo, error, usos }) => ({ url, codigo, error: error || "", usos }));
  return { fecha, revisados: resultados.length, rotos, dudosos: resultados.filter((r) => r.estado === "dudoso").length };
}

export function resumenMarkdown(inf) {
  const l = [`### Enlaces de las rutas · ${inf.fecha}`, "", `${inf.revisados} revisados · ${inf.rotos.length} rotos · ${inf.dudosos} dudosos (el sitio no deja revisar).`];
  if (inf.rotos.length) {
    l.push("", "| Enlace | Respuesta | Dónde |", "|---|---|---|");
    for (const r of inf.rotos) l.push(`| ${r.url} | ${r.codigo || r.error} | ${r.usos.map((u) => `${u.archivo}: ${u.paso}`).join("<br>")} |`);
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

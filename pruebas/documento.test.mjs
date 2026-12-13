// Guardado más liviano (0.9): la comparación rápida da los mismos cambios que la completa.
import assert from "node:assert/strict";
import { diferencias, estable } from "../web/js/comun/documento.js";

const META = new Set(["col", "id", "updatedAt", "dev", "deleted", "trash"]);
const contenido = (r) => { const c = {}; for (const k of Object.keys(r)) if (!META.has(k)) c[k] = r[k]; return estable(c); };
const clave = (r) => `${r.col}/${r.id}`;

// Tres años de uso, aproximado: 3000 tarjetas con su historial, 1500 sesiones, 400 recursos.
function datos(n = 1) {
  const r = [];
  for (let i = 0; i < 3000 * n; i++) r.push({ frente: `Frente ${i}`, reverso: `Reverso ${i}`, fsrs: { due: "2027-01-01", stability: 3.2, difficulty: 5 }, historial: Array.from({ length: 40 }, (_, j) => ({ t: 1700000000000 + j * 864e5, nota: (i + j) % 4 + 1, s: 7 })), col: "tarjetas", id: `t${i}` });
  for (let i = 0; i < 1500; i++) r.push({ inicio: 1700000000000 + i * 3600e3, minutos: 30, pasoId: `p${i % 90}`, col: "sesiones", id: `s${i}` });
  for (let i = 0; i < 400; i++) r.push({ titulo: `Libro ${i}`, autor: "Autor", areas: ["psicologia"], col: "recursos", id: `r${i}` });
  return r;
}

const opciones = { ahora: 5, dispositivo: "a" };
function aplicar(anteriores, rapido, cambios) {
  for (const r of cambios) {
    const k = clave(r);
    if (r.deleted) { anteriores.delete(k); rapido?.delete(k); }
    else { anteriores.set(k, contenido(r)); if (rapido) { const { updatedAt, dev, deleted, ...l } = r; rapido.set(k, JSON.stringify(l)); } }
  }
}

const base = datos();
const a1 = new Map(base.map((r) => [clave(r), contenido(r)]));
const a2 = new Map(a1);
const rapido = new Map();
let lista = base;
const tiempos = { lenta: 0, rapida: 0 };
for (let vuelta = 0; vuelta < 6; vuelta++) {
  // Cada vuelta: se repasa una tarjeta, se edita un recurso, se borra una sesión, se cambia el orden de campos de otra.
  lista = lista.map((r) => {
    if (r.id === `t${vuelta}`) return { ...r, historial: [...r.historial, { t: 1, nota: 3, s: 5 }] };
    if (r.id === `r${vuelta}`) return { ...r, titulo: `${r.titulo} (editado)` };
    if (r.id === `t${100 + vuelta}`) { const { frente, ...resto } = r; return { ...resto, frente }; } // mismo contenido, otro orden
    return r;
  }).filter((r) => r.id !== `s${vuelta}`);
  let t = performance.now();
  const lentos = diferencias(a1, lista, opciones);
  tiempos.lenta += performance.now() - t;
  t = performance.now();
  const rapidos = diferencias(a2, lista, { ...opciones, rapido });
  tiempos.rapida += performance.now() - t;
  assert.deepEqual(rapidos.map(clave).sort(), lentos.map(clave).sort(), `vuelta ${vuelta}`);
  if (vuelta > 0) assert.equal(lentos.length, 3, "un repaso, una edición y un borrado (el orden de los campos no cuenta)");
  aplicar(a1, null, lentos);
  aplicar(a2, rapido, rapidos);
}
console.log(`guardar: comparación completa ${Math.round(tiempos.lenta / 6)} ms, rápida ${Math.round(tiempos.rapida / 6)} ms por guardado (${base.length} registros)`);
console.log("documento: ok");

// Sincronizar sin volver a bajar lo que no cambió: GitHub responde 304 con el mismo ETag.
import { createGithub } from "../web/js/comun/github.js";
{
  const pedidos = [];
  let version = 1;
  const fetchFn = async (url, op = {}) => {
    pedidos.push({ url, inm: op.headers?.["If-None-Match"] || "" });
    const etag = `"v${version}"`;
    if (op.headers?.["If-None-Match"] === etag) return { status: 304, ok: false, headers: new Map() };
    const cuerpo = { sha: `sha${version}`, encoding: "base64", content: Buffer.from(`texto ${version}`).toString("base64") };
    return { status: 200, ok: true, headers: new Map([["ETag", etag]]), json: async () => cuerpo };
  };
  const gh = createGithub({ owner: "o", repo: "r", token: "x", fetchFn });
  const a = await gh.get();
  const b = await gh.get();
  assert.deepEqual(b, a, "el 304 devuelve lo mismo que la última descarga");
  assert.equal(pedidos[1].inm, '"v1"');
  version = 2;
  const c = await gh.get();
  assert.equal(c.text, "texto 2");
  assert.equal(c.sha, "sha2");
  console.log("descarga condicional: ok");
}

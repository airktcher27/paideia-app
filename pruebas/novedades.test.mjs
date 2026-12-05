// Novedades: lectura de OpenAlex y del RSS de YouTube, decisiones en la app y la revisión semanal con un repo falso.
import assert from "node:assert/strict";
import {
  leerOpenAlex, leerRSS, resumenDeIndice, canalDePagina, idCanal, urlOpenAlex, desdeCuando, buscarNovedades,
  incorporar, aceptarNovedad, descartarNovedad, podar, novedadesNuevas, nuevaFuente,
} from "../web/js/novedades.js";
import { datosIniciales, normalizarDatos, agregarRecurso } from "../web/js/modelo.js";
import { aRegistros, desdeRegistros } from "../web/js/registros.js";
import { runSync } from "../web/js/comun/sync.js";
import { memoria } from "../revisor/avisar.mjs";
import { ejecutar } from "../revisor/novedades.mjs";

const DIA = 864e5;
const obra = (n, extra = {}) => ({
  id: `https://openalex.org/W10${n}`, doi: `https://doi.org/10.1000/x${n}`, display_name: `Paper <i>${n}</i>`, publication_date: "2026-11-28", type: "article",
  authorships: [{ author: { display_name: "Ana Pérez" } }, { author: { display_name: "Luis Gómez" } }],
  primary_location: { source: { display_name: "Computational Psychiatry" } }, open_access: { is_oa: true, oa_url: `https://oa.example/${n}.pdf` },
  abstract_inverted_index: { "We": [0], "model": [1], "learning.": [2] }, ...extra,
});
const rss = (canal, entradas) => `<?xml version="1.0"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015"><title>${canal}</title><author><name>${canal}</name></author>
${entradas.map(([id, titulo, fecha, corto]) => `<entry><id>yt:video:${id}</id><yt:videoId>${id}</yt:videoId><title>${titulo}</title><link rel="alternate" href="https://www.youtube.com/${corto ? "shorts/" : "watch?v="}${id}"/><author><name>${canal}</name></author><published>${fecha}T15:00:00+00:00</published><media:group><media:description>Descripción &amp; más</media:description></media:group></entry>`).join("")}</feed>`;

// ---------- lectura ----------
assert.equal(resumenDeIndice({ "b": [1], "a": [0], "c.": [2] }), "a b c.");
const tema = { id: "f1", tipo: "tema", valor: "computational psychiatry", area: "cbs" };
const leidas = leerOpenAlex({ results: [obra(1), obra(2, { display_name: "" })] }, tema);
assert.equal(leidas.length, 1, "sin título se descarta");
assert.deepEqual({ ...leidas[0] }, {
  id: "oa-W101", tipo: "paper", titulo: "Paper 1", autor: "Ana Pérez, Luis Gómez", fecha: "2026-11-28", anio: "2026", donde: "Computational Psychiatry",
  url: "https://oa.example/1.pdf", doi: "10.1000/x1", acceso: "abierto", resumen: "We model learning.", fuente: "f1", area: "cbs",
});
assert.match(urlOpenAlex(tema, "2026-11-20"), /works\?search=computational%20psychiatry&filter=from_publication_date:2026-11-20,type:article\|preprint\|review&per_page=5/);
assert.match(urlOpenAlex({ tipo: "autor", ref: "https://openalex.org/A55" }, "2026-11-20", "k"), /filter=authorships\.author\.id:A55,from_publication_date.*&api_key=k$/);

const canal = { id: "f2", tipo: "youtube", valor: "@proko", area: "artes" };
const videos = leerRSS(rss("Proko", [["aaa", "Cómo dibujar manos", "2026-12-01"], ["bbb", "Un short", "2026-12-02", true], ["ccc", "Viejo", "2026-10-01"]]), canal, "2026-11-20");
assert.deepEqual(videos.map((v) => v.id), ["yt-aaa"], "sin shorts ni videos viejos");
assert.equal(videos[0].donde, "Proko");
assert.equal(videos[0].resumen, "Descripción & más");
assert.equal(idCanal("https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv"), "UCabcdefghijklmnopqrstuv");
assert.equal(idCanal("@proko"), "");
assert.deepEqual(canalDePagina(`<meta property="og:title" content="Proko &amp; amigos"><link rel="canonical" href="https://www.youtube.com/channel/UC0123456789abcdefghijkl">`), { canal: "UC0123456789abcdefghijkl", nombre: "Proko & amigos" });

// ---------- búsqueda con fuentes falsas ----------
const d = normalizarDatos(datosIniciales());
d.ajustes.seguir.push({ ...tema }, { ...canal }, nuevaFuente({ tipo: "autor", valor: "Nathaniel Daw", ref: "A1", area: "cbs" }), { id: "f4", tipo: "tema", valor: "roto", area: "" });
agregarRecurso(d, { tipo: "paper", titulo: "Paper 3", doi: "10.1000/x3", areas: ["cbs"] }); // ya está en el catálogo
const pedidos = [];
const pedirJSON = async (url) => {
  pedidos.push(url);
  if (url.includes("search=roto")) throw new Error("HTTP 500");
  return url.includes("authorships") ? { results: [obra(1)] } : { results: [obra(1), obra(3)] };
};
const pedirTexto = async (url) => {
  pedidos.push(url);
  if (url.includes("@proko")) return `<link rel="canonical" href="https://www.youtube.com/channel/UC0123456789abcdefghijkl">`;
  return rss("Proko", [["aaa", "Cómo dibujar manos", "2026-12-01"]]);
};
const ahora = new Date("2026-12-06T12:00:00Z");
assert.equal(desdeCuando(d, "2026-12-06"), "2026-11-22", "la primera vez, dos semanas atrás");
let r = await buscarNovedades(d, { pedirJSON, pedirTexto, ahora });
assert.deepEqual(r.nuevas.map((n) => n.id), ["oa-W101", "yt-aaa"], "sin repetir y sin lo que ya está en el catálogo");
assert.deepEqual(r.errores.map((e) => e.fuente), ["f4"]);
assert.ok(pedidos.some((u) => u.includes("channel_id=UC0123456789abcdefghijkl")), "resuelve el canal por su página");
const web = await buscarNovedades(d, { pedirJSON, pedirTexto, ahora, soloWeb: true });
assert.ok(web.errores.some((e) => e.fuente === "f2" && e.motivo === "web"), "en la web YouTube queda para la app nativa");
incorporar(d, r.nuevas);
assert.equal(desdeCuando(d, "2026-12-06"), "2026-12-03", "luego, desde la última búsqueda con margen");
r = await buscarNovedades(d, { pedirJSON, pedirTexto, ahora });
assert.equal(r.nuevas.length, 0, "lo ya propuesto no vuelve");

// ---------- decisiones ----------
const rec = aceptarNovedad(d, "oa-W101");
assert.equal(rec.enBandeja, true);
assert.deepEqual(rec.areas, ["cbs"]);
assert.equal(rec.resumen, "We model learning.");
assert.equal(d.novedades.find((n) => n.id === "oa-W101").estado, "agregada");
assert.equal(d.novedades.find((n) => n.id === "oa-W101").resumen, undefined, "la marca queda liviana");
descartarNovedad(d, "yt-aaa");
assert.equal(novedadesNuevas(d).length, 0);
const viejo = Date.now() + 121 * DIA;
assert.deepEqual(podar(d, viejo).sort(), ["oa-W101", "yt-aaa"]);

// La colección viaja en los registros.
const d2 = normalizarDatos(datosIniciales());
d2.novedades.push({ id: "oa-W9", estado: "nueva", titulo: "X", encontrada: 1 });
assert.equal(desdeRegistros(aRegistros(d2).map((x) => ({ ...x, updatedAt: 1 }))).novedades[0].id, "oa-W9");

// ---------- revisión semanal con un repo falso ----------
const repo = { archivo: null, sha: 0, async get() { return this.archivo ? { text: this.archivo, sha: String(this.sha) } : null; },
  async put(text, sha) { if (this.archivo && sha !== String(this.sha)) throw Object.assign(new Error("conflict"), { code: "CONFLICT" }); this.archivo = text; this.sha++; } };
const app = memoria();
const datosApp = normalizarDatos(datosIniciales());
datosApp.ajustes.seguir.push({ ...tema });
Object.assign(datosApp.ajustes, { ntfyTema: "mateo-x", avisoNovedades: true });
await app.putRecords(aRegistros(datosApp).map((x) => ({ ...x, updatedAt: 1000, dev: "pc", deleted: false })));
await runSync({ store: app, gh: repo, getPassphrase: async () => "clave" });

const enviados = [];
const fetchFn = async (url, op = {}) => {
  if (url.includes("ntfy")) { enviados.push(JSON.parse(op.body)); return { ok: true }; }
  return { ok: true, json: async () => ({ results: [obra(7)] }), text: async () => "" };
};
const t0 = Date.parse("2026-12-06T11:41:00Z");
let res = await ejecutar({ gh: repo, clave: "clave", ahora: () => t0, fetchFn, urlApp: "https://x.github.io/paideia-app/" });
assert.equal(res.nuevas, 1);
assert.equal(enviados.length, 1);
assert.equal(enviados[0].title, "Paideia · 1 novedad");
assert.equal(enviados[0].click, "https://x.github.io/paideia-app/#novedades");
assert.ok(!JSON.stringify(enviados[0]).includes("Paper"), "el aviso no dice qué llegó");
res = await ejecutar({ gh: repo, clave: "clave", ahora: () => t0 + DIA, fetchFn });
assert.equal(res.nuevas, 0, "una vez por semana");
res = await ejecutar({ gh: repo, clave: "clave", ahora: () => t0 + DIA, fetchFn, forzar: true });
assert.equal(res.nuevas, 0, "forzada, pero nada nuevo");

// La app recibe la novedad al sincronizar y puede pasarla a la bandeja.
await runSync({ store: app, gh: repo, getPassphrase: async () => "clave" });
const enApp = normalizarDatos(desdeRegistros((await app.getAllRecords()).filter((x) => !x.deleted)));
assert.deepEqual(novedadesNuevas(enApp).map((n) => n.titulo), ["Paper 7"]);
assert.equal(enApp.ajustes.ntfyTema, "mateo-x", "la revisión no toca los ajustes");
console.log("OK · novedades");

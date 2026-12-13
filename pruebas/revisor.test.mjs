// Prueba del aviso de repaso por ntfy con un repositorio falso en memoria.
import assert from "node:assert/strict";
import { memoria, ejecutar, decidir, horaLocal, rotosEnMisRutas, decidirEnlaces } from "../revisor/avisar.mjs";
import { runSync } from "../web/js/comun/sync.js";
import { aRegistros } from "../web/js/registros.js";
import { datosIniciales, normalizarDatos } from "../web/js/modelo.js";
import { guardarConcepto } from "../web/js/estudio.js";

const repo = { archivo: null, sha: 0, async get() { return this.archivo ? { text: this.archivo, sha: String(this.sha) } : null; },
  async put(text, sha) { if (this.archivo && sha !== String(this.sha)) throw Object.assign(new Error("conflict"), { code: "CONFLICT" }); this.archivo = text; this.sha++; } };

// Lo que tendría la app: dos conceptos definidos (→ 2 tarjetas nuevas) y ntfy configurado para las 19:00.
const d = normalizarDatos(datosIniciales());
Object.assign(d.ajustes, { ntfyTema: "mateo-paideia-x", avisoRepaso: true, horaAviso: "19:00" });
guardarConcepto(d, { termino: "Refuerzo", definicion: "Aumenta la conducta." });
guardarConcepto(d, { termino: "Castigo", definicion: "Disminuye la conducta." });
const app = memoria();
await app.putRecords(aRegistros(d).map((r) => ({ ...r, updatedAt: 1000, dev: "pc", deleted: false })));
await runSync({ store: app, gh: repo, getPassphrase: async () => "clave de prueba" });

assert.deepEqual(horaLocal(Date.parse("2026-12-06T00:30:00Z")), { fecha: "2026-12-05", hora: 19 });
assert.equal(decidir(d, null, Date.parse("2026-12-05T20:00:00Z")), null, "15:00 en Bogotá: todavía no");
assert.equal(decidir(d, null, Date.parse("2026-12-06T04:00:00Z")), null, "23:00: ya pasó el margen");

const enviados = [];
const fetchFn = async (url, op) => { enviados.push({ url, cuerpo: JSON.parse(op.body) }); return { ok: true }; };
const ahora = () => Date.parse("2026-12-06T00:30:00Z"); // 19:30 en Bogotá
let r = await ejecutar({ gh: repo, clave: "clave de prueba", ahora, fetchFn, urlApp: "https://x.github.io/paideia-app/" });
assert.equal(r.mandado, true);
assert.equal(enviados.length, 1);
assert.equal(enviados[0].cuerpo.title, "Paideia · 2 tarjetas para repasar");
assert.ok(!JSON.stringify(enviados[0].cuerpo).includes("Refuerzo"), "el aviso no lleva contenido");
assert.equal(enviados[0].cuerpo.click, "https://x.github.io/paideia-app/#repaso");
r = await ejecutar({ gh: repo, clave: "clave de prueba", ahora: () => Date.parse("2026-12-06T01:30:00Z"), fetchFn });
assert.equal(r.mandado, false, "un solo aviso por día");
assert.equal(enviados.length, 1);

// La marca del aviso sobrevive a que la app vuelva a guardar (colección interna "config").
await runSync({ store: app, gh: repo, getPassphrase: async () => "clave de prueba" });
const marca = (await app.getAllRecords()).find((x) => x.col === "config" && x.id === "aviso-repaso");
assert.equal(marca?.fecha, "2026-12-05");

// 0.9 · Enlaces, DOI e ISBN rotos en tus rutas (informe de los lunes).
{
  const d2 = normalizarDatos(datosIniciales());
  d2.recursos.push({ id: "r1", titulo: "A", url: "https://a.org/x/" }, { id: "r2", titulo: "B", doi: "10.1/ABC" }, { id: "r3", titulo: "C", isbn: "978-0-306-40615-7" }, { id: "r4", titulo: "D", url: "https://ok.org" });
  d2.rutas.push({ id: "ru1", nombre: "Uno", estado: "activa", modulos: [{ pasos: [{ id: "p1", recursoId: "r1" }, { id: "p2", recursoId: "r2" }, { id: "p4", recursoId: "r4" }] }] });
  d2.rutas.push({ id: "ru2", nombre: "Dos", estado: "terminada", modulos: [{ pasos: [{ id: "p3", recursoId: "r3" }] }] });
  d2.rutas.push({ id: "ru3", nombre: "Tres", estado: "por-empezar", modulos: [{ pasos: [{ id: "p5", recursoId: "r3" }] }] });
  const inf = { fecha: "2026-12-14", rotos: [{ url: "https://a.org/x" }, { url: "https://doi.org/10.1/abc", doi: "10.1/abc" }, { url: "", isbn: "9780306406157" }, { url: "https://otra.org" }] };
  assert.equal(rotosEnMisRutas(d2, inf).length, 3);
  Object.assign(d2.ajustes, { ntfyTema: "t", avisoEnlaces: true });
  const lunes10 = Date.parse("2026-12-14T15:00:00Z");
  const av = decidirEnlaces(d2, inf, null, lunes10);
  assert.equal(av.titulo, "Paideia · 3 enlaces no responden");
  assert.match(av.mensaje, /2 rutas tuyas/);
  assert.equal(decidirEnlaces(d2, inf, "2026-12-14", lunes10), null, "una vez por informe");
  assert.equal(decidirEnlaces(d2, inf, null, Date.parse("2026-12-14T08:00:00Z")), null, "3 a. m.: no");
  assert.equal(decidirEnlaces(d2, inf, null, Date.parse("2026-12-22T15:00:00Z")), null, "informe viejo");
  assert.equal(decidirEnlaces({ ...d2, ajustes: { ...d2.ajustes, avisoEnlaces: false } }, inf, null, lunes10), null);
  // De punta a punta: el aviso de enlaces se marca aparte del de repaso.
  const repo2 = { archivo: null, sha: 0, get: repo.get, put: repo.put };
  const app2 = memoria();
  await app2.putRecords(aRegistros(d2).map((r) => ({ ...r, updatedAt: 1000, dev: "pc", deleted: false })));
  await runSync({ store: app2, gh: repo2, getPassphrase: async () => "k" });
  const env2 = [];
  const f2 = async (url, op) => { env2.push(JSON.parse(op.body)); return { ok: true }; };
  let r2 = await ejecutar({ gh: repo2, clave: "k", ahora: () => lunes10, fetchFn: f2, informeEnlaces: async () => inf });
  assert.deepEqual(r2.avisos, ["aviso-enlaces"]);
  r2 = await ejecutar({ gh: repo2, clave: "k", ahora: () => lunes10 + 3600e3, fetchFn: f2, informeEnlaces: async () => inf });
  assert.equal(r2.mandado, false);
  assert.equal(env2.length, 1);
}

// Contraseña equivocada → error con código
await assert.rejects(() => ejecutar({ gh: repo, clave: "otra", ahora, fetchFn }), (e) => e.code === "WRONG_KEY" || /clave|contrase|decrypt/i.test(e.message));
console.log("OK");

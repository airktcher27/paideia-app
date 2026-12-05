// Prueba del aviso de repaso por ntfy con un repositorio falso en memoria.
import assert from "node:assert/strict";
import { memoria, ejecutar, decidir, horaLocal } from "../revisor/avisar.mjs";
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

// Contraseña equivocada → error con código
await assert.rejects(() => ejecutar({ gh: repo, clave: "otra", ahora, fetchFn }), (e) => e.code === "WRONG_KEY" || /clave|contrase|decrypt/i.test(e.message));
console.log("OK");

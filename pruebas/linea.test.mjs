// Pruebas de la línea de tiempo (fase 3).
import assert from "node:assert/strict";
import { datosIniciales, normalizarDatos } from "../web/js/modelo.js";
import { aRegistros, desdeRegistros } from "../web/js/registros.js";
import { SEMILLAS_LINEA, elementosLinea, guardarElemento, ocultarSemilla, empacar, textoFechas, anioDe } from "../web/js/linea.js";

const d = normalizarDatos(datosIniciales());
assert.equal(new Set(SEMILLAS_LINEA.map((x) => x.id)).size, SEMILLAS_LINEA.length, "ids únicos");
for (const x of SEMILLAS_LINEA) {
  assert.ok(d.areas.some((a) => a.id === x.areas[0]), `área de ${x.titulo}`);
  if (x.hasta !== null) assert.ok(x.hasta >= x.desde, `fechas de ${x.titulo}`);
  if (x.tipo === "persona" && x.hasta) assert.ok(x.hasta - x.desde < 105, `vida de ${x.titulo}`);
}
const n0 = elementosLinea(d).length;
assert.equal(n0, SEMILLAS_LINEA.length);
// El catálogo suma recursos con año, sin duplicar semillas
d.recursos.push({ id: "r1", titulo: "Crimen y castigo", autor: "Fiódor Dostoievski", anio: "1866", areas: ["literatura"] });
d.recursos.push({ id: "r2", titulo: "Statistical Rethinking", autor: "Richard McElreath", anio: "2020", areas: ["cbs"] });
assert.equal(elementosLinea(d).length, n0 + 1);
assert.equal(elementosLinea(d, { catalogo: false }).length, n0);
// Ocultar y corregir semillas, agregar propios
const nietzsche = SEMILLAS_LINEA.find((x) => x.titulo === "Friedrich Nietzsche");
ocultarSemilla(d, nietzsche.id);
assert.ok(!elementosLinea(d).some((x) => x.id === nietzsche.id));
const kant = SEMILLAS_LINEA.find((x) => x.titulo.startsWith("La genealogía"));
guardarElemento(d, { tipo: "obra", titulo: "La genealogía de la moral (Nietzsche)", desde: 1887, hasta: "", areas: ["filosofia"], nota: "corregida", semillaDe: kant.id });
assert.equal(elementosLinea(d).filter((x) => x.titulo.startsWith("La genealogía")).length, 1, "la corrección reemplaza la semilla");
guardarElemento(d, { tipo: "evento", titulo: "Muerte de Sócrates", desde: -399, areas: ["filosofia"] });
assert.equal(elementosLinea(d, { areas: ["filosofia"] })[0].titulo, "Muerte de Sócrates");
assert.equal(textoFechas({ tipo: "evento", desde: -399 }), "399 a. C.");
assert.equal(textoFechas({ tipo: "persona", desde: 1959, hasta: null }, 2026), "n. 1959");
assert.equal(anioDe("c. 1887"), 1887);
// Empacar: dos elementos que se pisan quedan en filas distintas
const { elementos, filas } = empacar([{ tipo: "obra", titulo: "Una obra larga", desde: 1900 }, { tipo: "obra", titulo: "Otra", desde: 1901 }], { escala: 3, inicio: 1890, hoy: 2026 });
assert.equal(filas, 2);
assert.notEqual(elementos[0].fila, elementos[1].fila);
// Viaja por los registros
const v = normalizarDatos(desdeRegistros(aRegistros(d)));
assert.equal(v.linea.length, 2);
assert.deepEqual(v.ajustes.lineaOcultas, [nietzsche.id]);
console.log(`OK · ${SEMILLAS_LINEA.length} semillas`);

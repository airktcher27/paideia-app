import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
globalThis.crypto ??= (await import('node:crypto')).webcrypto;
const { leerRutaMarkdown } = await import('../web/js/rutas-md.js');
const M = await import('../web/js/modelo.js');
const { aRegistros, desdeRegistros } = await import('../web/js/registros.js');

const d = M.datosIniciales();
for (const f of ['cbs','filosofia','psicologia','artes','historia','politica','programacion','idiomas','literatura']) {
  const { ruta } = leerRutaMarkdown(readFileSync(new URL(`../web/rutas/${f}.md`, import.meta.url), 'utf8'));
  M.crearRutaDesde(d, ruta, { estado: f === 'cbs' || f === 'psicologia' ? 'activa' : 'por-empezar', semilla: f });
}
console.log('rutas', d.rutas.length, 'recursos', d.recursos.length, 'áreas', d.areas.length);
assert.equal(d.areas.length, 9, 'no se crean áreas extra');
// McKinney aparece en cbs y programación: un solo recurso
const mck = d.recursos.filter(r => /Python for Data Analysis/.test(r.titulo));
console.log('McKinney recursos:', mck.map(r => r.titulo));
const cbs = d.rutas[0];
let res = M.resumenRuta(d, cbs);
assert.equal(res.hechos, 0); assert.ok(res.siguiente);
M.marcarPaso(d, res.siguiente.paso.id, true, { comprension: 3 });
res = M.resumenRuta(d, cbs);
assert.equal(res.hechos, 1);
M.registrarSesion(d, { minutos: 50, rutaId: cbs.id, pasoId: res.siguiente.paso.id });
const cal = M.calendario(d, 4);
assert.equal(cal.length, 4); assert.equal(cal[0].dias.length, 7);
const hoyMin = M.minutosPorDia(d).get(cal[3].dias.find(x=>!x.futuro && x.minutos)?.iso);
console.log('minutos hoy', hoyMin, 'ritmo', M.ritmoSemanal(d), 'fecha est', M.fechaEstimada(d, cbs));
// registros ida y vuelta
const regs = aRegistros(d);
const d2 = M.normalizarDatos(desdeRegistros(regs));
assert.equal(d2.rutas.length, 9); assert.equal(Object.keys(d2.progreso).length, 1);
// biblioteca
const n = M.importarDeBiblioteca(d, { obras: [{ id: 'o1', titulo: 'Ana Karénina', autores: ['León Tolstói'] }], ediciones: [{ id: 'e1', obra: 'o1', isbn: '9788491050155', editorial: 'Alba' }], rutas: [{ id: 'r1', nombre: 'Rusos', categoria: 'Literatura', pasos: [{ tipo: 'obra', ref: 'o1', hecho: true }, { tipo: 'texto', texto: 'Leer el prólogo' }] }] });
assert.equal(n, 1);
const rb = d.rutas.at(-1); assert.deepEqual(rb.areas, ['literatura']);
assert.ok(M.pasoHecho(d, rb.modulos[0].pasos[0].id));
console.log('Ana Karénina dedupe:', d.recursos.filter(r => /Karénina/.test(r.titulo)).length);
console.log('OK');

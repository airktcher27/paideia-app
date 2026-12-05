import { readFileSync, readdirSync } from 'node:fs';
import { leerRutaMarkdown, escribirRutaMarkdown, leerDuracion, leerPaso } from '../web/js/rutas-md.js';
import assert from 'node:assert/strict';

assert.equal(leerDuracion('45 min'), 45);
assert.equal(leerDuracion('1 h'), 60);
assert.equal(leerDuracion('1,5 h'), 90);
assert.equal(leerDuracion('2 h 30 min'), 150);
assert.equal(leerDuracion('autor'), null);
const p = leerPaso('- [libro] Título largo — caps 1 a 3 · 4 h · autor: Wes McKinney · url:https://wesmckinney.com/book/ · idioma: inglés · opcional');
assert.equal(p.tipo, 'libro'); assert.equal(p.titulo, 'Título largo'); assert.equal(p.nota, 'caps 1 a 3');
assert.equal(p.minutos, 240); assert.equal(p.recurso.url, 'https://wesmckinney.com/book/'); assert.equal(p.opcional, true);
const r = leerPaso('- [repaso] array, DataFrame, groupby');
assert.deepEqual(r.terminos, ['array', 'DataFrame', 'groupby']);

const dir = new URL('../web/rutas/', import.meta.url);
let total = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.md'))) {
  const txt = readFileSync(new URL(f, dir), 'utf8');
  const { ruta, avisos } = leerRutaMarkdown(txt);
  const pasos = ruta.modulos.reduce((n, m) => n + m.pasos.length, 0);
  const min = ruta.modulos.flatMap((m) => m.pasos).reduce((n, x) => n + (x.minutos || 0), 0);
  const sinDur = ruta.modulos.flatMap((m) => m.pasos).filter((x) => !x.minutos && !['repaso','control'].includes(x.tipo)).map(x=>x.titulo);
  console.log(`${f.padEnd(18)} ${ruta.modulos.length} módulos · ${String(pasos).padStart(2)} pasos · ${Math.round(min/60)} h · áreas ${ruta.areas.join('/')} ${avisos.length ? 'AVISOS ' + avisos.join(' | ') : ''}`);
  if (sinDur.length) console.log('   sin duración:', sinDur);
  assert.ok(ruta.nombre && ruta.modulos.length >= 4 && !avisos.length, f);
  // ida y vuelta
  const md = escribirRutaMarkdown({ ...ruta, modulos: ruta.modulos.map(m => ({ ...m, pasos: m.pasos.map(x => ({...x})) })) }, { recursoDe: () => null });
  const otra = leerRutaMarkdown(md).ruta;
  assert.equal(otra.modulos.length, ruta.modulos.length, 'ida y vuelta ' + f);
  total += pasos;
}
console.log('OK, pasos totales:', total);

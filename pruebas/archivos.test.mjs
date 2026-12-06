import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const M = await import('../web/js/modelo.js');
const { leerRutaMarkdown } = await import('../web/js/rutas-md.js');
const { SEMILLAS } = await import('../web/js/semillas.js');
const { emparejar, vincular, apellidosDe, partesDeArchivo } = await import('../web/js/archivos.js');

assert.deepEqual(apellidosDe('Jean Laplanche y Jean-Bertrand Pontalis'), ['laplanche', 'pontalis']);
assert.deepEqual(apellidosDe('Peggy Seriès (ed.)'), ['series']);
assert.deepEqual(partesDeArchivo('CBS/Parte 1/Wes McKinney - Python for Data Analysis.pdf'), { carpeta: 'CBS/Parte 1', nombre: 'Wes McKinney - Python for Data Analysis', autor: 'Wes McKinney', titulo: 'Python for Data Analysis' });

const d = M.datosIniciales();
for (const s of SEMILLAS) M.crearRutaDesde(d, leerRutaMarkdown(readFileSync(new URL(`../web/${s.archivo}`, import.meta.url), 'utf8')).ruta, { semilla: s.id });
const archivos = [
  'CBS/Parte 1/Wes McKinney - Python for Data Analysis 3.ª ed..pdf',
  'CBS/Parte 1/Simmons, Nelson y Simonsohn (2011), False-positive psychology.pdf',
  'Psicología/Parte 1/American Psychiatric Association - DSM-5. Manual diagnóstico y estadístico de los trastornos mentales.pdf',
  'Psicología/Parte 2/Jean-Michel Quinodoz - Reading Freud.pdf',
  'Psicología/Parte 2/Sigmund Freud - Lo inconciente 1915.pdf',
  'Psicología/Parte 2/Sigmund Freud - Pulsiones y destinos de pulsión 1915.pdf',
  'Psicología/Parte 2/Melanie Klein - Notes on some schizoid mechanisms.pdf',
];
const { nuevos, dudosos } = emparejar(d, archivos);
const a = Object.fromEntries(nuevos.map((x) => [x.rel.split('/').pop(), x.recurso.titulo]));
assert.match(a['Wes McKinney - Python for Data Analysis 3.ª ed..pdf'], /Python for Data Analysis/);
assert.match(a['American Psychiatric Association - DSM-5. Manual diagnóstico y estadístico de los trastornos mentales.pdf'], /DSM-5-TR/);
assert.equal(a['Jean-Michel Quinodoz - Reading Freud.pdf'], 'Leer a Freud', 'traducción: único libro del autor en esa parte');
assert.equal(a['Sigmund Freud - Lo inconciente 1915.pdf'], a['Sigmund Freud - Pulsiones y destinos de pulsión 1915.pdf'], 'dos archivos, un recurso');
assert.deepEqual(dudosos.map((x) => x.rel.split('/').pop()), ['Melanie Klein - Notes on some schizoid mechanisms.pdf']);
assert.match(dudosos[0].candidatos[0].autor, /Klein/);
for (const x of nuevos) vincular(x.recurso, x.rel);
assert.equal(emparejar(d, archivos).nuevos.length, 0, 'no vuelve a vincular lo ya vinculado');
const d2 = M.datosIniciales();
M.crearRutaDesde(d2, leerRutaMarkdown(readFileSync(new URL('../web/rutas/cbs-1.md', import.meta.url), 'utf8')).ruta, { semilla: 'cbs-1' });
const r2 = emparejar(d2, ['CBS/Parte 1/Wes McKinney - Python for Data Analysis 3.ª ed..pdf', 'CBS/Parte 2/Daw 2011 Trial-by-trial data analysis using computational models.pdf']);
assert.equal(r2.nuevos.length, 1); assert.equal(r2.dudosos.length, 0); assert.equal(r2.esperan.length, 1, 'la parte 2 aún no está');
console.log('archivos: ok');

import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
globalThis.crypto ??= (await import('node:crypto')).webcrypto;
const { leerRutaMarkdown, escribirRutaMarkdown } = await import('../web/js/rutas-md.js');
const M = await import('../web/js/modelo.js');
const { SEMILLAS, siguienteSemilla, semillaPorId } = await import('../web/js/semillas.js');
const { aRegistros, desdeRegistros } = await import('../web/js/registros.js');

// Las 47 semillas: cuatro partes por serie (diez en Psicología, cinco en Telefonía IP), encadenadas con «requiere».
assert.equal(SEMILLAS.length, 47);
assert.equal(SEMILLAS.filter((s) => s.area === 'telefonia').length, 5);
assert.equal(SEMILLAS.filter((s) => s.area === 'psicologia').length, 10);
assert.ok(SEMILLAS.every((s) => s.partes === SEMILLAS.filter((x) => x.area === s.area).length), 'cada semilla sabe cuántas partes tiene su serie');
const leidas = new Map(SEMILLAS.map((s) => [s.id, leerRutaMarkdown(readFileSync(new URL(`../web/${s.archivo}`, import.meta.url), 'utf8')).ruta]));
for (const s of SEMILLAS) {
  const r = leidas.get(s.id);
  assert.equal(r.serie, s.serie, `${s.id}: serie`);
  assert.equal(r.parte, s.parte, `${s.id}: parte`);
  assert.ok(r.nombre.startsWith(`${s.serie} ${s.parte} · `), `${s.id}: nombre «${r.nombre}»`);
  if (s.parte > 1) assert.deepEqual(r.requiere, [leidas.get(`${s.area}-${s.parte - 1}`).nombre], `${s.id}: requiere la parte anterior`);
  else assert.deepEqual(r.requiere, []);
}
assert.equal(siguienteSemilla('cbs-1').id, 'cbs-2');
assert.equal(siguienteSemilla('cbs-4'), null);
assert.equal(siguienteSemilla('psicologia-4').id, 'psicologia-5');
assert.equal(siguienteSemilla('psicologia-10'), null);
assert.equal(siguienteSemilla('telefonia-4').id, 'telefonia-5');
assert.equal(siguienteSemilla('telefonia-5'), null);
assert.equal(semillaPorId('cbs'), null, 'las semillas de la 0.3 ya no existen');

// Ida y vuelta: exportar una ruta e importarla de nuevo conserva serie, parte y requiere.
const p2 = leidas.get('politica-2');
const otra = leerRutaMarkdown(escribirRutaMarkdown(p2)).ruta;
assert.deepEqual([otra.serie, otra.parte, otra.requiere], [p2.serie, p2.parte, p2.requiere]);

const d = M.datosIniciales();
for (const s of SEMILLAS) M.crearRutaDesde(d, leidas.get(s.id), { estado: s.activa ? 'activa' : 'por-empezar', semilla: s.id });
console.log('rutas', d.rutas.length, 'recursos', d.recursos.length, 'áreas', d.areas.length);
assert.equal(d.areas.length, 9, 'no se crean áreas extra');
const cbs = d.rutas.find((r) => r.semilla === 'cbs-1');
assert.equal(cbs.serie, 'CBS'); assert.equal(cbs.parte, 1);
// Un mismo libro en dos partes (Genealogía de la moral en Filosofía 2 y 4) es un solo recurso.
assert.equal(d.recursos.filter((r) => r.isbn === '9788420650920').length, 1);
let res = M.resumenRuta(d, cbs);
assert.equal(res.hechos, 0); assert.ok(res.siguiente);
M.marcarPaso(d, res.siguiente.paso.id, true, { comprension: 3 });
res = M.resumenRuta(d, cbs);
assert.equal(res.hechos, 1);
M.registrarSesion(d, { minutos: 50, rutaId: cbs.id, pasoId: res.siguiente.paso.id });
const cal = M.calendario(d, 4);
assert.equal(cal.length, 4); assert.equal(cal[0].dias.length, 7);
const minAntes = [...M.minutosPorDia(d).values()].reduce((a, b) => a + b, 0);
console.log('minutos', minAntes, 'ritmo', M.ritmoSemanal(d), 'fecha est', M.fechaEstimada(d, cbs));
// registros ida y vuelta
const d2 = M.normalizarDatos(desdeRegistros(aRegistros(d)));
assert.equal(d2.rutas.length, 47); assert.equal(Object.keys(d2.progreso).length, 1);
assert.equal(d2.rutas.find((r) => r.semilla === 'politica-3').requiere[0], leidas.get('politica-2').nombre);

// Biblioteca: con un respaldo real (pruebas/datos/biblioteca-muestra.json, que no se sube al repo público) se prueba todo;
// sin él, con una muestra pequeña de libros que aparecen en las rutas.
const muestra = new URL('./datos/biblioteca-muestra.json', import.meta.url);
const bib = existsSync(muestra) ? JSON.parse(readFileSync(muestra, 'utf8')).datos : {
  obras: [
    { id: 'b1', titulo: 'Crimen y castigo', autores: ['Fiódor Dostoievski'], categoria: 'Literatura', estado: 'terminado' },
    { id: 'b2', titulo: 'Demian', autores: ['Hermann Hesse'], categoria: 'Literatura', estado: 'leyendo' },
    { id: 'b3', titulo: 'Así habló Zaratustra : un libro para todos y para nadie - 3. edición', autores: [], categoria: 'Filosofía-Teoría Politica', estado: null },
    { id: 'b4', titulo: 'Realismo Capitalista', autores: ['Mark Fisher'], categoria: 'Filosofía-Teoría Politica', estado: 'terminado' },
    { id: 'b5', titulo: 'Leer es Resistir', autores: ['Mario Mendoza'], categoria: 'Literatura', estado: null },
    { id: 'b6', titulo: 'El cerebro matemático', autores: ['Dehaene'], categoria: 'Ciencia', estado: null },
    ...['Los Miserables', 'El Gran Gatsby', 'La broma', 'Historia del ojo', 'Una vez al año'].map((t, i) => ({ id: `x${i}`, titulo: t, autores: ['Autor'], categoria: 'Literatura', estado: null })),
  ],
  ediciones: [
    { id: 'e1', obra: 'b1', isbn: '9788420665658', editorial: 'Alianza Editorial', portada: 'https://covers.openlibrary.org/b/id/1-M.jpg' },
    { id: 'e2', obra: 'b2', isbn: '9788420674360', editorial: 'Alianza' },
    { id: 'e3', obra: 'b3', isbn: '9788420650913', editorial: 'Alianza Editorial' },
    { id: 'e4', obra: 'b4', isbn: '9789586657297', editorial: 'Caja Negra', portada: 'data:image/jpeg;base64,AAAA' },
    { id: 'e5', obra: 'b5', isbn: '9786287611184', editorial: 'Planeta' },
    { id: 'e6', obra: 'b6', isbn: '9789876296212', editorial: 'Cellet' },
  ],
  rutas: [],
};
const r = M.importarDeBiblioteca(d, bib);
console.log('biblioteca', r);
assert.equal(r.rutas, 0);
assert.ok(r.nuevas >= 5, 'entran los libros que no están en ninguna ruta');
assert.ok(d.recursos.filter((x) => x.biblioteca).length >= bib.obras.length - 1, 'todas las obras quedan enlazadas');
assert.ok(r.pasos >= 2, 'los libros leídos marcan pasos');
assert.equal(d.areas.length, 9, 'las categorías de Biblioteca caen en las áreas de Paideia');
const crimen = d.recursos.find((x) => x.isbn === '9788420665658');
assert.equal(crimen.estado, 'hecho');
assert.ok(crimen.biblioteca);
const demian = d.recursos.find((x) => x.isbn === '9788420674360');
assert.equal(demian.estado, 'en-curso');
const lit2 = d.rutas.find((x) => x.semilla === 'literatura-2');
const pasoCrimen = M.todosLosPasos(lit2).find(({ paso }) => paso.recursoId === crimen.id).paso;
assert.ok(M.pasoHecho(d, pasoCrimen.id));
assert.equal(d.progreso[pasoCrimen.id].hechoEn, null, 'no suma minutos al calendario');
assert.equal([...M.minutosPorDia(d).values()].reduce((a, b) => a + b, 0), minAntes);
const zaratustra = d.recursos.find((x) => x.isbn === '9788420650913');
assert.equal(zaratustra.titulo, 'Así habló Zaratustra — prólogo y primera parte'.split(' — ')[0], 'el título de la ruta se conserva');
const fisher = d.recursos.find((x) => x.isbn === '9789586657297');
assert.equal(fisher.estado, 'hecho');
assert.ok(d.recursos.find((x) => /Leer es resistir/i.test(x.titulo) && x.isbn === '9786287611184'));
assert.ok(!d.recursos.some((x) => x.portada?.startsWith('data:')), 'sin portadas incrustadas pesadas');
// Volver a importar no duplica nada.
const n0 = d.recursos.length;
const r2 = M.importarDeBiblioteca(d, bib);
assert.equal(d.recursos.length, n0); assert.equal(r2.nuevas, 0); assert.equal(r2.pasos, 0);
// Una ruta de Biblioteca con pasos hechos.
const r3 = M.importarDeBiblioteca(d, { obras: [{ id: 'o1', titulo: 'Ana Karénina', autores: ['León Tolstói'] }], ediciones: [{ id: 'e1', obra: 'o1', isbn: '9788484288442', editorial: 'Alba' }], rutas: [{ id: 'r1', nombre: 'Rusos', categoria: 'Literatura', pasos: [{ tipo: 'obra', ref: 'o1', hecho: true }, { tipo: 'texto', texto: 'Leer el prólogo' }] }] });
assert.equal(r3.rutas, 1);
const rb = d.rutas.at(-1); assert.deepEqual(rb.areas, ['literatura']);
assert.ok(M.pasoHecho(d, rb.modulos[0].pasos[0].id));
console.log('Ana Karénina dedupe:', d.recursos.filter((x) => /Kar[ée]nina/.test(x.titulo)).length);
console.log('OK');

// Actualizar una ruta inicial a su versión nueva conserva el avance de los pasos que siguen.
{
  const v1 = `# Prueba 1 · Versiones
área: CBS
serie: Prueba
parte: 1

## Módulo 1 · Uno
- [libro] Libro A — capítulos 1 a 3 · 2 h · autor: A
- [libro] Libro B · 1 h · autor: B
- [actividad] Ejercicio que se va · 30 min

## Módulo 2 · Dos
- [video] Video C · 1 h
`;
  const v2 = v1.replace('Libro A — capítulos 1 a 3 · 2 h', 'Libro A — capítulos 1 a 5 · 4 h')
    .replace('- [actividad] Ejercicio que se va · 30 min\n', '- [libro] Libro nuevo · 3 h\n');
  const dd = M.datosIniciales();
  const l1 = leerRutaMarkdown(v1).ruta; const l2 = leerRutaMarkdown(v2).ruta;
  const { ruta } = M.crearRutaDesde(dd, l1, { semilla: 'prueba-1' });
  assert.equal(M.rutaDesactualizada(ruta, l1), false);
  assert.equal(M.rutaDesactualizada(ruta, l2), true);
  const [a, b, ej] = ruta.modulos[0].pasos; const c = ruta.modulos[1].pasos[0];
  M.marcarPaso(dd, a.id, true); M.marcarPaso(dd, ej.id, true); M.marcarPaso(dd, c.id, true);
  const idRuta = ruta.id; const idMod = ruta.modulos[0].id;
  const x = M.actualizarRutaDesde(dd, ruta, l2);
  assert.equal(ruta.id, idRuta); assert.equal(ruta.modulos[0].id, idMod);
  const nuevos = ruta.modulos[0].pasos;
  assert.equal(nuevos[0].id, a.id, 'mismo libro con otros capítulos conserva el id');
  assert.equal(nuevos[0].nota, 'capítulos 1 a 5');
  assert.ok(M.pasoHecho(dd, nuevos[0].id));
  assert.equal(nuevos[1].id, b.id);
  assert.equal(nuevos[2].titulo, 'Libro nuevo'); assert.ok(!M.pasoHecho(dd, nuevos[2].id));
  assert.ok(M.pasoHecho(dd, ruta.modulos[1].pasos[0].id), 'el módulo 2 conserva su avance');
  const ant = ruta.modulos.at(-1);
  assert.equal(ant.nombre, 'De la versión anterior');
  assert.deepEqual(ant.pasos.map((p) => p.id), [ej.id], 'el paso retirado con avance se guarda aparte');
  assert.ok(ant.pasos[0].opcional);
  assert.deepEqual([x.conservados, x.guardados], [3, 1]);
  assert.equal(M.rutaDesactualizada(ruta, l2), false);
  // Una segunda actualización no duplica el módulo de la versión anterior.
  M.actualizarRutaDesde(dd, ruta, l2);
  assert.equal(ruta.modulos.filter((m) => m.deVersionAnterior).length, 1);
  assert.equal(ruta.modulos.at(-1).pasos.length, 1);
}
console.log('actualizar rutas: ok');

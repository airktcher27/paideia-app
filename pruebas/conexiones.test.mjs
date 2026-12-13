// Conexiones con tus otras apps: recurso → referencia de Biblioteca (y colección de Tesis), ficha → nota de Notas,
// el paquete que la app nativa le pasa a Paideia web, y los libros leídos en Biblioteca que marcan pasos solos.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const X = await import('../web/js/conexiones.js');
const M = await import('../web/js/modelo.js');
const R = await import('../web/js/referencias.js');
const { leerRutaMarkdown } = await import('../web/js/rutas-md.js');

// El módulo de citas compartido es copia idéntica del de Biblioteca y Tesis: aquí solo se comprueba que carga y que
// arma la referencia; los arreglos se hacen en los tres a la vez.
const libro = { id: 'rec-1', tipo: 'libro', titulo: 'Realidad y juego', autor: 'Donald W. Winnicott', anio: '1971', editorial: 'Gedisa', idioma: 'español', isbn: '978-84-7432-010-4' };
const datos = X.referenciaDeRecurso(libro);
assert.equal(datos.tipo, 'libro');
assert.deepEqual(datos.autores.map((a) => a.apellido), ['Winnicott']);
assert.equal(datos.editorial, 'Gedisa');
assert.equal(datos.idioma, 'es');
assert.equal(datos.paideia, 'rec-1');
assert.match(R.apaTexto(R.nuevaReferencia(datos, { id: 'x' })), /^Winnicott, D\. W\. \(1971\)\. Realidad y juego\. Gedisa\./);

assert.equal(X.referenciaDeRecurso({ ...libro, tipo: 'artículo', editorial: 'Psychological Review' }).revista, 'Psychological Review');
assert.equal(X.referenciaDeRecurso({ ...libro, tipo: 'capítulo', editorial: 'Obras completas' }).libro, 'Obras completas');
assert.equal(X.referenciaDeRecurso({ ...libro, tipo: 'web', editorial: 'Stanford Encyclopedia of Philosophy' }).sitio, 'Stanford Encyclopedia of Philosophy');
const video = X.referenciaDeRecurso({ id: 'v', tipo: 'video', titulo: 'Clase 1', autor: 'Yale Courses', anio: '2009' });
assert.equal(video.tipo, 'otro');
assert.equal(video.titulo, 'Clase 1 [Video]', 'el descriptor APA va en el título');
assert.equal(X.referenciaDeRecurso({ ...libro, anio: 's. f.' }).anio, '');
assert.equal(X.idiomaCodigo('Inglés'), 'en');
assert.equal(X.idiomaCodigo('en'), 'en');

// Enviar a Referencias: nueva, luego la misma otra vez (no duplica) y a un proyecto de Tesis.
const ahora = '2026-12-13T10:00:00.000Z';
let refs = [];
const e1 = X.envioAReferencias(libro, refs, { id: 'ref-1', ahora });
assert.equal(e1.nueva, true);
assert.equal(e1.registros.length, 1);
assert.equal(e1.registros[0].col, 'referencias');
assert.equal(e1.ref.origen, 'paideia');
assert.ok(e1.ref.clave.startsWith('winnicott1971'), e1.ref.clave);
refs = [{ ...e1.registros[0], matriz: { hallazgo: 'lo que llené en Tesis' }, updatedAt: 1, dev: 'otro' }];

const proyecto = { id: 'p1', titulo: 'Juego y simbolización en la infancia' };
const e2 = X.envioAReferencias(libro, refs, { proyecto, colecciones: [], id: 'ref-2', ahora });
assert.equal(e2.nueva, false, 'ya estaba: no se duplica');
assert.equal(e2.ref.id, 'ref-1');
assert.deepEqual(e2.ref.colecciones, ['tesis-p1']);
assert.equal(e2.ref.matriz.hallazgo, 'lo que llené en Tesis', 'no pisa lo que llenaste');
assert.equal(e2.ref.updatedAt, undefined, 'sin campos internos del módulo común');
assert.equal(e2.registros[1].col, 'colecciones');
assert.equal(e2.registros[1].id, 'tesis-p1');
assert.equal(e2.registros[1].nombre, 'Tesis: Juego y simbolización en la infancia');
const e3 = X.envioAReferencias(libro, refs, { proyecto: { ...proyecto, coleccion: 'tesis-p1' }, colecciones: [{ id: 'tesis-p1' }], ahora });
assert.equal(e3.registros.length, 1, 'la colección ya existe');

// Mismo libro registrado antes en Biblioteca por ISBN (sin enlace a Paideia): se reconoce y se le pone el enlace.
const deBiblioteca = R.nuevaReferencia({ tipo: 'libro', titulo: 'Realidad y juego', autores: [{ apellido: 'Winnicott', nombres: 'D. W.' }], anio: '1971', isbn: '9788474320104' }, { id: 'bib-9', ahora });
const e4 = X.envioAReferencias(libro, [deBiblioteca], { ahora });
assert.equal(e4.nueva, false);
assert.equal(e4.ref.id, 'bib-9');
assert.equal(e4.ref.paideia, 'rec-1');
assert.ok(e4.ref.etiquetas.includes('paideia'));

// Ficha → nota de Notas
const nota = X.notaDeFicha({ recurso: libro, md: '# Realidad y juego\n\n## Resumen\nEl espacio transicional.', cuadernoId: 'cbs', ahora: 5 });
assert.equal(nota.id, 'paideia-ficha-rec-1');
assert.equal(nota.col, 'notas');
assert.equal(nota.cuadernoId, 'cbs');
assert.equal(nota.titulo, 'Ficha: Realidad y juego');
assert.ok(nota.md.endsWith('[Abrir la ficha en Paideia](https://airktcher27.github.io/paideia-app/#ficha/rec-1)\n'));
assert.deepEqual(nota.etiquetas, ['paideia', 'ficha']);
const otra = X.notaDeFicha({ recurso: libro, md: 'nueva', cuadernoId: 'ideas', existente: { ...nota, cuadernoId: 'universidad', etiquetas: ['tesis'], fijada: true }, ahora: 9 });
assert.equal(otra.cuadernoId, 'universidad', 'si la moviste en Notas, se queda donde la dejaste');
assert.equal(otra.creada, 5);
assert.equal(otra.editada, 9);
assert.equal(otra.fijada, true);
assert.deepEqual(otra.etiquetas, ['tesis', 'paideia', 'ficha']);

// Paquete de la app nativa a la web (ida y vuelta, comprimido y sin comprimir)
const paquete = X.paqueteEnvio({ destino: 'notas', recurso: { ...libro, portada: 'data:…', areas: ['psicologia'] }, md: 'ñandú — «ficha» '.repeat(50) });
assert.deepEqual(Object.keys(paquete.recurso).sort(), ['anio', 'autor', 'editorial', 'id', 'idioma', 'isbn', 'tipo', 'titulo']);
const codigo = await X.codificarPaquete(paquete);
assert.ok(/^[zj]\.[A-Za-z0-9_-]+$/.test(codigo), 'cabe en una dirección sin escapar');
assert.deepEqual(await X.decodificarPaquete(codigo), paquete);
const plano = `j.${Buffer.from(JSON.stringify(paquete)).toString('base64url')}`;
assert.deepEqual(await X.decodificarPaquete(plano), paquete);
await assert.rejects(X.decodificarPaquete('j.' + Buffer.from('{"v":1,"destino":"correo","recurso":{"id":"a"}}').toString('base64url')));
await assert.rejects(X.decodificarPaquete('basura'));

// Libros leídos en Biblioteca → pasos hechos, sin agregar libros ni rutas
const d = M.normalizarDatos({});
const { ruta } = M.crearRutaDesde(d, leerRutaMarkdown(readFileSync(new URL('../web/rutas/cbs-1.md', import.meta.url), 'utf8')).ruta, { estado: 'activa' });
const primero = M.buscarRecurso(d, ruta.modulos[0].pasos[0].recursoId);
const antes = d.recursos.length;
const bib = {
  obras: [
    { id: 'o1', titulo: primero.titulo, autores: [primero.autor], estado: 'terminado' },
    { id: 'o2', titulo: 'Un libro que no está en Paideia', autores: ['Nadie'], estado: 'terminado' },
    { id: 'o3', titulo: 'Otro', autores: [], estado: 'quiero-leer' },
  ],
  ediciones: [],
};
const r1 = M.avanzarConBiblioteca(d, bib);
assert.equal(r1.recursos, 1);
assert.ok(r1.pasos >= 1);
assert.equal(d.recursos.length, antes, 'no agrega libros');
assert.equal(primero.estado, 'hecho');
assert.equal(primero.biblioteca, 'o1');
assert.equal(d.progreso[ruta.modulos[0].pasos[0].id].hecho, true);
assert.equal(d.progreso[ruta.modulos[0].pasos[0].id].hechoEn, null, 'sin fecha: no infla el calendario de hoy');
const r2 = M.avanzarConBiblioteca(d, bib);
assert.deepEqual(r2, { recursos: 0, pasos: 0, unidos: 0 }, 'la segunda vez no cambia nada');
// Nunca devuelve un estado atrás
const r3 = M.avanzarConBiblioteca(d, { obras: [{ id: 'o1', titulo: primero.titulo, autores: [primero.autor], estado: 'leyendo' }] });
assert.equal(r3.recursos, 0);
assert.equal(primero.estado, 'hecho');

console.log('conexiones: ok');

// Puente con KOReader: tablas de Lua, subrayados, estadísticas y emparejamiento con recursos.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const M = await import('../web/js/modelo.js');
const K = await import('../web/js/koreader.js');

// sql.js es un script UMD: se evalúa con un module.exports de mentira.
const codigo = readFileSync(new URL('../web/js/vendor/sqljs/sql-wasm.js', import.meta.url), 'utf8');
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports, require: (await import('node:module')).createRequire(import.meta.url), __dirname: new URL('../web/js/vendor/sqljs/', import.meta.url).pathname, process, console, WebAssembly, TextDecoder, TextEncoder, URL, setTimeout, clearTimeout, performance, crypto: globalThis.crypto });
const SQL = await modulo.exports({ locateFile: (f) => new URL(`../web/js/vendor/sqljs/${f}`, import.meta.url).pathname });

// ---------- Lua ----------
assert.deepEqual(K.leerLua('return { 1, 2, 3 }'), [1, 2, 3]);
assert.deepEqual(K.leerLua('-- comentario\nreturn { ["a"] = "x\\"y", b = true, ["c"] = nil, [1.5] = -2e3 }'), { a: 'x"y', b: true, '1.5': -2000 });
assert.equal(K.leerLua('return "l\\195\\173nea\\\nnueva"'), 'línea\nnueva', 'escapes decimales como bytes UTF-8 y salto escapado');
assert.equal(K.leerLua('return [==[larga ]] sigue]==]'), 'larga ]] sigue');
assert.deepEqual(K.leerLua('return { [2] = "b", [1] = "a" }'), { 1: 'a', 2: 'b' }, 'desordenada queda como objeto');

const lua = `-- we can read Lua syntax here!
return {
    ["annotations"] = {
        [1] = {
            ["chapter"] = "El falso self",
            ["color"] = "yellow",
            ["datetime"] = "2026-12-01 21:14:03",
            ["drawer"] = "lighten",
            ["page"] = 14,
            ["pageno"] = 14,
            ["pos0"] = { ["page"] = 14, ["x"] = 10.5 },
            ["text"] = "Self verdadero: la fuente del gesto espontáneo",
        },
        [2] = {
            ["color"] = "purple",
            ["datetime"] = "2026-12-01 21:20:00",
            ["drawer"] = "underscore",
            ["note"] = "comparar con Klein",
            ["pageno"] = 17,
            ["text"] = "El falso self oculta y protege al verdadero",
        },
        [3] = {
            ["datetime"] = "2026-12-01 21:30:00",
            ["page"] = 20,
            ["text"] = "Marcador en la página 20",
        },
    },
    ["doc_path"] = "/mnt/ext1/Lecturas/Paideia/Psicología/Parte 3/Donald Winnicott - Ego distortion in terms of true and false self.pdf",
    ["doc_props"] = { ["authors"] = "D. W. Winnicott", ["title"] = "" },
    ["partial_md5_checksum"] = "0123456789abcdef0123456789abcdef",
    ["summary"] = { ["status"] = "reading" },
}`;
const libro = K.libroDeMetadatos(K.leerLua(lua));
assert.equal(libro.md5, '0123456789abcdef0123456789abcdef');
assert.equal(libro.citas.length, 2, 'el marcador sin subrayado no cuenta');
assert.deepEqual(libro.citas[1], { texto: 'El falso self oculta y protege al verdadero', nota: 'comparar con Klein', pagina: 17, capitulo: '', color: 'purple', fecha: '2026-12-01' });

// Formato anterior a 2024: highlight por página y bookmarks con las notas.
const viejo = K.libroDeMetadatos(K.leerLua(`return { ["highlight"] = { [3] = { [1] = { ["text"] = "Uno", ["datetime"] = "2024-01-02 10:00:00", ["chapter"] = "I" } } },
  ["bookmarks"] = { [1] = { ["datetime"] = "2024-01-02 10:00:00", ["text"] = "mi nota", ["notes"] = "Uno" } }, ["doc_props"] = { ["title"] = "Libro viejo" } }`));
assert.deepEqual(viejo.citas, [{ texto: 'Uno', nota: 'mi nota', pagina: 3, capitulo: 'I', color: '', fecha: '2024-01-02' }]);

// ---------- elegir archivos de un respaldo con varias copias ----------
const elegidos = K.elegirArchivosKoreader([
  { rel: '2026-12-01/koreader/settings/statistics.sqlite3', mtime: 100 },
  { rel: '2026-12-08/koreader/settings/statistics.sqlite3', mtime: 200 },
  { rel: '2026-12-01/koreader/docsettings/01/0123456789abcdef0123456789abcdef.sdr/metadata.pdf.lua', mtime: 100 },
  { rel: '2026-12-08/koreader/docsettings/01/0123456789abcdef0123456789abcdef.sdr/metadata.pdf.lua', mtime: 200 },
  { rel: '2026-12-08/koreader/docsettings/ff/ffffffffffffffffffffffffffffffff.sdr/metadata.epub.lua', mtime: 150 },
]);
assert.equal(elegidos.estadisticas.rel, '2026-12-08/koreader/settings/statistics.sqlite3');
assert.deepEqual(elegidos.metadatos.map((x) => x.mtime).sort(), [150, 200]);

// ---------- datos de Paideia ----------
const d = M.datosIniciales();
const winnicott = { id: 'r-winni', titulo: 'Ego distortion in terms of true and false self', autor: 'Donald Winnicott', tipo: 'paper', archivos: ['Psicología/Parte 3/Donald Winnicott - Ego distortion in terms of true and false self.pdf'], areas: ['psicologia'] };
const kohut = { id: 'r-kohut', titulo: 'The Analysis of the Self', autor: 'Heinz Kohut', tipo: 'libro', archivos: [], areas: ['psicologia'] };
d.recursos.push(winnicott, kohut);
d.rutas.push({ id: 'ruta-p3', titulo: 'Psicología 3', estado: 'activa', areas: ['psicologia'], modulos: [{ titulo: 'M1', pasos: [{ id: 'paso-w', tipo: 'paper', titulo: 'Winnicott', recursoId: 'r-winni', minutos: 60 }] }] });

const sub = K.aplicarSubrayados(d, [libro]);
assert.equal(sub.nuevas, 2);
assert.equal(sub.porMd5.get(libro.md5), winnicott);
assert.equal(K.aplicarSubrayados(d, [libro]).nuevas, 0, 'no repite subrayados');
const ficha = d.fichas.find((f) => f.id === 'r-winni');
assert.deepEqual(ficha.citas.map((c) => c.color), ['amarillo', 'morado']);

// ---------- estadísticas ----------
const db = new SQL.Database();
db.run(`CREATE TABLE book (id integer PRIMARY KEY, title text, authors text, notes integer, last_open integer, highlights integer, pages integer, series text, language text, md5 text, total_read_time integer, total_read_pages integer);
  CREATE TABLE page_stat_data (id_book integer, page integer, start_time integer, duration integer, total_pages integer);`);
const t = (iso) => Math.floor(new Date(iso).getTime() / 1000);
db.run(`INSERT INTO book (id, title, authors, md5) VALUES (1, 'Donald Winnicott - Ego distortion in terms of true and false self', '', '0123456789abcdef0123456789abcdef'),
  (2, 'The Analysis of the Self', 'Heinz Kohut', 'aaaa'), (3, 'Lectura de clase', 'Profe', 'bbbb'), (4, 'Algo corto', '', 'cccc')`);
const filas = [[1, 1, t('2026-12-01T21:10:00'), 600], [1, 2, t('2026-12-01T21:20:00'), 900], [1, 3, t('2026-12-02T08:00:00'), 300],
  [2, 1, t('2026-12-03T19:00:00'), 1200], [3, 1, t('2026-12-03T10:00:00'), 3000], [4, 1, t('2026-12-04T10:00:00'), 20]];
for (const [libroId, pagina, inicio, dur] of filas) db.run('INSERT INTO page_stat_data VALUES (?, ?, ?, ?, 100)', [libroId, pagina, inicio, dur]);
const bytes = db.export();
db.close();

const libros = K.leerEstadisticas(SQL, bytes);
assert.equal(libros.length, 4);
const r1 = K.aplicarTiempo(d, libros, sub.porMd5);
assert.equal(r1.minutosNuevos, 25 + 5 + 20, 'Winnicott 25 + 5 min, Kohut 20 min por título exacto');
assert.equal(r1.recursos, 2);
assert.deepEqual(r1.sinRecurso.sort(), ['Algo corto', 'Lectura de clase'], 'lo que no está en Paideia no suma');
const s1 = d.sesiones.find((s) => s.id === 'ko-0123456789abcdef0123456789abcdef-2026-12-01');
assert.equal(s1.minutos, 25);
assert.equal(s1.pasoId, 'paso-w');
assert.equal(s1.origen, 'koreader');
assert.equal(M.minutosPorDia(d).get('2026-12-01'), 25);

// Volver a traer no duplica; una copia más nueva suma solo la diferencia.
assert.equal(K.aplicarTiempo(d, libros, sub.porMd5).minutosNuevos, 0);
libros[0].dias.get('2026-12-01').segundos += 600;
assert.equal(K.aplicarTiempo(d, libros, sub.porMd5).minutosNuevos, 10);
assert.equal(d.sesiones.filter((s) => s.origen === 'koreader').length, 3);

// El paso hecho ese día no suma además su duración estimada.
d.progreso['paso-w'] = { hecho: true, hechoEn: '2026-12-02' };
assert.equal(M.minutosPorDia(d).get('2026-12-02'), 5);

console.log('koreader: ok');

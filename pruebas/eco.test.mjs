// Buscar por idea (Eco): la copia cifrada del índice que Eco sube para el celular se descifra con el
// módulo común y se busca por idea (vectores int8) y por palabra. La muestra (pruebas/eco-muestra.json)
// la generó el código de Eco en Python con textos inventados, así que también prueba que ambos lados hablan igual.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { deriveKey, decryptJson } = await import('../web/js/comun/crypto.js');
const E = await import('../web/js/eco.js');

const m = JSON.parse(await readFile(new URL('./eco-muestra.json', import.meta.url), 'utf8'));
const clave = await deriveKey(m.clave, m.archivo.salt, m.archivo.iter);
const { docs } = await decryptJson(clave, m.archivo);
assert.equal(docs.length, 3);
assert.deepEqual(docs.map((d) => d.f).sort(), ['clase', 'nota', 'pdf']);

// int8 con signo
assert.deepEqual([...E.desdeBase64(Buffer.from([0, 1, 127, 128, 255]).toString('base64'))], [0, 1, 127, -128, -1]);

// Por idea: la pregunta «apego» trae primero los trozos del libro de apego, con similitud alta.
const q = Float32Array.from(m.consulta_apego);
let r = E.buscarEnDocs(docs, q, '', { n: 10 });
assert.equal(r[0].clave, 'pdf:A');
assert.ok(r[0].similitud > 0.6, `similitud ${r[0].similitud}`); // la muestra lleva ruido a propósito
assert.ok(Math.abs(r.find((x) => x.clave === 'nota:C').similitud) < 0.2, 'otro tema queda lejos');
assert.equal(r.filter((x) => x.clave === 'pdf:A').length, 2, 'máximo dos pasajes por documento');
assert.equal(r[0].donde.startsWith('p. '), true);

// Por palabra (sin modelo), sin tildes: «memoria trabajo»
r = E.buscarEnDocs(docs, null, 'Memoria de trabajo', { n: 5 });
assert.equal(r[0].clave, 'clase:B');
assert.equal(r[0].donde, '14:34');
assert.equal(r[0].similitud, null);
r = E.buscarEnDocs(docs, null, 'situacion extrana', { n: 5 });
assert.equal(r[0].texto.includes('situación extraña'), true);

// Filtros: fuente, carpeta (con sus subcarpetas) y fecha
assert.deepEqual(E.buscarEnDocs(docs, q, '', { filtros: { fuente: 'nota' } }).map((x) => x.clave), ['nota:C']);
assert.deepEqual([...new Set(E.buscarEnDocs(docs, q, '', { filtros: { grupo: 'Paideia' } }).map((x) => x.clave))], ['pdf:A']);
assert.equal(E.buscarEnDocs(docs, q, '', { filtros: { grupo: 'Paid' } }).length, 0, 'la carpeta se compara entera');
assert.ok(!E.buscarEnDocs(docs, q, '', { filtros: { desde: '2026-01-01' } }).some((x) => x.clave === 'nota:C'));

// Parecidos: el vector de un trozo trae los de su mismo tema y no se trae a sí mismo
const pdf = docs.find((d) => d.k === 'pdf:A');
r = E.buscarEnDocs(docs, E.vectorDeTrozo(pdf, 0), '', { n: 3, porDoc: 5, excluir: { clave: 'pdf:A', trozo: 0 } });
assert.equal(r.length, 3);
assert.ok(!r.some((x) => x.clave === 'pdf:A' && x.trozo === 0));
assert.deepEqual(r.slice(0, 2).map((x) => x.clave), ['pdf:A', 'pdf:A']);

// Utilidades
assert.deepEqual(E.palabras('¿Qué es la teoría del apego?'), ['teoria', 'apego']);
assert.equal(E.hms(3725), '1:02:05');
assert.equal(E.donde('pdf', { pagina: 3, seccion: 'Intro' }), 'p. 3 · § Intro');
assert.equal(E.donde('pdf', { t: 10 }), '', 'el tiempo solo cuenta en clases');

console.log('eco: ok');

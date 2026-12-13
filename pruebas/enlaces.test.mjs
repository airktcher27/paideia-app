import assert from 'node:assert/strict';
import { extraerEnlaces, probar, revisar, informe, resumenMarkdown, isbnValido, probarDoi, probarIsbn, limpiarDoi } from '../revisor/enlaces.mjs';

const md = `# R\n## M\n- [web] Uno · url:https://a.org/x\n  alternativa: Copia en https://b.org/y\n- [video] Dos · url:https://a.org/x\n- [web] Tres · url:https://c.org/z\n`;
const e = extraerEnlaces([['r.md', md]]);
assert.deepEqual(e.map((x) => x.url), ['https://a.org/x', 'https://b.org/y', 'https://c.org/z']);
assert.equal(e[0].usos.length, 2);

const falso = async (url, { method }) => {
  if (url.includes('a.org')) return { ok: true, status: 200 };
  if (url.includes('b.org')) return method === 'HEAD' ? { ok: false, status: 403 } : { ok: false, status: 403 };
  if (url.includes('c.org')) return { ok: false, status: 404 };
  throw new Error('red');
};
assert.equal((await probar('https://a.org/x', { fetchFn: falso })).estado, 'ok');
assert.equal((await probar('https://b.org/y', { fetchFn: falso })).estado, 'dudoso');
assert.equal((await probar('https://c.org/z', { fetchFn: falso })).estado, 'roto');
assert.equal((await probar('https://d.org', { fetchFn: falso })).estado, 'roto');
const inf = informe(await revisar(e, { fetchFn: falso }), '2026-12-14');
assert.deepEqual([inf.revisados, inf.rotos.length, inf.dudosos], [3, 1, 1]);
assert.match(resumenMarkdown(inf), /c\.org\/z \| 404/);
// 0.9 · DOI e ISBN
assert.equal(isbnValido('978-0-306-40615-7'), true);
assert.equal(isbnValido('9780306406158'), false);
assert.equal(isbnValido('0-306-40615-2'), true);
assert.equal(isbnValido('080442957X'), true);
assert.equal(limpiarDoi('https://doi.org/10.1126/science.aac4716.'), '10.1126/science.aac4716');
const md2 = `# R\n## M\n- [paper] P · doi:10.1/aaa\n- [libro] L · isbn:978-0-306-40615-7\n- [libro] Malo · isbn:9780306406158\n- [paper] Q · doi:10.1/zzz · url:https://a.org/x\n`;
const e2 = extraerEnlaces([['r2.md', md2]]);
assert.equal(e2.filter((x) => x.doi).length, 2);
assert.equal(e2.filter((x) => x.isbn).length, 2);
const falso2 = async (url) => {
  if (url.includes('doi.org/api/handles/10.1/aaa')) return { ok: true, status: 200, json: async () => ({ responseCode: 1 }) };
  if (url.includes('doi.org/api/handles/10.1/zzz')) return { ok: false, status: 404, json: async () => ({ responseCode: 100 }) };
  if (url.includes('openlibrary.org/isbn/9780306406157')) return { ok: true, status: 200 };
  if (url.includes('a.org')) return { ok: true, status: 200 };
  return { ok: false, status: 404, json: async () => ({ totalItems: 0 }) };
};
assert.equal((await probarDoi('10.1/aaa', { fetchFn: falso2 })).estado, 'ok');
assert.equal((await probarDoi('10.1/zzz', { fetchFn: falso2 })).estado, 'roto');
assert.equal((await probarIsbn('9780306406157', { fetchFn: falso2 })).estado, 'ok');
assert.equal((await probarIsbn('9780306406158', { fetchFn: falso2 })).estado, 'roto');
const inf2 = informe(await revisar(e2, { fetchFn: falso2 }), '2026-12-14');
assert.deepEqual(inf2.rotos.map((r) => r.doi || r.isbn).sort(), ['10.1/zzz', '9780306406158']);
assert.match(resumenMarkdown(inf2), /DOI 10\.1\/zzz \| el DOI no existe/);
console.log('enlaces: ok');

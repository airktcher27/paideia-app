import assert from 'node:assert/strict';
import { extraerEnlaces, probar, revisar, informe, resumenMarkdown } from '../revisor/enlaces.mjs';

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
console.log('enlaces: ok');

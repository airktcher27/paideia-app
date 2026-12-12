// Mapa de conceptos: aristas del grafo, filtro por área, recursos como nodos, disposición determinista y dentro del lienzo.
import assert from 'node:assert/strict';
const M = await import('../web/js/modelo.js');
const G = await import('../web/js/mapa.js');

const d = M.datosIniciales();
const otra = d.areas.find((a) => a.id !== 'psicologia').id;
d.recursos.push({ id: 'r1', titulo: 'Playing and Reality', areas: ['psicologia'] });
d.recursos.push({ id: 'r2', titulo: 'Manual enorme', areas: ['psicologia'] });
const c = (id, termino, extra = {}) => d.conceptos.push({ id, termino, definicion: '', areas: ['psicologia'], relacionados: [], fuentes: [], ...extra });
c('c1', 'Falso self', { definicion: 'x', relacionados: ['c2'], fuentes: ['r1'] });
c('c2', 'Objeto transicional', { fuentes: ['r1'] });
c('c3', 'Holding', { relacionados: ['c1', 'c9'], fuentes: ['r1'] });       // c9 no existe: se ignora
c('c4', 'Suelto');
c('c5', 'Atención', { areas: [otra], relacionados: ['c1'] });
for (let i = 0; i < 13; i++) c(`m${i}`, `Término ${i}`, { fuentes: ['r2'] }); // más de 12 del mismo recurso: sin rayas entre ellos

let g = G.grafoConceptos(d);
const rel = g.aristas.filter((e) => e.tipo === 'relacion').map((e) => [e.a, e.b].sort().join('-')).sort();
assert.deepEqual(rel, ['c1-c2', 'c1-c3', 'c1-c5'], 'relaciones sin duplicar (c1→c2 y c3→c1 cuentan una vez) y sin conceptos inexistentes');
const fuentes = g.aristas.filter((e) => e.tipo === 'fuente').map((e) => [e.a, e.b].sort().join('-')).sort();
assert.deepEqual(fuentes, ['c2-c3'], 'del mismo recurso, solo los pares que no tenían ya una relación');
assert.equal(g.aristas.find((e) => [e.a, e.b].sort().join('-') === 'c1-c5').cruza, true, 'une dos áreas');
assert.equal(g.nodos.find((n) => n.id === 'c1').definido, true);
assert.equal(g.nodos.find((n) => n.id === 'c2').definido, false);
assert.equal(g.nodos.find((n) => n.id === 'c1').grado, 3);
assert.equal(g.nodos.find((n) => n.id === 'c4').grado, 0);

g = G.grafoConceptos(d, { area: otra });
assert.deepEqual(g.nodos.map((n) => n.id), ['c5']);
assert.equal(g.aristas.length, 0, 'con el filtro, la relación con un concepto de otra área no aparece');

g = G.grafoConceptos(d, { recursos: true });
const r1 = g.nodos.find((n) => n.id === 'r:r1');
assert.equal(r1.tipo, 'recurso'); assert.equal(r1.recursoId, 'r1'); assert.equal(r1.grado, 3);
assert.equal(g.nodos.find((n) => n.id === 'r:r2').grado, 13, 'con recursos visibles, el manual enorme sí se conecta a los suyos');
assert.ok(!g.aristas.some((e) => e.tipo === 'fuente' && !e.a.startsWith('r:') && !e.b.startsWith('r:')), 'con recursos, no hay rayas entre conceptos');

// Disposición: determinista, dentro del lienzo y los sueltos en la franja de abajo.
const pos = () => { const x = G.disponer(G.grafoConceptos(d), { ancho: 1200, alto: 800 }); return x; };
const a = pos(), b = pos();
assert.deepEqual(a.nodos.map((n) => [n.x, n.y]), b.nodos.map((n) => [n.x, n.y]), 'mismo glosario, mismo dibujo');
for (const n of a.nodos) { assert.ok(n.x >= 0 && n.x <= a.ancho, `x de ${n.id}`); assert.ok(n.y >= 0 && n.y <= a.alto, `y de ${n.id}`); }
const sueltos = a.nodos.filter((n) => n.grado === 0);
assert.equal(sueltos.length, 13 + 1, 'c4 y los 13 del manual');
assert.ok(a.franja > 0 && a.alto === 800 + a.franja);
for (const n of sueltos) assert.ok(n.y > 800, `${n.id} va en la franja`);
for (const n of a.nodos.filter((n) => n.grado > 0)) assert.ok(n.y <= 800, `${n.id} va en el grafo`);
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const [n1, n2] = [a.nodos.find((n) => n.id === 'c1'), a.nodos.find((n) => n.id === 'c2')];
assert.ok(dist(n1, n2) > 20, 'los nodos no quedan encima uno del otro');

// Muchos sueltos: el lienzo crece y nadie se sale.
const d2 = M.datosIniciales();
for (let i = 0; i < 200; i++) d2.conceptos.push({ id: `s${i}`, termino: `S${i}`, areas: [] });
const z = G.disponer(G.grafoConceptos(d2), { ancho: 1200, alto: 800 });
assert.ok(z.nodos.every((n) => n.y <= z.alto && n.x <= z.ancho));
assert.equal(G.disponer(G.grafoConceptos(M.datosIniciales())).nodos.length, 0, 'glosario vacío');
console.log('mapa: ok');

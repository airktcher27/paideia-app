// Resumen de la semana: tiempo por día y área, pasos, recursos terminados, repasos, conceptos y reflexión.
import assert from 'node:assert/strict';
const M = await import('../web/js/modelo.js');
const S = await import('../web/js/semana.js');
const { aRegistros, desdeRegistros } = await import('../web/js/registros.js');

assert.equal(S.lunesDe('2026-12-13'), '2026-12-07', 'domingo → su lunes');
assert.equal(S.lunesDe('2026-12-07'), '2026-12-07');

const d = M.datosIniciales();
d.recursos.push({ id: 'r1', titulo: 'Playing and Reality', autor: 'Winnicott', areas: ['psicologia'], estado: 'hecho', terminadoEn: '2026-12-09' });
d.rutas.push({ id: 'ru', nombre: 'Psicología 3', estado: 'activa', areas: ['psicologia'], modulos: [{ nombre: 'M', pasos: [
  { id: 'p1', titulo: 'Leer el cap. 1', minutos: 40, recursoId: 'r1' }, { id: 'p2', titulo: 'Repasar términos', minutos: 20 }, { id: 'p3', titulo: 'Fuera de la semana', minutos: 30 }] }] });
d.progreso.p1 = { hecho: true, hechoEn: '2026-12-08' };
d.progreso.p2 = { hecho: true, hechoEn: '2026-12-10', comprension: 3 };
d.progreso.p3 = { hecho: true, hechoEn: '2026-12-01' };
d.sesiones.push({ id: 's1', fecha: '2026-12-08', minutos: 55, pasoId: 'p1', rutaId: 'ru', recursoId: 'r1' });
d.sesiones.push({ id: 'ko-x-2026-12-09', fecha: '2026-12-09', minutos: 30, recursoId: 'r1', origen: 'koreader' });
d.sesiones.push({ id: 's2', fecha: '2026-12-14', minutos: 99, rutaId: 'ru' });
d.tarjetas.push({ id: 't1', historial: [{ f: '2026-12-08', n: 3, e: 'nueva' }, { f: '2026-12-11', n: 3, e: 'repaso' }], areas: [] });
d.tarjetas.push({ id: 't2', historial: [{ f: '2026-11-20', n: 3, e: 'nueva' }, { f: '2026-12-12', n: 1, e: 'repaso' }], areas: [] });
d.conceptos.push({ id: 'c1', termino: 'Falso self', creado: new Date('2026-12-09T10:00').getTime(), areas: [] });
d.fichas.push({ id: 'r1', citas: [{ texto: 'a', fecha: '2026-12-09' }, { texto: 'b', fecha: '2026-11-30' }], marcas: [] });

const r = S.resumenSemana(d, '2026-12-07');
assert.equal(r.minutos, 55 + 30 + 20, 'sesión del paso 1, KOReader y el paso 2 sin sesión (estimado)');
assert.equal(r.diasConEstudio, 3);
assert.equal(r.lecturaKoreader, 30);
assert.deepEqual(r.dias.map((x) => x.minutos), [0, 55, 30, 20, 0, 0, 0]);
assert.deepEqual(r.areas.map((x) => [x.id, x.minutos]), [['psicologia', 105]]);
assert.deepEqual(r.pasos.map((x) => x.paso.id), ['p1', 'p2']);
assert.deepEqual(r.terminados.map((x) => x.id), ['r1']);
assert.equal(r.repasos, 3);
assert.equal(r.nuevasTarjetas, 1);
assert.deepEqual(r.conceptos.map((c) => c.termino), ['Falso self']);
assert.equal(r.subrayados, 1);

S.semanaDe(d, '2026-12-07', true).reflexion = 'Entendí el falso self.';
const md = S.semanaMarkdown(S.resumenSemana(d, '2026-12-07'));
assert.match(md, /^# Semana del 2026-12-07 al 2026-12-13/);
assert.match(md, /1 h 45 min de estudio en 3 días/);
assert.match(md, /## Reflexión\nEntendí el falso self\./);

// La reflexión viaja en su propio registro.
const vuelta = desdeRegistros(aRegistros(d));
assert.deepEqual(vuelta.semanas.map((s) => [s.id, s.reflexion]), [['2026-12-07', 'Entendí el falso self.']]);
assert.deepEqual(M.normalizarDatos({}).semanas, []);
console.log('semana: ok');

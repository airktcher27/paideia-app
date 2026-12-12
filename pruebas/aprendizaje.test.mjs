// 0.8: detalles de paso en el Markdown, controles con clave, preguntas de lectura, casos, síntesis, prueba de entrada,
// tarjetas de huecos, repaso mezclado, historial para el optimizador de FSRS.
import assert from 'node:assert/strict';
import { leerRutaMarkdown, escribirRutaMarkdown } from '../web/js/rutas-md.js';
import { datosIniciales, crearRutaDesde, firmaRuta, todosLosPasos, marcarPaso } from '../web/js/modelo.js';
import * as A from '../web/js/aprendizaje.js';
import { responder, repasosCSV, leerHuecos, textoTarjeta, colaRepaso, intercalar, nuevaTarjeta, retencionDe, pesosValidos, guardarConcepto } from '../web/js/estudio.js';

const md = `# Psicología de prueba
área: Psicología
parte: 2
requiere: Psicología base
revisada: 2026-12
referencias: Manual A; Programa B

## Módulo 1 · Memoria
objetivo: entender la memoria
- [capítulo] La memoria de trabajo — cap. 3 · 40 min · autor: Baddeley
  pregunta: ¿Cuáles son los componentes del modelo?
  pregunta: ¿Qué hace el bucle fonológico?
  alternativa: Video de 10 min sobre memoria de trabajo
- [control] ¿Qué diferencia hay entre memoria a corto plazo y de trabajo?
  clave: La de trabajo manipula la información, no solo la guarda.
  criterios: menciona manipular; menciona capacidad limitada; da un ejemplo
- [caso] Paciente con amnesia anterógrada · 30 min
  viñeta: Hombre de 45 años que tras una cirugía no recuerda hechos nuevos
  viñeta: pero sí aprende tareas motoras.
  clave: Lesión hipocampal; memoria declarativa afectada, procedimental intacta.
- [comentario] Ebbinghaus, sobre la curva del olvido · 45 min
`;
const { ruta: leida, avisos } = leerRutaMarkdown(md);
assert.deepEqual(avisos, []);
assert.equal(leida.revisada, '2026-12');
assert.deepEqual(leida.referencias, ['Manual A', 'Programa B']);
const [lect, ctrl, caso, com] = leida.modulos[0].pasos;
assert.equal(lect.preguntas.length, 2);
assert.deepEqual(lect.alternativas, ['Video de 10 min sobre memoria de trabajo']);
assert.equal(ctrl.tipo, 'control');
assert.match(ctrl.clave, /manipula/);
assert.equal(ctrl.criterios.length, 3);
assert.equal(caso.tipo, 'caso');
assert.equal(caso.minutos, 30);
assert.match(caso.vineta, /cirugía no recuerda hechos nuevos pero sí aprende/);
assert.equal(com.tipo, 'comentario');

// Ida y vuelta conserva los detalles.
const otra = leerRutaMarkdown(escribirRutaMarkdown(leida)).ruta;
assert.deepEqual(otra.modulos[0].pasos.map((p) => [p.clave, p.criterios, p.preguntas, p.vineta, p.alternativas]),
  leida.modulos[0].pasos.map((p) => [p.clave, p.criterios, p.preguntas, p.vineta, p.alternativas]));
assert.equal(otra.revisada, '2026-12');

// La firma no cambia para rutas sin detalles, y sí cambia al agregar una clave.
const sin = leerRutaMarkdown('# R\n## M\n- [control] ¿Algo?\n').ruta;
const con = leerRutaMarkdown('# R\n## M\n- [control] ¿Algo?\n  clave: sí\n').ruta;
assert.notEqual(firmaRuta(sin), firmaRuta(con));
const viejaFirma = (() => { const t = JSON.stringify([sin.nombre, sin.nivel, sin.objetivo, sin.descripcion, sin.requiere,
  sin.modulos.map((m) => [m.nombre, m.objetivo, m.pasos.map((p) => [p.tipo, p.titulo, p.nota, p.minutos, !!p.opcional, p.terminos, p.recurso])])]);
  let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); })();
assert.equal(firmaRuta(sin), viejaFirma, 'las rutas sin detalles conservan su firma de 0.7');

// Al crear la ruta, los detalles quedan en los pasos.
const d = datosIniciales();
const base = crearRutaDesde(d, leerRutaMarkdown(`# Psicología base\nárea: Psicología\n## Atención\n- [control] ¿Qué es la atención selectiva?\n  clave: Elegir un estímulo e ignorar otros.\n## Percepción\n- [control] ¿Qué es la constancia perceptiva?\n- [control] ¿Qué es la Gestalt?\n  clave: Organización del todo.\n`).ruta).ruta;
const { ruta } = crearRutaDesde(d, leida);
assert.equal(ruta.revisada, '2026-12');
const pasos = todosLosPasos(ruta).map((x) => x.paso);
assert.equal(pasos[1].criterios.length, 3);
assert.equal(pasos[0].preguntas.length, 2);

// Control: la tarjeta lleva la clave al reverso y tu respuesta como detalle.
const r1 = A.tarjetaDeRespuesta(d, ruta, pasos[1], 'Una guarda y otra trabaja');
assert.ok(r1.nueva);
assert.equal(r1.t.reverso, pasos[1].clave);
assert.match(r1.t.extra, /Tu respuesta: Una guarda/);
assert.equal(A.tarjetaDeRespuesta(d, ruta, pasos[1], 'Una guarda y otra trabaja').cambio, false);
assert.ok(A.tarjetaDeRespuesta(d, ruta, pasos[1], '', { activa: false }).t.suspendida);
assert.deepEqual(A.notaCriterios(pasos[1], [0, 2]), { n: 2, total: 3, completo: false });
// Caso: el frente incluye la viñeta.
const rc = A.tarjetaDeRespuesta(d, ruta, pasos[2], 'Hipocampo');
assert.match(rc.t.frente, /45 años/);
assert.equal(textoTarjeta(d, rc.t).pista, 'Caso clínico');

// Preguntas de lectura → tarjetas.
const rl = A.guardarRespuestasLectura(d, ruta, pasos[0], [{ texto: 'Ejecutivo central, bucle, agenda', repasar: true }, { texto: '', repasar: true }]);
assert.equal(rl.creadas, 1);
assert.deepEqual(d.progreso[pasos[0].id].respuestas, ['Ejecutivo central, bucle, agenda', '']);

// Comentario de texto.
assert.ok(A.guardarComentario(d, pasos[3].id, { tesis: 'Se olvida rápido', argumento: 'Experimentos', objecion: 'Sílabas sin sentido', relacion: 'Bartlett' }));
assert.ok(A.comentarioCompleto(d.progreso[pasos[3].id].comentario));

// Comprensión baja → acciones y relectura en Hoy.
const acc = A.accionesComprension(d, pasos[0], 2).map((x) => x.id);
assert.deepEqual(acc, ['releer', 'alternativa', 'preguntas', 'tutor']);
assert.deepEqual(A.accionesComprension(d, pasos[0], 3), []);
A.programarRelectura(d, pasos[0].id, 3, '2026-12-12');
assert.equal(A.pendientesReleer(d, '2026-12-14').length, 0);
assert.equal(A.pendientesReleer(d, '2026-12-15').length, 1);
assert.ok(A.quitarRelectura(d, pasos[0].id));
assert.match(A.preguntaTutor(d, pasos[0].id, 'el bucle'), /No entendí: el bucle/);

// Síntesis al cerrar el módulo (los pasos opcionales no cuentan).
assert.equal(A.cierraModulo(d, ruta, ruta.modulos[0].id), false);
for (const p of pasos) marcarPaso(d, p.id, true);
assert.ok(A.cierraModulo(d, ruta, ruta.modulos[0].id));
assert.ok(A.cierraRuta(d, ruta));
assert.equal(A.guardarSintesis(d, ruta.id, ruta.modulos[0].id, {}), null);
const s = A.guardarSintesis(d, ruta.id, ruta.modulos[0].id, { ideas: 'Memoria de trabajo', dudas: 'El búfer episódico' });
assert.equal(A.buscarSintesis(d, ruta.id, ruta.modulos[0].id).ideas, 'Memoria de trabajo');
assert.equal(s.conexiones, '');

// Prueba de entrada: una pregunta por módulo antes de repetir, con clave si la hay.
const pe = A.pruebaEntrada(d, ruta);
assert.equal(pe.requeridas[0].id, base.id);
assert.deepEqual(pe.preguntas.map((p) => p.paso.titulo), ['¿Qué es la atención selectiva?', '¿Qué es la Gestalt?']);
const res = A.resultadoPrueba(pe.preguntas, ['si', 'no']);
assert.deepEqual([res.bien, res.total, res.repasar[0].modulo], [1, 2, 'Percepción']);
A.guardarPrueba(d, ruta.id, res);
assert.equal(ruta.pruebaEntrada.bien, 1);

// Preguntas puente: conceptos de áreas distintas, deterministas por día.
const areaP = d.areas.find((a) => a.nombre === 'Psicología').id;
const areaF = d.areas.find((a) => a.id !== areaP).id;
guardarConcepto(d, { termino: 'Memoria de trabajo', definicion: 'Mantener y manipular', areas: [areaP] });
guardarConcepto(d, { termino: 'Akrasia', definicion: 'Debilidad de la voluntad', areas: [areaF] });
const pp = A.preguntasPuente(d, 1, '2026-12-12');
assert.equal(pp.length, 1);
assert.deepEqual(A.preguntasPuente(d, 1, '2026-12-12').map((x) => x.pregunta), pp.map((x) => x.pregunta));
A.guardarPuente(d, pp[0].a, pp[0].b, 'La akrasia necesita control ejecutivo');
assert.ok(pp[0].a.relacionados.includes(pp[0].b.id));

// Tarjetas de huecos.
const h = leerHuecos('El {{c1::hipocampo::estructura}} consolida y la {{amígdala}} da tono emocional');
assert.equal(h.pregunta, 'El [… estructura] consolida y la […] da tono emocional');
assert.deepEqual(h.huecos, ['hipocampo', 'amígdala']);
const th = nuevaTarjeta(d, { tipo: 'huecos', frente: 'La {{memoria}} falla', reverso: '' });
assert.equal(textoTarjeta(d, th).reverso, 'La «memoria» falla');
assert.ok(colaRepaso(d).nuevas.some((t) => t.id === th.id), 'una tarjeta de huecos sin reverso sí sale');
const ti = nuevaTarjeta(d, { frente: '', imagen: 'data:image/png;base64,AAA', reverso: 'Corte sagital' });
assert.ok(colaRepaso(d).nuevas.some((t) => t.id === ti.id), 'una tarjeta con solo imagen sí sale');

// Repaso mezclado.
assert.deepEqual(intercalar([1, 2, 3, 11, 12, 21], (x) => Math.floor(x / 10)), [1, 11, 21, 2, 12, 3]);

// Historial con hora y segundos → CSV del optimizador.
const ahora = new Date('2026-12-12T15:00:00Z');
responder(d, th, 3, ahora, 7.4);
assert.equal(th.historial.at(-1).s, 7);
assert.equal(th.historial.at(-1).t, ahora.getTime());
const csv = repasosCSV(d).trim().split('\n');
assert.equal(csv[0], 'card_id,review_time,review_rating,review_state,review_duration');
assert.ok(csv.some((l) => l === `${th.id},${ahora.getTime()},3,0,7000`));

// Retención por área y pesos propios.
d.ajustes.retencion = 0.9;
d.ajustes.retencionAreas = { [areaP]: 0.95 };
assert.equal(retencionDe(d, { areas: [areaP] }), 0.95);
assert.equal(retencionDe(d, { areas: [] }), 0.9);
assert.equal(pesosValidos([1, 2]), false);
assert.equal(pesosValidos(Array(21).fill(0.5)), true);
const w = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
d.ajustes.fsrsPesos = w;
responder(d, ti, 3, ahora);
assert.ok(ti.fsrs?.due);

console.log('aprendizaje: ok');

// plan de hoy
{
  const { planHoy, segundosPorTarjeta } = await import("../web/js/aprendizaje.js");
  const d0 = { tarjetas: [] };
  assert.equal(segundosPorTarjeta(d0), 15);
  const d1 = { tarjetas: [{ historial: Array.from({ length: 30 }, () => ({ s: 8 })) }] };
  assert.equal(segundosPorTarjeta(d1), 8);
  const plan = planHoy(d0, { cola: { total: 40 }, siguiente: { ruta: { nombre: "R" }, paso: { id: "p", titulo: "Leer", minutos: 45 } }, releer: [{ paso: { id: "q", titulo: "Capítulo 2", minutos: 60 } }] });
  assert.deepEqual(plan.map((x) => x.tipo), ["repaso", "releer", "paso"]);
  assert.equal(plan[0].minutos, 10);
  assert.equal(plan[1].minutos, 30);
  assert.equal(planHoy(d0, {}).length, 0);
  console.log("plan de hoy: ok");
}

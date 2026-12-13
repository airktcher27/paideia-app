// Pruebas de la fase 2: repaso FSRS, glosario, fichas y subrayados.
import assert from "node:assert/strict";
import { datosIniciales, normalizarDatos, crearRutaDesde } from "../web/js/modelo.js";
import { aRegistros, desdeRegistros } from "../web/js/registros.js";
import * as E from "../web/js/estudio.js";

const d = normalizarDatos(datosIniciales());
const ahora = new Date("2026-12-05T10:00:00");

// Glosario → tarjeta automática; sin definición no entra al repaso.
const c1 = E.guardarConcepto(d, { termino: "Refuerzo", definicion: "", areas: ["cbs"] });
assert.equal(d.tarjetas.length, 0);
E.guardarConcepto(d, { id: c1.id, definicion: "Consecuencia que aumenta la probabilidad de la conducta." });
assert.equal(d.tarjetas.length, 1);
const c2 = E.guardarConcepto(d, { termino: "Extinción", definicion: "Dejar de reforzar una conducta.", relacionados: [c1.id] });
assert.ok(E.buscarConcepto(d, c1.id).relacionados.includes(c2.id), "relación en los dos sentidos");
assert.equal(E.conceptoPorTermino(d, "refuerzo").id, c1.id);

// Cola: dos nuevas; responder "Bien" la pasa a aprendiendo y sale de la cola.
let cola = E.colaRepaso(d, ahora);
assert.equal(cola.nuevas.length, 2);
const t = cola.nuevas[0];
const iv = E.intervalos(d, t, ahora);
assert.ok(iv[1] && iv[4], "intervalos para los 4 botones");
E.responder(d, t, 3, ahora);
assert.equal(E.estadoTarjeta(t), "aprendiendo");
cola = E.colaRepaso(d, ahora);
assert.equal(cola.nuevas.length, 1);
assert.equal(cola.vencidas.length, 0);
cola = E.colaRepaso(d, new Date("2026-12-05T10:30:00"));
assert.equal(cola.vencidas.length, 1, "vuelve a salir a los pocos minutos");
E.responder(d, t, 3, new Date("2026-12-05T10:30:00"));
assert.equal(E.estadoTarjeta(t), "repaso");
console.log("intervalo tras 2 × Bien:", E.textoIntervalo(new Date(t.fsrs.due) - new Date("2026-12-05T10:30:00")));

// Cupo de nuevas por día
d.ajustes.nuevasPorDia = 1;
assert.equal(E.colaRepaso(d, ahora).nuevas.length, 0, "ya se introdujo una hoy");
d.ajustes.nuevasPorDia = 15;

// Sin repasar → la tarjeta del concepto queda suspendida
E.guardarConcepto(d, { id: c2.id, repasar: false });
assert.equal(E.estadoTarjeta(d.tarjetas.find((x) => x.conceptoId === c2.id)), "suspendida");
E.borrarConcepto(d, c2.id);
assert.equal(d.tarjetas.filter((x) => x.conceptoId === c2.id).length, 0);
assert.ok(!E.buscarConcepto(d, c1.id).relacionados.includes(c2.id));

// Intervalos legibles
assert.equal(E.textoIntervalo(30e3), "<1 min");
assert.equal(E.textoIntervalo(10 * 60e3), "10 min");
assert.equal(E.textoIntervalo(3 * 86400e3), "3 d");
assert.equal(E.textoIntervalo(400 * 86400e3), "1,1 año");

// Subrayados: JSON de KOReader (varios libros), Markdown y texto plano
const json = JSON.stringify({ created_on: 1733400000, version: "en", documents: [
  { title: "Psicoterapia breve", author: "David Malan", entries: [
    { chapter: "Cap. 1", page: 12, text: "La interpretación del triángulo del conflicto…", color: "purple", time: 1733400000, note: "clave" },
    { chapter: "Cap. 1", page: 14, text: "Transferencia: repetición de…", color: "yellow", time: 1733400100 },
    { chapter: "Cap. 1", page: 14, text: "Transferencia: repetición de…", color: "yellow", time: 1733400100 },
  ] },
  { title: "Otro", entries: [] },
] });
const libros = E.leerSubrayados(json, "x.json");
assert.equal(libros.length, 1);
assert.equal(libros[0].citas.length, 3);
assert.equal(libros[0].citas[0].pagina, 12);
const md = `# Envidia y gratitud\n##### Melanie Klein\n\n## Capítulo II\n### Page 33 @ 2026-11-20 10:00:00\nLa envidia ataca lo bueno.\n\nnota mía\n\n### Page 40 @ 2026-11-20 10:05:00\nGratitud y capacidad de amar.\n`;
const lm = E.leerSubrayados(md, "k.md");
assert.equal(lm[0].titulo, "Envidia y gratitud");
assert.equal(lm[0].autor, "Melanie Klein");
assert.deepEqual(lm[0].citas.map((c) => [c.pagina, c.texto, c.nota]), [[33, "La envidia ataca lo bueno.", "nota mía"], [40, "Gratitud y capacidad de amar.", ""]]);
assert.equal(E.leerSubrayados("uno\n\ndos\n\ntres", "Mi libro.txt")[0].citas.length, 3);

// Emparejar y guardar en la ficha (sin duplicados), color según tu código
d.recursos.push({ id: "r1", titulo: "Psicoterapia breve", autor: "Malan", areas: [], estado: "por-ver" });
const r = E.emparejarRecurso(d, libros[0]);
assert.equal(r?.id, "r1");
assert.equal(E.agregarCitas(d, "r1", libros[0].citas), 2);
assert.equal(E.agregarCitas(d, "r1", libros[0].citas), 0);
const f = E.fichaDe(d, "r1");
assert.deepEqual(f.citas.map((c) => c.color), ["morado", "amarillo"]);

// Notas de video
assert.equal(E.idYoutube("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10"), "dQw4w9WgXcQ");
assert.equal(E.idYoutube("https://youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
E.agregarMarca(d, "r2", 125, "segundo");
E.agregarMarca(d, "r2", 5, "primero");
assert.deepEqual(E.fichaDe(d, "r2").marcas.map((m) => m.texto), ["primero", "segundo"]);
assert.equal(E.textoMinuto(3725), "1:02:05");
assert.equal(E.leerMinuto("1:02:05"), 3725);
assert.equal(E.leerMinuto("12:30"), 750);

// Viaja por los registros del módulo común
const vuelta = normalizarDatos(desdeRegistros(aRegistros(d)));
assert.equal(vuelta.tarjetas.length, d.tarjetas.length);
assert.equal(vuelta.conceptos.length, d.conceptos.length);
assert.equal(vuelta.fichas.find((x) => x.id === "r1").citas.length, 2);
assert.equal(vuelta.tarjetas.find((x) => x.id === t.id).fsrs.state, t.fsrs.state);

// 0.9 · Imagen con zonas: una tarjeta por zona, la imagen solo en la maestra.
{
  const d2 = normalizarDatos(datosIniciales());
  const zonas = [{ id: "z1", x: 0.1, y: 0.1, w: 0.2, h: 0.1, etiqueta: "hipocampo" }, { id: "z2", x: 0.5, y: 0.5, w: 0.2, h: 0.2, etiqueta: "amígdala" }, { id: "z3", x: 0.7, y: 0.1, w: 0.1, h: 0.1, etiqueta: "" }];
  const m = E.nuevaTarjeta(d2, { tipo: "oclusion", imagen: "data:image/jpeg;base64,AAA", zonas, areas: ["cbs"], zona: "" });
  assert.deepEqual(E.sincronizarOclusion(d2, m), { nuevas: 2, borradas: 0 });
  assert.equal(d2.tarjetas.length, 3);
  assert.equal(m.zona, "z1");
  assert.ok(d2.tarjetas.filter((x) => x.grupo === m.id).every((x) => !x.imagen && x.areas[0] === "cbs"));
  const h2 = d2.tarjetas.find((x) => x.zona === "z2");
  const x2 = E.textoTarjeta(d2, h2);
  assert.equal(x2.imagen, m.imagen);
  assert.equal(x2.reverso, "amígdala");
  assert.deepEqual(x2.oclusion.preguntadas, ["z2"]);
  assert.equal(E.colaRepaso(d2, ahora).total, 3);
  // Quitar una zona borra su tarjeta; volver a sincronizar no duplica.
  m.zonas = zonas.filter((z) => z.id !== "z2");
  assert.deepEqual(E.sincronizarOclusion(d2, m), { nuevas: 0, borradas: 1 });
  assert.deepEqual(E.sincronizarOclusion(d2, m), { nuevas: 0, borradas: 0 });
  // Si se quita la zona de la maestra, toma una libre.
  m.zonas = m.zonas.filter((z) => z.id !== "z1");
  E.sincronizarOclusion(d2, m);
  assert.equal(m.zona, "z3");
  assert.equal(d2.tarjetas.length, 1);
  // Todas juntas: sin hermanas, se preguntan todas.
  m.zonas = zonas;
  E.sincronizarOclusion(d2, m, { porZona: false });
  assert.equal(d2.tarjetas.length, 1);
  assert.equal(E.textoTarjeta(d2, m).oclusion.preguntadas.length, 3);
  assert.equal(E.textoTarjeta(d2, m).reverso, "hipocampo · amígdala");
  // Sin la maestra (borrada en otro dispositivo), las hermanas no salen en el repaso.
  E.sincronizarOclusion(d2, m);
  d2.tarjetas = d2.tarjetas.filter((x) => x.id !== m.id);
  assert.equal(E.colaRepaso(d2, ahora).total, 0);
  // Viaja por los registros.
  const v2 = normalizarDatos(desdeRegistros(aRegistros(d2)));
  assert.equal(v2.tarjetas.length, d2.tarjetas.length);
}

// 0.9 · Ajuste de FSRS a tu historial: con una «memoria» que olvida más rápido que la de fábrica, los pesos
// ajustados predicen mejor. Con pocos repasos no propone nada.
{
  const { secuencias, optimizar, perdida } = await import("../web/js/fsrs-optimizar.js");
  const { FSRSAlgorithm, generatorParameters, default_w } = await import("../web/js/vendor/ts-fsrs.mjs");
  const real = [...default_w]; real[0] = 0.1; real[1] = 0.6; real[2] = 1.2; real[3] = 4; real[8] = 1.2; real[20] = 0.3;
  const alg = new FSRSAlgorithm(generatorParameters({ w: real, enable_short_term: true }));
  let semilla = 11; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const base = Date.parse("2026-01-01T12:00:00Z");
  const d3 = { tarjetas: [] };
  for (let c = 0; c < 70; c++) {
    let st = null, dia = Math.floor(azar() * 30), prev = null; const h = [];
    for (let k = 0; k < 8; k++) {
      const dt = prev === null ? 0 : dia - prev;
      const g = !st ? 1 + Math.floor(azar() * 4) : azar() < alg.forgetting_curve(dt, st.stability) ? 3 : 1;
      h.push({ f: new Date(base + dia * 864e5).toISOString().slice(0, 10), n: g, e: k ? "repaso" : "nueva", t: base + dia * 864e5 });
      st = alg.next_state(st, dt, g); prev = dia;
      dia += Math.max(1, Math.round(st.stability * (0.5 + azar())));
    }
    d3.tarjetas.push({ id: `c${c}`, historial: h });
  }
  const seqs = secuencias(d3);
  assert.equal(seqs.length, 70);
  const r = optimizar(seqs, { pasos: 25 });
  assert.equal(r.pesos.length, 21);
  assert.ok(r.mejora && r.despues < perdida(default_w, seqs), "los pesos ajustados predicen mejor que los de fábrica");
  assert.ok(E.pesosValidos(r.pesos));
  assert.equal(optimizar(seqs.slice(0, 10)).error, "pocos");
}

// Resumen para estadísticas
const res = E.resumenRepaso(d, "2026-12-05", new Date("2026-12-05T11:00:00"));
assert.equal(res.porDia.at(-1).n, 2);
assert.equal(res.proximos.length, 14);
console.log("estado:", res.porEstado, "próximos:", res.proximos.slice(0, 5).map((x) => x.n).join(","));
console.log("OK");

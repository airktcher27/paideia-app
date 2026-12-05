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

// Resumen para estadísticas
const res = E.resumenRepaso(d, "2026-12-05", new Date("2026-12-05T11:00:00"));
assert.equal(res.porDia.at(-1).n, 2);
assert.equal(res.proximos.length, 14);
console.log("estado:", res.porEstado, "próximos:", res.proximos.slice(0, 5).map((x) => x.n).join(","));
console.log("OK");

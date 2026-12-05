// Rescorla-Wagner, la tarea de Stroop y el formato de los cuadernos de Python.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { simular, correrEscenario, ESCENARIOS } from "../web/js/rescorla.js";
import { leerCuaderno, escribirCuaderno } from "../web/js/python.js";
import { ensayosStroop, resumirStroop } from "../web/js/vistas/leccion.js";
import { markdown } from "../web/js/vistas/cuaderno.js";
import { leerRutaMarkdown } from "../web/js/rutas-md.js";

const cerca = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= tol, `${a} no está cerca de ${b}`);

// Un ensayo: ΔV = α(λ − V)
const uno = simular([{ ensayos: [[["A"], 1]] }], ["A"], 0.3);
assert.deepEqual(uno.serie.A, [0, 0.3]);

// Adquisición: tras n ensayos, V = λ(1 − (1 − α)^n); la extinción la devuelve a ~0.
const adq = correrEscenario("adquisicion", { alfa: 0.3, lam: 1, n: 20 });
cerca(adq.finales[0].A, 1 - 0.7 ** 20, 1e-9);
cerca(adq.finales[1].A, 0);
assert.equal(adq.serie.A.length, 41);

// Bloqueo: X casi no aprende con A ya entrenado; en el control, A y X se reparten λ.
const bl = correrEscenario("bloqueo", { alfa: 0.3, lam: 1, n: 20 });
assert.ok(bl.finales[1].X < 0.01, "X bloqueado");
cerca(bl.control.serie.X.at(-1), 0.5);
assert.equal(bl.control.desfase, 20);

// Sobreexpectativa: cada uno baja hacia λ/2. Inhibición: X → −V(A) ≈ −λ.
const so = correrEscenario("sobreexpectativa", { alfa: 0.3, lam: 1, n: 30 });
assert.ok(so.finales[0].A > 0.95 && so.finales[1].A < 0.6, "A pierde fuerza en compuesto");
cerca(so.finales[1].A + so.finales[1].B, 1);
const inh = correrEscenario("inhibicion", { alfa: 0.2, lam: 1, n: 80 });
cerca(inh.finales[0].X, -1, 0.05);
assert.equal(Object.keys(ESCENARIOS).length, 4);

// Stroop: 12 ensayos, mitad y mitad; el resumen usa solo aciertos.
const e = ensayosStroop();
assert.equal(e.length, 12);
assert.equal(e.filter((x) => x.condicion === "congruente").length, 6);
assert.ok(e.filter((x) => x.condicion === "incongruente").every((x) => x.palabra !== x.color));
const r = resumirStroop([
  { tarea: "stroop", condicion: "congruente", rt: 500, correcto: true },
  { tarea: "stroop", condicion: "congruente", rt: 600, correcto: true },
  { tarea: "stroop", condicion: "incongruente", rt: 700, correcto: true },
  { tarea: "stroop", condicion: "incongruente", rt: 300, correcto: false },
  { tarea: "fijacion", rt: null },
]);
assert.deepEqual(r, { congruente: { tr: 550, aciertos: 2, n: 2 }, incongruente: { tr: 700, aciertos: 1, n: 2 }, efecto: 150 });

// Cuadernos: formato percent de ida y vuelta, y todas las plantillas que nombran las rutas existen.
const texto = "# %% [markdown]\n# # Título\n# Texto con `código`\n\n# %%\nimport numpy as np\nprint(np.pi)\n";
const celdas = leerCuaderno(texto);
assert.deepEqual(celdas, [{ tipo: "texto", fuente: "# Título\nTexto con `código`" }, { tipo: "codigo", fuente: "import numpy as np\nprint(np.pi)" }]);
assert.deepEqual(leerCuaderno(escribirCuaderno(celdas)), celdas);
const plantillas = new Set(readdirSync("web/cuadernos").map((f) => f.replace(/\.py$/, "")));
const nombrados = [];
for (const f of readdirSync("web/rutas")) {
  const { ruta } = leerRutaMarkdown(readFileSync(`web/rutas/${f}`, "utf8"));
  for (const m of ruta.modulos) for (const p of m.pasos) {
    if (p.cuaderno) { nombrados.push(p.cuaderno); assert.ok(plantillas.has(p.cuaderno), `falta web/cuadernos/${p.cuaderno}.py`); }
    if (p.leccion) assert.ok(["rescorla-wagner", "jspsych"].includes(p.leccion), `lección desconocida: ${p.leccion}`);
  }
}
assert.ok(nombrados.length >= 5);
for (const n of plantillas) {
  const c = leerCuaderno(readFileSync(`web/cuadernos/${n}.py`, "utf8"));
  assert.ok(c.some((x) => x.tipo === "codigo") && c[0].tipo === "texto", `${n}: empieza con texto y tiene código`);
}

// Markdown de las celdas de texto (y sin HTML inyectado).
assert.equal(markdown("# Hola\nUn **paso** y `x`\n\n- uno\n- dos\n\n    a = 1"), "<h2>Hola</h2><p>Un <b>paso</b> y <code>x</code></p><ul><li>uno</li><li>dos</li></ul><pre><code>a = 1</code></pre>");
assert.ok(!markdown("<script>alert(1)</script>").includes("<script>"));
console.log("OK · lecciones y cuadernos");

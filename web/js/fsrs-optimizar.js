// 0.9 · «Ajustar el repaso a mi memoria»: calcula pesos de FSRS-6 a partir de tu historial de repasos, dentro de
// Paideia (antes había que correr scripts/optimizar-fsrs.py en el PC).
//
// Cómo: se repite tu historial tarjeta por tarjeta con unos pesos, y para cada repaso hecho al menos un día después del
// anterior se compara la probabilidad de recordar que predecía FSRS con lo que pasó (recordaste = Difícil, Bien o
// Fácil). La «pérdida» es la entropía cruzada de esas predicciones; se baja con Adam y gradientes numéricos, dentro de
// los límites que FSRS acepta para cada peso y con un poco de tirón hacia los de fábrica (para no sobreajustar con
// pocos datos). Solo se proponen los pesos nuevos si predicen mejor que los de fábrica (o que los que ya usas).
// Lógica pura: se prueba en Node (pruebas/estudio.test.mjs) y corre en un Worker para no trabar la app.
import { FSRSAlgorithm, generatorParameters, default_w, CLAMP_PARAMETERS, W17_W18_Ceiling } from "./vendor/ts-fsrs.mjs";

export const MINIMO_REPASOS = 400;
const DIA = 864e5;
const diasEntre = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DIA);

// Historial → secuencias [{ dt (días desde el repaso anterior), n (1 a 4) }] por tarjeta, en orden.
export function secuencias(d) {
  const out = [];
  for (const t of d.tarjetas || []) {
    const h = (t.historial || []).filter((x) => x && x.n >= 1 && x.n <= 4 && x.f).slice().sort((a, b) => (a.t || Date.parse(a.f)) - (b.t || Date.parse(b.f)));
    if (h.length < 2) continue;
    // Si el historial se recortó (más de MAX_HISTORIAL repasos), el primero ya no es el de la tarjeta nueva: se omite.
    if (h[0].e && h[0].e !== "nueva") continue;
    out.push(h.map((x, i) => ({ dt: i ? Math.max(0, diasEntre(h[i - 1].f, x.f)) : 0, n: x.n })));
  }
  return out;
}

export const contarRepasos = (seqs) => seqs.reduce((n, s) => n + s.length, 0);
export const contarEvaluables = (seqs) => seqs.reduce((n, s) => n + s.filter((x, i) => i && x.dt >= 1).length, 0);

const LIMITES = CLAMP_PARAMETERS(W17_W18_Ceiling, true);
const acotarPesos = (w) => w.map((x, i) => Math.min(LIMITES[i][1], Math.max(LIMITES[i][0], x)));

// Pérdida media (entropía cruzada) de unos pesos sobre las secuencias.
export function perdida(w, seqs) {
  const alg = new FSRSAlgorithm(generatorParameters({ w: acotarPesos(w), enable_short_term: true }));
  let suma = 0, n = 0;
  for (const s of seqs) {
    let estado = null;
    for (let i = 0; i < s.length; i++) {
      const { dt, n: g } = s[i];
      if (estado && dt >= 1) {
        const p = Math.min(1 - 1e-6, Math.max(1e-6, alg.forgetting_curve(dt, estado.stability)));
        suma += g > 1 ? -Math.log(p) : -Math.log(1 - p);
        n++;
      }
      try { estado = alg.next_state(estado, estado ? dt : 0, g); }
      catch { estado = null; break; }
    }
  }
  return n ? suma / n : NaN;
}

// Optimiza. alProgreso(fraccion) se llama de vez en cuando. Devuelve
// { pesos, antes, despues, repasos, evaluables, mejora } o { error } si no hay datos suficientes.
export function optimizar(seqs, { inicial = null, pasos = 120, alProgreso = () => {}, regularizacion = 0.002 } = {}) {
  const repasos = contarRepasos(seqs);
  const evaluables = contarEvaluables(seqs);
  if (repasos < MINIMO_REPASOS || evaluables < 150) return { error: "pocos", repasos, evaluables };
  const fabrica = [...default_w];
  const punto0 = inicial && inicial.length === 21 ? acotarPesos(inicial.map(Number)) : [...fabrica];
  const rango = LIMITES.map(([a, b]) => b - a || 1);
  // Con miles de repasos basta una muestra para estimar la dirección; la pérdida final se mide con todo.
  const muestra = seqs.length > 1500 ? seqs.filter((_, i) => i % Math.ceil(seqs.length / 1500) === 0) : seqs;
  const objetivo = (w) => perdida(w, muestra) + regularizacion * w.reduce((s, x, i) => s + ((x - fabrica[i]) / rango[i]) ** 2, 0);

  let w = [...punto0];
  let f = objetivo(w);
  let mejor = { w: [...w], f };
  const m = new Array(21).fill(0), v = new Array(21).fill(0);
  const b1 = 0.9, b2 = 0.999, lr = 0.02;
  for (let paso = 1; paso <= pasos; paso++) {
    const g = new Array(21).fill(0);
    for (let i = 0; i < 21; i++) {
      const h = 1e-3 * rango[i];
      const w2 = [...w];
      w2[i] = Math.min(LIMITES[i][1], w[i] + h);
      const dx = w2[i] - w[i];
      if (dx <= 0) { w2[i] = w[i] - h; g[i] = (f - objetivo(w2)) / h; }
      else g[i] = (objetivo(w2) - f) / dx;
      g[i] *= rango[i]; // en unidades del rango de cada peso
    }
    for (let i = 0; i < 21; i++) {
      if (!Number.isFinite(g[i])) continue;
      m[i] = b1 * m[i] + (1 - b1) * g[i];
      v[i] = b2 * v[i] + (1 - b2) * g[i] * g[i];
      const mh = m[i] / (1 - b1 ** paso), vh = v[i] / (1 - b2 ** paso);
      w[i] -= lr * rango[i] * mh / (Math.sqrt(vh) + 1e-8);
    }
    w = acotarPesos(w);
    f = objetivo(w);
    if (f < mejor.f) mejor = { w: [...w], f };
    if (paso % 5 === 0) alProgreso(paso / pasos);
  }
  const redondeo = (x) => Math.round(x * 10000) / 10000;
  const pesos = mejor.w.map(redondeo);
  const antes = perdida(punto0, seqs);
  const despues = perdida(pesos, seqs);
  const deFabrica = perdida(fabrica, seqs);
  const base = Math.min(antes, deFabrica);
  return { pesos, antes: base, despues, repasos, evaluables, mejora: Number.isFinite(despues) && despues < base - 1e-4 };
}

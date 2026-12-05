// Modelo de Rescorla-Wagner (1972) para la lección interactiva. ΔV = α · (λ − ΣV) para cada estímulo presente.
// Sin pantalla: se prueba en Node (pruebas/lecciones.test.mjs).

// Cada escenario arma sus fases a partir del número de ensayos por fase (n) y del λ con comida.
export const ESCENARIOS = {
  adquisicion: {
    nombre: "Adquisición y extinción",
    estimulos: ["A"],
    fases: (n, lam) => [
      { nombre: "Tono → comida", ensayos: rep(n, [["A"], lam]) },
      { nombre: "Tono solo", ensayos: rep(n, [["A"], 0]) },
    ],
    explicacion: "Al principio la comida sorprende mucho (λ − V es grande) y se aprende rápido; a medida que el tono la predice, la sorpresa baja y la curva se aplana. En la extinción pasa lo mismo al revés: el error es negativo y V cae.",
    prueba: ["Sube α: ¿qué cambia, la altura final o la velocidad?", "Baja λ (una comida más pequeña): ¿hasta dónde llega V?"],
  },
  bloqueo: {
    nombre: "Bloqueo de Kamin",
    estimulos: ["A", "X"],
    control: true,
    fases: (n, lam) => [
      { nombre: "A → comida", ensayos: rep(n, [["A"], lam]) },
      { nombre: "A + X → comida", ensayos: rep(n, [["A", "X"], lam]) },
    ],
    // El grupo control no tiene la primera fase.
    faseControl: (n, lam) => [{ nombre: "A + X → comida", ensayos: rep(n, [["A", "X"], lam]) }],
    explicacion: "Si A ya predice la comida, cuando llega X junto con A no hay sorpresa: X no aprende casi nada aunque se emparejó con la comida las mismas veces que en el grupo control. Aprender no es solo emparejar: es reducir el error de predicción.",
    prueba: ["Haz la primera fase muy corta (5 ensayos): ¿el bloqueo se debilita?", "Compara la X con bloqueo (línea sólida) con la del control (punteada)."],
  },
  sobreexpectativa: {
    nombre: "Sobreexpectativa",
    estimulos: ["A", "B"],
    fases: (n, lam) => [
      { nombre: "A → comida y B → comida, por separado", ensayos: rep(n, [["A"], lam], [["B"], lam]) },
      { nombre: "A + B → comida", ensayos: rep(n, [["A", "B"], lam]) },
    ],
    explicacion: "Cada estímulo aprendió por su lado a predecir una comida completa. Juntos predicen el doble (ΣV ≈ 2λ), así que la comida real decepciona: el error es negativo y los dos pierden fuerza, aunque siguen emparejados con comida. Es una predicción contraintuitiva que el modelo hizo antes de que se probara.",
    prueba: ["¿Hasta qué valor baja cada uno? Compáralo con λ / 2.", "Con α alto, ¿la caída es más brusca?"],
  },
  inhibicion: {
    nombre: "Inhibición condicionada",
    estimulos: ["A", "X"],
    fases: (n, lam) => [
      { nombre: "A → comida, y A + X → nada (mezclados)", ensayos: rep(n, [["A"], lam], [["A", "X"], 0]) },
    ],
    explicacion: "X aparece justo cuando la comida que A anuncia no llega. Para que A + X sume cero, X tiene que volverse negativo: un inhibidor, una señal de «esta vez no».",
    prueba: ["¿Hacia qué valor va V(X)? Piensa en −V(A).", "Sube λ: ¿la inhibición crece?"],
  },
};

function rep(n, ...tipos) {
  const out = [];
  for (let i = 0; i < n; i++) for (const t of tipos) out.push(t);
  return out;
}

// Simula una secuencia de fases. Devuelve { serie: { estímulo: [V tras cada ensayo] }, cortes: [índice donde empieza cada fase] }.
export function simular(fases, estimulos, alfa) {
  const V = Object.fromEntries(estimulos.map((e) => [e, 0]));
  const serie = Object.fromEntries(estimulos.map((e) => [e, [0]]));
  const cortes = [];
  let t = 0;
  for (const f of fases) {
    cortes.push(t);
    for (const [presentes, lam] of f.ensayos) {
      const error = lam - presentes.reduce((s, e) => s + V[e], 0);
      for (const e of presentes) V[e] += alfa * error;
      for (const e of estimulos) serie[e].push(V[e]);
      t++;
    }
  }
  return { serie, cortes, total: t };
}

export function correrEscenario(clave, { alfa = 0.3, lam = 1, n = 20 } = {}) {
  const esc = ESCENARIOS[clave];
  const principal = simular(esc.fases(n, lam), esc.estimulos, alfa);
  let control = null;
  if (esc.faseControl) {
    const c = simular(esc.faseControl(n, lam), esc.estimulos, alfa);
    // Se alinea con la fase que comparte con el grupo experimental (la última).
    const desfase = principal.cortes[principal.cortes.length - 1];
    control = { serie: c.serie, desfase };
  }
  const fases = esc.fases(n, lam).map((f, i) => ({ nombre: f.nombre, desde: principal.cortes[i] }));
  const finales = fases.map((f, i) => {
    const hasta = i + 1 < fases.length ? fases[i + 1].desde : principal.total;
    return Object.fromEntries(esc.estimulos.map((e) => [e, principal.serie[e][hasta]]));
  });
  return { ...principal, control, fases, finales, estimulos: esc.estimulos };
}

// Mapa de conceptos: el glosario como grafo. Lógica pura (se prueba en Node, pruebas/mapa.test.mjs).
// Nodos: conceptos (y, si quieres, los recursos de donde salen). Aristas: las relaciones que marcaste en el
// glosario (fuertes) y, más tenues, dos conceptos que salen del mismo recurso.
// La disposición es un modelo de fuerzas (Fruchterman-Reingold) sin librerías y con semilla fija: el mismo
// glosario siempre se dibuja igual.

export function grafoConceptos(d, { area = "", recursos = false, compartidos = true } = {}) {
  const conceptos = d.conceptos.filter((c) => c.termino && (!area || (c.areas || []).includes(area)));
  const ids = new Set(conceptos.map((c) => c.id));
  const colorDe = (areas) => d.areas.find((a) => a.id === areas?.[0])?.color || "var(--texto-3)";
  const nodos = conceptos.map((c) => ({ id: c.id, tipo: "concepto", texto: c.termino, color: colorDe(c.areas), definido: !!String(c.definicion || "").trim(), areas: c.areas || [] }));
  const aristas = []; const vistas = new Set();
  const agregar = (a, b, tipo) => {
    if (a === b) return;
    const k = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (vistas.has(k)) return;
    vistas.add(k); aristas.push({ a, b, tipo });
  };
  for (const c of conceptos) for (const r of c.relacionados || []) if (ids.has(r)) agregar(c.id, r, "relacion");
  const porRecurso = new Map();
  for (const c of conceptos) for (const f of c.fuentes || []) { if (!porRecurso.has(f)) porRecurso.set(f, []); porRecurso.get(f).push(c.id); }
  if (recursos) {
    for (const [rid, cs] of porRecurso) {
      const r = d.recursos.find((x) => x.id === rid);
      if (!r) continue;
      nodos.push({ id: `r:${rid}`, recursoId: rid, tipo: "recurso", texto: r.titulo, color: colorDe(r.areas), definido: true, areas: r.areas || [] });
      for (const c of cs) agregar(`r:${rid}`, c, "fuente");
    }
  } else if (compartidos) {
    for (const cs of porRecurso.values()) {
      if (cs.length > 12) continue; // un manual con cien conceptos llenaría el mapa de rayas
      for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) agregar(cs[i], cs[j], "fuente");
    }
  }
  // Grado de cada nodo (para el tamaño) y si cruza áreas.
  const grado = new Map(nodos.map((n) => [n.id, 0]));
  for (const e of aristas) { grado.set(e.a, grado.get(e.a) + 1); grado.set(e.b, grado.get(e.b) + 1); }
  for (const n of nodos) n.grado = grado.get(n.id);
  const porId = new Map(nodos.map((n) => [n.id, n]));
  for (const e of aristas) {
    const x = porId.get(e.a), y = porId.get(e.b);
    e.cruza = e.tipo === "relacion" && x.areas[0] && y.areas[0] && x.areas[0] !== y.areas[0];
  }
  return { nodos, aristas };
}

// Generador de números pseudoaleatorios con semilla (mulberry32).
function azar(semilla) {
  let s = semilla >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const semillaDe = (texto) => [...String(texto)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

// Asigna x, y a cada nodo dentro de [0, ancho] × [0, alto]. Los nodos sueltos quedan en una franja abajo.
export function disponer({ nodos, aristas }, { ancho = 1000, alto = 700, iteraciones = null } = {}) {
  const conectados = nodos.filter((n) => n.grado > 0);
  const sueltos = nodos.filter((n) => n.grado === 0);
  // Los sueltos van en filas debajo del grafo; si son muchos, el lienzo crece hacia abajo en vez de amontonarlos.
  const porFila = Math.max(1, Math.floor((ancho - 120) / 120));
  const franja = sueltos.length ? 30 + Math.ceil(sueltos.length / porFila) * 34 : 0;
  const altoGrafo = conectados.length ? alto : 0;
  const n = conectados.length;
  const indice = new Map(conectados.map((x, i) => [x.id, i]));
  const ar = aristas.filter((e) => indice.has(e.a) && indice.has(e.b)).map((e) => [indice.get(e.a), indice.get(e.b), e.tipo === "relacion" ? 1 : 0.35]);
  const area = ancho * altoGrafo;
  const k = Math.sqrt(area / Math.max(1, n)) * 0.9;
  const pos = conectados.map((x) => { const r = azar(semillaDe(x.id)); return [ancho * (0.15 + 0.7 * r()), altoGrafo * (0.15 + 0.7 * r())]; });
  const vueltas = iteraciones ?? Math.max(120, Math.min(400, Math.round(60000 / Math.max(1, n))));
  let temperatura = ancho / 8;
  const enfriar = temperatura / (vueltas + 1);
  for (let it = 0; it < vueltas; it++) {
    const dx = new Float64Array(n), dy = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let x = pos[i][0] - pos[j][0], y = pos[i][1] - pos[j][1];
        let dist2 = x * x + y * y;
        if (dist2 < 0.01) { x = 0.1 * (i - j); y = 0.1; dist2 = x * x + y * y; }
        const f = (k * k) / dist2;
        dx[i] += x * f; dy[i] += y * f; dx[j] -= x * f; dy[j] -= y * f;
      }
    }
    for (const [i, j, peso] of ar) {
      const x = pos[i][0] - pos[j][0], y = pos[i][1] - pos[j][1];
      const dist = Math.sqrt(x * x + y * y) || 0.01;
      const f = (dist / k) * peso;
      dx[i] -= x * f; dy[i] -= y * f; dx[j] += x * f; dy[j] += y * f;
    }
    for (let i = 0; i < n; i++) {
      // Un poco de gravedad al centro para que los grupos sueltos no se vayan lejos.
      dx[i] += (ancho / 2 - pos[i][0]) * 0.02; dy[i] += (altoGrafo / 2 - pos[i][1]) * 0.02;
      const largo = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]) || 1;
      const paso = Math.min(largo, temperatura);
      pos[i][0] += (dx[i] / largo) * paso; pos[i][1] += (dy[i] / largo) * paso;
    }
    temperatura = Math.max(1, temperatura - enfriar);
  }
  // Encaja lo que quedó en el rectángulo, con margen.
  const margen = 60;
  if (n) {
    const xs = pos.map((p) => p[0]), ys = pos.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const ex = (ancho - 2 * margen) / Math.max(1, x1 - x0), ey = (altoGrafo - 2 * margen) / Math.max(1, y1 - y0);
    conectados.forEach((x, i) => {
      x.x = n === 1 ? ancho / 2 : margen + (pos[i][0] - x0) * ex;
      x.y = n === 1 ? altoGrafo / 2 : margen + (pos[i][1] - y0) * ey;
    });
  }
  sueltos.forEach((x, i) => { x.x = margen + (i % porFila) * 120 + 40; x.y = altoGrafo + 24 + Math.floor(i / porFila) * 34; });
  return { nodos, aristas, ancho, alto: altoGrafo + franja, franja };
}

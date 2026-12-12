// Cómo se parte el documento de Paideia en registros para el módulo común (y cómo se rearma).
// La estructura de cada ruta es un registro, pero el avance de cada paso va aparte (col "progreso"):
// así, marcar un paso en el celular y otro en el PC no choca aunque sean de la misma ruta.

const sin = (obj, ...claves) => {
  const c = { ...obj };
  for (const k of claves) delete c[k];
  return c;
};

export function aRegistros(d) {
  const r = [];
  r.push({ ...(d.ajustes || {}), col: "ajustes", id: "general" });
  (d.areas || []).forEach((x) => r.push({ ...sin(x, "id"), col: "areas", id: x.id }));
  (d.recursos || []).forEach((x) => r.push({ ...sin(x, "id"), col: "recursos", id: x.id }));
  (d.rutas || []).forEach((x) => r.push({ ...sin(x, "id"), col: "rutas", id: x.id }));
  for (const [id, p] of Object.entries(d.progreso || {})) r.push({ ...p, col: "progreso", id });
  (d.sesiones || []).forEach((x) => r.push({ ...sin(x, "id"), col: "sesiones", id: x.id }));
  // Fase 2: tarjetas de repaso (con su estado FSRS), glosario y fichas de lectura (una por recurso).
  // Fase 3: línea de tiempo y novedades (estas las escribe también la revisión semanal de GitHub Actions).
  // 0.6: la reflexión de cada semana (id = el lunes).
  // 0.8: síntesis de fin de módulo o de parte.
  for (const col of ["tarjetas", "conceptos", "fichas", "linea", "novedades", "semanas", "sintesis"]) (d[col] || []).forEach((x) => r.push({ ...sin(x, "id"), col, id: x.id }));
  return r;
}

const limpiar = (r, ...extra) => sin(r, "col", "updatedAt", "dev", "deleted", "trash", ...extra);

export function desdeRegistros(registros) {
  const de = (col) => registros.filter((r) => r.col === col && !r.deleted);
  const ajustes = de("ajustes").find((r) => r.id === "general");
  const progreso = {};
  for (const p of de("progreso")) progreso[p.id] = limpiar(p, "id");
  return {
    esquema: 1,
    ajustes: ajustes ? limpiar(ajustes, "id") : undefined,
    areas: de("areas").map((x) => limpiar(x)),
    recursos: de("recursos").map((x) => limpiar(x)),
    rutas: de("rutas").map((x) => limpiar(x)),
    progreso,
    sesiones: de("sesiones").map((x) => limpiar(x)),
    tarjetas: de("tarjetas").map((x) => limpiar(x)),
    conceptos: de("conceptos").map((x) => limpiar(x)),
    fichas: de("fichas").map((x) => limpiar(x)),
    linea: de("linea").map((x) => limpiar(x)),
    novedades: de("novedades").map((x) => limpiar(x)),
    semanas: de("semanas").map((x) => limpiar(x)),
    sintesis: de("sintesis").map((x) => limpiar(x)),
  };
}

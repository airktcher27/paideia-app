// Rutas iniciales que trae Paideia (en web/rutas/*.md). Las armó Claude en diciembre de 2026.
// Cada área es una serie de partes encadenadas, de principiante a muy avanzado (versión 0.4): cuatro por área,
// salvo Psicología, que tiene diez desde la 0.5 (clínica psicodinámica, humanista, pareja, familia y grupos, otros enfoques y forense).
// Telefonía IP (0.11) es una serie dentro del área Programación: montar y mantener una central de llamadas con Asterisk.
// Tiene cinco partes desde la 0.12 (la quinta es la aplicación: roles, casos, WhatsApp, supervisión y pruebas).
// "activa" marca las que empiezan activas al importarlas por primera vez (CBS 1 y Psicología 1).
const SERIES = [
  ["cbs", "CBS"], ["psicologia", "Psicología", 10], ["filosofia", "Filosofía"], ["politica", "Política"], ["historia", "Historia"],
  ["literatura", "Literatura"], ["artes", "Artes"], ["programacion", "Programación"], ["telefonia", "Telefonía IP", 5], ["idiomas", "Portugués"],
];
const ACTIVAS = new Set(["cbs-1", "psicologia-1"]);

export const SEMILLAS = SERIES.flatMap(([clave, serie, partes = 4]) => Array.from({ length: partes }, (_, i) => i + 1).map((parte) => ({
  id: `${clave}-${parte}`, archivo: `rutas/${clave}-${parte}.md`, serie, area: clave, parte, partes, activa: ACTIVAS.has(`${clave}-${parte}`),
})));

// Las rutas de la versión 0.3 (una por área); se pueden reemplazar por las series.
export const SEMILLAS_ANTIGUAS = ["cbs", "psicologia", "filosofia", "artes", "historia", "politica", "programacion", "idiomas", "literatura"];

export const semillaPorId = (id) => SEMILLAS.find((s) => s.id === id) || null;
export const siguienteSemilla = (id) => {
  const s = semillaPorId(id);
  return s ? SEMILLAS.find((x) => x.area === s.area && x.parte === s.parte + 1) || null : null;
};

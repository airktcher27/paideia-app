// Resumen de la semana (lunes a domingo): lo que pasó, sin metas ni comparaciones.
// Lógica pura sobre el documento de datos; se prueba en Node (pruebas/semana.test.mjs).
import { hoyISO, sumarDias, deISO } from "./nucleo.js";
import { todosLosPasos, buscarRuta, buscarRecurso, buscarArea } from "./modelo.js";

export const lunesDe = (iso = hoyISO()) => sumarDias(iso, -((deISO(iso).getDay() + 6) % 7));

// La reflexión de cada semana es un registro propio (colección «semanas», id = el lunes): se sincroniza
// sola y no choca con lo demás.
export function semanaDe(d, lunes, crear = false) {
  let s = d.semanas.find((x) => x.id === lunes);
  if (!s && crear) { s = { id: lunes, reflexion: "", editada: Date.now() }; d.semanas.push(s); }
  return s || null;
}

export function resumenSemana(d, lunes = lunesDe()) {
  const domingo = sumarDias(lunes, 6);
  const enSemana = (iso) => !!iso && iso >= lunes && iso <= domingo;
  const dias = Array.from({ length: 7 }, (_, i) => ({ iso: sumarDias(lunes, i), minutos: 0 }));
  const porDia = new Map(dias.map((x) => [x.iso, x]));
  const porArea = new Map();
  const sumarArea = (areas, m) => { const a = areas?.[0] || "sin-area"; porArea.set(a, (porArea.get(a) || 0) + m); };
  const conSesion = new Set();
  let lecturaKoreader = 0;
  for (const s of d.sesiones) {
    if (s.pasoId) conSesion.add(`${s.pasoId}|${s.fecha}`);
    if (!enSemana(s.fecha)) continue;
    const m = s.minutos || 0;
    porDia.get(s.fecha).minutos += m;
    if (s.origen === "koreader") lecturaKoreader += m;
    const ruta = s.rutaId ? buscarRuta(d, s.rutaId) : null;
    const rec = s.recursoId ? buscarRecurso(d, s.recursoId) : null;
    sumarArea(ruta?.areas?.length ? ruta.areas : rec?.areas, m);
  }
  const pasos = [];
  for (const ruta of d.rutas) {
    for (const { paso } of todosLosPasos(ruta)) {
      const p = d.progreso[paso.id];
      if (!p?.hecho || !enSemana(p.hechoEn)) continue;
      pasos.push({ paso, ruta, fecha: p.hechoEn, comprension: p.comprension || null });
      if (!conSesion.has(`${paso.id}|${p.hechoEn}`)) { porDia.get(p.hechoEn).minutos += paso.minutos || 15; sumarArea(ruta.areas, paso.minutos || 15); }
    }
  }
  pasos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  let repasos = 0, nuevasTarjetas = 0;
  for (const t of d.tarjetas) {
    const h = t.historial || [];
    repasos += h.filter((x) => enSemana(x.f)).length;
    if (enSemana(h[0]?.f)) nuevasTarjetas++;
  }
  const enSemanaMs = (ms) => !!ms && enSemana(hoyISO(new Date(ms)));
  const conceptos = d.conceptos.filter((c) => enSemanaMs(c.creado) && c.termino);
  const subrayados = d.fichas.reduce((n, f) => n + (f.citas || []).filter((c) => enSemana(c.fecha)).length, 0);
  const terminados = d.recursos.filter((r) => r.estado === "hecho" && enSemana(r.terminadoEn));
  const minutos = dias.reduce((n, x) => n + x.minutos, 0);
  const areas = [...porArea].sort((a, b) => b[1] - a[1]).map(([id, m]) => ({ id, area: buscarArea(d, id) || null, minutos: m }));
  return { lunes, domingo, minutos, diasConEstudio: dias.filter((x) => x.minutos > 0).length, dias, areas, pasos, repasos, nuevasTarjetas, conceptos, subrayados, terminados, lecturaKoreader, reflexion: semanaDe(d, lunes)?.reflexion || "" };
}

const hm = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`; };

// El resumen en Markdown, para pegarlo en Notas u Obsidian.
export function semanaMarkdown(r, fechaCorta = (iso) => iso) {
  const l = [`# Semana del ${fechaCorta(r.lunes)} al ${fechaCorta(r.domingo)}`, ""];
  l.push(r.minutos ? `${hm(r.minutos)} de estudio en ${r.diasConEstudio} ${r.diasConEstudio === 1 ? "día" : "días"}.` : "Sin estudio registrado.");
  if (r.lecturaKoreader) l.push(`De eso, ${hm(r.lecturaKoreader)} leyendo en KOReader.`);
  if (r.areas.length) { l.push("", "## Por área"); for (const a of r.areas) l.push(`- ${a.area?.nombre || "Sin área"}: ${hm(a.minutos)}`); }
  if (r.pasos.length) { l.push("", "## Pasos hechos"); for (const x of r.pasos) l.push(`- ${x.paso.titulo} (${x.ruta.nombre})`); }
  if (r.terminados.length) { l.push("", "## Recursos terminados"); for (const x of r.terminados) l.push(`- ${x.titulo}${x.autor ? `, ${x.autor}` : ""}`); }
  const otros = [];
  if (r.repasos) otros.push(`${r.repasos} repasos`);
  if (r.nuevasTarjetas) otros.push(`${r.nuevasTarjetas} tarjetas nuevas`);
  if (r.conceptos.length) otros.push(`${r.conceptos.length} conceptos nuevos (${r.conceptos.map((c) => c.termino).join(", ")})`);
  if (r.subrayados) otros.push(`${r.subrayados} subrayados`);
  if (otros.length) { l.push("", "## Además", ...otros.map((x) => `- ${x}`)); }
  if (r.reflexion.trim()) l.push("", "## Reflexión", r.reflexion.trim());
  return l.join("\n") + "\n";
}

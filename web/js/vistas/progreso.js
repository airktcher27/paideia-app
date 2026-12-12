// Progreso: cuánto y en qué has estudiado, cómo van las rutas, qué terminaste o dejaste y cómo va el repaso.
// Sin metas ni rachas: solo lo que pasó.
import { estado, escapar, duracion, hoyISO, sumarDias, deISO, fechaCorta, MESES, preferencia, guardarPreferencia, pintar } from "../nucleo.js";
import { minutosPorDia, todosLosPasos, buscarArea, buscarRuta, buscarRecurso, resumenRuta, fechaEstimada } from "../modelo.js";
import { resumenRepaso, ESTADOS_TARJETA, ESTADOS_TARJETA_PLURAL } from "../estudio.js";
import { barraProgreso } from "../ui.js";
import { calendarioHTML } from "./hoy.js";

let periodoAreas = preferencia("periodo-areas", "90");

// Minutos por área: sesiones (por la ruta o el recurso) y pasos hechos sin sesión ese día (su duración estimada).
export function minutosPorAreaTodo(d, desde = null) {
  const mapa = new Map();
  const sumar = (areas, m) => { const a = areas?.[0] || "sin-area"; mapa.set(a, (mapa.get(a) || 0) + m); };
  const conSesion = new Set();
  for (const s of d.sesiones) {
    if (s.pasoId) conSesion.add(`${s.pasoId}|${s.fecha}`);
    if (desde && s.fecha < desde) continue;
    const ruta = s.rutaId ? buscarRuta(d, s.rutaId) : null;
    const rec = s.recursoId ? buscarRecurso(d, s.recursoId) : null;
    sumar(ruta?.areas?.length ? ruta.areas : rec?.areas, s.minutos || 0);
  }
  for (const ruta of d.rutas) {
    for (const { paso } of todosLosPasos(ruta)) {
      const p = d.progreso[paso.id];
      if (!p?.hecho || !p.hechoEn || (desde && p.hechoEn < desde) || conSesion.has(`${paso.id}|${p.hechoEn}`)) continue;
      sumar(ruta.areas, paso.minutos || 15);
    }
  }
  return mapa;
}

export function pintarProgreso(raiz) {
  const d = estado.datos;
  const hoy = hoyISO();
  const porDia = minutosPorDia(d);
  const suma = (desde) => [...porDia].filter(([iso]) => iso >= desde && iso <= hoy).reduce((n, [, m]) => n + m, 0);
  const total = [...porDia.values()].reduce((a, b) => a + b, 0);
  const lunes = sumarDias(hoy, -((deISO(hoy).getDay() + 6) % 7));
  const semanas = Array.from({ length: 12 }, (_, i) => {
    const ini = sumarDias(lunes, -7 * (11 - i));
    let m = 0;
    for (let k = 0; k < 7; k++) m += porDia.get(sumarDias(ini, k)) || 0;
    return { ini, m };
  });
  const maxSem = Math.max(60, ...semanas.map((s) => s.m));
  const diasAnio = [...porDia].filter(([iso, m]) => m && iso >= sumarDias(hoy, -364)).length;
  const pasosHechos = Object.values(d.progreso).filter((p) => p.hecho).length;
  const terminados = d.recursos.filter((r) => r.estado === "hecho");

  const areasMapa = minutosPorAreaTodo(d, periodoAreas === "todo" ? null : sumarDias(hoy, -Number(periodoAreas) + 1));
  const areas = [...areasMapa].map(([id, m]) => ({ area: buscarArea(d, id) || { nombre: "Sin área", color: "var(--texto-3)" }, m })).sort((a, b) => b.m - a.m);
  const maxArea = Math.max(1, ...areas.map((x) => x.m));

  const rutas = d.rutas.filter((r) => ["activa", "pausa", "terminada"].includes(r.estado)).map((ruta) => {
    const res = resumenRuta(d, ruta);
    const notas = todosLosPasos(ruta).map(({ paso }) => d.progreso[paso.id]?.comprension).filter(Boolean);
    return { ruta, res, comprension: notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null, fin: fechaEstimada(d, ruta) };
  }).sort((a, b) => ({ activa: 0, pausa: 1, terminada: 2 }[a.ruta.estado] - { activa: 0, pausa: 1, terminada: 2 }[b.ruta.estado]) || b.res.porcentaje - a.res.porcentaje);

  const meses = Array.from({ length: 6 }, (_, i) => { const f = deISO(hoy); f.setDate(1); f.setMonth(f.getMonth() - (5 - i)); return f.toISOString().slice(0, 7); });
  const terminadosMes = meses.map((m) => ({ m, n: terminados.filter((r) => (r.terminadoEn || new Date(r.editado || 0).toISOString()).startsWith(m)).length }));
  const maxMes = Math.max(1, ...terminadosMes.map((x) => x.n));
  const abandonos = new Map();
  for (const r of d.recursos.filter((x) => x.estado === "abandonado")) abandonos.set(r.motivo || "Sin motivo", (abandonos.get(r.motivo || "Sin motivo") || 0) + 1);

  const rep = resumenRepaso(d, hoy);
  const maxRep = Math.max(1, ...rep.porDia.map((x) => x.n));

  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Progreso</h1><p class="bajada">Lo que has estudiado, sin metas ni rachas.</p></div><a class="boton chico" href="#semana">Resumen de la semana</a></div>
    <div class="cifras-grandes">
      ${cifra(duracion(total) || "0 min", "en total")}${cifra(duracion(suma(hoy.slice(0, 8) + "01")) || "0 min", `en ${MESES[Number(hoy.slice(5, 7)) - 1]}`)}
      ${cifra(duracion(suma(sumarDias(hoy, -6))) || "0 min", "últimos 7 días")}${cifra(String(diasAnio), diasAnio === 1 ? "día con estudio este año" : "días con estudio este año")}
      ${cifra(String(pasosHechos), pasosHechos === 1 ? "paso hecho" : "pasos hechos")}${cifra(String(terminados.length), terminados.length === 1 ? "recurso terminado" : "recursos terminados")}</div>

    <p class="subtitulo">Por semana</p>
    <div class="tarjeta">${semanas.every((s) => !s.m) ? `<p class="vacio" style="padding:0">Cuando estudies (con el cronómetro, anotando minutos o marcando pasos), aquí aparece cada semana.</p>` : ""}<div class="barras-v semanal ${semanas.every((s) => !s.m) ? "oculto" : ""}" role="img" aria-label="Minutos de estudio por semana, últimas 12 semanas">${semanas.map((s, i) => `<div class="col" title="Semana del ${fechaCorta(s.ini)}: ${duracion(s.m) || "nada"}">
        <span class="valor">${i === 11 || s.m === Math.max(...semanas.map((x) => x.m)) ? (s.m ? duracion(s.m) : "") : ""}</span><i style="height:${s.m ? Math.max(2, Math.round((s.m / maxSem) * 100)) : 0}%"></i><span class="eje">${Number(s.ini.slice(8))} ${MESES[Number(s.ini.slice(5, 7)) - 1]}</span></div>`).join("")}</div></div>

    <div class="cabeza-seccion"><p class="subtitulo">Por área</p><div class="segmentado chico">${[["30", "30 días"], ["90", "90 días"], ["todo", "Todo"]].map(([k, n]) => `<button type="button" data-periodo-areas="${k}" aria-pressed="${periodoAreas === k}">${n}</button>`).join("")}</div></div>
    <div class="tarjeta">${areas.length ? `<div class="barras-h">${areas.map((x) => `<div class="fila" title="${escapar(x.area.nombre)}: ${duracion(x.m)}"><span class="nombre"><span class="punto-area" style="--color:${x.area.color}"></span>${escapar(x.area.nombre)}</span>
        <span class="pista"><i style="width:${Math.max(1, Math.round((x.m / maxArea) * 100))}%;background:${x.area.color}"></i></span><span class="valor">${duracion(x.m)}</span></div>`).join("")}</div>`
      : `<p class="vacio" style="padding:0">Todavía no hay tiempo registrado en este periodo.</p>`}</div>

    ${rutas.length ? `<p class="subtitulo">Rutas</p><div class="tarjeta lista-progreso">${rutas.map(({ ruta, res, comprension, fin }) => `<a class="fila-progreso" href="#ruta/${ruta.id}">
        <div class="cabeza"><b>${escapar(ruta.nombre)}</b><span class="ayuda" style="margin:0">${res.porcentaje}% · ${res.hechos}/${res.total}${ruta.estado !== "activa" ? ` · ${ruta.estado === "pausa" ? "en pausa" : "terminada"}` : ""}</span></div>
        ${barraProgreso(res.porcentaje)}
        <div class="meta">${res.minutosRestantes && ruta.estado !== "terminada" ? `<span>faltan ~${duracion(res.minutosRestantes)}</span>` : ""}${fin ? `<span>a tu ritmo, hacia el ${fechaCorta(fin)}</span>` : ""}${comprension ? `<span>comprensión media ${comprension.toFixed(1).replace(".", ",")}/4</span>` : ""}</div></a>`).join("")}</div>` : ""}

    <div class="dos-columnas">
      <div><p class="subtitulo">Recursos terminados</p><div class="tarjeta">${terminadosMes.every((x) => !x.n) ? `<p class="vacio" style="padding:0">Nada terminado en los últimos seis meses.</p>` : ""}<div class="barras-v bajas ${terminadosMes.every((x) => !x.n) ? "oculto" : ""}" role="img" aria-label="Recursos terminados por mes">${terminadosMes.map((x) => `<div class="col" title="${MESES[Number(x.m.slice(5)) - 1]}: ${x.n}"><span class="valor">${x.n || ""}</span><i style="height:${x.n ? Math.round((x.n / maxMes) * 100) : 0}%"></i><span class="eje">${MESES[Number(x.m.slice(5)) - 1]}</span></div>`).join("")}</div></div></div>
      <div><p class="subtitulo">Abandonados y por qué</p><div class="tarjeta">${abandonos.size ? `<ul class="lista-simple">${[...abandonos].sort((a, b) => b[1] - a[1]).map(([m, n]) => `<li><span>${escapar(m)}</span><b>${n}</b></li>`).join("")}</ul>
        <p class="ayuda">Si muchos son «muy avanzado», a la ruta le falta un paso antes; si son «no era lo que buscaba», revisa el objetivo.</p>` : `<p class="vacio" style="padding:0">Nada abandonado.</p>`}</div></div></div>

    ${d.tarjetas.length ? `<p class="subtitulo">Repaso · últimos 30 días</p><div class="tarjeta"><div class="barras-v finas" role="img" aria-label="Tarjetas repasadas por día">${rep.porDia.map((x, i) => `<div class="col" title="${fechaCorta(x.iso)}: ${x.n} ${x.n === 1 ? "tarjeta" : "tarjetas"}"><i style="height:${x.n ? Math.max(3, Math.round((x.n / maxRep) * 100)) : 0}%"></i><span class="eje">${i % 5 === 4 || i === 29 ? Number(x.iso.slice(8)) : ""}</span></div>`).join("")}</div>
      <div class="cifras">${Object.entries(rep.porEstado).filter(([, n]) => n).map(([k, n]) => `<div><b>${n}</b>${n === 1 ? ESTADOS_TARJETA[k].toLowerCase() : ESTADOS_TARJETA_PLURAL[k]}</div>`).join("")}<div><b>${rep.porDia.reduce((a, x) => a + x.n, 0)}</b>repasos</div>${rep.retencion !== null ? `<div><b>${rep.retencion}%</b>recordadas</div>` : ""}</div></div>` : ""}

    <p class="subtitulo">Constancia · último año</p><div class="tarjeta calendario-anio">${calendarioHTML(53)}</div>`;

  const cal = raiz.querySelector(".calendario-anio .calendario");
  if (cal) cal.scrollLeft = cal.scrollWidth;
  raiz.querySelectorAll("[data-periodo-areas]").forEach((b) => b.addEventListener("click", () => { periodoAreas = b.dataset.periodoAreas; guardarPreferencia("periodo-areas", periodoAreas); pintar(); }));
}

const cifra = (valor, texto) => `<div class="cifra"><b>${escapar(valor)}</b><span>${escapar(texto)}</span></div>`;

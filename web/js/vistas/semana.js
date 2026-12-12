// Resumen del domingo: lo que estudiaste de lunes a domingo, con una reflexión tuya. Sin metas ni comparaciones.
// #semana muestra la semana actual; #semana/<lunes> una anterior.
import { estado, escapar, duracion, hoyISO, sumarDias, fechaCorta, MESES, guardar } from "../nucleo.js";
import { toast } from "../ui.js";
import { resumenSemana, semanaDe, semanaMarkdown, lunesDe } from "../semana.js";

const DIAS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
const fechaLinda = (iso) => `${Number(iso.slice(8))} ${MESES[Number(iso.slice(5, 7)) - 1]}`;

export function pintarSemana(raiz, id) {
  const d = estado.datos;
  const actual = lunesDe();
  const lunes = /^\d{4}-\d{2}-\d{2}$/.test(id || "") ? lunesDe(id) : actual;
  const r = resumenSemana(d, lunes);
  const maxDia = Math.max(30, ...r.dias.map((x) => x.minutos));
  const maxArea = Math.max(1, ...r.areas.map((x) => x.minutos));
  const hoy = hoyISO();
  const titulo = lunes === actual ? "Esta semana" : lunes === sumarDias(actual, -7) ? "La semana pasada" : `Semana del ${fechaLinda(lunes)}`;

  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><p class="etiqueta">${fechaLinda(r.lunes)} al ${fechaLinda(r.domingo)}</p><h1>${titulo}</h1>
      <p class="bajada">${r.minutos ? `${duracion(r.minutos)} de estudio en ${r.diasConEstudio} ${r.diasConEstudio === 1 ? "día" : "días"}${r.lecturaKoreader ? ` (${duracion(r.lecturaKoreader)} leyendo en KOReader)` : ""}.` : "Todavía no hay estudio registrado en esta semana."}</p></div>
      <div class="botones-fila"><a class="boton chico" href="#semana/${sumarDias(lunes, -7)}" aria-label="Semana anterior">←</a>${lunes < actual ? `<a class="boton chico" href="#semana/${sumarDias(lunes, 7)}" aria-label="Semana siguiente">→</a>` : ""}
      <button type="button" class="boton chico" data-copiar-semana>Copiar en Markdown</button></div></div>

    <div class="tarjeta"><div class="barras-v bajas" role="img" aria-label="Minutos de estudio por día">${r.dias.map((x, i) => `<div class="col" title="${fechaCorta(x.iso)}: ${duracion(x.minutos) || "nada"}">
      <span class="valor">${x.minutos ? duracion(x.minutos) : ""}</span><i style="height:${x.minutos ? Math.max(3, Math.round((x.minutos / maxDia) * 100)) : 0}%"></i><span class="eje">${x.iso === hoy ? "<b>hoy</b>" : DIAS[i]}</span></div>`).join("")}</div></div>

    ${r.areas.length ? `<p class="subtitulo">Por área</p><div class="tarjeta"><div class="barras-h">${r.areas.map((x) => { const a = x.area || { nombre: "Sin área", color: "var(--texto-3)" }; return `<div class="fila"><span class="nombre"><span class="punto-area" style="--color:${a.color}"></span>${escapar(a.nombre)}</span>
      <span class="pista"><i style="width:${Math.max(1, Math.round((x.minutos / maxArea) * 100))}%;background:${a.color}"></i></span><span class="valor">${duracion(x.minutos)}</span></div>`; }).join("")}</div></div>` : ""}

    ${r.pasos.length ? `<p class="subtitulo">Pasos hechos · ${r.pasos.length}</p><div class="tarjeta"><ul class="lista-simple">${r.pasos.map((x) => `<li><button type="button" class="enlace" data-paso="${x.paso.id}" style="text-align:left">${escapar(x.paso.titulo)}</button><span class="ayuda" style="margin:0">${escapar(x.ruta.nombre)} · ${DIAS[(new Date(`${x.fecha}T12:00`).getDay() + 6) % 7]}</span></li>`).join("")}</ul></div>` : ""}

    ${r.terminados.length ? `<p class="subtitulo">Terminaste</p><div class="tarjeta"><ul class="lista-simple">${r.terminados.map((x) => `<li><a href="#ficha/${x.id}">${escapar(x.titulo)}</a><span class="ayuda" style="margin:0">${escapar(x.autor || "")}</span></li>`).join("")}</ul></div>` : ""}

    ${r.repasos || r.nuevasTarjetas || r.conceptos.length || r.subrayados ? `<div class="cifras-grandes">
      ${r.repasos ? cifra(r.repasos, r.repasos === 1 ? "repaso" : "repasos") : ""}${r.nuevasTarjetas ? cifra(r.nuevasTarjetas, r.nuevasTarjetas === 1 ? "tarjeta nueva" : "tarjetas nuevas") : ""}
      ${r.conceptos.length ? cifra(r.conceptos.length, r.conceptos.length === 1 ? "concepto nuevo" : "conceptos nuevos") : ""}${r.subrayados ? cifra(r.subrayados, r.subrayados === 1 ? "subrayado" : "subrayados") : ""}</div>` : ""}
    ${r.conceptos.length ? `<p class="ayuda">Conceptos: ${r.conceptos.map((c) => `<b>${escapar(c.termino)}</b>`).join(", ")}.</p>` : ""}

    <p class="subtitulo">Tu reflexión</p>
    <div class="tarjeta"><label class="campo" style="margin:0"><span class="ayuda" style="margin:0 0 6px">Qué entendiste, qué se quedó confuso, qué quieres retomar. Se guarda sola.</span>
      <textarea data-reflexion rows="6" placeholder="Esta semana…">${escapar(r.reflexion)}</textarea></label></div>`;

  let espera = null;
  raiz.querySelector("[data-reflexion]").addEventListener("input", (e) => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      const s = semanaDe(d, lunes, true);
      s.reflexion = e.target.value; s.editada = Date.now();
      guardar();
    }, 600);
  });
  raiz.querySelector("[data-copiar-semana]").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(semanaMarkdown(resumenSemana(d, lunes), fechaLinda)); toast("Resumen copiado en Markdown."); }
    catch { toast("No pude copiar al portapapeles."); }
  });
}

// En Hoy, los domingos y los lunes: una línea hacia el resumen de la semana que termina (o terminó).
export function avisoSemanaHoy() {
  const hoy = hoyISO();
  const dia = new Date(`${hoy}T12:00`).getDay();
  if (dia !== 0 && dia !== 1) return "";
  const lunes = dia === 0 ? lunesDe(hoy) : sumarDias(lunesDe(hoy), -7);
  const r = resumenSemana(estado.datos, lunes);
  if (!r.minutos && !r.pasos.length) return "";
  return `<a class="aviso" href="#semana/${lunes}" style="text-decoration:none"><p>${dia === 0 ? "Tu semana" : "La semana pasada"}: <b>${duracion(r.minutos)}</b> en ${r.diasConEstudio} ${r.diasConEstudio === 1 ? "día" : "días"}${r.pasos.length ? ` y ${r.pasos.length} ${r.pasos.length === 1 ? "paso" : "pasos"}` : ""}.</p><span class="boton">Ver resumen</span></a>`;
}

const cifra = (valor, texto) => `<div class="cifra"><b>${escapar(String(valor))}</b><span>${escapar(texto)}</span></div>`;

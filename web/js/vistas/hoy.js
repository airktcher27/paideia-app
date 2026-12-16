// Hoy: qué sigue en cada ruta activa, un paso corto, la bandeja y el calendario de constancia.
import { estado, escapar, fechaLarga, hoyISO, duracion, tipoInfo, MESES, preferencia } from "../nucleo.js";
import { fichaDe } from "../estudio.js";
import { rutasActivas, resumenRuta, pasoCorto, calendario, recursosEnBandeja, buscarRecurso, ritmoSemanal, minutosPorDia } from "../modelo.js";
import { barraProgreso, chipsAreas, textoDuracion } from "../ui.js";
import { avisoRepasoHoy } from "./repaso.js";
import { avisoNovedadesHoy } from "./novedades.js";
import { avisoSemanaHoy } from "./semana.js";
import { avisoRetomarHoy, avisoPuenteHoy } from "./sintesis.js";
import { colaRepaso } from "../estudio.js";
import { planHoy, pendientesReleer } from "../aprendizaje.js";

export function pintarHoy(raiz) {
  const d = estado.datos;
  const hora = new Date().getHours();
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
  const activas = rutasActivas(d).map((ruta) => ({ ruta, res: resumenRuta(d, ruta) }));
  const [primera, ...resto] = activas.filter((x) => x.res.siguiente);
  const corto = pasoCorto(d);
  const bandeja = recursosEnBandeja(d).length;
  const hoyMin = minutosPorDia(d).get(hoyISO()) || 0;

  let html = `<div class="cabeza-vista portada-hoy"><div class="fondo-portada" aria-hidden="true"><i class="mv-paralaje"></i></div><div class="titulos"><p class="etiqueta">${escapar(fechaLarga())}</p><h1>${saludo}</h1>
    <p class="bajada">${hoyMin ? `Hoy llevas ${duracion(hoyMin)} de estudio.` : activas.length ? "¿Qué estudiamos hoy?" : "Empieza eligiendo qué quieres aprender."}</p></div></div>`;

  if (!d.rutas.length) {
    html += `<div class="tarjeta tarjeta-destacada"><p class="etiqueta">Para empezar</p>
      <p class="titulo-paso">Paideia trae 47 rutas armadas para ti</p>
      <p class="meta">Nueve áreas (CBS, psicología, filosofía, política, historia, literatura, artes, programación y portugués), cada una en partes de principiante a muy avanzado: cuatro por área y diez en psicología. Programación suma una serie de telefonía IP, en cinco partes, para montar una central de llamadas.</p>
      <div class="botones-fila" style="margin-top:14px"><button type="button" class="boton" data-accion="semillas">Ver e importar las rutas</button>
      <button type="button" class="boton fantasma" data-accion="importar">Importar una ruta en texto</button></div></div>`;
  } else if (primera) {
    html += planHoyHTML(d, primera);
    html += tarjetaSiguiente(primera, true);
  } else if (!activas.length) {
    html += `<div class="aviso"><p>No tienes rutas activas. Elige una o dos para que aparezcan aquí.</p><a class="boton primario" href="#rutas">Ver rutas</a></div>`;
  }

  if (resto.length) {
    html += `<p class="subtitulo">También en curso</p><div class="rejilla">${resto.map((x) => tarjetaSiguiente(x, false)).join("")}</div>`;
  }

  html += avisoSemanaHoy();
  html += avisoRepasoHoy();
  html += avisoRetomarHoy();

  if (corto && corto.paso.id !== primera?.res.siguiente?.paso.id) {
    html += `<p class="subtitulo">Si tienes 15 minutos</p>
      <button type="button" class="tarjeta tarjeta-clic mv-vivo mv-vivo" data-paso="${corto.paso.id}"><div class="fila-siguiente">
        <span class="icono-tipo">${tipoInfo(corto.paso.tipo).icono}</span><div class="cuerpo"><div class="nombre-ruta">${escapar(corto.paso.titulo)}</div>
        <div class="meta"><span>${escapar(corto.ruta.nombre)}</span><span>${textoDuracion(corto.paso.minutos)}</span></div></div></div></button>`;
  }

  if (bandeja) {
    html += `<p class="subtitulo">Bandeja</p><a class="tarjeta tarjeta-clic mv-vivo mv-vivo" href="#recursos/bandeja" style="text-decoration:none">
      <b>${bandeja}</b> ${bandeja === 1 ? "recurso guardado espera" : "recursos guardados esperan"} que los clasifiques.</a>`;
  }

  html += avisoPuenteHoy();
  html += avisoNovedadesHoy();

  html += `<p class="subtitulo">Constancia</p><div class="tarjeta">${calendarioHTML()}</div>`;
  raiz.innerHTML = html;
}

// 3.4 · Una línea con el orden sugerido y el tiempo total; se oculta en Ajustes si no te sirve.
function planHoyHTML(d, primera) {
  if (d.ajustes.planHoy === false) return "";
  const plan = planHoy(d, { cola: d.tarjetas.length ? colaRepaso(d) : null, siguiente: primera.res.siguiente ? { ...primera.res.siguiente, ruta: primera.ruta } : null, releer: pendientesReleer(d) });
  if (plan.length < 2) return "";
  const total = plan.reduce((s, x) => s + (x.minutos || 0), 0);
  return `<div class="tarjeta plan-hoy"><p class="etiqueta">Un orden posible para hoy${total ? ` · unos ${duracion(total)}` : ""}</p>
    <ol>${plan.map((x) => `<li>${x.tipo === "repaso" ? `<a href="#repaso">${escapar(x.texto)}</a>` : `<button type="button" class="enlace" data-paso="${escapar(x.pasoId)}">${escapar(x.texto)}</button>`}${x.minutos ? ` <span class="ayuda">· ${textoDuracion(x.minutos)}</span>` : ""}</li>`).join("")}</ol></div>`;
}

// 3.4 · La página donde ibas: la del lector de Paideia o el último subrayado con página (KOReader o lector).
export function paginaDondeIbas(d, recursoId) {
  const lector = Number(preferencia(`pagina-${recursoId}`, 0)) || 0;
  const citas = (fichaDe(d, recursoId)?.citas || []).filter((c) => c.pagina).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  return Math.max(lector, Number(citas[0]?.pagina) || 0);
}
function dondeQuedaste(rec) {
  const p = paginaDondeIbas(estado.datos, rec.id);
  return p ? `<p class="ayuda" style="margin:6px 0 0">Ibas en la página ${p} · <a href="#leer/${escapar(rec.id)}">seguir leyendo aquí</a></p>` : "";
}

function tarjetaSiguiente({ ruta, res }, destacada) {
  const s = res.siguiente;
  const rec = s.paso.recursoId ? buscarRecurso(estado.datos, s.paso.recursoId) : null;
  return `<div class="tarjeta ${destacada ? "tarjeta-destacada" : ""}">
    <p class="etiqueta">${destacada ? "Continuar · " : ""}${escapar(ruta.nombre)}</p>
    <p class="titulo-paso">${tipoInfo(s.paso.tipo).icono} ${escapar(s.paso.titulo)}</p>
    <div class="meta"><span>${escapar(s.modulo.nombre)}</span>${s.paso.minutos ? `<span>${textoDuracion(s.paso.minutos)}</span>` : ""}${rec?.autor ? `<span>${escapar(rec.autor)}</span>` : ""}</div>
    ${rec ? dondeQuedaste(rec) : ""}
    ${barraProgreso(res.porcentaje)}
    <div class="meta"><span>${res.hechos} de ${res.total} pasos · ${res.porcentaje}%</span>${!destacada ? chipsAreas(ruta.areas) : ""}</div>
    <div class="botones-fila" style="margin-top:12px"><button type="button" class="boton ${destacada ? "" : "primario"}" data-paso="${s.paso.id}">Estudiar</button>
      <button type="button" class="boton ${destacada ? "fantasma" : ""}" data-hecho="${s.paso.id}">Marcar hecho</button>
      <a class="boton fantasma" href="#ruta/${ruta.id}">Ver ruta</a></div></div>`;
}

export function calendarioHTML(n = matchMedia("(max-width: 860px)").matches ? 16 : 26) {
  const semanas = calendario(estado.datos, n);
  const hoy = hoyISO();
  const nivel = (m) => (m === null ? "" : m === 0 ? 0 : m < 20 ? 1 : m < 45 ? 2 : m < 90 ? 3 : 4);
  const total = semanas.flatMap((s) => s.dias).filter((x) => x.minutos).length;
  const ritmo = Math.round(ritmoSemanal(estado.datos));
  const mes = (iso) => MESES[Number(iso.slice(5, 7)) - 1];
  return `<div class="calendario" aria-label="Días de estudio">${semanas.map((s) => `<div class="semana" title="Semana del ${Number(s.inicio.slice(8))} ${mes(s.inicio)}">
      ${s.dias.map((x) => `<i data-n="${nivel(x.minutos)}" class="${x.futuro ? "futuro" : ""} ${x.iso === hoy ? "hoy" : ""}" title="${Number(x.iso.slice(8))} ${mes(x.iso)}${x.minutos ? ` · ${duracion(x.minutos)}` : ""}"></i>`).join("")}</div>`).join("")}</div>
    <div class="leyenda-cal"><span>${total} ${total === 1 ? "día" : "días"} con estudio${ritmo ? ` · unos ${duracion(ritmo)} por semana` : ""}</span><span class="espaciador"></span>
      <span>menos</span>${[0, 1, 2, 3, 4].map((n) => `<i data-n="${n}" style="background:${n ? `color-mix(in srgb, var(--acento) ${[0, 30, 55, 80, 100][n]}%, var(--superficie-2))` : "var(--superficie-2)"}"></i>`).join("")}<span>más</span></div>`;
}

// 0.8 · Síntesis de fin de módulo o de ruta, prueba de entrada de una parte, preguntas puente y «Para retomar» en Hoy.
import { estado, escapar, guardar, pintar, fechaCorta, tipoInfo } from "../nucleo.js";
import { buscarRuta } from "../modelo.js";
import { abrirDialogo, toast } from "../ui.js";
import {
  PARTES_SINTESIS, buscarSintesis, guardarSintesis, pruebaEntrada, resultadoPrueba, guardarPrueba,
  preguntasPuente, guardarPuente, pendientesReleer, quitarRelectura, tieneClave,
} from "../aprendizaje.js";

// Se abre sola al terminar el último paso obligatorio de un módulo (o de la ruta). `despues` sigue con lo que tocaba.
export function abrirSintesis(rutaId, moduloId = null, { despues } = {}) {
  const d = estado.datos;
  const ruta = buscarRuta(d, rutaId);
  if (!ruta) return;
  const modulo = moduloId ? ruta.modulos.find((m) => m.id === moduloId) : null;
  const previa = buscarSintesis(d, rutaId, moduloId) || {};
  let seguir = false;
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo">
      <p class="etiqueta">${modulo ? `Terminaste el módulo · ${escapar(ruta.nombre)}` : "Terminaste la ruta"}</p>
      <h2 style="margin:6px 0">${escapar(modulo ? modulo.nombre : ruta.nombre)}</h2>
      <p class="bajada">Escribir lo que aprendiste, sin mirar, es de lo que más ayuda a recordarlo. Cinco minutos bastan.</p>
      ${modulo?.objetivo ? `<p class="ayuda">Objetivo del módulo: ${escapar(modulo.objetivo)}</p>` : ""}
      ${PARTES_SINTESIS.map((p) => `<label class="campo"><span>${p.nombre}</span><textarea name="${p.k}" rows="${p.k === "ideas" ? 5 : 3}" placeholder="${escapar(p.ayuda)}">${escapar(previa[p.k] || "")}</textarea></label>`).join("")}
    </div>
    <div class="dialogo-pie"><button class="boton izquierda fantasma" value="ok" data-saltar>Ahora no</button>
      <button class="boton primario" value="ok" data-guardar>Guardar síntesis</button></div>`,
    alAbrir: (f) => f.ideas.focus(),
    alEnviar: (f, boton) => {
      seguir = true;
      if (boton.hasAttribute("data-saltar")) return;
      const s = guardarSintesis(estado.datos, rutaId, moduloId, Object.fromEntries(PARTES_SINTESIS.map((p) => [p.k, f[p.k].value])));
      if (s) { guardar(); pintar(); toast("Síntesis guardada"); }
    },
    alCerrar: () => { if (seguir) setTimeout(() => despues?.(), 60); },
  });
}

// Las síntesis de una ruta, para la vista de la ruta.
export function bloqueSintesisRuta(ruta) {
  const d = estado.datos;
  const lista = (d.sintesis || []).filter((s) => s.rutaId === ruta.id);
  if (!lista.length) return "";
  const nombre = (s) => (s.moduloId ? ruta.modulos.find((m) => m.id === s.moduloId)?.nombre || "Módulo" : "Toda la ruta");
  return `<p class="subtitulo">Tus síntesis</p><div class="tarjeta lista-sintesis">${lista.map((s) => `<details><summary><b>${escapar(nombre(s))}</b> <span class="ayuda" style="margin:0">${fechaCorta(s.fecha)}</span></summary>
    ${PARTES_SINTESIS.filter((p) => s[p.k]).map((p) => `<p class="etiqueta">${p.nombre}</p><p>${escapar(s[p.k]).replace(/\n/g, "<br>")}</p>`).join("")}
    <button type="button" class="boton chico fantasma" data-editar-sintesis="${escapar(s.rutaId)}|${escapar(s.moduloId || "")}">Editar</button></details>`).join("")}</div>`;
}

// ---------- prueba de entrada ----------
export function hayPruebaEntrada(ruta) {
  return pruebaEntrada(estado.datos, ruta).preguntas.length > 0;
}
export function abrirPruebaEntrada(rutaId) {
  const d = estado.datos;
  const ruta = buscarRuta(d, rutaId);
  const { requeridas, preguntas } = pruebaEntrada(d, ruta);
  if (!preguntas.length) { toast("Las rutas que pide esta parte no tienen preguntas todavía."); return; }
  const respuestas = [];
  let i = 0;
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo" id="prueba"></div><div class="dialogo-pie" id="prueba-pie"></div>`,
    alAbrir: (f) => {
      const cuerpo = f.querySelector("#prueba");
      const pie = f.querySelector("#prueba-pie");
      let mostrando = false;
      const pintarPregunta = () => {
        if (i >= preguntas.length) { fin(); return; }
        const p = preguntas[i];
        cuerpo.innerHTML = `<p class="etiqueta">Prueba de entrada · ${i + 1} de ${preguntas.length} · de «${escapar(p.ruta)}»</p>
          ${p.paso.vineta ? `<div class="vineta"><p>${escapar(p.paso.vineta)}</p></div>` : ""}
          <p class="titulo-paso">${tipoInfo(p.paso.tipo).icono} ${escapar(p.paso.titulo)}</p>
          <p class="ayuda">Piensa la respuesta antes de seguir. No cuenta para nada: solo sirve para saber qué repasar.</p>
          ${mostrando && tieneClave(p.paso) ? `<div class="clave-paso"><p class="etiqueta">Respuesta de referencia</p><p>${escapar(p.paso.clave)}</p></div>` : ""}`;
        pie.innerHTML = !mostrando && tieneClave(p.paso)
          ? `<button class="boton" value="no">Salir</button><button type="button" class="boton primario" data-mostrar>Ver la respuesta</button>`
          : `<button type="button" class="boton" data-r="no">No lo sabía</button><button type="button" class="boton" data-r="duda">Más o menos</button><button type="button" class="boton primario" data-r="si">Lo sabía</button>`;
      };
      const fin = () => {
        const res = resultadoPrueba(preguntas, respuestas);
        guardarPrueba(estado.datos, rutaId, res);
        guardar(); pintar();
        cuerpo.innerHTML = `<p class="etiqueta">Prueba de entrada</p><p class="titulo-paso">${res.bien} de ${res.total} las sabías</p>
          ${res.repasar.length ? `<p>Antes de empezar, conviene repasar:</p><ul class="lista-ayuda">${res.repasar.map((x) => `<li><a href="#ruta/${x.rutaId}" data-cerrar-y-ir>${escapar(x.ruta)}</a> · ${escapar(x.modulo)}</li>`).join("")}</ul>`
            : `<p>Tienes la base de ${requeridas.map((r) => `«${escapar(r.nombre)}»`).join(" y ")}. Puedes empezar.</p>`}`;
        pie.innerHTML = `<button class="boton primario" value="no">Cerrar</button>`;
      };
      f.addEventListener("click", (e) => {
        if (e.target.closest("[data-mostrar]")) { mostrando = true; pintarPregunta(); return; }
        const r = e.target.closest("[data-r]");
        if (r) { respuestas[i] = r.dataset.r; i++; mostrando = false; pintarPregunta(); return; }
        const a = e.target.closest("[data-cerrar-y-ir]");
        if (a) { e.preventDefault(); f.closest("dialog").close(); location.hash = a.getAttribute("href"); }
      });
      pintarPregunta();
    },
  });
}

// ---------- Hoy: para retomar y pregunta puente ----------
export function avisoRetomarHoy() {
  const lista = pendientesReleer(estado.datos);
  if (!lista.length) return "";
  return `<p class="subtitulo">Para retomar</p><div class="tarjeta">${lista.slice(0, 5).map((x) => `<div class="fila-siguiente">
      <span class="icono-tipo">${tipoInfo(x.paso.tipo).icono}</span><div class="cuerpo"><div class="nombre-ruta">${escapar(x.paso.titulo)}</div>
      <div class="meta"><span>${escapar(x.ruta.nombre)}</span><span>Lo marcaste como poco claro</span></div></div>
      <button type="button" class="boton chico" data-paso="${x.paso.id}">Abrir</button><button type="button" class="boton chico fantasma" data-quitar-releer="${x.paso.id}" title="Ya está claro">Listo</button></div>`).join("")}</div>`;
}

export function avisoPuenteHoy() {
  const d = estado.datos;
  if (d.ajustes.puentes === false) return "";
  const [p] = preguntasPuente(d, 1);
  if (!p || (d.sintesis || []).some((s) => s.id === `puente:${[p.a.id, p.b.id].sort().join(":")}`)) return "";
  return `<p class="subtitulo">Pregunta puente</p><div class="tarjeta"><p style="margin-top:0">${escapar(p.pregunta)}</p>
    <p class="ayuda">Une dos cosas que aprendiste en áreas distintas. No hay respuesta correcta: lo que cuenta es buscar la conexión.</p>
    <div class="botones-fila"><button type="button" class="boton chico" data-puente>Responder</button></div></div>`;
}

export function abrirPuente() {
  const d = estado.datos;
  const [p] = preguntasPuente(d, 1);
  if (!p) return;
  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><p class="etiqueta">Pregunta puente</p><h2 style="margin:6px 0">${escapar(p.pregunta)}</h2>
      <p class="ayuda"><b>${escapar(p.a.termino)}:</b> ${escapar(p.a.definicion)}<br><b>${escapar(p.b.termino)}:</b> ${escapar(p.b.definicion)}</p>
      <label class="campo"><span>La conexión, con tus palabras</span><textarea name="texto" rows="4"></textarea></label>
      <p class="ayuda">Queda en tus síntesis y los dos conceptos quedan relacionados en el glosario y el mapa.</p></div>
      <div class="dialogo-pie"><button class="boton" value="no">Ahora no</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alAbrir: (f) => f.texto.focus(),
    alEnviar: (f) => {
      if (!guardarPuente(estado.datos, p.a, p.b, f.texto.value)) return false;
      guardar(); pintar(); toast("Conexión guardada");
    },
  });
}

export function manejarClicSintesis(e) {
  const q = e.target.closest("[data-quitar-releer]");
  if (q) { if (quitarRelectura(estado.datos, q.dataset.quitarReleer)) { guardar(); pintar(); } return true; }
  if (e.target.closest("[data-puente]")) { abrirPuente(); return true; }
  const es = e.target.closest("[data-editar-sintesis]");
  if (es) { const [r, m] = es.dataset.editarSintesis.split("|"); abrirSintesis(r, m || null); return true; }
  const pe = e.target.closest("[data-prueba-entrada]");
  if (pe) { abrirPruebaEntrada(pe.dataset.pruebaEntrada); return true; }
  return false;
}

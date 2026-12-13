// Estudiar un paso: qué hacer, el recurso, temporizador de sesión, notas o respuesta y cuánto lo entendiste.
import { estado, escapar, guardar, pintar, duracion, tipoInfo, COMPRENSION } from "../nucleo.js";
import { buscarPaso, buscarRecurso, marcarPaso, avance, registrarSesion, todosLosPasos } from "../modelo.js";
import { abrirDialogo, toast, portadaHTML, textoDuracion } from "../ui.js";
import { abrirEnlace } from "../plataforma.js";
import { botonesArchivo } from "./lecturas.js";
import { sePuedeLeerAqui } from "./lector.js";
import { buscarPorIdea, ecoLocalDisponible, ecoConfigurado, indiceEnMemoria } from "../eco.js";
import { abrirRecurso } from "./recursos.js";
import { terminosDePaso, guardarConcepto, nuevaTarjeta, fichaDe, agregarMarca, textoMinuto, leerMinuto, idYoutube } from "../estudio.js";
import { subir, miniaturasPaso } from "./bocetos.js";
import {
  PIDE_RESPUESTA, tieneClave, tarjetaDeRespuesta, guardarRespuestasLectura, PARTES_COMENTARIO, guardarComentario,
  accionesComprension, programarRelectura, preguntaTutor, cierraModulo, cierraRuta,
} from "../aprendizaje.js";
import { abrirSintesis } from "./sintesis.js";
import { enlaceRoto, identificadorRoto, cargarEnlaces } from "../enlaces.js";

// Una sola sesión a la vez; sobrevive a cerrar el diálogo (y a recargar, guardada en el dispositivo).
const K_SESION = "paideia:sesion";
const leerSesion = () => { try { return JSON.parse(localStorage.getItem(K_SESION)) || null; } catch { return null; } };
const guardarSesion = (s) => { try { s ? localStorage.setItem(K_SESION, JSON.stringify(s)) : localStorage.removeItem(K_SESION); } catch {} };
export const sesionEnCurso = leerSesion;

let reloj = null;

function enlacesRecurso(r) {
  if (!r) return "";
  const enlaces = [];
  const archivo = botonesArchivo(r);
  const leerAqui = sePuedeLeerAqui(r) ? `<a class="boton chico" href="#leer/${escapar(r.id)}">Leer aquí</a>` : "";
  if (archivo) enlaces.push(archivo);
  if (leerAqui) enlaces.push(leerAqui);
  if (r.url) enlaces.push(`<button type="button" class="boton chico${archivo ? "" : " primario"}" data-abrir="${escapar(r.url)}">${archivo ? "Abrir en la web" : "Abrir"}</button>`);
  if (r.doi && !r.url) enlaces.push(`<button type="button" class="boton chico" data-abrir="https://doi.org/${escapar(r.doi)}">Abrir DOI</button>`);
  if (!r.url && ["libro", "capítulo"].includes(r.tipo)) {
    const q = encodeURIComponent([r.titulo, r.autor].filter(Boolean).join(" "));
    enlaces.push(`<button type="button" class="boton chico" data-abrir="https://openlibrary.org/search?q=${q}">Open Library</button>`);
    enlaces.push(`<button type="button" class="boton chico" data-abrir="https://www.buscalibre.com.co/libros/search?q=${q}">Buscalibre</button>`);
  }
  if (!r.url && ["paper", "artículo"].includes(r.tipo) && !r.doi) enlaces.push(`<button type="button" class="boton chico" data-abrir="https://scholar.google.com/scholar?q=${encodeURIComponent(r.titulo)}">Buscar el texto</button>`);
  const roto = enlaceRoto(r.url);
  if (roto) enlaces.unshift(`<p class="ayuda aviso-enlace" style="flex-basis:100%;margin:0 0 4px">⚠ El enlace no respondía en la revisión del ${roto.fecha.slice(8)}/${roto.fecha.slice(5, 7)}. Prueba las otras formas de conseguirlo.</p>`);
  const idRoto = identificadorRoto(r);
  if (idRoto) enlaces.unshift(`<p class="ayuda aviso-enlace" style="flex-basis:100%;margin:0 0 4px">⚠ ${idRoto.doi ? "El DOI" : "El ISBN"} de este recurso no pasó la revisión del ${idRoto.fecha.slice(8)}/${idRoto.fecha.slice(5, 7)}: ${escapar(idRoto.error || "no se encontró")}.</p>`);
  enlaces.push(`<button type="button" class="boton chico" data-ir-ficha="${r.id}">Ficha de lectura</button>`);
  enlaces.push(`<button type="button" class="boton chico fantasma" data-ver-recurso="${r.id}">Datos</button>`);
  return enlaces.join("");
}

export function abrirPaso(pasoId) {
  cargarEnlaces();
  const d = estado.datos;
  const x = buscarPaso(d, pasoId);
  if (!x) { toast("Ese paso ya no existe."); return; }
  const { ruta, modulo, paso } = x;
  const rec = paso.recursoId ? buscarRecurso(d, paso.recursoId) : null;
  const av = avance(d, paso.id) || {};
  const lista = todosLosPasos(ruta);
  const i = lista.findIndex((y) => y.paso.id === paso.id);
  const anterior = lista[i - 1]?.paso.id;
  const siguiente = lista[i + 1]?.paso.id;
  const sesion = leerSesion();
  const sesionAqui = sesion?.pasoId === paso.id;

  const pideRespuesta = PIDE_RESPUESTA.includes(paso.tipo);
  const tarjetaControl = pideRespuesta ? d.tarjetas.find((t) => t.pasoId === paso.id && t.tipo === "pregunta" && t.pregunta === undefined) : null;
  const yt = rec ? idYoutube(rec.url) : null;
  const notaRapida = `<label class="campo"><span>Notas rápidas</span><textarea name="nota" placeholder="Ideas, dudas, páginas…">${escapar(av.nota || "")}</textarea>
       <p class="ayuda">Aquí van apuntes cortos de este paso; el resumen y las ideas del recurso van en su ficha de lectura.</p></label>`;
  const campoTexto = pideRespuesta ? bloqueRespuesta(paso, av, tarjetaControl)
    : paso.tipo === "comentario" ? bloqueComentario(av) + notaRapida
    : notaRapida;

  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo">
      <p class="etiqueta">${escapar(ruta.nombre)} · ${escapar(modulo.nombre)}</p>
      <h2 style="margin:6px 0 4px">${tipoInfo(paso.tipo).icono} ${escapar(paso.titulo)}</h2>
      ${paso.nota ? `<p class="bajada" style="margin:0 0 6px">${escapar(paso.nota)}</p>` : ""}
      <div class="meta">${paso.minutos ? `<span>${textoDuracion(paso.minutos)}</span>` : ""}${paso.opcional ? `<span class="etiqueta-opcional">opcional</span>` : ""}<span>Paso ${i + 1} de ${lista.length}</span></div>
      ${modulo.objetivo ? `<p class="ayuda" style="margin-top:8px">Objetivo del módulo: ${escapar(modulo.objetivo)}</p>` : ""}
      ${rec ? `<div class="ficha-recurso">${portadaHTML(rec)}<div class="cuerpo"><b>${escapar(rec.titulo)}</b>
        <div class="meta">${[rec.autor, rec.editorial, rec.anio, rec.idioma].filter(Boolean).map((t) => `<span>${escapar(t)}</span>`).join("")}</div>
        <div class="botones-fila" style="margin-top:8px">${enlacesRecurso(rec)}</div></div></div>` : ""}
      ${paso.alternativas?.length ? bloqueAlternativas(paso) : ""}
      ${paso.tipo === "caso" && paso.vineta ? `<div class="vineta"><p class="etiqueta">El caso</p><p>${escapar(paso.vineta)}</p></div>` : ""}
      ${paso.terminos?.length ? bloqueTerminos(d, paso) : ""}
      ${paso.preguntas?.length && !pideRespuesta ? bloquePreguntas(d, paso, av) : ""}
      ${yt ? bloqueVideo(d, rec, yt) : ""}
      ${paso.tipo === "dibujo" ? `<div class="bloque-bocetos"><p class="subtitulo" style="margin-top:14px">Bocetos de este paso</p><div id="miniaturas-paso"></div>
        <label class="boton chico">📷 Subir foto del boceto<input type="file" accept="image/*" capture="environment" multiple hidden name="fotoBoceto"></label>
        <a class="enlace" href="#bocetos" data-cerrar-y-ir style="margin-left:8px">Ver todos</a></div>` : ""}
      ${paso.cuaderno || paso.tipo === "notebook" || paso.leccion ? `<div class="botones-fila practica-paso">
        ${paso.leccion ? `<a class="boton" href="#leccion/${escapar(paso.leccion)}" data-cerrar-y-ir>▶ Abrir la lección interactiva</a>` : ""}
        ${paso.cuaderno || paso.tipo === "notebook" ? `<a class="boton" href="#cuaderno/${paso.id}" data-cerrar-y-ir>🐍 Abrir el cuaderno de Python</a>` : ""}</div>` : ""}
      <div class="temporizador"><span class="reloj" id="reloj">${sesionAqui ? "…" : "0:00"}</span>
        ${sesionAqui ? `<button type="button" class="boton primario" data-sesion="terminar">Terminar sesión</button><button type="button" class="boton fantasma" data-sesion="descartar">Descartar</button>`
          : `<button type="button" class="boton primario" data-sesion="empezar" ${sesion ? "disabled title=\"Ya hay una sesión en curso en otro paso\"" : ""}>Empezar sesión</button>
             <span class="ayuda" style="margin:0">o anota minutos: <input type="number" name="minutos" min="1" max="600" style="width:76px" class="selector"> <button type="button" class="boton chico" data-sesion="manual">Anotar</button></span>`}
        ${av.minutos ? `<span class="ayuda" style="margin:0">Llevas ${duracion(av.minutos)} en este paso.</span>` : ""}</div>
      ${campoTexto}
      <div class="campo"><span>¿Cuánto lo entendiste?</span><div class="comprension" role="group" aria-label="Cuánto lo entendiste">${Object.entries(COMPRENSION).map(([n, t]) => `<button type="button" class="chip" data-comprension="${n}" aria-pressed="${String(av.comprension) === n}">${"●".repeat(+n)}${"○".repeat(4 - n)} ${t}</button>`).join("")}</div>
        <div id="acciones-comprension" aria-live="polite">${bloqueAcciones(d, paso, av.comprension)}</div></div>
      ${d.ajustes.ecoEnPaso !== false ? `<div class="eco-paso" id="eco-paso" aria-live="polite"></div>` : ""}
    </div>
    <div class="dialogo-pie">
      <button class="boton izquierda fantasma" value="ok" data-ir="${anterior || ""}" ${anterior ? "" : "disabled"}>← Anterior</button>
      <button class="boton fantasma" value="ok" data-ir="${siguiente || ""}" ${siguiente ? "" : "disabled"}>Siguiente →</button>
      <button class="boton" value="ok" data-guardar>Guardar</button>
      <button class="boton primario" value="ok" data-hecho>${av.hecho ? "Desmarcar hecho" : "Marcar hecho"}</button></div>`,
    alAbrir: (f, dlg) => {
      let comprension = av.comprension || null;
      f.querySelectorAll("[data-comprension]").forEach((b) => b.addEventListener("click", () => {
        comprension = Number(b.dataset.comprension);
        f.querySelectorAll("[data-comprension]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        f.querySelector("#acciones-comprension").innerHTML = bloqueAcciones(estado.datos, paso, comprension);
      }));
      f._comprension = () => comprension;
      relacionadoEnLecturas(f.querySelector("#eco-paso"), paso, rec);
      f.addEventListener("click", (e) => {
        const ab = e.target.closest("[data-abrir]");
        if (ab) { abrirEnlace(ab.dataset.abrir); return; }
        const vr = e.target.closest("[data-ver-recurso]");
        if (vr) { guardarTextos(f); dlg.close(); abrirRecurso(vr.dataset.verRecurso); return; }
        const fi = e.target.closest("[data-ir-ficha]");
        if (fi) { guardarTextos(f); dlg.close(); location.hash = `#ficha/${fi.dataset.irFicha}`; return; }
        const ir = e.target.closest("[data-cerrar-y-ir]");
        if (ir) { e.preventDefault(); guardarTextos(f); dlg.close(); location.hash = ir.getAttribute("href"); return; }
        if (manejarVideo(e, f, rec, yt)) return;
        if (e.target.closest("[data-ver-clave]")) {
          const caja = f.querySelector("#clave-paso");
          caja.hidden = false;
          e.target.closest("[data-ver-clave]").remove();
          caja.querySelector("input, button")?.focus();
          return;
        }
        const ac = e.target.closest("[data-accion-comprension]");
        if (ac) { accionComprension(ac.dataset.accionComprension, f); return; }
        const s = e.target.closest("[data-sesion]");
        if (!s) return;
        const accion = s.dataset.sesion;
        if (accion === "empezar") { guardarSesion({ pasoId: paso.id, rutaId: ruta.id, recursoId: rec?.id || null, inicio: Date.now() }); guardarTextos(f); abrirPaso(paso.id); pintar(); }
        if (accion === "descartar") { guardarSesion(null); guardarTextos(f); abrirPaso(paso.id); pintar(); }
        if (accion === "terminar") { terminarSesion(); guardarTextos(f); abrirPaso(paso.id); }
        if (accion === "manual") {
          const m = Number(f.minutos.value);
          if (!m) return;
          registrarSesion(estado.datos, { minutos: m, rutaId: ruta.id, pasoId: paso.id, recursoId: rec?.id || null });
          sumarMinutos(paso.id, m);
          guardarTextos(f); guardar(); abrirPaso(paso.id); pintar();
          toast(`${duracion(m)} anotados`);
        }
      });
      // Enter en un campo de una línea no debe enviar el diálogo (el primer botón es «Anterior»).
      f.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
        e.preventDefault();
        if (["textoMarca", "minutoMarca"].includes(e.target.name)) f.querySelector("[data-marcar]")?.click();
        if (e.target.name === "minutos") f.querySelector("[data-sesion='manual']")?.click();
      });
      // Al empezar a escribir una nota del video, se fija el minuto en que ibas.
      f.textoMarca?.addEventListener("input", () => {
        if (!f.minutoMarca.value && reproductor?.getCurrentTime) f.minutoMarca.value = textoMinuto(reproductor.getCurrentTime());
      });
      if (paso.tipo === "dibujo") {
        const cont = f.querySelector("#miniaturas-paso");
        miniaturasPaso(cont, paso.id);
        f.fotoBoceto.addEventListener("change", async () => {
          if (await subir([...f.fotoBoceto.files], { pasoId: paso.id, rutaId: ruta.id })) miniaturasPaso(cont, paso.id);
          f.fotoBoceto.value = "";
        });
      }
      clearInterval(reloj);
      if (sesionAqui) {
        const pintarReloj = () => {
          const s = Math.floor((Date.now() - sesion.inicio) / 1000);
          const el = document.getElementById("reloj");
          if (!el) { clearInterval(reloj); return; }
          el.textContent = `${Math.floor(s / 3600) ? `${Math.floor(s / 3600)}:` : ""}${String(Math.floor((s % 3600) / 60)).padStart(Math.floor(s / 3600) ? 2 : 1, "0")}:${String(s % 60).padStart(2, "0")}`;
        };
        pintarReloj();
        reloj = setInterval(pintarReloj, 1000);
      }
    },
    alCerrar: () => { clearInterval(reloj); reproductor = null; },
    alEnviar: (f, boton) => {
      guardarTextos(f, f._comprension?.());
      if (boton.hasAttribute("data-hecho")) {
        const hecho = !(avance(estado.datos, paso.id)?.hecho);
        marcarPaso(estado.datos, paso.id, hecho);
        if (hecho && leerSesion()?.pasoId === paso.id) terminarSesion();
        guardar(); pintar();
        if (hecho) {
          toast("Paso hecho");
          const d2 = estado.datos;
          const rutaCompleta = cierraRuta(d2, ruta);
          if (cierraModulo(d2, ruta, modulo.id) && d2.ajustes.sintesis !== false) {
            setTimeout(() => abrirSintesis(ruta.id, modulo.id, { despues: () => rutaCompleta ? abrirSintesis(ruta.id, null, { despues: () => siguiente && abrirPaso(siguiente) }) : siguiente && abrirPaso(siguiente) }), 60);
          } else if (siguiente) setTimeout(() => abrirPaso(siguiente), 60);
        }
        return;
      }
      guardar(); pintar();
      if (boton.dataset.ir) setTimeout(() => abrirPaso(boton.dataset.ir), 60);
    },
  });

  function guardarTextos(f, comprension = f._comprension?.()) {
    const actual = avance(estado.datos, paso.id) || { hecho: false };
    const cambios = {};
    if (f.respuesta) cambios.respuesta = f.respuesta.value.trim();
    if (f.nota) cambios.nota = f.nota.value.trim();
    if (comprension) cambios.comprension = comprension;
    let cambio = false;
    if (Object.entries(cambios).some(([k, v]) => (actual[k] || "") !== v)) {
      estado.datos.progreso[paso.id] = { ...actual, ...cambios };
      cambio = true;
    }
    // Definiciones de los términos → glosario (y de ahí al repaso).
    f.querySelectorAll("[data-termino]").forEach((ta) => {
      const termino = ta.dataset.termino;
      const definicion = ta.value.trim();
      const previo = terminosDePaso(estado.datos, { terminos: [termino] })[0].concepto;
      if ((previo?.definicion || "") === definicion) return;
      if (!definicion && !previo) return;
      guardarConcepto(estado.datos, { ...(previo ? { id: previo.id } : { termino, areas: [...ruta.areas], repasar: true }), definicion });
      cambio = true;
    });
    // Control o caso → tarjeta de pregunta (con la respuesta de referencia al reverso si la ruta la trae).
    if (f.alRepaso) {
      const respuesta = f.respuesta.value.trim();
      const r = tarjetaDeRespuesta(estado.datos, ruta, paso, respuesta, { activa: f.alRepaso.checked && (!!respuesta || tieneClave(paso)) });
      if (r.nueva) toast("La pregunta pasa al repaso");
      if (r.cambio) cambio = true;
    }
    // Criterios de la respuesta de referencia que cubriste.
    const criterios = [...f.querySelectorAll("[data-criterio]")];
    if (criterios.length) {
      const marcados = criterios.filter((c) => c.checked).map((c) => Number(c.dataset.criterio));
      const a = estado.datos.progreso[paso.id] || { hecho: false };
      if (JSON.stringify(a.criterios || []) !== JSON.stringify(marcados)) { estado.datos.progreso[paso.id] = { ...a, criterios: marcados }; cambio = true; }
    }
    // Preguntas de la lectura → tarjetas.
    const preguntas = [...f.querySelectorAll("[data-pregunta-lectura]")];
    if (preguntas.length) {
      const respuestas = [];
      for (const ta of preguntas) respuestas[Number(ta.dataset.preguntaLectura)] = { texto: ta.value, repasar: !!f.querySelector(`[data-repasar-pregunta="${ta.dataset.preguntaLectura}"]`)?.checked };
      const r = guardarRespuestasLectura(estado.datos, ruta, paso, respuestas);
      if (r.creadas) toast(r.creadas === 1 ? "Una pregunta pasa al repaso" : `${r.creadas} preguntas pasan al repaso`);
      if (r.cambio) cambio = true;
    }
    // Comentario de texto.
    if (f.querySelector("[data-comentario]")) {
      const partes = Object.fromEntries([...f.querySelectorAll("[data-comentario]")].map((ta) => [ta.dataset.comentario, ta.value]));
      if (guardarComentario(estado.datos, paso.id, partes)) cambio = true;
    }
    if (cambio) guardar();
  }

  function accionComprension(id, f) {
    const d2 = estado.datos;
    if (id === "releer") { guardarTextos(f); programarRelectura(d2, paso.id, 3); guardar(); toast("En tres días aparece en Hoy, en «Para retomar»"); return; }
    if (id === "alternativa") {
      const alt = paso.alternativas[0];
      const url = alt.match(/https?:\/\/\S+/)?.[0];
      if (url) abrirEnlace(url); else f.querySelector(".bloque-alternativas")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (id === "preguntas") { const ta = f.querySelector("[data-pregunta-lectura]"); ta?.scrollIntoView({ behavior: "smooth", block: "center" }); ta?.focus(); return; }
    if (id === "terminos") { const ta = f.querySelector("[data-termino]"); ta?.scrollIntoView({ behavior: "smooth", block: "center" }); ta?.focus(); return; }
    if (id === "tutor") {
      const texto = preguntaTutor(d2, paso.id, f.nota?.value.trim() || "");
      navigator.clipboard?.writeText(texto).then(() => toast("Pregunta copiada: pégala en Claude"), () => toast("No se pudo copiar"));
    }
  }
}

// ---------- respuesta, clave y criterios (controles y casos) ----------
function bloqueRespuesta(paso, av, tarjeta) {
  const conClave = tieneClave(paso);
  const marcados = new Set(av.criterios || []);
  const visible = !!(av.respuesta && conClave);
  return `<label class="campo"><span>${paso.tipo === "caso" ? "Tu análisis: hipótesis, qué preguntarías, qué descartarías" : "Tu respuesta (sin mirar primero; luego revisa)"}</span><textarea name="respuesta" rows="5" placeholder="Escribe con tus palabras…">${escapar(av.respuesta || "")}</textarea></label>
    ${conClave ? `${visible ? "" : `<button type="button" class="boton chico" data-ver-clave>Ver la respuesta de referencia</button>`}
      <div class="clave-paso" id="clave-paso" ${visible ? "" : "hidden"}><p class="etiqueta">Respuesta de referencia</p><p>${escapar(paso.clave)}</p>
        ${paso.criterios?.length ? `<fieldset class="criterios"><legend>¿Tu respuesta tenía…?</legend>${paso.criterios.map((c, i) => `<label class="casilla"><input type="checkbox" data-criterio="${i}" ${marcados.has(i) ? "checked" : ""}> ${escapar(c)}</label>`).join("")}</fieldset>` : ""}</div>` : ""}
    <label class="casilla"><input type="checkbox" name="alRepaso" ${tarjeta && !tarjeta.suspendida ? "checked" : ""}> Pasar esta pregunta al repaso ${conClave ? "(con la respuesta de referencia al reverso y la tuya para comparar)" : "(con tu respuesta al reverso)"}</label>`;
}

function bloqueComentario(av) {
  const c = av.comentario || {};
  return `<div class="bloque-comentario"><p class="subtitulo" style="margin-top:14px">Comentario del texto</p>
    ${PARTES_COMENTARIO.map((x) => `<label class="campo"><span>${x.nombre}</span><textarea data-comentario="${x.k}" rows="2" placeholder="${escapar(x.ayuda)}">${escapar(c[x.k] || "")}</textarea></label>`).join("")}</div>`;
}

function bloquePreguntas(d, paso, av) {
  const resp = av.respuestas || [];
  return `<div class="bloque-preguntas"><p class="subtitulo" style="margin-top:14px">Preguntas para recordar <span class="ayuda" style="margin:0">respóndelas sin mirar, al terminar</span></p>
    ${paso.preguntas.map((q, i) => {
      const t = d.tarjetas.find((x) => x.pasoId === paso.id && x.pregunta === i);
      return `<div class="campo pregunta-lectura"><label for="pl-${i}">${escapar(q)}</label><textarea id="pl-${i}" data-pregunta-lectura="${i}" rows="2">${escapar(resp[i] || "")}</textarea>
        <label class="casilla chica"><input type="checkbox" data-repasar-pregunta="${i}" ${!t || !t.suspendida ? "checked" : ""}> Al repaso</label></div>`;
    }).join("")}</div>`;
}

function bloqueAlternativas(paso) {
  return `<div class="bloque-alternativas"><p class="ayuda"><b>Otras formas de conseguirlo o de entenderlo:</b></p><ul class="lista-ayuda">${paso.alternativas.map((a) => {
    const url = a.match(/https?:\/\/\S+/)?.[0];
    return `<li>${escapar(a.replace(url || "", "").trim() || url)}${url ? ` <button type="button" class="enlace" data-abrir="${escapar(url)}">abrir</button>` : ""}</li>`;
  }).join("")}</ul></div>`;
}

// 5.5 · «Relacionado en tus lecturas»: con Eco abierto en el PC (o su índice ya cargado) se busca solo al abrir el paso;
// si no, queda un botón, para no bajar el modelo cada vez.
async function relacionadoEnLecturas(caja, paso, rec) {
  if (!caja) return;
  const consulta = [paso.titulo, paso.nota, rec?.titulo].filter(Boolean).join(". ").slice(0, 300);
  const buscar = async () => {
    caja.innerHTML = `<p class="ayuda">Buscando en tus lecturas…</p>`;
    try {
      const { resultados } = await buscarPorIdea(consulta, { n: 6 });
      const propios = resultados.filter((r) => !(r.fuente === "paideia" && r.extra?.id === rec?.id)).slice(0, 4);
      caja.innerHTML = propios.length ? `<p class="subtitulo" style="margin-top:14px">Relacionado en tus lecturas</p><ul class="lista-ayuda">${propios.map((r) => `<li><b>${escapar(r.titulo)}</b>${r.donde ? ` · ${escapar(r.donde)}` : ""}<br><span class="ayuda">${escapar(String(r.texto || "").slice(0, 160))}…</span></li>`).join("")}</ul>
        <a class="enlace" href="#eco/${encodeURIComponent(consulta)}" data-cerrar-y-ir>Ver más en Buscar por idea</a>` : "";
    } catch { caja.innerHTML = ""; }
  };
  if ((await ecoLocalDisponible().catch(() => false)) || indiceEnMemoria()) { buscar(); return; }
  if (!ecoConfigurado()) return;
  caja.innerHTML = `<button type="button" class="boton chico fantasma" data-eco-buscar style="margin-top:12px">Buscar relacionado en tus lecturas</button>`;
  caja.querySelector("[data-eco-buscar]").addEventListener("click", buscar);
}

function bloqueAcciones(d, paso, comprension) {
  const acc = accionesComprension(d, paso, comprension);
  if (!acc.length) return "";
  return `<div class="acciones-comprension"><p class="ayuda" style="margin:8px 0 6px">Si no quedó claro, prueba una de estas:</p><div class="botones-fila">${acc.map((a) => `<button type="button" class="boton chico" data-accion-comprension="${a.id}" title="${escapar(a.detalle)}">${escapar(a.texto)}</button>`).join("")}</div></div>`;
}

function sumarMinutos(pasoId, m) {
  const a = estado.datos.progreso[pasoId] || { hecho: false };
  estado.datos.progreso[pasoId] = { ...a, minutos: (a.minutos || 0) + m };
}

export function terminarSesion() {
  const s = leerSesion();
  if (!s) return;
  guardarSesion(null);
  const m = Math.round((Date.now() - s.inicio) / 60000);
  if (m < 1) { toast("Sesión de menos de un minuto: no se guardó."); return; }
  const real = Math.min(m, 6 * 60); // si quedó abierta toda la noche, no cuenta como 14 horas
  registrarSesion(estado.datos, { minutos: real, rutaId: s.rutaId, pasoId: s.pasoId, recursoId: s.recursoId });
  sumarMinutos(s.pasoId, real);
  guardar(); pintar();
  toast(`Sesión guardada: ${duracion(real)}`);
}

// ---------- términos del paso de repaso ----------
function bloqueTerminos(d, paso) {
  const lista = terminosDePaso(d, paso);
  const hechos = lista.filter((x) => x.concepto?.definicion).length;
  return `<div class="bloque-terminos"><p class="subtitulo" style="margin-top:14px">Define con tus palabras <span class="ayuda" style="margin:0">${hechos}/${lista.length} · van al <a href="#glosario" data-cerrar-y-ir>glosario</a> y al repaso</span></p>
    ${lista.map(({ termino, concepto }) => `<label class="campo termino-campo"><span>${escapar(termino)}</span><textarea data-termino="${escapar(termino)}" rows="2" placeholder="Sin mirar: ¿qué es ${escapar(termino)}?">${escapar(concepto?.definicion || "")}</textarea></label>`).join("")}</div>`;
}

// ---------- video con notas por minuto ----------
let reproductor = null;
let promesaYT = null;
function cargarYT() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (promesaYT) return promesaYT;
  promesaYT = new Promise((resolve, reject) => {
    const previo = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { previo?.(); resolve(window.YT); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { promesaYT = null; reject(new Error("No se pudo cargar YouTube")); };
    document.head.appendChild(s);
    setTimeout(() => reject(new Error("YouTube tardó demasiado")), 15000);
  });
  return promesaYT;
}

function listaMarcas(d, rec) {
  const marcas = fichaDe(d, rec.id)?.marcas || [];
  return marcas.length ? marcas.map((m) => `<li><button type="button" class="enlace minuto" data-saltar="${m.t}">${textoMinuto(m.t)}</button><span>${escapar(m.texto)}</span></li>`).join("") : `<li class="ayuda">Aún no hay notas en este video.</li>`;
}

function bloqueVideo(d, rec, yt) {
  return `<div class="bloque-video"><div class="video" id="video-paso"><button type="button" class="boton" data-cargar-video><span>▶</span> Ver aquí y tomar notas por minuto</button></div>
    <div class="nueva-marca"><input type="text" name="minutoMarca" class="selector" placeholder="mm:ss" style="width:84px" aria-label="Minuto">
      <input type="text" name="textoMarca" placeholder="Nota en este minuto…" autocomplete="off"><button type="button" class="boton chico" data-marcar>📍 Anotar</button></div>
    <ul class="marcas" id="marcas-paso">${listaMarcas(d, rec)}</ul></div>`;
}

function manejarVideo(e, f, rec, yt) {
  if (!yt) return false;
  if (e.target.closest("[data-cargar-video]")) {
    const caja = f.querySelector("#video-paso");
    caja.innerHTML = `<div id="yt-paso"></div>`;
    cargarYT().then((YT) => {
      const vars = { rel: 0, playsinline: 1, modestbranding: 1 };
      if (/^https?:/.test(location.origin)) vars.origin = location.origin;
      reproductor = new YT.Player("yt-paso", {
        videoId: yt, width: "100%", height: "100%", playerVars: vars,
        events: { onError: () => { caja.innerHTML = `<p class="ayuda">YouTube no deja reproducirlo aquí. <button type="button" class="enlace" data-abrir="https://www.youtube.com/watch?v=${yt}">Ábrelo en YouTube</button> y anota los minutos a mano.</p>`; reproductor = null; } },
      });
    }).catch(() => { caja.innerHTML = `<p class="ayuda">Sin conexión con YouTube. Puedes anotar los minutos a mano.</p>`; });
    return true;
  }
  if (e.target.closest("[data-marcar]")) {
    const texto = f.textoMarca.value.trim();
    let t = leerMinuto(f.minutoMarca.value);
    if (t === null && reproductor?.getCurrentTime) t = reproductor.getCurrentTime();
    if (!texto) { f.textoMarca.focus(); return true; }
    agregarMarca(estado.datos, rec.id, t ?? 0, texto);
    guardar();
    f.textoMarca.value = ""; f.minutoMarca.value = "";
    f.querySelector("#marcas-paso").innerHTML = listaMarcas(estado.datos, rec);
    return true;
  }
  const sa = e.target.closest("[data-saltar]");
  if (sa) {
    const t = Number(sa.dataset.saltar);
    if (reproductor?.seekTo) { reproductor.seekTo(t, true); reproductor.playVideo?.(); }
    else abrirEnlace(`https://www.youtube.com/watch?v=${yt}&t=${t}s`);
    return true;
  }
  return false;
}

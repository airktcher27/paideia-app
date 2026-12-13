// Repaso espaciado: lo que toca hoy, la sesión de tarjetas (FSRS) y la lista para editarlas.
import { estado, escapar, guardar, pintar, fechaCorta, hoyISO, preferencia, guardarPreferencia } from "../nucleo.js";
import {
  colaRepaso, responder, intervalos, textoTarjeta, estadoTarjeta, nuevaTarjeta, buscarTarjeta, reiniciarTarjeta,
  CALIFICACIONES, ESTADOS_TARJETA, ESTADOS_TARJETA_PLURAL, resumenRepaso, buscarConcepto,
} from "../estudio.js";
import { abrirDialogo, toast, confirmar, opcionesAreas, listaPorTandas, vigilarTandas, reiniciarTandas } from "../ui.js";
import { tieneHuecos } from "../estudio.js";
import { editarConcepto } from "./glosario.js";
import { oclusionHTML, editarOclusion } from "./oclusion.js";

let filtro = preferencia("filtro-tarjetas", { estado: "", area: "" });

export function pintarRepaso(raiz) {
  const d = estado.datos;
  const cola = colaRepaso(d);
  const res = resumenRepaso(d);
  const lista = d.tarjetas.filter((t) => (!filtro.estado || estadoTarjeta(t) === filtro.estado) && (!filtro.area || t.areas.includes(filtro.area) || conceptoEnArea(t, filtro.area)))
    .sort((a, b) => (a.fsrs ? new Date(a.fsrs.due) : Infinity) - (b.fsrs ? new Date(b.fsrs.due) : Infinity) || b.creada - a.creada);
  const maxProx = Math.max(1, ...res.proximos.map((x) => x.n));

  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Repaso</h1>
      <p class="bajada">${d.tarjetas.length ? `${cola.total ? `${cola.total} para hoy` : "Nada pendiente por hoy"} · ${d.tarjetas.length} tarjetas en total` : "Tarjetas con repaso espaciado: cada una vuelve justo antes de que la olvides."}</p></div>
      <div class="botones-fila"><button type="button" class="boton" data-accion="nueva-tarjeta">+ Tarjeta</button><a class="boton fantasma" href="#glosario">Glosario</a></div></div>

    ${cola.total ? `<div class="tarjeta tarjeta-destacada"><p class="etiqueta">Hoy</p>
        <p class="titulo-paso">${cola.vencidas.length ? `${cola.vencidas.length} por repasar` : ""}${cola.vencidas.length && cola.nuevas.length ? " y " : ""}${cola.nuevas.length ? `${cola.nuevas.length} ${cola.nuevas.length === 1 ? "nueva" : "nuevas"}` : ""}</p>
        <p class="meta">Unos ${Math.max(1, Math.round((cola.vencidas.length * 8 + cola.nuevas.length * 20) / 60))} min. Responde con sinceridad: el algoritmo se ajusta a tu memoria.</p>
        <div class="botones-fila" style="margin-top:14px"><button type="button" class="boton" data-accion="repasar">Empezar</button></div></div>`
      : d.tarjetas.length ? `<div class="aviso"><p>Por hoy no hay nada. ${cola.nuevasEnEspera ? `Quedan ${cola.nuevasEnEspera} nuevas para los próximos días (entran ${d.ajustes.nuevasPorDia ?? 15} por día).` : ""}</p></div>`
      : `<div class="tarjeta"><p style="margin-top:0"><b>¿De dónde salen las tarjetas?</b></p>
          <ul class="lista-ayuda"><li>Del <b>glosario</b>: cada concepto que defines con tus palabras se vuelve una tarjeta.</li>
          <li>De los pasos de <b>repaso</b> de tus rutas: escribes la definición de cada término.</li>
          <li>De los <b>controles</b>: tu respuesta puede pasar al repaso.</li>
          <li>De tus <b>subrayados</b> de KOReader: los amarillos (definiciones) y morados (ideas centrales) quedan como candidatos.</li></ul>
          <div class="botones-fila"><a class="boton primario" href="#glosario">Ir al glosario</a><button type="button" class="boton" data-accion="nueva-tarjeta">Escribir una tarjeta</button></div></div>`}

    ${d.tarjetas.length ? `<p class="subtitulo">${res.proximos.some((x) => x.n) ? "Próximos 14 días" : "Tus tarjetas"}</p><div class="tarjeta">${res.proximos.some((x) => x.n) ? `<div class="pronostico" role="img" aria-label="Tarjetas que vuelven cada día">${res.proximos.map((x, i) => `<div title="${x.n} ${x.n === 1 ? "tarjeta" : "tarjetas"} · ${i === 0 ? "hoy" : fechaCorta(x.iso)}"><i style="height:${Math.round((x.n / maxProx) * 100)}%"></i><span>${i === 0 ? "hoy" : Number(x.iso.slice(8))}</span></div>`).join("")}</div>` : ""}
      <div class="cifras">${Object.entries(res.porEstado).filter(([, n]) => n).map(([k, n]) => `<div><b>${n}</b>${n === 1 ? ESTADOS_TARJETA[k].toLowerCase() : ESTADOS_TARJETA_PLURAL[k]}</div>`).join("")}${res.retencion !== null ? `<div><b>${res.retencion}%</b>recordadas (30 días)</div>` : ""}</div></div>

    <p class="subtitulo">Tarjetas</p>
    <div class="filtros"><div class="chips" style="margin:0">${[["", "Todas"], ...Object.entries(ESTADOS_TARJETA)].map(([k, n]) => `<button type="button" class="chip" data-filtro-tarjeta="${k}" aria-pressed="${filtro.estado === k}">${n}</button>`).join("")}</div>
      <select class="selector" data-filtro-tarjeta-area aria-label="Área"><option value="">Todas las áreas</option>${d.areas.filter((a) => !a.archivada).map((a) => `<option value="${a.id}" ${filtro.area === a.id ? "selected" : ""}>${escapar(a.nombre)}</option>`).join("")}</select></div>
    <div class="lista-recursos">${listaPorTandas("tarjetas", lista, filaTarjeta) || `<p class="vacio">Ninguna con ese filtro.</p>`}</div>` : ""}`;

  vigilarTandas(raiz);
  raiz.querySelectorAll("[data-filtro-tarjeta]").forEach((b) => b.addEventListener("click", () => { filtro.estado = b.dataset.filtroTarjeta; guardarPreferencia("filtro-tarjetas", filtro); reiniciarTandas("tarjetas"); pintar(); }));
  raiz.querySelector("[data-filtro-tarjeta-area]")?.addEventListener("change", (e) => { filtro.area = e.target.value; guardarPreferencia("filtro-tarjetas", filtro); reiniciarTandas("tarjetas"); pintar(); });
}

function conceptoEnArea(t, area) {
  const c = t.conceptoId ? buscarConcepto(estado.datos, t.conceptoId) : null;
  return !!c?.areas?.includes(area);
}

function filaTarjeta(t) {
  const x = textoTarjeta(estado.datos, t);
  const e = estadoTarjeta(t);
  const cuando = t.fsrs && !t.suspendida ? (new Date(t.fsrs.due) <= new Date() ? "para hoy" : fechaCorta(hoyISO(new Date(t.fsrs.due)))) : "";
  return `<button type="button" class="recurso mv-aparece" data-tarjeta="${t.id}"><span class="portada">${t.conceptoId ? "Aa" : t.tipo === "cita" ? "❝" : t.tipo === "pregunta" ? "?" : t.tipo === "huecos" ? "[ ]" : t.tipo === "oclusion" ? "▦" : t.imagen ? "🖼" : "▭"}</span>
    <div class="cuerpo"><div class="recurso-titulo">${escapar(x.frente || "(sin frente)")}</div>
    <div class="meta"><span class="insignia-estado" data-estado="${e}">${ESTADOS_TARJETA[e]}</span>${cuando ? `<span>${cuando}</span>` : ""}${x.pista ? `<span>${escapar(x.pista)}</span>` : ""}</div></div></button>`;
}

// ---------- sesión ----------
export function abrirSesionRepaso() {
  const d = estado.datos;
  const cola = colaRepaso(d);
  let fila = [...cola.vencidas, ...cola.nuevas].map((t) => t.id);
  if (!fila.length) { toast("No hay tarjetas para hoy."); return; }
  const total = fila.length;
  let hechas = 0, mostrando = false, actual = null, desde = Date.now();
  const cuenta = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let quitarTeclas = null;

  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo sesion-repaso" id="sesion"></div><div class="dialogo-pie" id="sesion-pie"></div>`,
    alAbrir: (f, dlg) => {
      const cuerpo = f.querySelector("#sesion");
      const pie = f.querySelector("#sesion-pie");
      const pintarTarjeta = () => {
        actual = buscarTarjeta(d, fila[0]);
        while (fila.length && !actual) { fila.shift(); actual = buscarTarjeta(d, fila[0]); }
        if (!actual) { fin(); return; }
        const x = textoTarjeta(d, actual);
        const iv = mostrando ? intervalos(d, actual) : null;
        cuerpo.innerHTML = `<div class="progreso-sesion"><span>${hechas} de ${total}${fila.length > total - hechas ? ` · ${fila.length - (total - hechas)} repetidas` : ""}</span>${barra(hechas / total)}</div>
          ${x.pista ? `<p class="etiqueta">${escapar(x.pista)}</p>` : ""}
          ${x.oclusion ? oclusionHTML(x, mostrando) : medios(x)}
          ${voz(d, actual) ? `<button type="button" class="boton chico fantasma" data-leer-voz title="Tecla v">🔊 Escuchar</button>` : ""}
          <div class="frente">${parrafos(x.frente)}</div>
          ${mostrando ? `<hr><div class="reverso" aria-live="polite">${parrafos(x.reverso)}</div>${x.extra ? `<div class="ayuda">${parrafos(x.extra)}</div>` : ""}` : ""}`;
        if (!mostrando) desde = Date.now();
        pie.innerHTML = mostrando
          ? `<button type="button" class="boton fantasma izquierda" data-editar-actual>Editar</button>${CALIFICACIONES.map((c) => `<button type="button" class="boton calificar" data-n="${c.n}" title="${c.ayuda} · tecla ${c.n}"><b>${c.nombre}</b><span>${iv[c.n]}</span></button>`).join("")}`
          : `<button class="boton" value="no">Terminar</button><button type="button" class="boton primario" data-mostrar>Mostrar respuesta <span class="tecla">espacio</span></button>`;
      };
      const fin = () => {
        guardar(); pintar();
        cuerpo.innerHTML = `<div class="fin-sesion"><p class="titulo-paso">Listo por hoy</p>
          <p class="bajada">${hechas} ${hechas === 1 ? "tarjeta repasada" : "tarjetas repasadas"}${hechas ? ` · ${Math.round(((cuenta[3] + cuenta[4]) / Math.max(1, hechas)) * 100)}% bien o fácil` : ""}.</p></div>`;
        pie.innerHTML = `<button class="boton primario" value="no">Cerrar</button>`;
        actual = null;
      };
      const calificar = (n) => {
        if (!actual || !mostrando) return;
        responder(d, actual, n, new Date(), (Date.now() - desde) / 1000);
        cuenta[n]++;
        const id = fila.shift();
        // Si vuelve en menos de 20 minutos (aprendiendo), sale otra vez al final de esta sesión.
        if (new Date(actual.fsrs.due) - Date.now() < 20 * 60000) fila.push(id); else hechas++;
        if (n === 1 && !fila.includes(id)) fila.push(id);
        mostrando = false;
        guardar();
        pintarTarjeta();
      };
      cuerpo.addEventListener("click", (e) => { if (e.target.closest("[data-leer-voz]") && actual) leerEnVoz(voz(d, actual), textoTarjeta(d, actual).frente); });
      pie.addEventListener("click", (e) => {
        if (e.target.closest("[data-mostrar]")) { mostrando = true; pintarTarjeta(); return; }
        const c = e.target.closest("[data-n]");
        if (c) { calificar(Number(c.dataset.n)); return; }
        if (e.target.closest("[data-editar-actual]") && actual) {
          const t = actual;
          if (t.conceptoId) editarConcepto(t.conceptoId, { segundo: true, alGuardar: pintarTarjeta });
          else editarTarjeta(t.id, { segundo: true, alGuardar: pintarTarjeta });
        }
      });
      const teclas = (e) => {
        if (!dlg.open || document.querySelector("#dialogo-2[open]") || e.target.closest("input, textarea, select")) return;
        if (e.key === " " && !mostrando && actual) { e.preventDefault(); mostrando = true; pintarTarjeta(); }
        else if (e.key === "v" && actual && voz(d, actual)) { e.preventDefault(); leerEnVoz(voz(d, actual), textoTarjeta(d, actual).frente); }
        else if (mostrando && ["1", "2", "3", "4"].includes(e.key)) { e.preventDefault(); calificar(Number(e.key)); }
      };
      document.addEventListener("keydown", teclas);
      quitarTeclas = () => document.removeEventListener("keydown", teclas);
      pintarTarjeta();
    },
    alCerrar: () => { quitarTeclas?.(); guardar(); pintar(); },
  });
}

// 1.3 · En portugués, la voz del sistema lee el frente (sin bajar nada). Devuelve el idioma o "".
function voz(d, t) {
  if (!("speechSynthesis" in window) || !t) return "";
  const ids = t.areas?.length ? t.areas : t.conceptoId ? (d.conceptos.find((c) => c.id === t.conceptoId)?.areas || []) : [];
  return ids.some((id) => /portugu|idioma/i.test(`${id} ${d.areas.find((a) => a.id === id)?.nombre || ""}`)) ? "pt-BR" : "";
}
function leerEnVoz(idioma, texto) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(texto || "").replace(/_{2,}/g, "…"));
  u.lang = idioma;
  const v = speechSynthesis.getVoices().find((x) => x.lang?.replace("_", "-").startsWith("pt"));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

// Imagen (subida o enlace) y audio de la tarjeta.
const medios = (x) => `${x.imagen ? `<img class="imagen-tarjeta" src="${escapar(x.imagen)}" alt="Imagen de la tarjeta">` : ""}${x.audio ? `<audio controls preload="none" src="${escapar(x.audio)}"></audio>` : ""}`;

// Achica una foto a 900 px de lado para que no infle los datos sincronizados.
export function imagenComoDatos(archivo, lado = 900) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(archivo);
    img.onload = () => {
      const k = Math.min(1, lado / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("No se pudo leer la imagen")); };
    img.src = url;
  });
}

const barra = (p) => `<div class="barra-progreso"><i class="mv-llena" style="width:${Math.round(p * 100)}%"></i></div>`;
const parrafos = (t) => String(t || "").split(/\n+/).map((p) => `<p>${escapar(p)}</p>`).join("");

// ---------- editar ----------
export function editarTarjeta(id, { segundo = false, alGuardar, datos = {} } = {}) {
  const d = estado.datos;
  const t = id ? buscarTarjeta(d, id) : null;
  if (t?.conceptoId) { editarConcepto(t.conceptoId, { segundo, alGuardar }); return; }
  if (t?.tipo === "oclusion") { editarOclusion(t.id, { segundo, alGuardar }); return; }
  const v = t || { frente: "", reverso: "", extra: "", areas: [], ...datos };
  abrirDialogo({
    segundo,
    html: `<div class="dialogo-cuerpo"><h2>${t ? "Editar tarjeta" : "Nueva tarjeta"}</h2>
      <label class="campo"><span>Frente (pregunta o pista)</span><textarea name="frente" rows="3">${escapar(v.frente)}</textarea>
        <p class="ayuda">Para una tarjeta de huecos, encierra lo que quieres ocultar entre llaves dobles: La {{amígdala}} procesa el miedo. El reverso queda opcional.</p></label>
      <label class="campo"><span>Reverso (respuesta)</span><textarea name="reverso" rows="4">${escapar(v.reverso)}</textarea></label>
      <div class="campo"><span>Imagen o audio (opcional)</span>
        <div class="botones-fila"><label class="boton chico">🖼 Subir imagen<input type="file" accept="image/*" hidden name="archivoImagen"></label>
          ${v.imagen ? `<button type="button" class="boton chico fantasma" data-quitar-imagen>Quitar imagen</button>` : ""}</div>
        <div id="vista-imagen">${v.imagen ? `<img class="imagen-tarjeta" src="${escapar(v.imagen)}" alt="">` : ""}</div>
        <input type="url" name="audio" placeholder="Enlace a un audio (mp3, ogg…)" value="${escapar(v.audio || "")}">
        <p class="ayuda">Sirve para láminas de anatomía, obras de arte, partituras o pronunciación en portugués.${t ? "" : ` Para tapar partes de una lámina y preguntarlas, usa <button type="button" class="enlace" data-oclusion>una imagen con zonas</button>.`}</p></div>
      <label class="campo"><span>Detalle o ejemplo (opcional)</span><input type="text" name="extra" value="${escapar(v.extra || "")}"></label>
      <div class="campo"><span>Áreas</span><div class="casillas">${opcionesAreas(v.areas)}</div></div>
      ${t ? `<p class="ayuda">${ESTADOS_TARJETA[estadoTarjeta(t)]}${t.historial?.length ? ` · repasada ${t.historial.length} ${t.historial.length === 1 ? "vez" : "veces"}` : ""}${t.fsrs?.lapses ? ` · olvidada ${t.fsrs.lapses}` : ""}</p>` : ""}
      <p class="error-form"></p></div>
      <div class="dialogo-pie">${t ? `<button type="button" class="boton peligro izquierda" data-borrar>Borrar</button><button type="button" class="boton fantasma" data-suspender>${t.suspendida ? "Reactivar" : "Suspender"}</button><button type="button" class="boton fantasma" data-reiniciar>Empezar de cero</button>` : ""}
      <button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alAbrir: (f, dlg) => {
      f.frente.focus();
      f._imagen = v.imagen || "";
      f.archivoImagen.addEventListener("change", async () => {
        const a = f.archivoImagen.files[0];
        if (!a) return;
        try { f._imagen = await imagenComoDatos(a); f.querySelector("#vista-imagen").innerHTML = `<img class="imagen-tarjeta" src="${f._imagen}" alt="">`; }
        catch (err) { toast(err.message); }
      });
      f.querySelector("[data-oclusion]")?.addEventListener("click", () => { dlg.close(); editarOclusion(null, { segundo, alGuardar, datos }); });
      f.querySelector("[data-quitar-imagen]")?.addEventListener("click", (e) => { f._imagen = ""; f.querySelector("#vista-imagen").innerHTML = ""; e.target.remove(); });
      f.querySelector("[data-borrar]")?.addEventListener("click", async () => {
        if (!(await confirmar("¿Borrar esta tarjeta y su historial?", { si: "Borrar", peligro: true }))) return;
        d.tarjetas = d.tarjetas.filter((x) => x.id !== t.id);
        guardar(); dlg.close(); pintar(); alGuardar?.();
      });
      f.querySelector("[data-suspender]")?.addEventListener("click", () => { t.suspendida = !t.suspendida; guardar(); dlg.close(); pintar(); alGuardar?.(); });
      f.querySelector("[data-reiniciar]")?.addEventListener("click", () => { reiniciarTarjeta(t); guardar(); dlg.close(); pintar(); toast("La tarjeta vuelve como nueva"); alGuardar?.(); });
    },
    alEnviar: (f) => {
      const cambios = { frente: f.frente.value.trim(), reverso: f.reverso.value.trim(), extra: f.extra.value.trim(), areas: [...f.querySelectorAll("[name=areas]:checked")].map((x) => x.value),
        imagen: f._imagen || "", audio: f.audio.value.trim() };
      const huecos = tieneHuecos(cambios.frente);
      if (huecos) cambios.tipo = "huecos";
      else if (t?.tipo === "huecos" || !t) cambios.tipo = datos.tipo || "manual";
      if (!huecos && (!(cambios.frente || cambios.imagen || cambios.audio) || !cambios.reverso)) throw new Error("Escribe el frente (o sube una imagen) y el reverso.");
      if (t) Object.assign(t, cambios); else nuevaTarjeta(d, { ...datos, ...cambios });
      guardar(); pintar(); alGuardar?.();
      if (!t) toast("Tarjeta creada: sale en el repaso de hoy");
    },
  });
}

export const accionesRepaso = {
  repasar: () => abrirSesionRepaso(),
  "nueva-tarjeta": () => editarTarjeta(null),
};

export function manejarClicRepaso(e) {
  const t = e.target.closest("[data-tarjeta]");
  if (t) { editarTarjeta(t.dataset.tarjeta); return true; }
  return false;
}

// Para Hoy: una línea con lo que toca.
export function avisoRepasoHoy() {
  const d = estado.datos;
  if (!d.tarjetas.length) return "";
  const cola = colaRepaso(d);
  if (!cola.total) return "";
  return `<p class="subtitulo">Repaso</p><button type="button" class="tarjeta tarjeta-clic mv-vivo mv-vivo" data-accion="repasar"><div class="fila-siguiente">
    <span class="icono-tipo">↻</span><div class="cuerpo"><div class="nombre-ruta">${cola.total} ${cola.total === 1 ? "tarjeta" : "tarjetas"} para hoy</div>
    <div class="meta"><span>${[cola.vencidas.length ? `${cola.vencidas.length} por repasar` : "", cola.nuevas.length ? `${cola.nuevas.length} ${cola.nuevas.length === 1 ? "nueva" : "nuevas"}` : ""].filter(Boolean).join(" · ")}</span><span>unos ${Math.max(1, Math.round((cola.vencidas.length * 8 + cola.nuevas.length * 20) / 60))} min</span></div></div></div></button>`;
}

// Paideia · arranque, navegación, sincronización y ajustes.
import { crearDocumento, ESTADOS } from "./comun/documento.js";
import { createForgejo } from "./comun/forgejo.js";
import { exportEncrypted, importEncrypted } from "./comun/sync.js";
import { aRegistros, desdeRegistros } from "./registros.js";
import { VERSION, estado, ganchos, $, $$, escapar, clonar, normalizar, preferencia, guardarPreferencia, tipoInfo } from "./nucleo.js";
import { datosIniciales, normalizarDatos, areasOrdenadas, rutasActivas, recursosEnBandeja, buscarPaso, marcarPaso, importarDeBiblioteca, avanzarConBiblioteca, buscarRecurso } from "./modelo.js";
import { abrirDialogo, toast, confirmar } from "./ui.js";
import { plataforma, enTauri, puedeActualizarse, buscarActualizacion, puedeAbrirArchivos, puedePantallaCompleta, pantallaCompleta, secretos } from "./plataforma.js";
import { iniciarNativo, refrescarNativo, ajustesNativosHTML, guardarAjustesNativos } from "./nativo.js";
import { abrirDialogoLecturas, carpetaLecturas, nombreCarpetaLecturas } from "./vistas/lecturas.js";
import { abrirDialogoKoreader, traerDeKoreaderAlAbrir, carpetaKoreader, nombreCarpetaKoreader } from "./vistas/koreader.js";
import { pintarHoy } from "./vistas/hoy.js";
import { pintarRutas, pintarRuta, manejarClicRutas, manejarCambioRutas, accionesRutas, buscarEnRutas, abrirSemillas, abrirImportar } from "./vistas/rutas.js";
import { pintarRecursos, manejarCambioRecursos, accionesRecursos, abrirRecurso, nuevoRecurso, guardarCompartido, buscarEnRecursos, filaRecurso } from "./vistas/recursos.js";
import { pintarAreas, pintarArea, accionesAreas, editarArea } from "./vistas/areas.js";
import { abrirPaso, sesionEnCurso } from "./vistas/paso.js";
import { pintarExtras, accionesExtras, manejarClicExtras } from "./vistas/extras.js";
import { abrirPaleta } from "./vistas/paleta.js";
import { cuentaNovedades, editarFuente } from "./vistas/novedades.js";
import { colaRepaso, repasosCSV, totalRepasos, pesosValidos } from "./estudio.js";
import { editarConcepto } from "./vistas/glosario.js";
import { editarTarjeta } from "./vistas/repaso.js";
import { importarSubrayados } from "./vistas/ficha.js";
import { pintarEco } from "./vistas/eco.js";
import { configEco, guardarConfigEco, borrarCacheEco, cargarConfigEco } from "./eco.js";
import { manejarClicSintesis } from "./vistas/sintesis.js";
import { cargarEnlaces } from "./enlaces.js";
import { revisarEnvioEntrante } from "./vistas/enviar.js";

// Estilos del sistema de diseño "Apps de Mateo" (los colores están en css/temas.css).
const ESTILOS = [
  { id: "sereno", nombre: "Sereno", muestra: ["#f2ede3", "#33452f", "#dce3d0", "#fbf8f2"], letra: "Fraunces, Georgia, serif", peso: 400,
    fuentes: "family=Fraunces:opsz,wght@9..144,400;9..144,500&family=Manrope:wght@400;500;600;700" },
  { id: "daylight", nombre: "Daylight", muestra: ["#f7f5f0", "#7c84d6", "#f7de7e", "#1d2252"], letra: "Outfit, system-ui, sans-serif", peso: 500,
    fuentes: "family=Outfit:wght@300;400;500;600" },
  { id: "panel", nombre: "Panel", muestra: ["#161714", "#ee6b2f", "#d6d9c2", "#2e2f29"], letra: "'Space Grotesk', system-ui, sans-serif", peso: 600,
    fuentes: "family=Space+Grotesk:wght@400;500;600;700&family=DotGothic16" },
  { id: "gatitos", nombre: "Gatitos", muestra: ["#fbf7f0", "#1e1b33", "#f9c393", "#ffffff"], letra: "Fredoka, Nunito, sans-serif", peso: 600,
    fuentes: "family=Fredoka:wght@400;500;600;700&family=Nunito:wght@400;600;700;800" },
  { id: "tinta", nombre: "Tinta", muestra: ["#ffffff", "#111111", "#e4e3de", "#111111"], letra: "Montserrat, Nunito, sans-serif", peso: 800,
    fuentes: "family=Montserrat:wght@500;600;700;800&family=Nunito:wght@400;600;700;800" },
  // 0.10 · Sobrio viene de la base común (js/apariencia.js, diseno-apps); trae su letra dentro de la app.
  ...(window.Apariencia ? [window.Apariencia.ESTILO_SOBRIO] : []),
];
const estiloCompartido = () => { try { const e = localStorage.getItem("apps:estilo"); if (ESTILOS.some((x) => x.id === e)) return e; } catch {} return "sereno"; };

// ---------- datos y sincronización ----------
let listo = false;
const sync = await crearDocumento({
  app: "paideia",
  version: VERSION,
  inicial: datosIniciales,
  aRegistros,
  desdeRegistros,
  pedirContrasena,
  secretos: secretos(), // 0.9 · en la app nativa el token va al llavero del sistema
  crearCliente: (c) => createForgejo({ servidor: c.servidor, owner: c.owner, repo: c.repo, branch: c.branch || "main", path: c.path || "datos.enc.json", token: c.token }),
  alCambiar: ({ estado: e, mensaje, datosCambiaron }) => {
    if (!listo) return;
    if (datosCambiaron) {
      estado.datos = normalizarDatos(clonar(sync.datos));
      aplicarApariencia();
      pintar();
    }
    pintarEstadoSync(e, mensaje);
  },
});
estado.datos = normalizarDatos(clonar(sync.datos));
await cargarConfigEco(secretos());
// 6.5 · Se mide cuánto tarda cada guardado (comparar + mezclar), para el diagnóstico de Ajustes.
const tiemposGuardado = [];
ganchos.guardar = () => {
  const t0 = performance.now();
  // 0.9 · sin copiar todo el documento: el módulo común copia solo los registros que cambian.
  const r = sync.guardar(estado.datos);
  Promise.resolve(r).finally(() => { tiemposGuardado.push(performance.now() - t0); if (tiemposGuardado.length > 20) tiemposGuardado.shift(); });
  refrescoNativo();
  return r;
};
let esperaNativo = null;
const refrescoNativo = () => { clearTimeout(esperaNativo); esperaNativo = setTimeout(refrescarNativo, 1500); };
ganchos.pintar = () => pintar();
ganchos.toast = toast;
const guardar = () => ganchos.guardar();

// ---------- apariencia ----------
const K_TEMA = "paideia:tema";
const TEMAS = ["auto", "claro", "oscuro", "negro"];
const temaDispositivo = () => { try { const t = localStorage.getItem(K_TEMA); if (TEMAS.includes(t)) return t; } catch {} return "auto"; };
function aplicarApariencia() {
  if (!ESTILOS.some((x) => x.id === estado.datos.ajustes.estilo)) estado.datos.ajustes.estilo = estiloCompartido();
  const estilo = ESTILOS.find((x) => x.id === estado.datos.ajustes.estilo);
  const tema = temaDispositivo();
  const modo = tema !== "auto" ? tema : matchMedia("(prefers-color-scheme: light)").matches ? "claro" : "oscuro";
  const raiz = document.documentElement;
  raiz.dataset.estilo = estilo.id;
  raiz.dataset.modo = modo;
  raiz.dataset.tema = modo === "claro" ? "claro" : "oscuro";
  // 0.8 · Las letras de los 5 estilos van dentro de la app (web/fuentes/fuentes.css); el navegador baja solo las que usa.
  const fondo = getComputedStyle(raiz).getPropertyValue("--bg").trim() || "#1a1d18";
  $('meta[name="theme-color"]').setAttribute("content", fondo);
  try {
    localStorage.setItem("paideia:apariencia", JSON.stringify({ tema, estilo: estilo.id, fondo }));
    localStorage.setItem("apps:estilo", estilo.id);
  } catch {}
}
matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => estado.datos && aplicarApariencia());
// 0.10 · El color nuevo se extiende en círculo desde el botón (si el movimiento lo permite).
const cambiarTema = (evento, fn) => (window.Movimiento ? Movimiento.cambiarTema(evento, fn) : fn());
// Otra app cambió el tono en otra pestaña: el color de la barra del navegador sigue al de la página.
document.addEventListener("apariencia:cambio", () => estado.datos && aplicarApariencia());
// El alto de la barra de arriba, para el índice de módulos que se queda pegado debajo de ella.
{
  const barra = $(".barra");
  const medir = () => document.documentElement.style.setProperty("--alto-barra", `${Math.round(barra.getBoundingClientRect().height)}px`);
  medir();
  if (typeof ResizeObserver === "function") new ResizeObserver(medir).observe(barra);
}

// ---------- navegación ----------
// #hoy · #rutas · #ruta/<id> · #recursos[/grupo] · #areas · #area/<id> · #buscar/<texto> · #eco/<pregunta> · #repaso · #progreso · #linea …
function ruta() {
  const [seccion = "hoy", ...resto] = decodeURIComponent(location.hash.replace(/^#/, "")).split("/");
  return { seccion: seccion || "hoy", id: resto.join("/") || null };
}
const SECCION_NAV = { ruta: "rutas", area: "areas", ficha: "recursos", buscar: null, cuaderno: "rutas", leccion: "rutas", leer: "recursos" };

const SECCIONES_LECTURA = new Set(["ruta", "ficha"]);
function pintar() {
  if (!estado.datos) return;
  const { seccion, id } = ruta();
  const nav = SECCION_NAV[seccion] === undefined ? seccion : SECCION_NAV[seccion];
  $$("[data-seccion]").forEach((a) => a.setAttribute("aria-current", String(a.dataset.seccion === nav)));
  const activas = rutasActivas(estado.datos).length;
  $("#cuenta-activas").textContent = activas || "";
  const bandeja = recursosEnBandeja(estado.datos).length;
  $("#cuenta-bandeja").textContent = bandeja;
  $("#cuenta-bandeja").classList.toggle("oculto", !bandeja);
  const repasar = estado.datos.tarjetas.length ? colaRepaso(estado.datos).total : 0;
  $("#cuenta-repaso").textContent = repasar;
  $("#cuenta-repaso").classList.toggle("oculto", !repasar);
  $("#punto-repaso")?.classList.toggle("oculto", !repasar);
  const novedades = cuentaNovedades();
  $("#cuenta-novedades").textContent = novedades;
  $("#cuenta-novedades").classList.toggle("oculto", !novedades);
  const htmlAreas = areasOrdenadas(estado.datos).map((a) => `<a class="fila-lateral" href="#area/${a.id}" aria-current="${seccion === "area" && id === a.id}">
    <span class="punto-area" style="--color:${a.color}"></span><span class="nombre">${escapar(a.nombre)}</span></a>`).join("");
  // 0.9 · el menú lateral solo se vuelve a armar si cambió.
  if (pintar.areas !== htmlAreas) { $("#lista-areas").innerHTML = htmlAreas; pintar.areas = htmlAreas; }
  $("#pie-lateral").textContent = `Paideia ${VERSION} · ${plataforma().nombre}`;

  const raiz = $("#vista");
  const scroll = window.scrollY;
  switch (seccion) {
    case "rutas": pintarRutas(raiz); break;
    case "ruta": pintarRuta(raiz, id); break;
    case "recursos": pintarRecursos(raiz, id); break;
    case "areas": pintarAreas(raiz); break;
    case "area": pintarArea(raiz, id); break;
    case "buscar": pintarBusqueda(raiz, id || ""); break;
    // La búsqueda por idea tarda: no se repite cuando solo se repinta (al guardar o sincronizar).
    case "eco": if (pintar.ultima !== location.hash || !raiz.querySelector("[data-eco-forma]")) pintarEco(raiz, id || ""); break;
    default:
      if (!pintarExtras(raiz, seccion, id)) pintarHoy(raiz);
  }
  avisoSesion(raiz);
  // 0.10 · La línea de progreso de lectura solo se ve en las páginas largas que se leen (una ruta, una ficha).
  if (SECCIONES_LECTURA.has(seccion)) document.body.dataset.lectura = "si"; else delete document.body.dataset.lectura;
  // Al abrir la app, las piezas de la primera vista entran escalonadas (una sola vez; después cambia la vista entera).
  if (!pintar.ultima) [...raiz.children].slice(0, 10).forEach((el, i) => { el.classList.add("mv-entra"); el.style.setProperty("--i", String(i)); });
  if (pintar.ultima === location.hash) window.scrollTo(0, scroll);
  pintar.ultima = location.hash;
}

function avisoSesion(raiz) {
  const s = sesionEnCurso();
  if (!s) return;
  const x = buscarPaso(estado.datos, s.pasoId);
  if (!x) return;
  const min = Math.round((Date.now() - s.inicio) / 60000);
  raiz.insertAdjacentHTML("afterbegin", `<div class="aviso"><p>⏱ Sesión en curso (${min} min): <b>${escapar(x.paso.titulo)}</b></p><button type="button" class="boton primario" data-paso="${x.paso.id}">Volver</button></div>`);
}

function pintarBusqueda(raiz, q) {
  const enRutas = q ? buscarEnRutas(q) : [];
  const enRecursos = q ? buscarEnRecursos(q) : [];
  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Buscar</h1><p class="bajada">${q ? `“${escapar(q)}” · ${enRutas.length + enRecursos.length} resultados` : "Escribe arriba para buscar."}</p></div></div>
    ${q ? `<p><a class="enlace" href="#eco/${encodeURIComponent(q)}">Buscar “${escapar(q)}” por idea en tus lecturas, subrayados, clases y notas →</a></p>` : ""}
    ${enRutas.length ? `<p class="subtitulo">En tus rutas</p><div class="lista-recursos">${enRutas.slice(0, 60).map((x) => x.tipo === "ruta"
      ? `<a class="recurso mv-aparece" href="#ruta/${x.ruta.id}" style="text-decoration:none"><span class="portada">↗</span><div class="cuerpo"><div class="recurso-titulo">${escapar(x.ruta.nombre)}</div><div class="meta"><span>Ruta</span></div></div></a>`
      : `<button type="button" class="recurso mv-aparece" data-paso="${x.paso.id}"><span class="portada">${tipoInfo(x.paso.tipo).icono}</span><div class="cuerpo"><div class="recurso-titulo">${escapar(x.paso.titulo)}</div><div class="meta"><span>${escapar(x.ruta.nombre)} · ${escapar(x.modulo.nombre)}</span></div></div></button>`).join("")}</div>` : ""}
    ${enRecursos.length ? `<p class="subtitulo">En el catálogo</p><div class="lista-recursos">${enRecursos.slice(0, 60).map((r) => filaRecurso(r)).join("")}</div>` : ""}
    ${q && !enRutas.length && !enRecursos.length ? `<p class="vacio">Nada con ese texto.</p>` : ""}`;
}

window.addEventListener("hashchange", () => {
  if (location.hash.startsWith("#enviar=")) { revisarEnvioEntrante(); return; }
  if (document.body.dataset.panel === "lateral") document.body.dataset.panel = "vista";
  if (ruta().seccion !== "buscar" && document.activeElement !== $("#campo-buscar")) $("#campo-buscar").value = "";
  // 0.10 · La vista nueva entra con un deslizamiento corto (hacia atrás si se vuelve a una lista).
  // Mientras se escribe en la búsqueda no hay transición: cada letra cambia la dirección.
  const antes = pintar.ultima;
  const cambio = () => {
    pintar();
    if (antes !== location.hash) window.scrollTo(0, 0);
  };
  const escribiendo = document.activeElement === $("#campo-buscar");
  if (window.Movimiento && !escribiendo && antes !== location.hash) Movimiento.transicion(cambio, { direccion: profundidad(location.hash) < profundidad(antes) ? "atras" : "adelante" });
  else cambio();
  if (!escribiendo) $("#vista").focus({ preventScroll: true });
});
// Qué tan adentro está una dirección: la lista (#rutas) es 1, una ruta 2, el lector de un recurso 3.
function profundidad(hash = "") {
  const [seccion, id] = hash.replace(/^#/, "").split("/");
  if (seccion === "leer") return 3;
  if (["ruta", "area", "ficha", "cuaderno"].includes(seccion) || (["leccion", "semana", "recursos", "glosario"].includes(seccion) && id)) return 2;
  return 1;
}
// 0.10 · El índice de módulos de una ruta: lleva a cada módulo sin cambiar la dirección (#ruta/…).
document.addEventListener("click", (e) => {
  const a = e.target.closest(".indice-ruta a[href^='#mod-']");
  if (!a) return;
  e.preventDefault();
  const destino = document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)));
  const completo = !window.Apariencia || Apariencia.nivel() === "completo";
  destino?.scrollIntoView({ behavior: completo ? "smooth" : "auto", block: "start" });
});

// ---------- clics y cambios ----------
const ACCIONES = { ...accionesRutas, ...accionesRecursos, ...accionesAreas, ...accionesExtras };
document.addEventListener("click", (e) => {
  if (e.target.closest("dialog")) return;
  const vista = e.target.closest("#vista");
  if (vista && (manejarClicSintesis(e) || manejarClicRutas(e) || manejarClicExtras(e))) return;
  const p = e.target.closest("[data-paso]");
  if (p) { abrirPaso(p.dataset.paso); return; }
  const h = e.target.closest("[data-hecho]");
  if (h) {
    marcarPaso(estado.datos, h.dataset.hecho, true);
    guardar(); pintar();
    toast("Paso hecho", { accion: "Deshacer", alAccion: () => { marcarPaso(estado.datos, h.dataset.hecho, false); guardar(); pintar(); } });
    return;
  }
  const r = e.target.closest("[data-recurso]");
  if (r) { abrirRecurso(r.dataset.recurso); return; }
  const a = e.target.closest("[data-accion]");
  if (a && ACCIONES[a.dataset.accion]) { ACCIONES[a.dataset.accion](a); return; }
});
$("#vista").addEventListener("change", (e) => { manejarCambioRutas(e) || manejarCambioRecursos(e); });

$("#boton-mas-movil")?.addEventListener("click", () => { document.body.dataset.panel = document.body.dataset.panel === "lateral" ? "vista" : "lateral"; });
$("#boton-menu").addEventListener("click", () => { document.body.dataset.panel = document.body.dataset.panel === "lateral" ? "vista" : "lateral"; });
document.addEventListener("click", (e) => {
  if (document.body.dataset.panel === "lateral" && !e.target.closest("#lateral") && !e.target.closest("#boton-menu") && !e.target.closest("#boton-mas-movil")) document.body.dataset.panel = "vista";
});
$("#boton-nueva-area").addEventListener("click", () => editarArea(null));
$("#boton-anadir-movil").addEventListener("click", () => menuAnadir());

function menuAnadir() {
  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><h2>Añadir</h2><div class="lista-recursos">
      <button type="button" class="recurso" data-elegir="recurso"><span class="portada">▤</span><div class="cuerpo"><div class="recurso-titulo">Un recurso</div><div class="meta">Libro, paper, video o enlace, con datos automáticos</div></div></button>
      <button type="button" class="recurso" data-elegir="bandeja"><span class="portada">📥</span><div class="cuerpo"><div class="recurso-titulo">A la bandeja</div><div class="meta">Guárdalo ahora y clasifícalo después</div></div></button>
      <button type="button" class="recurso" data-elegir="concepto"><span class="portada">Aa</span><div class="cuerpo"><div class="recurso-titulo">Un concepto</div><div class="meta">Al glosario, con tu definición; pasa al repaso</div></div></button>
      <button type="button" class="recurso" data-elegir="tarjeta"><span class="portada">↻</span><div class="cuerpo"><div class="recurso-titulo">Una tarjeta de repaso</div><div class="meta">Pregunta y respuesta</div></div></button>
      <button type="button" class="recurso" data-elegir="subrayados"><span class="portada">❝</span><div class="cuerpo"><div class="recurso-titulo">Subrayados</div><div class="meta">De KOReader (JSON o Markdown) o pegados</div></div></button>
      <button type="button" class="recurso" data-elegir="ruta"><span class="portada">↗</span><div class="cuerpo"><div class="recurso-titulo">Una ruta en texto</div><div class="meta">Pega una ruta que te armó Claude</div></div></button>
      <button type="button" class="recurso" data-elegir="seguir"><span class="portada">✧</span><div class="cuerpo"><div class="recurso-titulo">Seguir un tema, autor o canal</div><div class="meta">Sus novedades llegan cada semana</div></div></button>
      <button type="button" class="recurso" data-elegir="python"><span class="portada">🐍</span><div class="cuerpo"><div class="recurso-titulo">Cuaderno de Python</div><div class="meta">Para probar código sin instalar nada</div></div></button></div></div>
      <div class="dialogo-pie"><button class="boton" value="no">Cerrar</button></div>`,
    alAbrir: (f, dlg) => f.addEventListener("click", (e) => {
      const b = e.target.closest("[data-elegir]");
      if (!b) return;
      dlg.close();
      const el = b.dataset.elegir;
      if (el === "ruta") abrirImportar();
      else if (el === "concepto") editarConcepto(null);
      else if (el === "tarjeta") editarTarjeta(null);
      else if (el === "subrayados") importarSubrayados();
      else if (el === "seguir") editarFuente(null);
      else if (el === "python") location.hash = "#cuaderno";
      else nuevoRecurso({ bandeja: el === "bandeja" });
    }),
  });
}

// Buscar
let esperaBusqueda = null;
$("#campo-buscar").addEventListener("input", (e) => {
  clearTimeout(esperaBusqueda);
  const q = e.target.value.trim();
  esperaBusqueda = setTimeout(() => {
    if (q) location.hash = `#buscar/${encodeURIComponent(q)}`;
    else if (ruta().seccion === "buscar") location.hash = "#hoy";
  }, 250);
});
// 0.8 · Los grupos del menú recuerdan si los dejaste abiertos o cerrados.
document.querySelectorAll(".grupo-nav").forEach((g) => {
  if (preferencia(`grupo-${g.dataset.grupo}`, "abierto") === "cerrado") g.open = false;
  g.addEventListener("toggle", () => guardarPreferencia(`grupo-${g.dataset.grupo}`, g.open ? "abierto" : "cerrado"));
});
document.addEventListener("keydown", (e) => {
  // F11 alterna la pantalla completa en la app de escritorio; Esc la quita si no hay un diálogo abierto.
  if (e.key === "F11" && puedePantallaCompleta()) { e.preventDefault(); pantallaCompleta().catch(() => {}); return; }
  if (e.key === "Escape" && puedePantallaCompleta() && !document.querySelector("dialog[open]")) { pantallaCompleta(false).catch(() => {}); }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); abrirPaleta(); return; }
  if (e.key === "/" && !e.target.closest("input, textarea, select, [contenteditable]") && !document.querySelector("dialog[open]")) { e.preventDefault(); $("#campo-buscar").focus(); }
});

// ---------- estado de la sincronización ----------
const TEXTOS_SYNC = {
  [ESTADOS.SIN_CONFIGURAR]: "Sin conectar", [ESTADOS.BLOQUEADO]: "Falta contraseña", [ESTADOS.SINCRONIZADO]: "Sincronizado",
  [ESTADOS.PENDIENTE]: "Sin subir", [ESTADOS.SINCRONIZANDO]: "Sincronizando…", [ESTADOS.ERROR]: "Error", [ESTADOS.SIN_CONEXION]: "Sin conexión",
};
function pintarEstadoSync(e = sync.estado, mensaje = sync.mensaje) {
  const b = $("#boton-sync");
  b.dataset.estado = e;
  b.querySelector(".texto").textContent = TEXTOS_SYNC[e] || e;
  b.title = mensaje || TEXTOS_SYNC[e] || "";
}
$("#boton-sync").addEventListener("click", () => {
  if (sync.estado === ESTADOS.SIN_CONFIGURAR) abrirAjustes("sync");
  else sync.sincronizar({ interactivo: true });
});

function pedirContrasena({ isNew }) {
  return new Promise((resolve) => {
    let valor = null;
    abrirDialogo({
      segundo: true,
      html: `<div class="dialogo-cuerpo"><h2>${isNew ? "Crea tu contraseña de cifrado" : "Contraseña de cifrado"}</h2>
        <p class="ayuda" style="margin:0 0 10px">${isNew ? "Con ella se cifran tus datos antes de subirlos. Usa la misma en todos tus dispositivos y guárdala bien: sin ella no se pueden recuperar." : "Es la que creaste al conectar Paideia por primera vez."}</p>
        <label class="campo"><span>Contraseña</span><input type="password" name="c" autocomplete="${isNew ? "new-password" : "current-password"}" required minlength="${isNew ? 8 : 1}"></label>
        ${isNew ? `<label class="campo"><span>Repítela</span><input type="password" name="c2" autocomplete="new-password" required></label>` : ""}<p class="error-form"></p></div>
        <div class="dialogo-pie"><button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Seguir</button></div>`,
      alAbrir: (f) => f.c.focus(),
      alEnviar: (f) => {
        if (isNew && f.c.value !== f.c2.value) throw new Error("Las contraseñas no coinciden.");
        if (isNew && f.c.value.length < 8) throw new Error("Usa al menos 8 caracteres.");
        valor = f.c.value;
      },
      alCerrar: () => resolve(valor),
    });
  });
}

// ---------- ajustes ----------
$("#boton-ajustes").addEventListener("click", () => abrirAjustes());

// 6.5 · Tamaño de tus datos, tiempo de guardado y última sincronización, para ver si algo se pone lento.
function datosDiagnostico() {
  const d = estado.datos;
  const bytes = new Blob([JSON.stringify(d)]).size;
  const cols = ["rutas", "recursos", "tarjetas", "conceptos", "fichas", "sesiones", "sintesis", "bocetos"].filter((c) => Array.isArray(d[c])).map((c) => [c, d[c].length]);
  const orden = [...tiemposGuardado].sort((a, b) => a - b);
  const mediana = orden.length ? Math.round(orden[Math.floor(orden.length / 2)]) : null;
  const ultima = sync.ultimaSincronizacion ? new Date(sync.ultimaSincronizacion) : null;
  return { version: VERSION, plataforma: plataforma().nombre, bytes, cols, mediana, guardados: orden.length, ultima, repasos: totalRepasos(d) };
}
function diagnosticoHTML() {
  const x = datosDiagnostico();
  const mb = x.bytes > 1e6 ? `${(x.bytes / 1e6).toFixed(1)} MB` : `${Math.round(x.bytes / 1e3)} KB`;
  return `<ul class="lista-ayuda">
    <li>Tus datos ocupan ${mb}: ${x.cols.map(([c, n]) => `${n} ${c}`).join(", ")}; ${x.repasos} repasos guardados.</li>
    <li>${x.mediana === null ? "Aún no has guardado nada en esta sesión." : `Guardar tarda unos ${x.mediana} ms aquí (mediana de ${x.guardados}).`}${x.mediana > 400 ? " Es lento: cuéntamelo." : ""}</li>
    <li>Última sincronización: ${x.ultima ? x.ultima.toLocaleString("es-CO") : "nunca en este equipo"}.</li>
    <li>Este equipo: Paideia ${x.version} · ${escapar(x.plataforma)}.</li></ul>`;
}

function abrirAjustes(enfocar) {
  const d = estado.datos;
  const c = sync.config;
  const tema = temaDispositivo();
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>Ajustes</h2>
      <div class="ajustes-seccion"><h3>Apariencia</h3>
        <div class="estilos-opciones" id="opciones-estilo">${ESTILOS.map((x) => `<button type="button" class="estilo-opcion" data-estilo="${x.id}" aria-pressed="${x.id === d.ajustes.estilo}">
          <span class="mini" style="background:${x.muestra[0]}"><i style="background:${x.muestra[1]}"></i><i style="background:${x.muestra[2]}"></i><i style="background:${x.muestra[3]}"></i></span>
          <span class="nombre-estilo" style="font-family:${x.letra};font-weight:${x.peso}">${x.nombre}</span></button>`).join("")}</div>
        <div class="segmentado" id="opciones-tema" style="margin-top:10px">${TEMAS.map((t) => `<button type="button" data-tema="${t}" aria-pressed="${t === tema}">${{ auto: "Automático", claro: "Claro", oscuro: "Oscuro", negro: "Negro" }[t]}</button>`).join("")}</div>
        <div class="fila-apariencia" id="fila-tono" ${d.ajustes.estilo === "sobrio" ? "" : "hidden"}><p class="etiqueta">Tono</p><div id="opciones-tono"></div></div>
        <div class="fila-apariencia"><p class="etiqueta">Movimiento</p><div id="opciones-movimiento"></div>
          <p class="ap-ayuda">Suave deja solo fundidos. Apagado quita todo el movimiento en todas tus apps de este equipo.</p></div>
        <p class="ayuda">El estilo, el tono y el movimiento se comparten con tus otras apps; el modo es de este dispositivo.</p></div>

      <div class="ajustes-seccion" id="ajustes-sync"><h3>Sincronización</h3>
        ${c ? `<p class="info-sync">Conectada a <code>${escapar(c.proveedor === "github" ? "github.com" : c.servidor)}/${escapar(c.usuario)}/${escapar(c.repo)}</code>${sync.ultimaSincronizacion ? ` · última vez ${new Date(sync.ultimaSincronizacion).toLocaleString("es-CO")}` : ""}.</p>
          <div class="botones-fila"><button type="button" class="boton" data-ajuste="sincronizar">Sincronizar ahora</button><button type="button" class="boton" data-ajuste="olvidar">Olvidar contraseña aquí</button><button type="button" class="boton peligro" data-ajuste="desconectar">Desconectar</button></div>`
        : `<p class="info-sync">Tus datos viven en este dispositivo. Para tenerlos también en el PC y el celular, conecta un repositorio privado (cifrado de extremo a extremo).</p>
          <div class="segmentado" id="proveedor"><button type="button" data-proveedor="github" aria-pressed="true">GitHub</button><button type="button" data-proveedor="forgejo" aria-pressed="false">Mi servidor (Forgejo)</button></div>
          <div style="margin-top:10px"><label class="campo oculto" data-solo-forgejo><span>Dirección del servidor</span><input type="url" name="servidor" placeholder="https://forgejo.mi-casa.ts.net"></label>
          <div class="fila-campos"><label class="campo"><span>Usuario</span><input type="text" name="usuario" value="airktcher27" autocomplete="off"></label>
          <label class="campo"><span>Repositorio privado</span><input type="text" name="repo" value="paideia-datos" autocomplete="off"></label></div>
          <label class="campo"><span>Token (Contents: Read and write, solo sobre ese repo)</span><input type="password" name="token" autocomplete="off"></label>
          <button type="button" class="boton primario" data-ajuste="conectar">Conectar</button><p class="error-form" id="error-sync"></p></div>`}</div>

      <div class="ajustes-seccion"><h3>Rutas</h3>
        <div class="botones-fila"><button type="button" class="boton" data-ajuste="semillas">Rutas iniciales</button><button type="button" class="boton" data-ajuste="importar">Importar ruta en texto</button><button type="button" class="boton" data-ajuste="biblioteca">Traer libros y rutas de Biblioteca</button>${d.ajustes.lineaOcultas?.length ? `<button type="button" class="boton" data-ajuste="linea-ocultas">Mostrar ${d.ajustes.lineaOcultas.length} ${d.ajustes.lineaOcultas.length === 1 ? "semilla oculta" : "semillas ocultas"} de la línea</button>` : ""}</div>
        ${puedeAbrirArchivos() ? `<div class="botones-fila" style="margin-top:10px"><button type="button" class="boton" data-ajuste="lecturas">Archivos de lectura en este equipo</button></div>
        <p class="ayuda">${carpetaLecturas() ? `Carpeta: ${escapar(nombreCarpetaLecturas())} · ${new Set(d.recursos.flatMap((r) => (r.archivos || []).map((a) => a.normalize("NFC")))).size} archivos vinculados a ${d.recursos.filter((r) => r.archivos?.length).length} recursos.` : "Elige la carpeta donde guardas los PDF y Paideia los abre desde cada recurso."}</p>` : ""}
        <div class="botones-fila" style="margin-top:10px"><button type="button" class="boton" data-ajuste="koreader">KOReader: tiempo de lectura y subrayados</button></div>
        <p class="ayuda">${carpetaKoreader() ? `Se trae solo al abrir Paideia desde: ${escapar(nombreCarpetaKoreader())}.` : "Suma al calendario lo que lees en KOReader y pasa los subrayados a las fichas."}</p>
        <label class="campo" style="margin-top:12px;max-width:260px"><span>Aviso al pasar de cuántas rutas activas</span><input type="number" name="limite" min="1" max="12" value="${d.ajustes.limiteActivas || 3}"></label></div>

      <div class="ajustes-seccion" id="ajustes-eco"><h3>Buscar por idea (Eco)</h3>
        <p class="ayuda" style="margin-top:0">En el PC, Paideia le pregunta a Eco si está abierto. En el celular usa la copia cifrada que Eco sube a tu repo privado; estos datos se quedan solo en este dispositivo.</p>
        <div class="fila-campos"><label class="campo"><span>Usuario</span><input type="text" name="ecoUsuario" value="${escapar(configEco()?.usuario || "airktcher27")}" autocomplete="off"></label>
        <label class="campo"><span>Repositorio</span><input type="text" name="ecoRepo" value="${escapar(configEco()?.repo || "eco-datos")}" autocomplete="off"></label></div>
        <div class="fila-campos"><label class="campo"><span>Token (Contents: Read-only, solo sobre ese repo)</span><input type="password" name="ecoToken" value="${escapar(configEco()?.token || "")}" autocomplete="off"></label>
        <label class="campo"><span>Contraseña del índice (la que pusiste en Eco)</span><input type="password" name="ecoClave" value="${escapar(configEco()?.clave || "")}" autocomplete="off"></label></div>
        <div class="botones-fila"><button type="button" class="boton" data-ajuste="eco-borrar">Borrar la copia guardada aquí</button></div></div>

      <div class="ajustes-seccion"><h3>Repaso</h3>
        <div class="fila-campos"><label class="campo"><span>Tarjetas nuevas por día</span><input type="number" name="nuevasPorDia" min="0" max="100" value="${d.ajustes.nuevasPorDia ?? 15}"></label>
        <label class="campo"><span>Cuánto quieres recordar</span><select name="retencion">${[[0.85, "85 % · menos repasos"], [0.9, "90 % · equilibrado"], [0.95, "95 % · más repasos"]].map(([v, t]) => `<option value="${v}" ${Number(d.ajustes.retencion || 0.9) === v ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
        <p class="ayuda">El repaso usa FSRS: programa cada tarjeta para cuando estés a punto de olvidarla.</p>
        <label class="casilla"><input type="checkbox" name="mezclar" ${d.ajustes.mezclar !== false ? "checked" : ""}> Mezclar las áreas en cada sesión (cuesta un poco más y se recuerda mejor)</label>
        <label class="casilla"><input type="checkbox" name="sintesis" ${d.ajustes.sintesis !== false ? "checked" : ""}> Pedirme una síntesis al terminar cada módulo</label>
        <label class="casilla"><input type="checkbox" name="puentes" ${d.ajustes.puentes !== false ? "checked" : ""}> Mostrar en Hoy una pregunta puente entre áreas</label>
        <label class="casilla"><input type="checkbox" name="planHoy" ${d.ajustes.planHoy !== false ? "checked" : ""}> Mostrar en Hoy un orden posible con el tiempo que toma</label>
        <label class="casilla"><input type="checkbox" name="ecoEnPaso" ${d.ajustes.ecoEnPaso !== false ? "checked" : ""}> Mostrar en cada paso lo relacionado en tus lecturas (Eco)</label>
        <details style="margin-top:10px"><summary class="enlace" style="cursor:pointer">Retención por área y pesos propios de FSRS</summary>
          <p class="ayuda">Si un área te importa más (por ejemplo, lo que entra en un examen), pídele más retención. Gana la más alta de las áreas de cada tarjeta.</p>
          <div class="fila-campos">${d.areas.filter((a) => !a.archivada).map((a) => `<label class="campo"><span>${escapar(a.nombre)}</span><select name="ret-${a.id}"><option value="">Como las demás</option>${[0.8, 0.85, 0.9, 0.95, 0.97].map((v) => `<option value="${v}" ${Number(d.ajustes.retencionAreas?.[a.id]) === v ? "selected" : ""}>${Math.round(v * 100)} %</option>`).join("")}</select></label>`).join("")}</div>
          <p class="ayuda">Con unos 400 repasos o más, FSRS puede ajustarse a tu memoria: Paideia mira cuándo recordaste y cuándo olvidaste, y busca los pesos que mejor lo predicen. Solo te los propone si predicen mejor que los actuales.</p>
          <div class="botones-fila"><button type="button" class="boton" data-ajuste="ajustar-fsrs">Ajustar a mi memoria</button><button type="button" class="boton fantasma" data-ajuste="exportar-repasos">Descargar historial de repasos (${totalRepasos(d)})</button></div>
          <p class="ayuda" data-resultado-fsrs></p>
          <label class="campo"><span>Pesos propios (vacío = los de fábrica)</span><textarea name="fsrsPesos" rows="2" placeholder="0.212, 1.2931, 2.3065, …">${escapar((d.ajustes.fsrsPesos || []).join(", "))}</textarea></label></details></div>

      <div class="ajustes-seccion"><h3>Avisos al celular</h3>
        <label class="casilla"><input type="checkbox" name="avisoRepaso" ${d.ajustes.avisoRepaso ? "checked" : ""}> Avisarme una vez al día si hay tarjetas para repasar</label>
        <label class="casilla"><input type="checkbox" name="avisoNovedades" ${d.ajustes.avisoNovedades ? "checked" : ""}> Avisarme los domingos cuántas novedades llegaron</label>
        <label class="casilla"><input type="checkbox" name="avisoEnlaces" ${d.ajustes.avisoEnlaces ? "checked" : ""}> Avisarme los lunes si un enlace, DOI o ISBN de mis rutas dejó de funcionar</label>
        <div class="fila-campos"><label class="campo"><span>A partir de</span><select name="horaAviso">${Array.from({ length: 17 }, (_, i) => i + 6).map((h) => `<option value="${String(h).padStart(2, "0")}:00" ${(d.ajustes.horaAviso || "19:00") === `${String(h).padStart(2, "0")}:00` ? "selected" : ""}>${h % 12 || 12}:00 ${h < 12 ? "a. m." : "p. m."}</option>`).join("")}</select></label>
        <label class="campo"><span>Tema de ntfy</span><input type="text" name="ntfyTema" value="${escapar(d.ajustes.ntfyTema || "")}" placeholder="el mismo de Vigía o Viaje" autocomplete="off"></label></div>
        <details><summary class="enlace" style="cursor:pointer">Servidor propio de ntfy</summary><div class="fila-campos" style="margin-top:8px">
          <label class="campo"><span>Servidor</span><input type="url" name="ntfyServidor" value="${escapar(d.ajustes.ntfyServidor || "https://ntfy.sh")}"></label>
          <label class="campo"><span>Token (si tu servidor lo pide)</span><input type="password" name="ntfyToken" value="${escapar(d.ajustes.ntfyToken || "")}" autocomplete="off"></label></div></details>
        <p class="ayuda">El aviso solo dice cuántas tarjetas son. Lo manda GitHub Actions desde el repo de la app (secretos PAIDEIA_TOKEN y PAIDEIA_CLAVE; ver README).</p></div>

      ${ajustesNativosHTML()}

      <div class="ajustes-seccion"><h3>Servicios (opcional)</h3>
        <div class="fila-campos"><label class="campo"><span>Clave de OpenAlex</span><input type="password" name="openalex" value="${escapar(d.ajustes.claves.openalex || "")}" autocomplete="off"><p class="ayuda">Gratis en openalex.org; da más búsquedas de papers por día.</p></label>
        <label class="campo"><span>Clave de YouTube Data API</span><input type="password" name="youtube" value="${escapar(d.ajustes.claves.youtube || "")}" autocomplete="off"><p class="ayuda">Opcional: trae la duración de los videos.</p></label></div>
        <p class="ayuda">Las claves viajan cifradas con el resto de tus datos.</p></div>

      <div class="ajustes-seccion"><h3>Respaldo</h3>
        <div class="botones-fila"><button type="button" class="boton" data-ajuste="exportar-json">Descargar todo (JSON)</button><button type="button" class="boton" data-ajuste="exportar-cifrado">Respaldo cifrado</button>
          <label class="boton">Restaurar respaldo cifrado<input type="file" name="respaldo" accept=".json,application/json" hidden></label></div></div>

      <details class="ajustes-seccion"><summary><h3 style="display:inline">Diagnóstico</h3></summary>${diagnosticoHTML()}
        <button type="button" class="boton chico" data-ajuste="copiar-diagnostico">Copiar diagnóstico</button></details>

      <p class="ayuda">Paideia ${VERSION} · ${escapar(plataforma().nombre)}${enTauri() ? "" : " · también hay app nativa para Windows, Linux y Android"}</p>
      ${puedeActualizarse() ? `<button type="button" class="boton" data-ajuste="actualizar">Buscar actualizaciones</button>` : ""}</div>
      <div class="dialogo-pie"><button class="boton" value="no">Cerrar</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alAbrir: (f, dlg) => {
      let proveedor = "github";
      f._proveedor = () => proveedor;
      if (enfocar === "sync") f.querySelector("#ajustes-sync").scrollIntoView();
      if (enfocar === "eco") f.querySelector("#ajustes-eco").scrollIntoView();
      // 0.10 · Tono (solo con Sobrio) y Movimiento, de la base común.
      if (window.Apariencia) {
        Apariencia.pintarTonos(f.querySelector("#opciones-tono")); // el color de la barra del navegador lo pone «apariencia:cambio»
        Apariencia.pintarMovimiento(f.querySelector("#opciones-movimiento"));
      } else f.querySelectorAll(".fila-apariencia").forEach((x) => (x.hidden = true));
      f.addEventListener("click", async (e) => {
        // Ojo: <html> también lleva data-estilo y data-tema; por eso se buscan solo dentro de sus botones.
        const est = e.target.closest("button[data-estilo]");
        if (est) {
          estado.datos.ajustes.estilo = est.dataset.estilo;
          cambiarTema(e, aplicarApariencia);
          guardar();
          f.querySelectorAll("[data-estilo]").forEach((b) => b.setAttribute("aria-pressed", String(b === est)));
          const filaTono = f.querySelector("#fila-tono");
          if (filaTono) filaTono.hidden = est.dataset.estilo !== "sobrio";
          return;
        }
        const t = e.target.closest("button[data-tema]");
        if (t) { try { localStorage.setItem(K_TEMA, t.dataset.tema); } catch {} cambiarTema(e, aplicarApariencia); f.querySelectorAll("[data-tema]").forEach((b) => b.setAttribute("aria-pressed", String(b === t))); return; }
        const pv = e.target.closest("[data-proveedor]");
        if (pv) { proveedor = pv.dataset.proveedor; f.querySelectorAll("[data-proveedor]").forEach((b) => b.setAttribute("aria-pressed", String(b === pv))); f.querySelector("[data-solo-forgejo]").classList.toggle("oculto", proveedor !== "forgejo"); return; }
        const a = e.target.closest("[data-ajuste]");
        if (!a) return;
        switch (a.dataset.ajuste) {
          case "conectar":
            a.disabled = true;
            try {
              await sync.configurar({ usuario: f.usuario.value, repo: f.repo.value, token: f.token.value, proveedor, servidor: f.servidor?.value || "" });
              toast("Conectado");
              abrirAjustes("sync");
            } catch (err) { f.querySelector("#error-sync").textContent = err.message || String(err); }
            finally { a.disabled = false; }
            break;
          case "sincronizar": sync.sincronizar({ interactivo: true }); break;
          case "olvidar": await sync.olvidarContrasena(); toast("Contraseña olvidada en este dispositivo"); break;
          case "desconectar":
            if (await confirmar("¿Desconectar este dispositivo? Tus datos se quedan aquí y en el repositorio.", { si: "Desconectar" })) { await sync.desconectar(); abrirAjustes("sync"); }
            break;
          case "semillas": dlg.close(); abrirSemillas(); break;
          case "importar": dlg.close(); abrirImportar(); break;
          case "biblioteca": traerDeBiblioteca(); break;
          case "lecturas": abrirDialogoLecturas(); break;
          case "koreader": abrirDialogoKoreader(); break;
          case "ajustar-fsrs": ajustarFsrs(f, a); break;
          case "exportar-repasos": descargar(`paideia-repasos-${new Date().toISOString().slice(0, 10)}.csv`, repasosCSV(estado.datos), "text/csv"); break;
          case "eco-borrar": await borrarCacheEco(); toast("Copia del índice borrada; se baja de nuevo al buscar"); break;
          case "actualizar": a.closest("dialog")?.close(); toast("Buscando actualizaciones…"); revisarActualizacion({ avisarSiNoHay: true }); break;
          case "linea-ocultas": estado.datos.ajustes.lineaOcultas = []; guardar(); a.remove(); toast("Vuelven a la línea de tiempo"); break;
          case "copiar-diagnostico": {
            const x = datosDiagnostico();
            const texto = `Paideia ${x.version} · ${x.plataforma}\nDatos: ${x.bytes} bytes · ${x.cols.map(([c, n]) => `${c} ${n}`).join(" · ")} · repasos ${x.repasos}\nGuardar: ${x.mediana ?? "?"} ms (${x.guardados})\nÚltima sincronización: ${x.ultima ? x.ultima.toISOString() : "nunca"}`;
            navigator.clipboard?.writeText(texto).then(() => toast("Diagnóstico copiado"), () => toast("No pude copiar"));
            break;
          }
          case "exportar-json": descargar(`paideia-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ app: "paideia", version: VERSION, exportado: new Date().toISOString(), datos: estado.datos }, null, 2), "application/json"); break;
          case "exportar-cifrado": {
            const p = await pedirContrasena({ isNew: true });
            if (!p) return;
            descargar(`paideia-respaldo-cifrado-${new Date().toISOString().slice(0, 10)}.json`, await exportEncrypted(sync.store, p), "application/json");
            break;
          }
        }
      });
      f.respaldo.addEventListener("change", async () => {
        const archivo = f.respaldo.files[0];
        if (!archivo) return;
        const p = await pedirContrasena({ isNew: false });
        if (!p) return;
        try {
          const n = await importEncrypted(sync.store, await archivo.text(), p);
          toast(`${n} registros restaurados; recargando…`);
          setTimeout(() => location.reload(), 900);
        } catch (err) { toast(err.message || "No pude abrir el respaldo."); }
      });
    },
    alEnviar: async (f) => {
      const d = estado.datos;
      // Si escribió el token y tocó Guardar en vez de Conectar, también se conecta.
      if (!sync.config && f.token?.value.trim()) {
        try {
          await sync.configurar({ usuario: f.usuario.value, repo: f.repo.value, token: f.token.value, proveedor: f._proveedor(), servidor: f.servidor?.value || "" });
          toast("Conectado");
        } catch (err) {
          f.querySelector("#error-sync").textContent = err.message || String(err);
          f.querySelector("#ajustes-sync").scrollIntoView({ block: "center" });
          return false;
        }
      }
      d.ajustes.limiteActivas = Math.max(1, Number(f.limite.value) || 3);
      d.ajustes.nuevasPorDia = Math.max(0, Math.min(100, Number(f.nuevasPorDia.value) || 0));
      d.ajustes.retencion = Number(f.retencion.value) || 0.9;
      Object.assign(d.ajustes, { mezclar: f.mezclar.checked, sintesis: f.sintesis.checked, puentes: f.puentes.checked, planHoy: f.planHoy.checked, ecoEnPaso: f.ecoEnPaso.checked });
      d.ajustes.retencionAreas = Object.fromEntries(d.areas.map((a) => [a.id, Number(f[`ret-${a.id}`]?.value) || 0]).filter(([, v]) => v));
      const pesos = f.fsrsPesos.value.trim() ? f.fsrsPesos.value.replace(/[[\]]/g, "").split(/[\s,;]+/).filter(Boolean).map(Number) : [];
      if (pesos.length && !pesosValidos(pesos)) { toast("Los pesos deben ser 17, 19 o 21 números; no los cambié."); }
      else d.ajustes.fsrsPesos = pesos.length ? pesos : null;
      Object.assign(d.ajustes, { avisoRepaso: f.avisoRepaso.checked, avisoNovedades: f.avisoNovedades.checked, avisoEnlaces: f.avisoEnlaces.checked, horaAviso: f.horaAviso.value, ntfyTema: f.ntfyTema.value.trim(), ntfyServidor: f.ntfyServidor.value.trim() || "https://ntfy.sh", ntfyToken: f.ntfyToken.value.trim() });
      if ((d.ajustes.avisoRepaso || d.ajustes.avisoNovedades || d.ajustes.avisoEnlaces) && !d.ajustes.ntfyTema) toast("Falta el tema de ntfy para los avisos.");
      d.ajustes.claves = { ...d.ajustes.claves, openalex: f.openalex.value.trim(), youtube: f.youtube.value.trim() };
      const eco = { usuario: f.ecoUsuario.value.trim(), repo: f.ecoRepo.value.trim(), token: f.ecoToken.value.trim(), clave: f.ecoClave.value };
      const antes = configEco() || {};
      if (eco.token || eco.clave || antes.token) {
        if (eco.usuario !== antes.usuario || eco.repo !== antes.repo || eco.clave !== antes.clave) borrarCacheEco();
        guardarConfigEco(eco.token || eco.clave ? eco : null);
      }
      const avisoNativo = await guardarAjustesNativos(f);
      if (avisoNativo) toast(avisoNativo);
      guardar(); pintar();
    },
  });
}

// 0.9 · Ajuste de FSRS a tu historial (fsrs-optimizar.js), en un Worker para no trabar la app.
async function ajustarFsrs(f, boton) {
  const caja = f.querySelector("[data-resultado-fsrs]");
  const { secuencias, contarRepasos, MINIMO_REPASOS } = await import("./fsrs-optimizar.js");
  const seqs = secuencias(estado.datos);
  const n = contarRepasos(seqs);
  if (n < MINIMO_REPASOS) { caja.textContent = `Llevas ${n} repasos que sirven para esto; hacen falta unos ${MINIMO_REPASOS}. Mientras tanto, los pesos de fábrica funcionan bien.`; return; }
  boton.disabled = true;
  caja.textContent = `Ajustando con ${n} repasos…`;
  const inicial = pesosValidos(estado.datos.ajustes.fsrsPesos) && estado.datos.ajustes.fsrsPesos.length === 21 ? estado.datos.ajustes.fsrsPesos : null;
  let r;
  try {
    r = await new Promise((resolve, reject) => {
      let w;
      try { w = new Worker(new URL("./fsrs-trabajador.js", import.meta.url), { type: "module" }); }
      catch { import("./fsrs-optimizar.js").then((m) => resolve(m.optimizar(seqs, { inicial }))).catch(reject); return; }
      w.onmessage = (e) => {
        if (e.data.progreso !== undefined) caja.textContent = `Ajustando con ${n} repasos… ${Math.round(e.data.progreso * 100)} %`;
        else { w.terminate(); e.data.error ? reject(new Error(e.data.error)) : resolve(e.data.resultado); }
      };
      w.onerror = (e) => { w.terminate(); reject(new Error(e.message || "falló el cálculo")); };
      w.postMessage({ seqs, inicial });
    });
  } catch (err) {
    caja.textContent = `No pude calcularlo: ${err.message}`;
    boton.disabled = false;
    return;
  }
  boton.disabled = false;
  if (r.error) { caja.textContent = `Todavía son pocos repasos (${r.repasos}). Sigue con los pesos que tienes.`; return; }
  if (!r.mejora) { caja.textContent = `Con tus ${r.repasos} repasos, los pesos que ya usas predicen igual o mejor. No hace falta cambiarlos.`; return; }
  const pct = Math.round((1 - r.despues / r.antes) * 100);
  f.fsrsPesos.value = r.pesos.join(", ");
  caja.textContent = `Listo: con estos pesos FSRS predice ${pct > 0 ? `un ${pct} % mejor` : "un poco mejor"} cuándo vas a olvidar. Ya están en «Pesos propios»; toca Guardar para usarlos.`;
}

function descargar(nombre, texto, tipo) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Rutas de Biblioteca: en la versión web (mismo origen que Biblioteca) se leen solas del dispositivo;
// si no, se usa el respaldo JSON que descarga Biblioteca (Ajustes → Exportar).
async function traerDeBiblioteca() {
  let bib = await leerBibliotecaLocal().catch(() => null);
  if (!bib) {
    bib = await new Promise((resolve) => {
      const i = document.createElement("input");
      i.type = "file"; i.accept = ".json,application/json";
      i.onchange = async () => { try { const j = JSON.parse(await i.files[0].text()); resolve(j.datos || j); } catch { resolve(null); } };
      toast("Elige el respaldo JSON de Biblioteca (Biblioteca → Ajustes → Exportar).", { ms: 5000 });
      i.click();
    });
  }
  if (!bib?.obras?.length && !bib?.rutas?.length) { toast("No encontré libros ni rutas en Biblioteca."); return; }
  const r = importarDeBiblioteca(estado.datos, bib);
  guardar(); pintar();
  const partes = [];
  if (r.nuevas) partes.push(`${r.nuevas} ${r.nuevas === 1 ? "libro nuevo" : "libros nuevos"} en el catálogo`);
  if (r.actualizadas) partes.push(`${r.actualizadas} con su estado al día`);
  if (r.pasos) partes.push(`${r.pasos} ${r.pasos === 1 ? "paso marcado como leído" : "pasos marcados como leídos"}`);
  if (r.rutas) partes.push(`${r.rutas} ${r.rutas === 1 ? "ruta" : "rutas"}`);
  toast(partes.length ? `De Biblioteca: ${partes.join(" · ")}` : "Tu Biblioteca ya estaba al día en Paideia.", { ms: 6000 });
}

// Al abrir la web: lo que marcaste como leído en Biblioteca avanza tus recursos y marca sus pasos, sin importar nada a mano.
// Lee la base de Biblioteca de este navegador y, si está conectada, lo último de su repo (solo en memoria). La app nativa
// no puede leer Biblioteca, pero recibe el progreso por la sincronización.
async function avanzarConBibliotecaAlAbrir() {
  if (enTauri() || !estado.datos?.recursos?.length) return;
  try {
    const O = await import("./otras-apps.js");
    if (!(await O.estadoDe("biblioteca")).existe) return;
    const regs = await O.registrosDe("biblioteca", { cols: ["obras", "ediciones"], remoto: true });
    const r = avanzarConBiblioteca(estado.datos, { obras: regs.filter((x) => x.col === "obras"), ediciones: regs.filter((x) => x.col === "ediciones") });
    if (!r.recursos && !r.pasos && !r.unidos) return;
    guardar(); pintar();
    if (r.pasos) toast(`De Biblioteca: ${r.pasos} ${r.pasos === 1 ? "paso marcado como leído" : "pasos marcados como leídos"}`, { ms: 5000 });
  } catch {}
}

function leerBibliotecaLocal() {
  return new Promise((resolve, reject) => {
    if (enTauri()) { resolve(null); return; }
    let nueva = false;
    const req = indexedDB.open("biblioteca");
    req.onupgradeneeded = (e) => { if (e.oldVersion === 0) { nueva = true; req.transaction.abort(); } };
    req.onerror = (e) => { if (nueva) { e.preventDefault(); resolve(null); } else reject(req.error); };
    req.onsuccess = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("records")) { db.close(); resolve(null); return; }
      const r = db.transaction("records", "readonly").objectStore("records").getAll();
      r.onsuccess = () => {
        const vivos = r.result.filter((x) => !x.deleted);
        db.close();
        resolve({ obras: vivos.filter((x) => x.col === "obras"), ediciones: vivos.filter((x) => x.col === "ediciones"), rutas: vivos.filter((x) => x.col === "rutas") });
      };
      r.onerror = () => { db.close(); reject(r.error); };
    };
  });
}

// ---------- Actualizaciones (app de escritorio) ----------
let actualizando = false;
async function revisarActualizacion({ avisarSiNoHay = false } = {}) {
  if (!puedeActualizarse() || actualizando) return;
  let u;
  try { u = await buscarActualizacion(); }
  catch (e) { if (avisarSiNoHay) toast(`No pude revisar actualizaciones: ${e?.message || e}`, { ms: 8000 }); return; }
  if (!u) { if (avisarSiNoHay) toast(`Tienes la última versión (${VERSION}).`); return; }
  toast(`Paideia ${u.version} está disponible.`, {
    accion: "Actualizar", ms: 15000,
    alAccion: async () => {
      actualizando = true;
      toast("Descargando la actualización…", { ms: 60000 });
      try {
        await u.instalar((pct) => { if (pct !== null) toast(`Descargando la actualización… ${pct} %`, { ms: 60000 }); });
      } catch {
        actualizando = false;
        toast("No se pudo instalar la actualización. Inténtalo de nuevo o descárgala de Releases.");
      }
    },
  });
}
if (puedeActualizarse()) setTimeout(() => revisarActualizacion(), 6000);

// ---------- Compartir desde otras apps (Android) ----------
async function revisarCompartido() {
  const p = new URLSearchParams(location.search);
  if (!p.has("url") && !p.has("text") && !p.has("title")) return;
  const datos = { url: p.get("url") || "", titulo: p.get("title") || "", texto: p.get("text") || "" };
  history.replaceState(null, "", location.pathname + "#recursos/bandeja");
  await guardarCompartido(datos);
}

// ---------- arranque ----------
aplicarApariencia();
listo = true;
pintar();
pintarEstadoSync();
sync.iniciar();
revisarCompartido();
revisarEnvioEntrante();
iniciarNativo();
setTimeout(() => traerDeKoreaderAlAbrir(), 4000);
setTimeout(() => avanzarConBibliotecaAlAbrir(), 6000);
setTimeout(() => cargarEnlaces(), 3000);

if ("serviceWorker" in navigator && !enTauri() && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

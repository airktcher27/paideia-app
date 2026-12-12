// #eco/<pregunta> · Buscar por idea en tus lecturas, subrayados, clases y notas (con Eco).
// En el PC le pregunta a Eco; en el celular usa la copia cifrada del índice (ver js/eco.js).
import { escapar } from "../nucleo.js";
import { toast, abrirDialogo } from "../ui.js";
import { abrirEnlace, puedeAbrirArchivos, abrirLectura } from "../plataforma.js";
import { carpetaLecturas } from "./lecturas.js";
import { abrirRecurso } from "./recursos.js";
import { buscarPorIdea, parecidosA, gruposEco, abrirEnEcoLocal, configEco, ecoConfigurado, palabras, sinTildes, NOMBRES_FUENTE } from "../eco.js";

const filtros = { fuente: "", grupo: "", desde: "" };
let ultimos = [];   // resultados pintados (para abrir, parecidos y copiar)
let origen = null;
let turno = 0;      // descarta respuestas viejas

export function pintarEco(raiz, q = "") {
  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Buscar por idea</h1>
      <p class="bajada">En tus lecturas, subrayados, clases y notas, aunque no uses las mismas palabras (también entre español e inglés).</p></div></div>
    <form class="eco-forma" data-eco-forma><input type="search" name="q" value="${escapar(q)}" placeholder="Por ejemplo: cómo aprende un niño a hablar" autocomplete="off" enterkeyhint="search">
      <button class="boton primario">Buscar</button></form>
    <div class="filtros"><select class="selector" data-eco-filtro="fuente" aria-label="Fuente"><option value="">Todo</option>${Object.entries(NOMBRES_FUENTE).map(([k, v]) => `<option value="${k}" ${filtros.fuente === k ? "selected" : ""}>${v}s</option>`).join("")}</select>
      <select class="selector" data-eco-filtro="grupo" aria-label="Carpeta o área"><option value="">Todas las carpetas</option>${filtros.grupo ? `<option selected value="${escapar(filtros.grupo)}">${escapar(filtros.grupo)}</option>` : ""}</select>
      <label class="selector" style="display:flex;gap:6px;align-items:center">Desde <input type="date" data-eco-filtro="desde" value="${escapar(filtros.desde)}" style="border:0;background:transparent;font:inherit;color:inherit"></label></div>
    <div id="eco-resultados">${q ? `<p class="vacio">Buscando…</p>` : ""}</div>`;
  const forma = raiz.querySelector("[data-eco-forma]");
  forma.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = forma.q.value.trim();
    if (v) location.hash = `#eco/${encodeURIComponent(v)}`;
  });
  raiz.querySelectorAll("[data-eco-filtro]").forEach((el) => el.addEventListener("change", () => {
    filtros[el.dataset.ecoFiltro] = el.value;
    if (q) buscar(raiz, q);
  }));
  raiz.querySelector("#eco-resultados").addEventListener("click", (e) => manejarClic(e, raiz, q));
  if (!q) { forma.q.focus(); pintarAyuda(raiz); return; }
  buscar(raiz, q);
}

function pintarAyuda(raiz) {
  const caja = raiz.querySelector("#eco-resultados");
  caja.innerHTML = ecoConfigurado() ? "" : `<div class="aviso"><p>En el PC, abre <b>Eco</b> y Paideia le pregunta a él. En el celular, conecta en Ajustes → Buscar por idea el índice que Eco sube a tu repo privado.</p></div>`;
}

async function buscar(raiz, q) {
  const yo = ++turno;
  const caja = raiz.querySelector("#eco-resultados");
  if (!caja) return;
  caja.innerHTML = `<p class="vacio">Buscando…</p>`;
  try {
    const r = await buscarPorIdea(q, { filtros: limpio(), progreso: (t) => { if (yo === turno) caja.innerHTML = `<p class="vacio">${escapar(t)}</p>`; } });
    if (yo !== turno) return;
    origen = r.origen;
    if (!r.origen) {
      caja.innerHTML = `<div class="aviso"><p>Eco no está abierto en este equipo y el índice del celular no está conectado. En Ajustes → Buscar por idea puedes conectarlo.</p></div>`;
      return;
    }
    pintarLista(caja, r.resultados, q, r.aviso);
    rellenarGrupos(raiz);
  } catch (err) {
    if (yo === turno) caja.innerHTML = `<div class="aviso"><p>${escapar(err?.message || String(err))}</p></div>`;
  }
}

const limpio = () => Object.fromEntries(Object.entries(filtros).filter(([, v]) => v));

async function rellenarGrupos(raiz) {
  const sel = raiz.querySelector('[data-eco-filtro="grupo"]');
  if (!sel || sel.options.length > 2) return;
  const grupos = await gruposEco(origen);
  sel.innerHTML = `<option value="">Todas las carpetas</option>${grupos.map((g) => `<option value="${escapar(g)}" ${filtros.grupo === g ? "selected" : ""}>${escapar(g)}</option>`).join("")}`;
}

function resaltar(texto, q) {
  const ws = palabras(q).filter((w) => w.length >= 4);
  let html = escapar(texto);
  if (!ws.length) return html;
  // Se marca sobre el texto sin tildes para encontrar «psicologia» en «Psicología».
  const plano = sinTildes(texto);
  const marcas = [];
  for (const w of ws) { let i = plano.indexOf(w); while (i >= 0) { marcas.push([i, i + w.length]); i = plano.indexOf(w, i + w.length); } }
  if (!marcas.length) return html;
  marcas.sort((a, b) => a[0] - b[0]);
  let out = "", pos = 0;
  for (const [a, b] of marcas) { if (a < pos) continue; out += escapar(texto.slice(pos, a)) + `<mark>${escapar(texto.slice(a, b))}</mark>`; pos = b; }
  return out + escapar(texto.slice(pos));
}

function pintarLista(caja, resultados, q, aviso = "", titulo = "") {
  ultimos = resultados;
  if (!resultados.length) { caja.innerHTML = `<p class="vacio">Nada parecido${titulo ? "" : " con estos filtros"}.</p>`; return; }
  const corto = (t) => (t.length > 420 ? t.slice(0, 420) + "…" : t);
  caja.innerHTML = `${aviso ? `<div class="aviso"><p>${escapar(aviso)}</p></div>` : ""}
    <p class="subtitulo">${titulo ? escapar(titulo) : `${resultados.length} pasajes · ${origen === "pc" ? "desde Eco en este equipo" : "desde el índice del celular"}`}</p>
    <div class="citas">${resultados.map((r, i) => `<div class="cita">
      <div class="meta"><b>${escapar(r.titulo)}</b>${[NOMBRES_FUENTE[r.fuente] || r.fuente, r.donde, r.grupo].filter(Boolean).map((t) => `<span>${escapar(t)}</span>`).join("")}</div>
      <blockquote>${resaltar(corto(r.texto), q)}</blockquote>
      <div class="botones-fila"><button type="button" class="boton chico primario" data-eco-abrir="${i}">${textoAbrir(r)}</button>
        <button type="button" class="boton chico" data-eco-parecidos="${i}">Parecidos</button>
        <button type="button" class="boton chico fantasma" data-eco-copiar="${i}">Copiar</button></div></div>`).join("")}</div>`;
}

// Ruta del archivo dentro de la carpeta de Paideia (Eco las guarda relativas a Lecturas).
function rutaEnPaideia(r) {
  const ruta = (r.ruta || "").replace(/\\/g, "/");
  if (r.fuente === "paideia") return ruta || null;
  return ruta.startsWith("Paideia/") ? ruta.slice("Paideia/".length) : null;
}

function textoAbrir(r) {
  if (origen === "pc" && r.fuente !== "paideia") return "Abrir";
  if (r.fuente === "paideia" && r.extra?.tipo === "recurso") return "Ver recurso";
  if (r.fuente === "nota") return "Abrir en Notas";
  if ((r.fuente === "pdf" || r.fuente === "subrayado") && rutaEnPaideia(r) && puedeAbrirArchivos()) return r.ubic?.pagina ? `Abrir (p. ${r.ubic.pagina})` : "Abrir";
  return "Leer";
}

async function abrir(r) {
  if (r.fuente === "paideia") {
    if (r.extra?.tipo === "recurso" && r.extra.id) { abrirRecurso(r.extra.id); return; }
    if (r.extra?.tipo === "concepto") { location.hash = "#glosario"; return; }
  }
  if (origen === "pc" && r.id != null) { toast(await abrirEnEcoLocal(r.id)); return; }
  if (r.fuente === "nota" && r.extra?.id) {
    abrirEnlace(`https://${configEco()?.usuario || "airktcher27"}.github.io/notas-app/#nota=${encodeURIComponent(r.extra.id)}`);
    return;
  }
  const rel = (r.fuente === "pdf" || r.fuente === "subrayado") && rutaEnPaideia(r);
  if (rel && puedeAbrirArchivos() && carpetaLecturas()) {
    await abrirLectura(carpetaLecturas(), rel);
    if (r.ubic?.pagina) toast(`Ve a la página ${r.ubic.pagina}`);
    return;
  }
  abrirDialogo({ ancho: true, html: `<div class="dialogo-cuerpo"><h2>${escapar(r.titulo)}</h2><p class="ayuda">${escapar([NOMBRES_FUENTE[r.fuente], r.donde, r.grupo].filter(Boolean).join(" · "))}</p>
    <blockquote class="cita-origen" style="white-space:pre-wrap">${escapar(r.texto)}</blockquote></div><div class="dialogo-pie"><button class="boton" value="no">Cerrar</button></div>` });
}

function cita(r) {
  return `«${r.texto.trim()}» (${[r.titulo, r.donde].filter(Boolean).join(", ")})`;
}

async function manejarClic(e, raiz, q) {
  const b = e.target.closest("[data-eco-abrir], [data-eco-parecidos], [data-eco-copiar]");
  if (!b) return;
  const r = ultimos[Number(b.dataset.ecoAbrir ?? b.dataset.ecoParecidos ?? b.dataset.ecoCopiar)];
  if (!r) return;
  try {
    if (b.dataset.ecoAbrir != null) await abrir(r);
    else if (b.dataset.ecoCopiar != null) { await navigator.clipboard.writeText(cita(r)); toast("Cita copiada"); }
    else {
      const caja = raiz.querySelector("#eco-resultados");
      caja.innerHTML = `<p class="vacio">Buscando parecidos…</p>`;
      const res = await parecidosA(r, { filtros: limpio() });
      pintarLista(caja, res, q, "", `Parecidos a «${r.titulo}»${r.donde ? `, ${r.donde}` : ""}`);
      window.scrollTo(0, 0);
    }
  } catch (err) { toast(String(err?.message || err), { ms: 5000 }); }
}

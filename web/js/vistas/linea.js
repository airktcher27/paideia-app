// Línea de tiempo común: un carril por área, personas como barras de vida, obras y eventos como puntos,
// periodos de fondo. Se desplaza de lado y se acerca o aleja.
import { estado, escapar, guardar, pintar, preferencia, guardarPreferencia, normalizar } from "../nucleo.js";
import { areasOrdenadas, buscarArea, buscarRecurso } from "../modelo.js";
import { elementosLinea, empacar, guardarElemento, ocultarSemilla, textoFechas, textoAnio, TIPOS_LINEA, SEMILLAS_LINEA } from "../linea.js";
import { abrirDialogo, toast, confirmar, opcionesAreas } from "../ui.js";

const ZOOMS = [1, 2, 3, 5, 8, 12, 20, 32];
const esMovil = () => matchMedia("(max-width: 860px)").matches;
let vista = preferencia("vista-linea", { zoom: esMovil() ? 1 : 3, areas: [], catalogo: true, scroll: null, modo: esMovil() ? "lista" : "linea" });
const ALTO_FILA = 26;

export function pintarLinea(raiz) {
  const d = estado.datos;
  const hoy = new Date().getFullYear();
  const escala = ZOOMS[vista.zoom] ?? 3;
  const todas = elementosLinea(d, { catalogo: vista.catalogo });
  const lista = vista.areas.length ? todas.filter((x) => x.areas.some((a) => vista.areas.includes(a))) : todas;
  const areasConAlgo = areasOrdenadas(d).filter((a) => todas.some((x) => x.areas.includes(a.id)));
  const carriles = areasConAlgo.filter((a) => !vista.areas.length || vista.areas.includes(a.id));
  // Cada elemento va en el carril de su primera área visible; lo que no tiene área, en «Otros».
  const carrilDe = (x) => x.areas.find((a) => carriles.some((c) => c.id === a)) ?? "";
  if (lista.some((x) => carrilDe(x) === "")) carriles.push({ id: "", nombre: "Otros", color: "var(--texto-3)" });

  const min = lista.length ? Math.min(...lista.map((x) => x.desde)) : hoy - 200;
  const inicio = Math.floor((min - 10) / 10) * 10;
  const fin = hoy + 5;
  const anchoTotal = Math.round((fin - inicio) * escala);
  const paso = escala >= 20 ? 5 : escala >= 8 ? 10 : escala >= 3 ? 25 : escala >= 2 ? 50 : 100;
  const marcas = [];
  for (let a = Math.ceil(inicio / paso) * paso; a <= fin; a += paso) marcas.push(a);

  const filasHTML = carriles.map((c) => {
    const delCarril = lista.filter((x) => carrilDe(x) === c.id);
    const periodos = delCarril.filter((x) => x.tipo === "periodo");
    const { elementos, filas } = empacar(delCarril, { escala, inicio, hoy });
    const alto = filas * ALTO_FILA + 30;
    return `<div class="carril" style="--color:${c.color};height:${alto}px">
      <div class="nombre-carril"><span class="punto-area" style="--color:${c.color}"></span>${escapar(c.nombre)}</div>
      ${periodos.map((p) => `<button type="button" class="periodo" data-linea="${escapar(p.id)}" style="left:${(p.desde - inicio) * escala}px;width:${Math.max(4, ((p.hasta ?? p.desde) - p.desde) * escala)}px" title="${escapar(p.titulo)} · ${textoFechas(p, hoy)}"><span>${escapar(p.titulo)}</span></button>`).join("")}
      ${elementos.map((x) => elementoHTML(x, hoy)).join("")}</div>`;
  }).join("");

  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Línea de tiempo</h1>
      <p class="bajada">${lista.length} ${lista.length === 1 ? "elemento" : "elementos"} de ${carriles.length} ${carriles.length === 1 ? "área" : "áreas"}: lo que lees, en su época y junto a lo demás.</p></div>
      <div class="botones-fila"><button type="button" class="boton primario" data-accion="nuevo-linea">+ Añadir</button></div></div>
    <div class="filtros">
      <div class="chips" style="margin:0"><button type="button" class="chip" data-area-linea="" aria-pressed="${!vista.areas.length}">Todas</button>${areasConAlgo.map((a) => `<button type="button" class="chip" data-area-linea="${a.id}" aria-pressed="${vista.areas.includes(a.id)}"><span class="punto-area" style="--color:${a.color}"></span> ${escapar(a.nombre)}</button>`).join("")}</div>
      <label class="casilla" style="margin:0"><input type="checkbox" id="linea-catalogo" ${vista.catalogo ? "checked" : ""}> Mi catálogo</label>
      <div class="segmentado chico"><button type="button" data-modo-linea="linea" aria-pressed="${vista.modo !== "lista"}">Línea</button><button type="button" data-modo-linea="lista" aria-pressed="${vista.modo === "lista"}">Lista</button></div>
      ${vista.modo !== "lista" ? `<div class="segmentado chico"><button type="button" data-zoom="-1" aria-label="Alejar">−</button><button type="button" data-zoom="1" aria-label="Acercar">+</button></div>` : ""}</div>
    ${vista.modo === "lista" ? listaHTML(lista, hoy) : `<div class="linea-tiempo" id="linea-tiempo">
      <div class="lienzo" style="width:${anchoTotal + 180}px">
        <div class="eje-anios">${marcas.map((a) => `<span style="left:${(a - inicio) * escala}px">${textoAnio(a)}</span>`).join("")}</div>
        <div class="guias">${marcas.map((a) => `<i style="left:${(a - inicio) * escala}px"></i>`).join("")}<i class="hoy" style="left:${(hoy - inicio) * escala}px"></i></div>
        ${filasHTML || `<p class="vacio">Nada con ese filtro.</p>`}
      </div></div>`}
    <p class="ayuda">Toca un elemento para ver la nota o abrir su ficha. Las semillas son fechas comprobadas de tus rutas iniciales; puedes ocultarlas o corregirlas.</p>`;

  raiz.querySelectorAll("[data-modo-linea]").forEach((b) => b.addEventListener("click", () => { vista.modo = b.dataset.modoLinea; guardarPreferencia("vista-linea", vista); pintar(); }));
  const caja = raiz.querySelector("#linea-tiempo");
  if (caja) {
    // Primera vez: se ve desde fines del siglo XVIII (donde está casi todo); luego, donde lo dejaste.
    requestAnimationFrame(() => { caja.scrollLeft = vista.scroll ?? Math.max(0, (1780 - inicio) * escala); });
    caja.addEventListener("scroll", () => { clearTimeout(caja._t); caja._t = setTimeout(() => { vista.scroll = caja.scrollLeft; guardarPreferencia("vista-linea", vista); }, 300); });
  }
  raiz.querySelectorAll("[data-area-linea]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.areaLinea;
    vista.areas = !id ? [] : vista.areas.includes(id) ? vista.areas.filter((x) => x !== id) : [...vista.areas, id];
    guardarPreferencia("vista-linea", vista); pintar();
  }));
  raiz.querySelector("#linea-catalogo").addEventListener("change", (e) => { vista.catalogo = e.target.checked; guardarPreferencia("vista-linea", vista); pintar(); });
  raiz.querySelectorAll("[data-zoom]").forEach((b) => b.addEventListener("click", () => {
    const centro = (caja.scrollLeft + caja.clientWidth / 2) / escala + inicio;
    vista.zoom = Math.min(ZOOMS.length - 1, Math.max(0, vista.zoom + Number(b.dataset.zoom)));
    const nueva = ZOOMS[vista.zoom];
    vista.scroll = Math.max(0, (centro - inicio) * nueva - caja.clientWidth / 2);
    guardarPreferencia("vista-linea", vista); pintar();
  }));
}

// En el celular: la misma información como lista por siglos.
function listaHTML(lista, hoy) {
  const d = estado.datos;
  const siglos = new Map();
  for (const x of lista) {
    const k = Math.floor(x.desde / 100);
    if (!siglos.has(k)) siglos.set(k, []);
    siglos.get(k).push(x);
  }
  const romano = (n) => { const v = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let r = ""; for (const [a, l] of v) while (n >= a) { r += l; n -= a; } return r; };
  return [...siglos].map(([k, xs]) => `<p class="subtitulo">Siglo ${k >= 0 ? romano(k + 1) : `${romano(-k)} a. C.`}</p>
    <div class="lista-linea">${xs.map((x) => { const a = buscarArea(d, x.areas[0]); return `<button type="button" class="fila-linea" data-linea="${escapar(x.id)}" style="--color:${a?.color || "var(--texto-3)"}">
      <span class="anio">${textoAnio(x.desde)}</span><span class="marca-tipo ${x.tipo}"></span><span class="texto"><b>${escapar(x.titulo)}</b><small>${TIPOS_LINEA[x.tipo]?.nombre}${x.tipo !== "obra" && (x.hasta || x.tipo === "persona") ? ` · ${textoFechas(x, hoy)}` : ""}${a ? ` · ${escapar(a.nombre)}` : ""}</small></span></button>`; }).join("")}</div>`).join("") || `<p class="vacio">Nada con ese filtro.</p>`;
}

function elementoHTML(x, hoy) {
  const top = 26 + x.fila * ALTO_FILA;
  const vive = x.tipo === "persona" && !x.hasta;
  const barra = x.tipo === "persona" || (x.hasta && x.hasta !== x.desde) ? Math.max(6, x.finBarra - x.x0) : 0;
  return `<button type="button" class="hito ${x.tipo} ${x.catalogo ? "catalogo" : ""} ${vive ? "vive" : ""}" data-linea="${escapar(x.id)}" style="left:${x.x0}px;top:${top}px" title="${escapar(x.titulo)} · ${textoFechas(x, hoy)}">
    ${barra ? `<i class="barra-vida" style="width:${barra}px"></i>` : `<i class="punto"></i>`}<span>${escapar(x.titulo)}</span></button>`;
}

function buscarElemento(d, id) {
  return elementosLinea(d, { catalogo: true }).find((x) => x.id === id) || SEMILLAS_LINEA.find((x) => x.id === id) || null;
}

function verElemento(id) {
  const d = estado.datos;
  const x = buscarElemento(d, id);
  if (!x) return;
  const rec = x.recursoId ? buscarRecurso(d, x.recursoId) : null;
  const area = buscarArea(d, x.areas[0]);
  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><p class="etiqueta">${TIPOS_LINEA[x.tipo]?.nombre || ""}${area ? ` · ${escapar(area.nombre)}` : ""}${x.semilla ? " · semilla" : x.catalogo ? " · de tu catálogo" : ""}</p>
      <h2 style="margin:6px 0 2px">${escapar(x.titulo)}</h2><p class="bajada" style="margin:0 0 8px">${textoFechas(x)}</p>
      ${x.nota ? `<p>${escapar(x.nota)}</p>` : ""}
      ${rec ? `<button type="button" class="boton chico" data-ir-ficha-linea="${rec.id}">Abrir la ficha de lectura</button>` : ""}</div>
      <div class="dialogo-pie">${x.semilla ? `<button type="button" class="boton fantasma izquierda" data-ocultar>Ocultar</button><button type="button" class="boton fantasma" data-corregir>Corregir</button>`
        : x.catalogo ? `` : `<button type="button" class="boton peligro izquierda" data-borrar>Borrar</button><button type="button" class="boton fantasma" data-corregir>Editar</button>`}
        <button class="boton primario" value="no">Cerrar</button></div>`,
    alAbrir: (f, dlg) => f.addEventListener("click", async (e) => {
      if (e.target.closest("[data-ir-ficha-linea]")) { dlg.close(); location.hash = `#ficha/${rec.id}`; return; }
      if (e.target.closest("[data-ocultar]")) { ocultarSemilla(d, x.id); guardar(); dlg.close(); pintar(); toast("Oculta (se recupera en Ajustes)"); return; }
      if (e.target.closest("[data-corregir]")) { dlg.close(); editarElemento(x); return; }
      if (e.target.closest("[data-borrar]")) {
        if (!(await confirmar(`¿Borrar «${x.titulo}» de la línea?`, { si: "Borrar", peligro: true }))) return;
        d.linea = d.linea.filter((e2) => e2.id !== x.id); guardar(); dlg.close(); pintar();
      }
    }),
  });
}

function editarElemento(x = null) {
  const d = estado.datos;
  const propio = x && !x.semilla && !x.catalogo;
  const v = x || { tipo: "obra", titulo: "", desde: "", hasta: null, areas: vista.areas.slice(0, 1), nota: "" };
  const recursos = [...d.recursos].sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><h2>${propio ? "Editar" : x?.semilla ? "Corregir semilla" : "Añadir a la línea"}</h2>
      <div class="segmentado" id="tipo-linea">${Object.entries(TIPOS_LINEA).map(([k, t]) => `<button type="button" data-tipo="${k}" aria-pressed="${v.tipo === k}">${t.nombre}</button>`).join("")}</div>
      <label class="campo" style="margin-top:10px"><span>Título</span><input type="text" name="titulo" value="${escapar(v.titulo)}" required autocomplete="off"></label>
      <div class="fila-campos"><label class="campo"><span id="etq-desde">${v.tipo === "persona" ? "Nació" : "Año"}</span><input type="number" name="desde" value="${escapar(v.desde)}" required placeholder="1887 (−399 = 399 a. C.)"></label>
        <label class="campo"><span id="etq-hasta">${v.tipo === "persona" ? "Murió (vacío si vive)" : "Hasta (opcional)"}</span><input type="number" name="hasta" value="${escapar(v.hasta ?? "")}"></label></div>
      <div class="campo"><span>Área</span><div class="casillas">${opcionesAreas(v.areas)}</div></div>
      <label class="campo"><span>Nota</span><input type="text" name="nota" value="${escapar(v.nota || "")}"></label>
      <label class="campo"><span>Recurso del catálogo (opcional)</span><input type="text" name="recurso" list="dl-recursos-linea" value="${escapar(x?.recursoId ? buscarRecurso(d, x.recursoId)?.titulo || "" : "")}" autocomplete="off">
        <datalist id="dl-recursos-linea">${recursos.map((r) => `<option value="${escapar(r.titulo)}"></option>`).join("")}</datalist></label>
      <p class="error-form"></p></div>
      <div class="dialogo-pie"><button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alAbrir: (f) => {
      let tipo = v.tipo;
      f._tipo = () => tipo;
      f.querySelectorAll("[data-tipo]").forEach((b) => b.addEventListener("click", () => {
        tipo = b.dataset.tipo;
        f.querySelectorAll("[data-tipo]").forEach((y) => y.setAttribute("aria-pressed", String(y === b)));
        f.querySelector("#etq-desde").textContent = tipo === "persona" ? "Nació" : "Año";
        f.querySelector("#etq-hasta").textContent = tipo === "persona" ? "Murió (vacío si vive)" : "Hasta (opcional)";
      }));
      f.titulo.focus();
    },
    alEnviar: (f) => {
      const desde = Number(f.desde.value);
      const hasta = f.hasta.value === "" ? null : Number(f.hasta.value);
      if (!f.titulo.value.trim() || !Number.isFinite(desde) || f.desde.value === "") throw new Error("Escribe el título y el año.");
      if (hasta !== null && hasta < desde) throw new Error("«Hasta» no puede ser antes de «desde».");
      const rec = d.recursos.find((r) => normalizar(r.titulo) === normalizar(f.recurso.value));
      const datos = { tipo: f._tipo(), titulo: f.titulo.value.trim(), desde, hasta, areas: [...f.querySelectorAll("[name=areas]:checked")].map((y) => y.value), nota: f.nota.value.trim(), recursoId: rec?.id || null };
      if (propio) guardarElemento(d, { id: x.id, ...datos });
      else if (x?.semilla) { guardarElemento(d, { ...datos, semillaDe: x.id }); }
      else guardarElemento(d, datos);
      guardar(); pintar();
    },
  });
}

export const accionesLinea = { "nuevo-linea": () => editarElemento(null) };

export function manejarClicLinea(e) {
  const el = e.target.closest("[data-linea]");
  if (el) { verElemento(el.dataset.linea); return true; }
  return false;
}

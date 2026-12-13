// Novedades: lo nuevo de los temas, autores y canales que sigues. Llega cada semana (GitHub Actions) o con «Buscar ahora».
import { estado, escapar, guardar, pintar, fechaCorta } from "../nucleo.js";
import { areasOrdenadas, buscarArea } from "../modelo.js";
import { enTauri, pedir, pedirJSON, abrirEnlace } from "../plataforma.js";
import {
  TIPOS_FUENTE, fuentes, nombreFuente, novedadesNuevas, ultimaRevision, nuevaFuente, buscarNovedades, incorporar,
  aceptarNovedad, descartarNovedad, podar, buscarAutores, resolverCanal, idCanal,
} from "../novedades.js";
import { abrirDialogo, toast, confirmar, chipsAreas, iconoTipo } from "../ui.js";

// Sugerencias para empezar (temas en inglés: así está escrita casi toda la literatura en OpenAlex).
const SUGERENCIAS = [
  { tipo: "tema", valor: "computational psychiatry", area: "cbs" },
  { tipo: "tema", valor: "reinforcement learning human behavior", area: "cbs" },
  { tipo: "tema", valor: "psychodynamic psychotherapy", area: "psicologia" },
  { tipo: "tema", valor: "therapeutic alliance", area: "psicologia" },
  { tipo: "tema", valor: "forensic psychology", area: "psicologia" },
  { tipo: "autor", valor: "Nathaniel Daw", area: "cbs" },
];

let buscando = false;

const pedirTexto = async (url) => {
  const r = await pedir(url, { headers: { Accept: "text/html,application/xml" } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
};

function haceCuanto(ms) {
  if (!ms) return "";
  const dias = Math.floor((Date.now() - ms) / 864e5);
  return dias <= 0 ? "hoy" : dias === 1 ? "ayer" : `hace ${dias} días`;
}

export function pintarNovedades(raiz) {
  const d = estado.datos;
  const lista = novedadesNuevas(d);
  const fs = fuentes(d);
  const ult = ultimaRevision(d);
  const porFuente = new Map();
  for (const n of lista) {
    if (!porFuente.has(n.fuente)) porFuente.set(n.fuente, []);
    porFuente.get(n.fuente).push(n);
  }
  const orden = [...porFuente.keys()].sort((a, b) => fs.findIndex((f) => f.id === a) - fs.findIndex((f) => f.id === b));

  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Novedades</h1>
      <p class="bajada">${fs.length ? `${lista.length ? `${lista.length} por revisar` : "Nada nuevo por revisar"} · ${fs.length} ${fs.length === 1 ? "fuente" : "fuentes"}${ult ? ` · última búsqueda ${haceCuanto(ult)}` : ""}` : "Lo nuevo de los temas, autores y canales que sigas: papers de OpenAlex y videos de YouTube. Lo que te sirva pasa a la bandeja."}</p></div>
      <div class="botones-fila"><button type="button" class="boton primario" data-accion="seguir">+ Seguir</button>
      ${fs.length ? `<button type="button" class="boton" id="buscar-novedades" ${buscando ? "disabled" : ""}>${buscando ? "Buscando…" : "Buscar ahora"}</button>` : ""}</div></div>
    ${!fs.length ? `<div class="tarjeta"><p style="margin-top:0">Para empezar, algunas ideas (tócalas para seguirlas):</p>
        <div class="terminos">${SUGERENCIAS.map((s, i) => `<button type="button" class="chip" data-sugerencia="${i}">${TIPOS_FUENTE[s.tipo].icono} ${escapar(s.valor)}</button>`).join("")}</div>
        <p class="ayuda">Cada domingo una revisión automática (GitHub Actions, ver README) busca lo publicado en la semana y lo deja aquí. Nada entra a tu catálogo hasta que lo pasas a la bandeja.</p></div>` : ""}
    ${orden.map((fid) => grupo(fs.find((f) => f.id === fid), porFuente.get(fid))).join("")}
    ${fs.length && !lista.length ? `<p class="vacio">Al día. ${ult ? "Lo próximo llegará con la revisión del domingo." : "Toca «Buscar ahora» para la primera búsqueda."}</p>` : ""}
    ${fs.length ? `<p class="subtitulo">Lo que sigues</p><div class="lista-fuentes">${fs.map(filaFuente).join("")}</div>
      <p class="ayuda">${enTauri() ? "" : "En la versión web los canales de YouTube no se pueden revisar (el navegador lo bloquea): los revisa la app nativa o la revisión del domingo. "}Por cada tema llega lo más relacionado de lo publicado desde la búsqueda anterior; en inglés encuentra mucho más.</p>` : ""}`;

  raiz.querySelector("#buscar-novedades")?.addEventListener("click", buscarAhora);
  raiz.querySelectorAll("[data-sugerencia]").forEach((b) => b.addEventListener("click", () => seguirSugerencia(SUGERENCIAS[b.dataset.sugerencia])));
  raiz.querySelectorAll("[data-nov-abrir]").forEach((b) => b.addEventListener("click", () => abrirEnlace(b.dataset.novAbrir)));
  raiz.querySelectorAll("[data-nov-bandeja]").forEach((b) => b.addEventListener("click", () => {
    const r = aceptarNovedad(estado.datos, b.dataset.novBandeja);
    guardar(); pintar();
    if (r) toast("En la bandeja", { accion: "Ver", alAccion: () => { location.hash = "#recursos/bandeja"; } });
  }));
  raiz.querySelectorAll("[data-nov-descartar]").forEach((b) => b.addEventListener("click", () => {
    descartarNovedad(estado.datos, b.dataset.novDescartar);
    guardar(); pintar();
  }));
  raiz.querySelectorAll("[data-descartar-grupo]").forEach((b) => b.addEventListener("click", async () => {
    const ids = novedadesNuevas(estado.datos).filter((n) => n.fuente === b.dataset.descartarGrupo).map((n) => n.id);
    if (!(await confirmar(`¿Descartar ${ids.length === 1 ? "la novedad" : `las ${ids.length} novedades`} de esta fuente?`, { si: "Descartar" }))) return;
    for (const id of ids) descartarNovedad(estado.datos, id);
    guardar(); pintar();
  }));
  raiz.querySelectorAll("[data-fuente]").forEach((b) => b.addEventListener("click", () => editarFuente(b.dataset.fuente)));
}

function grupo(f, items) {
  const nombre = f ? nombreFuente(f) : "Fuente que ya no sigues";
  const tipo = f ? TIPOS_FUENTE[f.tipo] : null;
  return `<div class="grupo-novedades"><div class="cabeza-grupo"><p class="subtitulo">${tipo ? `${tipo.icono} ` : ""}${escapar(nombre)} <span class="sutil">· ${items.length}</span></p>
      <button type="button" class="boton chico fantasma" data-descartar-grupo="${escapar(f?.id || items[0].fuente)}">Descartar todas</button></div>
    <div class="lista-novedades">${items.map(filaNovedad).join("")}</div></div>`;
}

function filaNovedad(n) {
  const area = n.area ? buscarArea(estado.datos, n.area) : null;
  return `<article class="novedad mv-aparece">${iconoTipo(n.tipo)}<div class="cuerpo">
      <button type="button" class="titulo-novedad" data-nov-abrir="${escapar(n.url)}">${escapar(n.titulo)}</button>
      <div class="meta">${[n.autor, n.donde, n.fecha ? fechaCorta(n.fecha) : ""].filter(Boolean).map((t) => `<span>${escapar(t)}</span>`).join("")}${n.acceso ? `<span class="acceso">acceso abierto</span>` : ""}${area ? chipsAreas([area.id]) : ""}</div>
      ${n.resumen ? `<details class="resumen-novedad"><summary>${escapar(n.resumen.slice(0, 140))}${n.resumen.length > 140 ? "…" : ""}</summary><p>${escapar(n.resumen)}</p></details>` : ""}
    </div><div class="acciones-novedad"><button type="button" class="boton chico primario" data-nov-bandeja="${escapar(n.id)}">A la bandeja</button>
      <button type="button" class="boton chico fantasma" data-nov-descartar="${escapar(n.id)}" aria-label="Descartar">Descartar</button></div></article>`;
}

function filaFuente(f) {
  const t = TIPOS_FUENTE[f.tipo];
  const area = f.area ? buscarArea(estado.datos, f.area) : null;
  const detalle = f.tipo === "autor" && f.institucion ? f.institucion : f.tipo === "youtube" && !f.ref ? "se identifica en la primera búsqueda" : t.nombre;
  return `<button type="button" class="fila-fuente ${f.pausada ? "pausada" : ""}" data-fuente="${f.id}"><span class="icono-tipo">${t.icono}</span>
    <span class="cuerpo"><span class="nombre">${escapar(nombreFuente(f))}</span><span class="meta"><span>${escapar(detalle)}</span>${f.pausada ? "<span>en pausa</span>" : ""}</span></span>
    ${area ? chipsAreas([area.id]) : ""}</button>`;
}

const opcionesArea = (sel) => `<option value="">Sin área</option>${areasOrdenadas(estado.datos).map((a) => `<option value="${a.id}" ${sel === a.id ? "selected" : ""}>${escapar(a.nombre)}</option>`).join("")}`;

// ---------- buscar ----------
async function buscarAhora() {
  if (buscando) return;
  buscando = true;
  pintar();
  try {
    const d = estado.datos;
    const { nuevas, errores } = await buscarNovedades(d, { pedirJSON, pedirTexto, clave: d.ajustes.claves?.openalex || "", soloWeb: !enTauri() });
    incorporar(d, nuevas);
    podar(d);
    guardar();
    const fallos = errores.filter((e) => e.motivo !== "web");
    toast(`${nuevas.length ? `${nuevas.length} ${nuevas.length === 1 ? "novedad" : "novedades"}` : "Nada nuevo"}${fallos.length ? ` · no respondió: ${fallos.map((e) => e.nombre).join(", ")}` : ""}`, { ms: 5000 });
  } catch {
    toast("No se pudo buscar ahora. ¿Hay internet?");
  } finally {
    buscando = false;
    pintar();
  }
}

// ---------- seguir ----------
async function seguirSugerencia(s) {
  if (s.tipo === "autor") { editarFuente(null, s); return; }
  estado.datos.ajustes.seguir.push(nuevaFuente(s));
  guardar(); pintar();
  toast(`Sigues «${s.valor}»`);
}

export function editarFuente(id, previo = {}) {
  const d = estado.datos;
  const f = id ? d.ajustes.seguir.find((x) => x.id === id) : null;
  const v = f ? { ...f } : { tipo: "tema", valor: "", area: "", ...previo };
  let candidatos = [];
  let elegido = f?.tipo === "autor" ? { ref: f.ref, nombre: f.nombre, institucion: f.institucion } : null;

  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><h2>${f ? "Fuente" : "Seguir algo nuevo"}</h2>
      <div class="campo"><span>Qué seguir</span><div class="chips" id="tipos-fuente" style="margin:0">${Object.entries(TIPOS_FUENTE).map(([k, t]) => `<button type="button" class="chip" data-tipo="${k}" aria-pressed="${v.tipo === k}" ${f ? "disabled" : ""}>${t.icono} ${t.nombre}</button>`).join("")}</div></div>
      <label class="campo"><span id="etiqueta-valor">Tema</span><div class="fila-boton"><input type="text" name="valor" value="${escapar(v.valor)}" required autocomplete="off" ${f && f.tipo !== "tema" ? "readonly" : ""}>
        <button type="button" class="boton" id="buscar-autor" hidden>Buscar</button></div><small class="ayuda" id="ayuda-valor"></small></label>
      <div id="candidatos-autor" class="candidatos"></div>
      <label class="campo"><span>Área (lo que pases a la bandeja llega con esta área)</span><select name="area">${opcionesArea(v.area)}</select></label>
      ${f ? `<label class="casilla"><input type="checkbox" name="pausada" ${f.pausada ? "checked" : ""}> En pausa (no se busca)</label>` : ""}
      <p class="error-form" id="error-fuente"></p></div>
      <div class="dialogo-pie">${f ? `<button type="button" class="boton peligro izquierda" id="dejar-fuente">Dejar de seguir</button>` : ""}<button class="boton" value="no" formnovalidate>Cancelar</button><button class="boton primario" value="ok">${f ? "Guardar" : "Seguir"}</button></div>`,
    alAbrir(form, dlg) {
      const tipoActual = () => form.querySelector("#tipos-fuente [aria-pressed=true]")?.dataset.tipo || v.tipo;
      const ajustar = () => {
        const t = tipoActual();
        form.querySelector("#etiqueta-valor").textContent = t === "tema" ? "Tema" : t === "autor" ? "Nombre" : "Canal (enlace o @nombre)";
        form.querySelector("#ayuda-valor").textContent = TIPOS_FUENTE[t].ayuda;
        form.querySelector("#buscar-autor").hidden = t !== "autor" || !!f;
        form.valor.placeholder = t === "tema" ? "mentalization" : t === "autor" ? "Peter Fonagy" : "https://www.youtube.com/@canal";
        if (t !== "autor") form.querySelector("#candidatos-autor").innerHTML = "";
      };
      form.querySelectorAll("[data-tipo]").forEach((b) => b.addEventListener("click", () => {
        form.querySelectorAll("[data-tipo]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        elegido = null;
        ajustar();
      }));
      const pintarCandidatos = () => {
        form.querySelector("#candidatos-autor").innerHTML = candidatos.length
          ? candidatos.map((c, i) => `<label class="candidato"><input type="radio" name="autor" value="${i}" ${elegido?.ref === c.ref ? "checked" : ""}>
              <span><b>${escapar(c.nombre)}</b><small>${[c.institucion, c.temas, `${c.obras} publicaciones`].filter(Boolean).map(escapar).join(" · ")}</small></span></label>`).join("")
          : `<p class="ayuda">No encontré a nadie con ese nombre en OpenAlex.</p>`;
        form.querySelectorAll('input[name="autor"]').forEach((r) => r.addEventListener("change", () => { elegido = candidatos[Number(r.value)]; }));
      };
      const buscar = async () => {
        const boton = form.querySelector("#buscar-autor");
        if (!form.valor.value.trim()) return;
        boton.disabled = true; boton.textContent = "Buscando…";
        try {
          candidatos = await buscarAutores(form.valor.value.trim(), { pedirJSON, clave: d.ajustes.claves?.openalex || "" });
          elegido = candidatos[0] || null;
          pintarCandidatos();
        } catch {
          form.querySelector("#candidatos-autor").innerHTML = `<p class="ayuda">OpenAlex no respondió. Prueba de nuevo en un momento.</p>`;
        } finally { boton.disabled = false; boton.textContent = "Buscar"; }
      };
      form.querySelector("#buscar-autor").addEventListener("click", buscar);
      form.valor.addEventListener("keydown", (e) => { if (e.key === "Enter" && tipoActual() === "autor" && !f) { e.preventDefault(); buscar(); } });
      form.querySelector("#dejar-fuente")?.addEventListener("click", async () => {
        if (!(await confirmar(`¿Dejar de seguir «${nombreFuente(f)}»? Sus novedades sin revisar también se van.`, { si: "Dejar de seguir", peligro: true }))) return;
        d.ajustes.seguir = d.ajustes.seguir.filter((x) => x.id !== f.id);
        d.novedades = d.novedades.filter((n) => !(n.fuente === f.id && n.estado === "nueva"));
        guardar(); dlg.close(); pintar();
      });
      ajustar();
      if (!f && v.tipo === "autor" && v.valor) buscar();
    },
    async alEnviar(form) {
      const error = (t) => { form.querySelector("#error-fuente").textContent = t; return false; };
      const tipo = f ? f.tipo : form.querySelector("#tipos-fuente [aria-pressed=true]")?.dataset.tipo || "tema";
      const valor = form.valor.value.trim();
      if (!valor) return error("Escribe qué quieres seguir.");
      if (f) {
        Object.assign(f, { area: form.area.value, pausada: !!form.pausada?.checked, ...(f.tipo === "tema" ? { valor } : {}) });
        guardar(); pintar();
        return true;
      }
      const nueva = nuevaFuente({ tipo, valor, area: form.area.value });
      if (tipo === "autor") {
        if (!elegido) return error("Busca el nombre y elige a la persona correcta.");
        Object.assign(nueva, { ref: elegido.ref, nombre: elegido.nombre, institucion: elegido.institucion || "" });
      }
      if (tipo === "youtube") {
        nueva.ref = idCanal(valor);
        if (!nueva.ref && enTauri()) {
          try {
            const c = await resolverCanal(valor, { pedirTexto });
            if (c) Object.assign(nueva, { ref: c.canal, nombre: c.nombre });
          } catch { /* lo resuelve la revisión semanal */ }
        }
      }
      if (d.ajustes.seguir.some((x) => x.tipo === tipo && (x.ref && x.ref === nueva.ref || x.valor.toLowerCase() === valor.toLowerCase()))) return error("Ya lo sigues.");
      d.ajustes.seguir.push(nueva);
      guardar(); pintar();
      toast(`Sigues «${nombreFuente(nueva)}»`);
      return true;
    },
  });
}

export const accionesNovedades = { seguir: () => editarFuente(null) };

// Tarjeta para Hoy.
export function avisoNovedadesHoy() {
  const n = novedadesNuevas(estado.datos).length;
  if (!n) return "";
  return `<p class="subtitulo">Novedades</p><a class="tarjeta tarjeta-clic mv-vivo mv-vivo" href="#novedades" style="text-decoration:none">
    <b>${n}</b> ${n === 1 ? "novedad" : "novedades"} de lo que sigues ${n === 1 ? "espera" : "esperan"} que las revises.</a>`;
}

export const cuentaNovedades = () => novedadesNuevas(estado.datos).length;

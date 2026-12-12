// Glosario: los conceptos de cada área definidos con tus palabras. Cada uno puede pasar al repaso.
import { estado, escapar, guardar, pintar, normalizar, preferencia, guardarPreferencia } from "../nucleo.js";
import { buscarRecurso } from "../modelo.js";
import { buscarConcepto, guardarConcepto, borrarConcepto, conceptoPorTermino } from "../estudio.js";
import { abrirDialogo, toast, confirmar, opcionesAreas, chipsAreas } from "../ui.js";

let filtro = preferencia("filtro-glosario", { area: "", q: "" });

export function pintarGlosario(raiz, areaId) {
  const d = estado.datos;
  if (areaId !== null && areaId !== undefined) filtro.area = areaId;
  const q = normalizar(filtro.q);
  const lista = d.conceptos
    .filter((c) => (!filtro.area || c.areas.includes(filtro.area)) && (!q || normalizar(`${c.termino} ${c.definicion} ${c.ejemplo}`).includes(q)))
    .sort((a, b) => a.termino.localeCompare(b.termino, "es", { sensitivity: "base" }));
  const porDefinir = lista.filter((c) => !c.definicion?.trim());
  const definidos = lista.filter((c) => c.definicion?.trim());
  const letras = new Map();
  for (const c of definidos) {
    const l = normalizar(c.termino)[0]?.toUpperCase() || "#";
    if (!letras.has(l)) letras.set(l, []);
    letras.get(l).push(c);
  }
  const areasUsadas = d.areas.filter((a) => !a.archivada && d.conceptos.some((c) => c.areas.includes(a.id)));

  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Glosario</h1>
      <p class="bajada">${d.conceptos.length ? `${d.conceptos.length} conceptos${porDefinir.length ? ` · ${porDefinir.length} por definir` : ""}` : "Los conceptos de cada área, definidos con tus palabras. Al definirlos, pasan al repaso."}</p></div>
      <div class="botones-fila"><button type="button" class="boton primario" data-accion="nuevo-concepto">+ Concepto</button><a class="boton fantasma" href="#mapa">Mapa</a><a class="boton fantasma" href="#repaso">Repaso</a></div></div>
    ${d.conceptos.length ? `<div class="filtros"><input type="search" class="selector" id="buscar-glosario" placeholder="Buscar en el glosario" value="${escapar(filtro.q)}" style="flex:1;min-width:180px">
      <div class="chips" style="margin:0"><button type="button" class="chip" data-area-glosario="" aria-pressed="${!filtro.area}">Todas</button>${areasUsadas.map((a) => `<button type="button" class="chip" data-area-glosario="${a.id}" aria-pressed="${filtro.area === a.id}"><span class="punto-area" style="--color:${a.color}"></span> ${escapar(a.nombre)}</button>`).join("")}</div></div>` : ""}
    ${porDefinir.length ? `<p class="subtitulo">Por definir</p><div class="tarjeta"><p class="ayuda" style="margin-top:0">Vienen de los pasos de repaso o de tus subrayados amarillos. Definirlos con tus palabras es la mitad del aprendizaje.</p>
      <div class="terminos">${porDefinir.map((c) => `<button type="button" class="chip" data-concepto="${c.id}">${escapar(c.termino)}</button>`).join("")}</div></div>` : ""}
    ${[...letras].map(([l, cs]) => `<p class="subtitulo">${escapar(l)}</p><div class="lista-conceptos">${cs.map(filaConcepto).join("")}</div>`).join("")}
    ${!lista.length && d.conceptos.length ? `<p class="vacio">Nada con ese filtro.</p>` : ""}`;

  const buscar = raiz.querySelector("#buscar-glosario");
  buscar?.addEventListener("input", () => {
    filtro.q = buscar.value;
    guardarPreferencia("filtro-glosario", filtro);
    clearTimeout(pintarGlosario.t);
    pintarGlosario.t = setTimeout(() => { pintar(); const b = document.querySelector("#buscar-glosario"); b?.focus(); b?.setSelectionRange(b.value.length, b.value.length); }, 200);
  });
  raiz.querySelectorAll("[data-area-glosario]").forEach((b) => b.addEventListener("click", () => {
    filtro.area = b.dataset.areaGlosario;
    guardarPreferencia("filtro-glosario", filtro);
    if (location.hash.startsWith("#glosario/")) location.hash = "#glosario"; else pintar();
  }));
}

function filaConcepto(c) {
  const d = estado.datos;
  const rel = (c.relacionados || []).map((id) => buscarConcepto(d, id)).filter(Boolean);
  return `<button type="button" class="concepto" data-concepto="${c.id}"><div class="termino">${escapar(c.termino)}${c.repasar ? ` <span class="sutil" title="En el repaso">↻</span>` : ""}</div>
    <div class="definicion">${escapar(c.definicion)}</div>
    <div class="meta">${chipsAreas(c.areas)}${rel.length ? `<span>↔ ${rel.slice(0, 3).map((x) => escapar(x.termino)).join(", ")}${rel.length > 3 ? "…" : ""}</span>` : ""}</div></button>`;
}

// ---------- editar ----------
export function editarConcepto(id, { segundo = false, alGuardar, datos = {} } = {}) {
  const d = estado.datos;
  const c = id ? buscarConcepto(d, id) : null;
  const v = c
    ? { ...c, cita: datos.cita || "", fuentes: [...new Set([...(c.fuentes || []), ...(datos.fuentes || [])])] }
    : { termino: "", definicion: "", ejemplo: "", areas: [], fuentes: [], relacionados: [], repasar: true, ...datos };
  let fuentes = [...(v.fuentes || [])];
  let relacionados = [...(v.relacionados || [])];
  const otros = d.conceptos.filter((x) => x.id !== c?.id).sort((a, b) => a.termino.localeCompare(b.termino, "es"));
  const recursos = [...d.recursos].sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));

  abrirDialogo({
    segundo,
    ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>${c ? "Concepto" : "Nuevo concepto"}</h2>
      <label class="campo"><span>Término</span><input type="text" name="termino" value="${escapar(v.termino)}" required autocomplete="off"></label>
      ${v.cita ? `<blockquote class="cita-origen">${escapar(v.cita)}</blockquote>` : ""}
      <label class="campo"><span>Definición, con tus palabras</span><textarea name="definicion" rows="4" placeholder="Explícalo como se lo explicarías a alguien de otra carrera…">${escapar(v.definicion)}</textarea></label>
      <label class="campo"><span>Ejemplo (opcional)</span><input type="text" name="ejemplo" value="${escapar(v.ejemplo || "")}"></label>
      <div class="campo"><span>Áreas</span><div class="casillas">${opcionesAreas(v.areas)}</div></div>
      <div class="fila-campos">
        <div class="campo"><span>Fuentes</span><div class="chips-editables" id="lista-fuentes"></div>
          <input type="text" list="dl-recursos" id="nueva-fuente" placeholder="Busca un recurso del catálogo" autocomplete="off">
          <datalist id="dl-recursos">${recursos.map((r) => `<option value="${escapar(r.titulo)}">${escapar(r.autor || "")}</option>`).join("")}</datalist></div>
        <div class="campo"><span>Conceptos relacionados</span><div class="chips-editables" id="lista-relacionados"></div>
          <input type="text" list="dl-conceptos" id="nuevo-relacionado" placeholder="Otro concepto (o uno nuevo)" autocomplete="off">
          <datalist id="dl-conceptos">${otros.map((x) => `<option value="${escapar(x.termino)}"></option>`).join("")}</datalist></div></div>
      <label class="casilla"><input type="checkbox" name="repasar" ${v.repasar !== false ? "checked" : ""}> Repasarlo con tarjetas (cuando tenga definición)</label>
      <p class="error-form"></p></div>
      <div class="dialogo-pie">${c ? `<button type="button" class="boton peligro izquierda" data-borrar>Borrar</button>` : ""}<button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alAbrir: (f, dlg) => {
      (v.termino ? f.definicion : f.termino).focus();
      const pintarChips = () => {
        f.querySelector("#lista-fuentes").innerHTML = fuentes.map((rid) => buscarRecurso(d, rid)).filter(Boolean).map((r) => `<span class="chip-editable">${escapar(r.titulo)}<button type="button" data-quitar-fuente="${r.id}" aria-label="Quitar">✕</button></span>`).join("") || `<span class="ayuda" style="margin:0">Ninguna</span>`;
        f.querySelector("#lista-relacionados").innerHTML = relacionados.map((cid) => buscarConcepto(d, cid) || { id: cid, termino: cid.startsWith("nuevo:") ? cid.slice(6) : "?" }).map((x) => `<span class="chip-editable">${escapar(x.termino)}<button type="button" data-quitar-rel="${escapar(x.id)}" aria-label="Quitar">✕</button></span>`).join("") || `<span class="ayuda" style="margin:0">Ninguno</span>`;
      };
      pintarChips();
      const elegir = (input, fn) => {
        const listo = () => { const val = input.value.trim(); if (!val) return; fn(val); input.value = ""; pintarChips(); };
        input.addEventListener("change", listo);
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); listo(); } });
      };
      elegir(f.querySelector("#nueva-fuente"), (val) => {
        const r = recursos.find((x) => normalizar(x.titulo) === normalizar(val));
        if (r && !fuentes.includes(r.id)) fuentes.push(r.id); else if (!r) toast("Ese recurso no está en el catálogo.");
      });
      elegir(f.querySelector("#nuevo-relacionado"), (val) => {
        const x = otros.find((o) => normalizar(o.termino) === normalizar(val));
        const idRel = x ? x.id : `nuevo:${val}`;
        if (!relacionados.includes(idRel)) relacionados.push(idRel);
      });
      f.addEventListener("click", async (e) => {
        const qf = e.target.closest("[data-quitar-fuente]");
        if (qf) { fuentes = fuentes.filter((x) => x !== qf.dataset.quitarFuente); pintarChips(); return; }
        const qr = e.target.closest("[data-quitar-rel]");
        if (qr) { relacionados = relacionados.filter((x) => x !== qr.dataset.quitarRel); pintarChips(); return; }
        if (e.target.closest("[data-borrar]")) {
          if (!(await confirmar(`¿Borrar «${c.termino}» del glosario (y su tarjeta)?`, { si: "Borrar", peligro: true }))) return;
          borrarConcepto(d, c.id);
          guardar(); dlg.close(); pintar(); alGuardar?.();
        }
      });
    },
    alEnviar: (f) => {
      const termino = f.termino.value.trim();
      if (!termino) throw new Error("Escribe el término.");
      const otro = conceptoPorTermino(d, termino);
      if (otro && otro.id !== c?.id) throw new Error(`«${otro.termino}» ya está en el glosario.`);
      const areas = [...f.querySelectorAll("[name=areas]:checked")].map((x) => x.value);
      // Los relacionados nuevos se crean como conceptos por definir.
      const idsRel = relacionados.map((r) => (r.startsWith("nuevo:") ? guardarConcepto(d, { termino: r.slice(6), areas }).id : r));
      const guardado = guardarConcepto(d, { ...(c ? { id: c.id } : {}), termino, definicion: f.definicion.value.trim(), ejemplo: f.ejemplo.value.trim(), areas, fuentes, relacionados: idsRel, repasar: f.repasar.checked });
      if (datos.citaId && datos.recursoId) marcarCita(d, datos.recursoId, datos.citaId, "concepto");
      guardar(); pintar(); alGuardar?.(guardado);
      if (!c) toast(guardado.definicion ? "Concepto guardado: entra al repaso" : "Concepto guardado (falta la definición)");
    },
  });
}

function marcarCita(d, recursoId, citaId, destino) {
  const f = d.fichas.find((x) => x.id === recursoId);
  const cita = f?.citas.find((x) => x.id === citaId);
  if (cita) cita.destino = destino;
}

export const accionesGlosario = { "nuevo-concepto": () => editarConcepto(null, { datos: { areas: filtro.area ? [filtro.area] : [] } }) };

export function manejarClicGlosario(e) {
  const c = e.target.closest("[data-concepto]");
  if (c) { editarConcepto(c.dataset.concepto); return true; }
  return false;
}

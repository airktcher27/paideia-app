// Áreas: tarjetas con lo que tienes en cada una y la vista de un área.
import { estado, escapar, guardar, pintar, nuevoId, normalizar, duracion, sumarDias, hoyISO, COLORES } from "../nucleo.js";
import { areasOrdenadas, buscarArea, resumenRuta, minutosPorArea } from "../modelo.js";
import { abrirDialogo, confirmar, toast, barraProgreso, insigniaRuta } from "../ui.js";
import { filaRecurso } from "./recursos.js";

export function pintarAreas(raiz) {
  const d = estado.datos;
  const minutos = minutosPorArea(d, sumarDias(hoyISO(), -30));
  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Áreas</h1><p class="bajada">Lo que estás aprendiendo, por área.</p></div>
      <button type="button" class="boton" data-accion="nueva-area">+ Nueva área</button></div>
    <div class="rejilla">${areasOrdenadas(d).map((a) => {
      const rutas = d.rutas.filter((r) => r.areas.includes(a.id) && r.estado !== "archivada");
      const activas = rutas.filter((r) => r.estado === "activa").length;
      const recursos = d.recursos.filter((r) => r.areas.includes(a.id)).length;
      return `<a class="tarjeta tarjeta-clic mv-vivo tarjeta-area" href="#area/${a.id}" style="--color:${a.color};text-decoration:none">
        <div class="fila-siguiente"><span class="icono-area">${escapar(a.icono || "•")}</span><h2 style="flex:1">${escapar(a.nombre)}</h2></div>
        <div class="cifras"><span><b>${rutas.length}</b>rutas${activas ? ` · ${activas} activas` : ""}</span><span><b>${recursos}</b>recursos</span><span><b>${minutos.get(a.id) ? duracion(minutos.get(a.id)) : "—"}</b>últimos 30 días</span></div></a>`;
    }).join("")}</div>`;
}

export function pintarArea(raiz, id) {
  const d = estado.datos;
  const a = buscarArea(d, id);
  if (!a) { raiz.innerHTML = `<p class="vacio">No encuentro esa área.</p>`; return; }
  // Primero la serie propia del área (su área principal es la primera de la lista), en orden de parte;
  // debajo, las rutas de otras áreas que también la tocan (por ejemplo, CBS o Portugués 4 en Psicología).
  const orden = (x, y) => (x.serie || x.nombre).localeCompare(y.serie || y.nombre, "es") || (x.parte || 0) - (y.parte || 0) || x.nombre.localeCompare(y.nombre, "es");
  const todas = d.rutas.filter((r) => r.areas.includes(a.id));
  const propias = todas.filter((r) => r.areas[0] === a.id).sort(orden);
  const otras = todas.filter((r) => r.areas[0] !== a.id).sort(orden);
  const recursos = d.recursos.filter((r) => r.areas.includes(a.id));
  const rejilla = (lista) => `<div class="rejilla">${lista.map((r) => { const res = resumenRuta(d, r); return `<a class="tarjeta tarjeta-clic mv-vivo mv-vivo" href="#ruta/${r.id}" style="text-decoration:none">${insigniaRuta(r.estado)}
      <p class="nombre-ruta" style="margin:8px 0 0">${escapar(r.nombre)}</p>${barraProgreso(res.porcentaje)}<div class="meta"><span>${res.hechos}/${res.total} pasos</span></div></a>`; }).join("")}</div>`;
  raiz.innerHTML = `<a class="enlace volver" href="#areas">← Áreas</a>
    <div class="cabeza-vista"><div class="titulos"><h1><span style="color:${a.color}">${escapar(a.icono || "")}</span> ${escapar(a.nombre)}</h1></div>
      <button type="button" class="boton" data-accion="editar-area" data-area="${a.id}">Editar</button></div>
    <p class="subtitulo">Rutas</p>
    ${propias.length ? rejilla(propias) : `<p class="vacio">${otras.length ? "Esta área no tiene rutas propias todavía." : "Sin rutas en esta área todavía."}</p>`}
    ${otras.length ? `<p class="subtitulo">De otras áreas <span class="sutil">${otras.length}</span></p>${rejilla(otras)}` : ""}
    <p class="subtitulo">Recursos <span class="sutil">${recursos.length}</span></p>
    ${recursos.length ? `<div class="lista-recursos">${recursos.slice(0, 60).map((r) => filaRecurso(r)).join("")}</div>${recursos.length > 60 ? `<p class="ayuda">Mostrando 60 de ${recursos.length}. Usa Recursos para filtrar.</p>` : ""}` : `<p class="vacio">Sin recursos en esta área.</p>`}`;
}

export const accionesAreas = {
  "nueva-area": () => editarArea(null),
  "editar-area": (b) => editarArea(buscarArea(estado.datos, b.dataset.area)),
};

export function editarArea(a) {
  let color = a?.color || COLORES[estado.datos.areas.length % COLORES.length];
  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><h2>${a ? "Editar área" : "Nueva área"}</h2>
      <div class="fila-campos"><label class="campo"><span>Nombre</span><input type="text" name="nombre" value="${escapar(a?.nombre || "")}" required maxlength="40"></label>
      <label class="campo"><span>Ícono (un símbolo o letras cortas)</span><input type="text" name="icono" value="${escapar(a?.icono || "")}" maxlength="3"></label></div>
      <div class="campo"><span>Color</span><div class="colores">${COLORES.map((c) => `<button type="button" class="color-opcion" style="background:${c}" data-color="${c}" aria-pressed="${c === color}" aria-label="${c}"></button>`).join("")}</div></div></div>
      <div class="dialogo-pie">${a ? `<button class="boton izquierda peligro" value="ok" data-archivar>Ocultar área</button>` : ""}<button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alAbrir: (f) => {
      f.addEventListener("click", (e) => { const b = e.target.closest("[data-color]"); if (!b) return; color = b.dataset.color; f.querySelectorAll("[data-color]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); });
      f.nombre.focus();
    },
    alEnviar: async (f, boton) => {
      if (boton.hasAttribute("data-archivar")) {
        if (!(await confirmar(`¿Ocultar “${a.nombre}”? Sus rutas y recursos se quedan; solo deja de aparecer en la lista.`, { si: "Ocultar" }))) return false;
        a.archivada = true;
        guardar(); location.hash = "#areas"; pintar();
        return;
      }
      const nombre = f.nombre.value.trim();
      if (!nombre) throw new Error("Falta el nombre.");
      if (a) Object.assign(a, { nombre, icono: f.icono.value.trim() || nombre[0].toUpperCase(), color });
      else {
        const id = normalizar(nombre).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || nuevoId();
        if (estado.datos.areas.some((x) => x.id === id && !x.archivada)) throw new Error("Ya existe un área con ese nombre.");
        const previa = estado.datos.areas.find((x) => x.id === id);
        if (previa) Object.assign(previa, { archivada: false, nombre, color, icono: f.icono.value.trim() || nombre[0].toUpperCase() });
        else estado.datos.areas.push({ id, nombre, color, icono: f.icono.value.trim() || nombre[0].toUpperCase(), orden: estado.datos.areas.length + 1 });
        toast("Área creada");
      }
      guardar(); pintar();
    },
  });
}

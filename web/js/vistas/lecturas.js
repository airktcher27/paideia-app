// Archivos de lectura en el computador: elegir la carpeta, vincular cada archivo con su recurso y abrirlo.
// En la app nativa: escritorio (ruta escrita) y Android (carpeta elegida con el selector). La carpeta se guarda en cada equipo; los vínculos se sincronizan.
import { estado, escapar, guardar, pintar, preferencia, guardarPreferencia } from "../nucleo.js";
import { abrirDialogo, toast } from "../ui.js";
import { puedeAbrirArchivos, listarLecturas, abrirLectura, enAndroid, elegirCarpetaLecturas } from "../plataforma.js";
import { emparejar, vincular, partesDeArchivo, nfc, enEstructura } from "../archivos.js";

export const carpetaLecturas = () => preferencia("carpetaLecturas", "");
export const nombreCarpetaLecturas = () => preferencia("carpetaLecturasNombre", "") || carpetaLecturas();

// Botones «Abrir archivo» para un recurso (vacío si no hay archivos o no estamos en el escritorio).
export function botonesArchivo(r, { primario = true } = {}) {
  if (!r?.archivos?.length || !puedeAbrirArchivos()) return "";
  return r.archivos.map((rel, i) => {
    const nombre = rel.split("/").pop();
    const ext = (nombre.match(/\.([a-z0-9]+)$/i)?.[1] || "").toUpperCase();
    const etiqueta = r.archivos.length === 1 ? `Abrir ${ext || "archivo"}` : `Abrir: ${nombre.replace(/\.[a-z0-9]+$/i, "").split(" - ").pop().slice(0, 40)}`;
    return `<button type="button" class="boton chico${primario && i === 0 ? " primario" : ""}" data-abrir-archivo="${escapar(rel)}" title="${escapar(rel)}">${escapar(etiqueta)}</button>`;
  }).join("");
}

document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-abrir-archivo]");
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const raiz = carpetaLecturas();
  if (!raiz) { toast("Primero elige tu carpeta de lecturas en Ajustes."); return; }
  try { await abrirLectura(raiz, b.dataset.abrirArchivo); }
  catch (err) { toast(String(err?.message || err), { ms: 5000 }); }
}, true);

export function abrirDialogoLecturas() {
  if (!puedeAbrirArchivos()) { toast("Abrir archivos funciona en la app nativa (Windows, Linux y Android)."); return; }
  const d = estado.datos;
  let dudosos = null; let raiz = carpetaLecturas();
  const titulo = (r) => `${r.titulo}${r.autor ? ` — ${r.autor}` : ""}`;
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>Archivos de lectura</h2>
      ${enAndroid() ? `<p class="ayuda">Elige la carpeta donde están los archivos de Paideia en este celular (la misma <b>Paideia</b> que sincronizas con Syncthing, con sus subcarpetas Área/Parte N). Android te pedirá permiso una sola vez. Los vínculos llegan de tus otros equipos con la sincronización.</p>
      <div class="botones-fila"><button type="button" class="boton" data-elegir-carpeta>Elegir carpeta</button><span class="ayuda" data-carpeta-elegida>${escapar(preferencia("carpetaLecturasNombre", "") || (raiz ? "Carpeta elegida" : "Ninguna todavía"))}</span></div>`
      : `<p class="ayuda">Pega la ruta de la carpeta donde guardas los archivos de Paideia (por ejemplo <code>C:\\Users\\tu-usuario\\OneDrive\\Escritorio\\Lecturas\\Paideia</code>). Paideia vincula cada archivo con su recurso y desde la ruta, el paso o la ficha lo abres con tu lector de PDF. La carpeta se recuerda en este equipo; los vínculos llegan a tus otros equipos con la sincronización.</p>
      <label class="campo"><span>Carpeta</span><input name="carpeta" value="${escapar(raiz)}" placeholder="C:\\…\\Lecturas\\Paideia" required></label>`}
      <div data-resultado></div></div>
      <div class="dialogo-pie"><button type="button" class="boton fantasma" value="cancelar" onclick="this.closest('dialog').close()">Cerrar</button>
        <button type="submit" class="boton primario" value="ok" data-boton-lecturas>Buscar archivos</button></div>`,
    alAbrir: (form) => {
      form.addEventListener("click", (e) => {
        const q = e.target.closest("[data-desvincular]");
        if (!q) return;
        const r = d.recursos.find((x) => x.id === q.dataset.recurso);
        if (r) { r.archivos = (r.archivos || []).filter((a) => nfc(a) !== nfc(q.dataset.desvincular)); r.editado = Date.now(); guardar(); }
        q.closest("li").remove();
        toast("Vínculo quitado. Vuelve a buscar para elegirle otro recurso.");
      });
      form.querySelector("[data-elegir-carpeta]")?.addEventListener("click", async () => {
        try {
          const r = await elegirCarpetaLecturas();
          raiz = r.raiz; guardarPreferencia("carpetaLecturas", r.raiz); guardarPreferencia("carpetaLecturasNombre", r.nombre || "");
          form.querySelector("[data-carpeta-elegida]").textContent = r.nombre || "Carpeta elegida";
        } catch (err) { toast(String(err?.message || err)); }
      });
    },
    alEnviar: async (form) => {
      const caja = form.querySelector("[data-resultado]");
      const boton = form.querySelector("[data-boton-lecturas]");
      if (dudosos) {
        let n = 0;
        for (const sel of form.querySelectorAll("select[data-archivo]")) {
          const r = sel.value && d.recursos.find((x) => x.id === sel.value);
          if (r) { vincular(r, sel.dataset.archivo); n++; }
        }
        guardar(); pintar();
        toast(n ? `${n} archivos vinculados a mano.` : "Listo.");
        return true;
      }
      if (!enAndroid()) raiz = form.carpeta.value.trim().replace(/[\\/]+$/, "");
      if (!raiz) { caja.innerHTML = `<p class="error-form">Primero elige la carpeta.</p>`; return false; }
      let archivos;
      try { archivos = await listarLecturas(raiz); }
      catch (err) { caja.innerHTML = `<p class="error-form">${escapar(String(err?.message || err))}</p>`; return false; }
      if (!enAndroid()) guardarPreferencia("carpetaLecturas", raiz);
      archivos = archivos.map(nfc);
      for (const r of d.recursos) if (r.archivos?.length) { const u = [...new Set(r.archivos.map(nfc))]; if (u.length !== r.archivos.length || u.some((a, i) => a !== r.archivos[i])) r.archivos = u; }
      const res = emparejar(d, archivos);
      for (const x of res.nuevos) vincular(x.recurso, x.rel);
      guardar();
      const presentes = new Set(archivos);
      const perdidos = d.recursos.flatMap((r) => (r.archivos || []).filter((a) => !presentes.has(a)).map((a) => [a, r]));
      const fueraDeEstructura = archivos.length && !archivos.some(enEstructura);
      dudosos = res.dudosos;
      const vinculos = d.recursos.flatMap((r) => (r.archivos || []).filter((a) => presentes.has(a)).map((a) => [a, r])).sort((x, y) => x[0].localeCompare(y[0]));
      caja.innerHTML = `<div class="aviso" style="margin-top:12px"><b>${archivos.length} archivos</b> en la carpeta · <b>${vinculos.length}</b> vinculados (${res.nuevos.length} ahora)${dudosos.length ? ` · <b>${dudosos.length}</b> para elegir a mano` : ""}${res.esperan.length ? ` · ${res.esperan.length} son de partes que aún no agregas: se vinculan cuando las agregues y vuelvas a buscar aquí` : ""}.</div>
        ${fueraDeEstructura ? `<p class="error-form" style="margin-top:10px">Esta carpeta no tiene subcarpetas «Área/Parte N». ¿Es la carpeta <b>Paideia</b>? Si elegiste otra (por ejemplo Lecturas), elige la de Paideia.</p>` : ""}
        ${perdidos.length ? `<details open style="margin-top:10px"><summary class="enlace" style="cursor:pointer">${perdidos.length} vínculos apuntan a archivos que no están en esta carpeta</summary>
          <p class="ayuda" style="margin:6px 0">Pasa si moviste o renombraste un archivo, o si en otro equipo elegiste otra carpeta. Quita los que no reconozcas.</p>
          <ul class="ayuda" style="margin:0;padding-left:18px">${perdidos.map(([a, r]) => `<li>${escapar(a)} → <b>${escapar(r.titulo)}</b> <button type="button" class="enlace" data-desvincular="${escapar(a)}" data-recurso="${r.id}">quitar</button></li>`).join("")}</ul></details>` : ""}
        <details style="margin-top:10px"><summary class="enlace" style="cursor:pointer">Ver los ${vinculos.length} archivos vinculados y a qué recurso va cada uno</summary>
          <ul class="ayuda" style="margin:8px 0 0;padding-left:18px">${vinculos.map(([a, r]) => `<li>${escapar(a.split("/").pop())} → <b>${escapar(r.titulo)}</b> <button type="button" class="enlace" data-desvincular="${escapar(a)}" data-recurso="${r.id}">quitar</button></li>`).join("")}</ul></details>
        ${dudosos.length ? `<p class="ayuda" style="margin-top:12px">No supe con seguridad a qué recurso va cada uno de estos (suele pasar con traducciones). Elige el recurso o déjalo sin vincular:</p>
        <div class="lista-lecturas" style="display:grid;gap:10px;margin-top:8px">${dudosos.map((x) => {
          const a = partesDeArchivo(x.rel);
          const vistos = new Set(); const opciones = [...x.candidatos, ...x.cerca, ...d.recursos].filter((r) => !vistos.has(r.id) && vistos.add(r.id));
          return `<label class="campo"><span>${escapar(a.nombre)} <span class="ayuda">· ${escapar(a.carpeta || "carpeta principal")}</span></span>
            <select data-archivo="${escapar(x.rel)}"><option value="">— Sin vincular —</option>${opciones.slice(0, 400).map((r, i) => `<option value="${r.id}"${i === 0 && x.candidatos.length === 1 ? " selected" : ""}>${escapar(titulo(r).slice(0, 110))}</option>`).join("")}</select></label>`;
        }).join("")}</div>` : ""}`;
      boton.textContent = dudosos.length ? "Guardar" : "Listo";
      pintar();
      return false;
    },
  });
}

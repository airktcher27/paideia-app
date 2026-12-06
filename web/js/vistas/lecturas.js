// Archivos de lectura en el computador: elegir la carpeta, vincular cada archivo con su recurso y abrirlo.
// Solo en la app de escritorio (Windows y Linux). La carpeta se guarda en cada equipo; los vínculos se sincronizan.
import { estado, escapar, guardar, pintar, preferencia, guardarPreferencia } from "../nucleo.js";
import { abrirDialogo, toast } from "../ui.js";
import { puedeAbrirArchivos, listarLecturas, abrirLectura } from "../plataforma.js";
import { emparejar, vincular, partesDeArchivo } from "../archivos.js";

export const carpetaLecturas = () => preferencia("carpetaLecturas", "");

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
  if (!puedeAbrirArchivos()) { toast("Abrir archivos funciona en la app de escritorio (Windows y Linux)."); return; }
  const d = estado.datos;
  let dudosos = null; let raiz = carpetaLecturas();
  const titulo = (r) => `${r.titulo}${r.autor ? ` — ${r.autor}` : ""}`;
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>Archivos de lectura</h2>
      <p class="ayuda">Pega la ruta de la carpeta donde guardas los archivos de Paideia (por ejemplo <code>C:\\Users\\tu-usuario\\OneDrive\\Escritorio\\Lecturas\\Paideia</code>). Paideia vincula cada archivo con su recurso y desde la ruta, el paso o la ficha lo abres con tu lector de PDF. La carpeta se recuerda en este equipo; los vínculos llegan a tus otros equipos con la sincronización.</p>
      <label class="campo"><span>Carpeta</span><input name="carpeta" value="${escapar(raiz)}" placeholder="C:\\…\\Lecturas\\Paideia" required></label>
      <div data-resultado></div></div>
      <div class="dialogo-pie"><button type="button" class="boton fantasma" value="cancelar" onclick="this.closest('dialog').close()">Cerrar</button>
        <button type="submit" class="boton primario" value="ok" data-boton-lecturas>Buscar archivos</button></div>`,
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
      raiz = form.carpeta.value.trim().replace(/[\\/]+$/, "");
      let archivos;
      try { archivos = await listarLecturas(raiz); }
      catch (err) { caja.innerHTML = `<p class="error-form">${escapar(String(err?.message || err))}</p>`; return false; }
      guardarPreferencia("carpetaLecturas", raiz);
      const res = emparejar(d, archivos);
      for (const x of res.nuevos) vincular(x.recurso, x.rel);
      guardar();
      const presentes = new Set(archivos);
      const perdidos = d.recursos.flatMap((r) => (r.archivos || []).filter((a) => !presentes.has(a)));
      dudosos = res.dudosos;
      caja.innerHTML = `<div class="aviso" style="margin-top:12px"><b>${archivos.length} archivos</b> en la carpeta · <b>${res.nuevos.length}</b> vinculados ahora${dudosos.length ? ` · <b>${dudosos.length}</b> para elegir a mano` : ""}${res.esperan.length ? ` · ${res.esperan.length} son de partes que aún no agregas: se vinculan cuando las agregues y vuelvas a buscar aquí` : ""}${perdidos.length ? ` · ${perdidos.length} vínculos apuntan a archivos que ya no están (¿los moviste o renombraste?)` : ""}.</div>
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

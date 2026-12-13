// «Enviar a…» desde la ficha: la ficha como nota en Notas, y el recurso como referencia en Biblioteca (Referencias)
// y, si eliges un proyecto, también en Tesis. En la web escribe directo en esas apps (mismo sitio, sin claves nuevas).
// La app nativa vive aparte: abre Paideia web con el envío y ahí confirmas.
import { estado, escapar, toast, pintar } from "../nucleo.js";
import { abrirDialogo, confirmar } from "../ui.js";
import { buscarRecurso } from "../modelo.js";
import { enTauri, abrirEnlace } from "../plataforma.js";
import { fichaMarkdown } from "./ficha.js";
import { paqueteEnvio, codificarPaquete, decodificarPaquete, envioAReferencias, notaDeFicha, idNotaDeFicha, PAIDEIA_WEB } from "../conexiones.js";

const otras = () => import("../otras-apps.js"); // solo en la web: en la app nativa no se carga
const CUADERNO_FABRICA = [{ id: "aprendiendo", nombre: "Aprendiendo" }];

// Lo que ves en el diálogo: el recurso (de aquí o del paquete que mandó la app nativa) y la ficha en Markdown.
function datosEnvio(recursoId, paquete = null) {
  const local = buscarRecurso(estado.datos, recursoId);
  const recurso = local || paquete?.recurso || null;
  const md = paquete?.md || (local ? fichaMarkdown(estado.datos, recursoId) : "");
  return { recurso, md };
}

export async function abrirEnviar(recursoId, { paquete = null } = {}) {
  const { recurso, md } = datosEnvio(recursoId, paquete);
  if (!recurso) { toast("No encontré ese recurso en Paideia."); return; }
  if (enTauri()) { abrirEnviarNativa(recurso, md); return; }

  const O = await otras();
  const [eNotas, eBib, eTesis] = await Promise.all(["notas", "biblioteca", "tesis"].map((id) => O.estadoDe(id).catch(() => ({ existe: false }))));
  const cuadernos = eNotas.existe ? (await O.registrosDe("notas", { cols: ["cuadernos"] }).catch(() => [])) : [];
  const proyectos = eTesis.existe ? (await O.registrosDe("tesis", { cols: ["proyectos"], remoto: true }).catch(() => [])) : [];
  const lista = (cuadernos.length ? cuadernos : CUADERNO_FABRICA).slice().sort((a, b) => (a.padreId ? 1 : 0) - (b.padreId ? 1 : 0) || (a.orden ?? 0) - (b.orden ?? 0));
  const nombreDe = (c) => (c.padreId ? `${lista.find((x) => x.id === c.padreId)?.nombre || ""} › ${c.nombre}` : c.nombre);
  const sinApp = (nombre) => `<p class="ayuda">Abre ${nombre} una vez en este navegador para poder enviarle cosas desde aquí.</p>`;

  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><h2>Enviar a tus apps</h2><p class="ayuda" style="margin-top:0">${escapar(recurso.titulo || "")}</p>
      <p class="etiqueta">Notas</p>
      ${eNotas.existe ? `<p class="ayuda" style="margin-top:0">La ficha (resumen, ideas, preguntas, subrayados y conceptos) como una nota, con un enlace de vuelta a esta ficha.</p>
        <div class="fila-campos"><label class="campo"><span>Cuaderno</span><select name="cuaderno">${lista.map((c) => `<option value="${escapar(c.id)}" ${c.id === "aprendiendo" ? "selected" : ""}>${escapar(nombreDe(c))}</option>`).join("")}</select></label></div>
        <div class="botones-fila"><button type="button" class="boton chico primario" data-enviar-a="notas">Enviar a Notas</button></div>` : sinApp("Notas")}
      <p class="etiqueta" style="margin-top:16px">Referencias${eTesis.existe ? " y Tesis" : ""}</p>
      ${eBib.existe ? `<p class="ayuda" style="margin-top:0">El recurso como referencia APA 7 en Biblioteca. Si ya está (mismo DOI, ISBN o título y año), no se duplica ni se pisa lo que llenaste allá.</p>
        ${proyectos.length ? `<div class="fila-campos"><label class="campo"><span>Usar también en Tesis</span><select name="proyecto"><option value="">Solo en Referencias</option>${proyectos.map((p) => `<option value="${escapar(p.id)}">${escapar(p.titulo || "Proyecto sin título")}</option>`).join("")}</select></label></div>` : ""}
        <div class="botones-fila"><button type="button" class="boton chico" data-enviar-a="referencias">Enviar a Referencias</button></div>` : sinApp("Biblioteca")}
      <p class="error-form"></p></div>
      <div class="dialogo-pie"><button type="button" class="boton fantasma" onclick="this.closest('dialog').close()">Cerrar</button></div>`,
    alAbrir: (form) => {
      form.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-enviar-a]");
        if (!b || b.disabled) return;
        b.disabled = true;
        try {
          const listo = b.dataset.enviarA === "notas"
            ? await enviarANotas(O, recurso, md, form.cuaderno?.value || "aprendiendo")
            : await enviarAReferencias(O, recurso, proyectos.find((p) => p.id === form.proyecto?.value) || null);
          if (listo) b.closest("dialog").close();
        } catch (err) {
          form.querySelector(".error-form").textContent = err.code === "SIN_APP" ? err.message : `No pude enviarlo: ${err.message}`;
        } finally {
          b.disabled = false;
        }
      });
    },
  });
}

async function enviarANotas(O, recurso, md, cuadernoId) {
  const ya = (await O.registrosDe("notas", { cols: ["notas"], remoto: true })).find((n) => n.id === idNotaDeFicha(recurso.id));
  if (ya && !ya.papelera && !(await confirmar("Esta ficha ya está en Notas. ¿La reemplazo con la de hoy? Lo que le hayas cambiado allá se pierde.", { si: "Reemplazar" }))) return false;
  const nota = notaDeFicha({ recurso, md, cuadernoId, existente: ya || null, enlace: new URL("./", location.href).href });
  const r = await O.escribirEn("notas", [nota]);
  toast(r.subido ? "Ficha enviada a Notas" : `Ficha enviada a Notas; ${O.TEXTO_SUBIDA[r.motivo] || "se subirá después"}`, {
    accion: "Abrir", alAccion: () => window.open(O.urlApp("notas", `#nota=${encodeURIComponent(nota.id)}`), "_blank", "noopener"), ms: 6000,
  });
  return true;
}

async function enviarAReferencias(O, recurso, proyecto) {
  const regs = await O.registrosDe("biblioteca", { cols: ["referencias", "colecciones"], remoto: true });
  const refs = regs.filter((x) => x.col === "referencias");
  const colecciones = regs.filter((x) => x.col === "colecciones");
  const { registros, ref, nueva } = envioAReferencias(recurso, refs, { proyecto, colecciones, id: crypto.randomUUID() });
  const r = await O.escribirEn("biblioteca", registros);
  const donde = proyecto ? `Referencias y en «${proyecto.titulo}»` : "Referencias";
  const que = nueva ? `Agregada a ${donde} como @${ref.clave}` : `Ya estaba en Referencias (@${ref.clave})${proyecto ? `; ahora también en «${proyecto.titulo}»` : ""}`;
  toast(r.subido ? que : `${que}; ${O.TEXTO_SUBIDA[r.motivo] || "se subirá después"}`, {
    accion: "Abrir", alAccion: () => window.open(O.urlApp("biblioteca", "#referencias"), "_blank", "noopener"), ms: 6000,
  });
  return true;
}

// ---------- app nativa ----------
// El paquete viaja en la dirección; si la ficha es muy larga, va solo el recurso y Paideia web usa su propia copia de la ficha.
const LARGO_MAXIMO = 12000;

function abrirEnviarNativa(recurso, md) {
  abrirDialogo({
    html: `<div class="dialogo-cuerpo"><h2>Enviar a tus apps</h2><p class="ayuda" style="margin-top:0">${escapar(recurso.titulo || "")}</p>
      <p>Notas, Biblioteca y Tesis viven en la web. Paideia abre su versión web en el navegador con este envío, y ahí eliges el cuaderno o el proyecto y confirmas.</p>
      <div class="botones-fila"><button type="button" class="boton chico primario" data-nativa-a="notas">Enviar a Notas</button><button type="button" class="boton chico" data-nativa-a="referencias">Enviar a Referencias o Tesis</button></div></div>
      <div class="dialogo-pie"><button type="button" class="boton fantasma" onclick="this.closest('dialog').close()">Cerrar</button></div>`,
    alAbrir: (form) => {
      form.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-nativa-a]");
        if (!b) return;
        const destino = b.dataset.nativaA;
        let codigo = await codificarPaquete(paqueteEnvio({ destino, recurso, md: destino === "notas" ? md : "" }));
        if (codigo.length > LARGO_MAXIMO) codigo = await codificarPaquete(paqueteEnvio({ destino, recurso }));
        abrirEnlace(`${PAIDEIA_WEB}#enviar=${codigo}`);
        b.closest("dialog").close();
        toast("Abriendo Paideia web para terminar el envío");
      });
    },
  });
}

// En Paideia web: llega #enviar=<paquete> desde la app nativa. Se abre el diálogo y nada se escribe sin que confirmes.
export async function revisarEnvioEntrante() {
  if (enTauri() || !location.hash.startsWith("#enviar=")) return false;
  const codigo = location.hash.slice("#enviar=".length);
  let paquete;
  try { paquete = await decodificarPaquete(codigo); } catch { toast("El envío de la app no se pudo leer."); history.replaceState(null, "", location.pathname + "#hoy"); pintar(); return true; }
  const local = buscarRecurso(estado.datos, paquete.recurso.id);
  history.replaceState(null, "", location.pathname + (local ? `#ficha/${encodeURIComponent(local.id)}` : "#hoy"));
  pintar();
  if (paquete.destino === "notas" && !paquete.md && !local) {
    toast("Esa ficha todavía no llega a Paideia web. Conecta Paideia web a tus datos o espera a que se sincronice, y vuelve a enviarla.", { ms: 7000 });
    return true;
  }
  abrirEnviar(paquete.recurso.id, { paquete });
  return true;
}

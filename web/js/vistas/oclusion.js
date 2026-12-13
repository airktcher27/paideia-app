// 0.9 · Tarjetas de imagen con zonas para tapar (oclusión): láminas de anatomía, mapas, diagramas, obras de arte.
// Se sube una imagen, se dibujan rectángulos encima arrastrando, y cada zona se pregunta tapada.
import { estado, escapar, guardar, pintar, nuevoId } from "../nucleo.js";
import { abrirDialogo, toast, confirmar, opcionesAreas } from "../ui.js";
import { buscarTarjeta, nuevaTarjeta, maestraOclusion, grupoOclusion, sincronizarOclusion } from "../estudio.js";

const pct = (v) => `${(v * 100).toFixed(2)}%`;
const caja = (z) => `left:${pct(z.x)};top:${pct(z.y)};width:${pct(z.w)};height:${pct(z.h)}`;

// En el repaso: la imagen con las zonas preguntadas tapadas (o descubiertas al mostrar la respuesta).
export function oclusionHTML(x, mostrando) {
  const o = x.oclusion;
  if (!o || !x.imagen) return "";
  const preguntadas = new Set(o.preguntadas);
  const zonas = o.zonas.map((z, i) => {
    if (!preguntadas.has(z.id)) return o.todas ? "" : `<div class="zona-oclusion otra" style="${caja(z)}" aria-hidden="true"></div>`;
    return mostrando
      ? `<div class="zona-oclusion descubierta" style="${caja(z)}"><span>${escapar(z.etiqueta || String(i + 1))}</span></div>`
      : `<div class="zona-oclusion tapada" style="${caja(z)}" aria-label="Zona tapada"><span>?</span></div>`;
  }).join("");
  return `<div class="oclusion"><img src="${escapar(x.imagen)}" alt="Imagen de la tarjeta">${zonas}</div>`;
}

// ---------- editor ----------
export function editarOclusion(id, { segundo = false, alGuardar, datos = {} } = {}) {
  const d = estado.datos;
  const t0 = id ? buscarTarjeta(d, id) : null;
  const m = t0 ? maestraOclusion(d, t0) : null;
  if (t0 && !m) { toast("La imagen de esta tarjeta ya no existe."); return; }
  const v = m || { frente: "", extra: "", areas: [], zonas: [], imagen: "", ...datos };
  let zonas = (v.zonas || []).map((z) => ({ ...z }));
  let imagen = v.imagen || "";
  let elegida = null;
  const porZonaAntes = m ? !!m.zona : true;

  abrirDialogo({
    segundo, ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>${m ? "Editar imagen con zonas" : "Imagen con zonas para tapar"}</h2>
      <div class="botones-fila"><label class="boton chico">🖼 ${imagen ? "Cambiar imagen" : "Subir imagen"}<input type="file" accept="image/*" hidden name="archivo"></label>
        <button type="button" class="boton chico fantasma" data-borrar-zona disabled>Quitar zona elegida</button></div>
      <p class="ayuda">Arrastra sobre la imagen para tapar una parte. Toca una zona para escribir qué es (es la respuesta).</p>
      <div class="oclusion editor" data-lienzo>${imagen ? `<img src="${escapar(imagen)}" alt="" draggable="false">` : `<p class="vacio">Sube una imagen para empezar.</p>`}</div>
      <label class="campo" data-campo-etiqueta hidden><span>Respuesta de la zona elegida</span><input type="text" name="etiqueta" autocomplete="off" placeholder="por ejemplo: hipocampo"></label>
      <label class="campo"><span>Pregunta (opcional)</span><input type="text" name="frente" value="${escapar(v.frente || "")}" placeholder="¿Qué estructura es?"></label>
      <label class="campo"><span>Detalle (opcional)</span><input type="text" name="extra" value="${escapar(v.extra || "")}"></label>
      <label class="casilla"><input type="checkbox" name="porZona" ${porZonaAntes ? "checked" : ""}> Preguntar cada zona por separado (si no, se tapan todas y se responden juntas)</label>
      <div class="campo"><span>Áreas</span><div class="casillas">${opcionesAreas(v.areas || [])}</div></div>
      <p class="error-form"></p></div>
      <div class="dialogo-pie">${m ? `<button type="button" class="boton peligro izquierda" data-borrar>Borrar</button>` : ""}
        <button class="boton" value="no">Cancelar</button><button class="boton primario" value="ok">Guardar</button></div>`,
    alAbrir: (f, dlg) => {
      const lienzo = f.querySelector("[data-lienzo]");
      const campoEtiqueta = f.querySelector("[data-campo-etiqueta]");
      const pintarZonas = () => {
        lienzo.querySelectorAll(".zona-oclusion").forEach((z) => z.remove());
        zonas.forEach((z, i) => lienzo.insertAdjacentHTML("beforeend",
          `<div class="zona-oclusion ${z.id === elegida ? "elegida" : "tapada"}" data-zona="${z.id}" style="${caja(z)}"><span>${escapar(z.etiqueta || String(i + 1))}</span></div>`));
        f.querySelector("[data-borrar-zona]").disabled = !elegida;
        campoEtiqueta.hidden = !elegida;
        if (elegida) f.etiqueta.value = zonas.find((z) => z.id === elegida)?.etiqueta || "";
      };
      pintarZonas();
      f.etiqueta.addEventListener("input", () => { const z = zonas.find((x) => x.id === elegida); if (z) { z.etiqueta = f.etiqueta.value; lienzo.querySelector(`[data-zona="${z.id}"] span`).textContent = z.etiqueta || "?"; } });
      f.querySelector("[data-borrar-zona]").addEventListener("click", () => { zonas = zonas.filter((z) => z.id !== elegida); elegida = null; pintarZonas(); });
      f.archivo.addEventListener("change", async () => {
        const a = f.archivo.files[0];
        if (!a) return;
        try {
          const { imagenComoDatos } = await import("./repaso.js");
          imagen = await imagenComoDatos(a, 1200);
          lienzo.innerHTML = `<img src="${imagen}" alt="" draggable="false">`;
          pintarZonas();
        } catch (err) { toast(err.message); }
      });

      // Dibujar: arrastrar crea un rectángulo; un toque sobre una zona la elige.
      let inicio = null, nueva = null;
      const punto = (e) => {
        const r = lienzo.querySelector("img")?.getBoundingClientRect();
        if (!r) return null;
        return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
      };
      lienzo.addEventListener("pointerdown", (e) => {
        const z = e.target.closest("[data-zona]");
        if (z) { elegida = z.dataset.zona; pintarZonas(); f.etiqueta.focus(); return; }
        const p = punto(e);
        if (!p) return;
        e.preventDefault();
        lienzo.setPointerCapture(e.pointerId);
        inicio = p;
        nueva = document.createElement("div");
        nueva.className = "zona-oclusion elegida";
        lienzo.append(nueva);
      });
      lienzo.addEventListener("pointermove", (e) => {
        if (!inicio) return;
        const p = punto(e);
        const z = { x: Math.min(inicio.x, p.x), y: Math.min(inicio.y, p.y), w: Math.abs(p.x - inicio.x), h: Math.abs(p.y - inicio.y) };
        nueva.setAttribute("style", caja(z));
        nueva._z = z;
      });
      const soltar = () => {
        if (!inicio) return;
        const z = nueva?._z;
        nueva?.remove();
        inicio = null; nueva = null;
        if (!z || z.w < 0.015 || z.h < 0.015) return; // un toque, no un rectángulo
        const zona = { id: nuevoId(), ...Object.fromEntries(Object.entries(z).map(([k, v]) => [k, Math.round(v * 10000) / 10000])), etiqueta: "" };
        zonas.push(zona);
        elegida = zona.id;
        pintarZonas();
        f.etiqueta.focus();
      };
      lienzo.addEventListener("pointerup", soltar);
      lienzo.addEventListener("pointercancel", soltar);

      f.querySelector("[data-borrar]")?.addEventListener("click", async () => {
        const grupo = grupoOclusion(d, m);
        if (!(await confirmar(`¿Borrar esta imagen y sus ${grupo.length} ${grupo.length === 1 ? "tarjeta" : "tarjetas"} con su historial?`, { si: "Borrar", peligro: true }))) return;
        const ids = new Set(grupo.map((x) => x.id));
        d.tarjetas = d.tarjetas.filter((x) => !ids.has(x.id));
        guardar(); dlg.close(); pintar(); alGuardar?.();
      });
    },
    alEnviar: (f) => {
      if (!imagen) throw new Error("Sube una imagen.");
      if (!zonas.length) throw new Error("Tapa al menos una zona arrastrando sobre la imagen.");
      const cambios = {
        tipo: "oclusion", imagen, zonas, frente: f.frente.value.trim(), extra: f.extra.value.trim(), reverso: "",
        areas: [...f.querySelectorAll("[name=areas]:checked")].map((x) => x.value),
      };
      const maestra = m ? Object.assign(m, cambios) : nuevaTarjeta(d, { ...datos, ...cambios, zona: "" });
      const r = sincronizarOclusion(d, maestra, { porZona: f.porZona.checked });
      guardar(); pintar(); alGuardar?.();
      const n = grupoOclusion(d, maestra).length;
      toast(m ? `Guardada${r.nuevas ? ` · ${r.nuevas} ${r.nuevas === 1 ? "zona nueva" : "zonas nuevas"} al repaso` : ""}` : `${n} ${n === 1 ? "tarjeta creada" : "tarjetas creadas"}: salen en el repaso`);
    },
  });
}

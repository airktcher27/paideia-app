// Mapa de conceptos (#mapa): el glosario como grafo, por área, con sus relaciones y de qué recursos salen.
// Se arrastra para moverlo, la rueda o los botones acercan, y al tocar un concepto se ven su definición y sus vecinos.
import { estado, escapar, normalizar, preferencia, guardarPreferencia, pintar } from "../nucleo.js";
import { grafoConceptos, disponer } from "../mapa.js";
import { buscarConcepto } from "../estudio.js";
import { editarConcepto } from "./glosario.js";

const filtro = { area: "", recursos: false, ...preferencia("filtro-mapa", {}) };
let elegido = null;

export function pintarMapa(raiz) {
  const d = estado.datos;
  const areasUsadas = d.areas.filter((a) => !a.archivada && d.conceptos.some((c) => (c.areas || []).includes(a.id)));
  if (filtro.area && !areasUsadas.some((a) => a.id === filtro.area)) filtro.area = "";
  const grafo = grafoConceptos(d, filtro);
  const ancho = 1200;
  const { nodos, aristas, franja, alto } = disponer(grafo, { ancho, alto: 800 });
  const porId = new Map(nodos.map((n) => [n.id, n]));
  const relaciones = aristas.filter((e) => e.tipo === "relacion").length;
  const cruzan = aristas.filter((e) => e.cruza).length;
  if (elegido && !porId.has(elegido)) elegido = null;

  const radio = (n) => (n.tipo === "recurso" ? 7 : 6 + Math.min(10, n.grado * 1.6));
  const etiqueta = (t) => (t.length > 34 ? `${t.slice(0, 32)}…` : t);

  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Mapa de conceptos</h1>
      <p class="bajada">${d.conceptos.length ? `${nodos.filter((n) => n.tipo === "concepto").length} conceptos · ${relaciones} ${relaciones === 1 ? "relación" : "relaciones"}${cruzan ? ` · ${cruzan} entre áreas` : ""}` : "Cuando tengas conceptos en el glosario, aquí ves cómo se conectan."}</p></div>
      <div class="botones-fila"><a class="boton fantasma" href="#glosario">Glosario</a></div></div>
    ${d.conceptos.length ? `<div class="filtros"><input type="search" class="selector" id="buscar-mapa" placeholder="Buscar un concepto" style="flex:1;min-width:160px">
      <div class="chips" style="margin:0"><button type="button" class="chip" data-area-mapa="" aria-pressed="${!filtro.area}">Todas</button>${areasUsadas.map((a) => `<button type="button" class="chip" data-area-mapa="${a.id}" aria-pressed="${filtro.area === a.id}"><span class="punto-area" style="--color:${a.color}"></span> ${escapar(a.nombre)}</button>`).join("")}</div>
      <label class="casilla" style="margin:0"><input type="checkbox" id="mapa-recursos" ${filtro.recursos ? "checked" : ""}> Mostrar los recursos</label></div>
    <div class="mapa-conceptos tarjeta">
      <div class="mapa-controles"><button type="button" class="boton chico" data-zoom="1.25" aria-label="Acercar">+</button><button type="button" class="boton chico" data-zoom="0.8" aria-label="Alejar">−</button><button type="button" class="boton chico" data-zoom="0" aria-label="Ver todo">⤢</button></div>
      <svg viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="Mapa de conceptos">
        ${franja ? `<text x="20" y="${alto - franja + 4}" class="mapa-nota">Sin relaciones todavía</text>` : ""}
        <g class="aristas">${aristas.map((e) => { const a = porId.get(e.a), b = porId.get(e.b); return `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" class="arista ${e.tipo}${e.cruza ? " cruza" : ""}" data-a="${escapar(e.a)}" data-b="${escapar(e.b)}"/>`; }).join("")}</g>
        <g class="nodos">${nodos.map((n) => `<g class="nodo ${n.tipo}${n.definido ? "" : " sin-definir"}" data-nodo="${escapar(n.id)}" transform="translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})" tabindex="0">
          ${n.tipo === "recurso" ? `<rect x="-7" y="-7" width="14" height="14" rx="3" style="fill:${n.color}"/>` : `<circle r="${radio(n).toFixed(1)}" style="fill:${n.color}"/>`}
          <text y="${(radio(n) + 14).toFixed(1)}" text-anchor="middle">${escapar(etiqueta(n.texto))}</text><title>${escapar(n.texto)}</title></g>`).join("")}</g>
      </svg>
      <p class="ayuda mapa-leyenda">Línea llena: relación que marcaste en el glosario${cruzan ? " (más gruesa si une dos áreas)" : ""}. Punteada: ${filtro.recursos ? "el recurso de donde sale el concepto" : "salen del mismo recurso"}. Círculo hueco: concepto por definir.</p>
    </div>
    <div id="detalle-mapa"></div>` : `<div class="tarjeta"><p class="vacio" style="padding:0">Los conceptos llegan al glosario desde los pasos de repaso, tus subrayados amarillos o el botón + Concepto. Al relacionarlos entre sí (en cada concepto, «Relacionados»), el mapa los une.</p></div>`}`;

  if (!d.conceptos.length) return;
  const svg = raiz.querySelector("svg");
  const vista = { x: 0, y: 0, w: ancho, h: alto };
  const aplicar = () => svg.setAttribute("viewBox", `${vista.x} ${vista.y} ${vista.w} ${vista.h}`);
  const zoom = (f, cx = vista.x + vista.w / 2, cy = vista.y + vista.h / 2) => {
    const w = Math.min(ancho * 2, Math.max(150, vista.w / f)); const h = w * (alto / ancho);
    vista.x = cx - (cx - vista.x) * (w / vista.w); vista.y = cy - (cy - vista.y) * (h / vista.h); vista.w = w; vista.h = h; aplicar();
  };
  const punto = (e) => { const r = svg.getBoundingClientRect(); return [vista.x + ((e.clientX - r.left) / r.width) * vista.w, vista.y + ((e.clientY - r.top) / r.height) * vista.h]; };
  raiz.querySelectorAll("[data-zoom]").forEach((b) => b.addEventListener("click", () => { const f = Number(b.dataset.zoom); if (f) zoom(f); else { Object.assign(vista, { x: 0, y: 0, w: ancho, h: alto }); aplicar(); } }));
  svg.addEventListener("wheel", (e) => { e.preventDefault(); const [cx, cy] = punto(e); zoom(e.deltaY < 0 ? 1.15 : 0.87, cx, cy); }, { passive: false });
  // Arrastrar para mover (con un dedo o el ratón); con dos dedos, acercar.
  const punteros = new Map(); let arrastre = null; let pellizco = null; let movido = false;
  svg.addEventListener("pointerdown", (e) => { punteros.set(e.pointerId, e); movido = false; if (punteros.size === 1) arrastre = { x: e.clientX, y: e.clientY, vx: vista.x, vy: vista.y }; else if (punteros.size === 2) { const [p, q] = [...punteros.values()]; pellizco = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY); arrastre = null; } });
  svg.addEventListener("pointermove", (e) => {
    if (!punteros.has(e.pointerId)) return;
    punteros.set(e.pointerId, e);
    if (punteros.size === 2 && pellizco) { const [p, q] = [...punteros.values()]; const dist = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY); zoom(dist / pellizco); pellizco = dist; movido = true; return; }
    if (!arrastre) return;
    const r = svg.getBoundingClientRect();
    const dx = e.clientX - arrastre.x, dy = e.clientY - arrastre.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) { movido = true; svg.setPointerCapture?.(e.pointerId); }
    vista.x = arrastre.vx - (dx / r.width) * vista.w; vista.y = arrastre.vy - (dy / r.height) * vista.h; aplicar();
  });
  const soltar = (e) => { punteros.delete(e.pointerId); if (punteros.size < 2) pellizco = null; if (!punteros.size) arrastre = null; };
  svg.addEventListener("pointerup", soltar); svg.addEventListener("pointercancel", soltar);

  const resaltar = (id) => {
    const vecinos = new Set(id ? [id] : []);
    if (id) for (const e of aristas) { if (e.a === id) vecinos.add(e.b); if (e.b === id) vecinos.add(e.a); }
    svg.classList.toggle("con-foco", !!id);
    svg.querySelectorAll("[data-nodo]").forEach((g) => g.classList.toggle("foco", vecinos.has(g.dataset.nodo)));
    svg.querySelectorAll("line").forEach((l) => l.classList.toggle("foco", !!id && (l.dataset.a === id || l.dataset.b === id)));
  };
  const detalle = raiz.querySelector("#detalle-mapa");
  const mostrar = (id) => {
    elegido = id; resaltar(id);
    const n = id && porId.get(id);
    if (!n) { detalle.innerHTML = ""; return; }
    if (n.tipo === "recurso") {
      const conceptos = aristas.filter((e) => e.a === id || e.b === id).map((e) => porId.get(e.a === id ? e.b : e.a)).filter(Boolean);
      detalle.innerHTML = `<div class="tarjeta"><p class="etiqueta">Recurso</p><h3 style="margin:2px 0 8px">${escapar(n.texto)}</h3><p class="ayuda">De aquí salen: ${conceptos.map((x) => escapar(x.texto)).join(", ")}.</p>
        <div class="botones-fila"><a class="boton" href="#ficha/${escapar(n.recursoId)}">Abrir la ficha</a></div></div>`;
      return;
    }
    const c = buscarConcepto(d, id);
    const vecinos = aristas.filter((e) => e.a === id || e.b === id).map((e) => ({ n: porId.get(e.a === id ? e.b : e.a), e })).filter((x) => x.n);
    detalle.innerHTML = `<div class="tarjeta"><p class="etiqueta">Concepto</p><h3 style="margin:2px 0 8px">${escapar(c.termino)}</h3>
      ${c.definicion?.trim() ? `<p>${escapar(c.definicion)}</p>` : `<p class="ayuda">Todavía sin definir.</p>`}
      ${vecinos.length ? `<div class="chips" style="margin:8px 0 0">${vecinos.map((x) => `<button type="button" class="chip" data-ir-nodo="${escapar(x.n.id)}">${x.e.tipo === "relacion" ? "" : "· "}${escapar(etiqueta(x.n.texto))}</button>`).join("")}</div>` : ""}
      <div class="botones-fila" style="margin-top:10px"><button type="button" class="boton" data-editar-concepto="${escapar(c.id)}">Editar y relacionar</button></div></div>`;
  };
  svg.addEventListener("click", (e) => { if (movido) return; const g = e.target.closest("[data-nodo]"); mostrar(g ? (g.dataset.nodo === elegido ? null : g.dataset.nodo) : null); });
  svg.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.dataset?.nodo) mostrar(e.target.dataset.nodo); });
  detalle.addEventListener("click", (e) => {
    const ir = e.target.closest("[data-ir-nodo]");
    if (ir) { mostrar(ir.dataset.irNodo); return; }
    const ed = e.target.closest("[data-editar-concepto]");
    if (ed) editarConcepto(ed.dataset.editarConcepto, { alGuardar: () => pintar() });
  });
  raiz.querySelectorAll("[data-area-mapa]").forEach((b) => b.addEventListener("click", () => { filtro.area = b.dataset.areaMapa; guardarPreferencia("filtro-mapa", filtro); pintar(); }));
  raiz.querySelector("#mapa-recursos").addEventListener("change", (e) => { filtro.recursos = e.target.checked; guardarPreferencia("filtro-mapa", filtro); pintar(); });
  raiz.querySelector("#buscar-mapa").addEventListener("input", (e) => {
    const q = normalizar(e.target.value);
    if (!q) { mostrar(null); return; }
    const n = nodos.find((x) => normalizar(x.texto).startsWith(q)) || nodos.find((x) => normalizar(x.texto).includes(q));
    if (n) { mostrar(n.id); const w = Math.min(vista.w, 500); const h = w * (alto / ancho); Object.assign(vista, { x: n.x - w / 2, y: n.y - h / 2, w, h }); aplicar(); }
  });
  if (elegido) mostrar(elegido);
}

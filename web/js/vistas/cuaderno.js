// Cuaderno de Python de un paso (#cuaderno/<pasoId>) o libre (#cuaderno). Corre con Pyodide en el dispositivo.
// Se guarda el código (sincronizado con el avance del paso); la salida no se guarda: se vuelve a ejecutar.
import { estado, escapar, guardar, preferencia, guardarPreferencia } from "../nucleo.js";
import { buscarPaso } from "../modelo.js";
import { cargarPython, ejecutar, reiniciar, estadoPython, leerCuaderno, escribirCuaderno } from "../python.js";
import { toast, confirmar } from "../ui.js";

let abierto = null;         // { clave, pasoId, celdas, plantilla }
const salidas = new Map();  // clave → Map(índice → { n, salida })
const contadores = new Map();
let corriendo = false;

const K_LIBRE = "cuaderno-libre";
const INICIAL_LIBRE = [
  { tipo: "texto", fuente: "# Cuaderno libre\nPython en tu dispositivo: numpy, pandas, matplotlib y scipy se cargan solos al importarlos.\nShift + Enter ejecuta la celda." },
  { tipo: "codigo", fuente: "import numpy as np\nimport matplotlib.pyplot as plt\n\nx = np.linspace(0, 10, 200)\nplt.plot(x, np.sin(x))\nplt.show()" },
];

async function plantilla(nombre) {
  const r = await fetch(`cuadernos/${encodeURIComponent(nombre)}.py`);
  if (!r.ok) throw new Error("sin plantilla");
  return leerCuaderno(await r.text());
}

function celdasIniciales(paso) {
  return [
    { tipo: "texto", fuente: `# ${paso.titulo}${paso.nota ? `\n${paso.nota}` : ""}` },
    { tipo: "codigo", fuente: "import numpy as np\nimport matplotlib.pyplot as plt\n" },
  ];
}

export function pintarCuaderno(raiz, pasoId) {
  const d = estado.datos;
  const x = pasoId ? buscarPaso(d, pasoId) : null;
  if (pasoId && !x) { raiz.innerHTML = `<p class="vacio">Ese paso ya no existe.</p>`; return; }
  const clave = pasoId || "libre";
  if (abierto?.clave !== clave) {
    const guardadas = pasoId ? d.progreso[pasoId]?.cuaderno : preferencia(K_LIBRE, null);
    abierto = { clave, pasoId, celdas: guardadas?.length ? structuredClone(guardadas) : null, plantilla: x?.paso.cuaderno || "" };
    if (!abierto.celdas) {
      if (abierto.plantilla) {
        raiz.innerHTML = `<p class="vacio">Abriendo el cuaderno…</p>`;
        const yo = abierto;
        plantilla(abierto.plantilla)
          .then((c) => { yo.celdas = c; })
          .catch(() => { yo.celdas = celdasIniciales(x.paso); })
          .finally(() => { if (abierto === yo && location.hash === (pasoId ? `#cuaderno/${pasoId}` : "#cuaderno")) pintarCuaderno(raiz, pasoId); });
        return;
      }
      abierto.celdas = pasoId ? celdasIniciales(x.paso) : structuredClone(INICIAL_LIBRE);
    }
  }
  if (!salidas.has(clave)) salidas.set(clave, new Map());
  const misSalidas = salidas.get(clave);
  const { celdas } = abierto;

  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos">
      <p class="etiqueta">${x ? `<a href="#ruta/${x.ruta.id}">${escapar(x.ruta.nombre)}</a> · ${escapar(x.modulo.nombre)}` : "Cuaderno libre"}</p>
      <h1>${escapar(x ? x.paso.titulo : "Python")}</h1>
      <p class="bajada" id="estado-python">${textoEstado()}</p></div>
      <div class="botones-fila"><button type="button" class="boton primario" id="correr-todo">▶ Ejecutar todo</button>
        ${x ? `<button type="button" class="boton" data-paso="${x.paso.id}">Volver al paso</button>` : ""}</div></div>
    <div class="cuaderno">${celdas.map((c, i) => celdaHTML(c, i, misSalidas.get(i))).join("")}</div>
    <div class="botones-fila pie-cuaderno"><button type="button" class="boton chico" data-nueva="codigo">+ Código</button><button type="button" class="boton chico" data-nueva="texto">+ Texto</button>
      <span class="espaciador"></span>
      <button type="button" class="boton chico fantasma" id="reiniciar-python" title="Borra las variables (no el código)">Reiniciar Python</button>
      <button type="button" class="boton chico fantasma" id="descargar-py">Descargar .py</button>
      ${abierto.plantilla ? `<button type="button" class="boton chico fantasma" id="restaurar-cuaderno">Volver al original</button>` : ""}</div>
    <p class="ayuda">Shift + Enter ejecuta una celda. El archivo .py se abre tal cual en VS Code, Spyder o Jupyter (con Jupytext). Para leer datos de internet: <code>from pyodide.http import open_url</code> y <code>pd.read_csv(open_url(url))</code>.</p>`;

  raiz.querySelectorAll("textarea.codigo").forEach(ajustarAltura);
  raiz.querySelector("#correr-todo").addEventListener("click", () => correrTodo(raiz));
  raiz.querySelector("#reiniciar-python").addEventListener("click", () => { reiniciar(clave); misSalidas.clear(); contadores.delete(clave); pintarCuaderno(raiz, pasoId); toast("Python reiniciado"); });
  raiz.querySelector("#descargar-py").addEventListener("click", () => descargarPy(x));
  raiz.querySelector("#restaurar-cuaderno")?.addEventListener("click", async () => {
    if (!(await confirmar("¿Volver al cuaderno original? Se pierden tus cambios.", { si: "Volver al original", peligro: true }))) return;
    try { abierto.celdas = await plantilla(abierto.plantilla); } catch { toast("No pude abrir el original."); return; }
    misSalidas.clear(); guardarCeldas(true); pintarCuaderno(raiz, pasoId);
  });
  raiz.querySelectorAll("[data-nueva]").forEach((b) => b.addEventListener("click", () => {
    celdas.push({ tipo: b.dataset.nueva, fuente: "" });
    guardarCeldas(true);
    pintarCuaderno(raiz, pasoId);
    if (b.dataset.nueva === "codigo") raiz.querySelector(`textarea[data-celda="${celdas.length - 1}"]`)?.focus();
    else editarTexto(raiz, celdas.length - 1);
  }));
  raiz.querySelector(".cuaderno").addEventListener("click", (e) => {
    const c = e.target.closest("[data-correr]");
    if (c) { correr(raiz, Number(c.dataset.correr)); return; }
    const q = e.target.closest("[data-quitar]");
    if (q) { quitar(raiz, Number(q.dataset.quitar)); return; }
    const m = e.target.closest("[data-mover]");
    if (m) { mover(raiz, Number(m.dataset.i), Number(m.dataset.mover)); return; }
    const t = e.target.closest("[data-editar-texto]");
    if (t && !e.target.closest("a")) editarTexto(raiz, Number(t.dataset.editarTexto));
  });
  raiz.querySelectorAll("textarea.codigo").forEach((ta) => {
    ta.addEventListener("input", () => { celdas[Number(ta.dataset.celda)].fuente = ta.value; ajustarAltura(ta); guardarCeldas(); });
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); correr(raiz, Number(ta.dataset.celda), true); return; }
      if (e.key === "Tab" && !e.shiftKey) {
        e.preventDefault();
        const { selectionStart: a, selectionEnd: b } = ta;
        ta.setRangeText("    ", a, b, "end");
        ta.dispatchEvent(new Event("input"));
      }
    });
  });
}

function textoEstado() {
  return {
    "sin-cargar": "Python corre en tu dispositivo. La primera vez que ejecutes se descarga (unos 10 MB) y queda guardado.",
    cargando: "Cargando Python… (la primera vez puede tardar medio minuto)",
    listo: "Python listo · numpy, pandas, matplotlib y scipy se cargan al importarlos",
    error: "No se pudo cargar Python. ¿Hay internet? La primera carga lo necesita.",
  }[estadoPython()];
}

function celdaHTML(c, i, s) {
  const herramientas = `<div class="herr-celda"><button type="button" class="boton-icono" data-mover="-1" data-i="${i}" title="Subir">↑</button><button type="button" class="boton-icono" data-mover="1" data-i="${i}" title="Bajar">↓</button><button type="button" class="boton-icono" data-quitar="${i}" title="Quitar celda">✕</button></div>`;
  if (c.tipo === "texto") {
    return `<div class="celda celda-texto" data-i="${i}"><div class="md" data-editar-texto="${i}" title="Toca para editar">${c.fuente ? markdown(c.fuente) : `<p class="sutil">Texto vacío: toca para escribir.</p>`}</div>${herramientas}</div>`;
  }
  return `<div class="celda celda-codigo" data-i="${i}"><div class="lado-celda"><button type="button" class="boton-correr" data-correr="${i}" title="Ejecutar (Shift + Enter)">▶</button><span class="num-celda">[${s?.n ?? " "}]</span></div>
    <div class="cuerpo-celda"><textarea class="codigo" data-celda="${i}" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Código de la celda ${i + 1}">${escapar(c.fuente)}</textarea>
    <div class="salida" id="salida-${i}">${s ? salidaHTML(s.salida) : ""}</div></div>${herramientas}</div>`;
}

function salidaHTML(salida) {
  if (salida === "corriendo") return `<p class="sutil">Ejecutando…</p>`;
  return salida.map((o) => o.tipo === "imagen"
    ? `<img src="data:image/png;base64,${o.datos}" alt="Figura">`
    : `<pre class="${o.tipo === "error" ? "salida-error" : o.tipo === "valor" ? "salida-valor" : ""}">${escapar(o.texto)}</pre>`).join("");
}

function ajustarAltura(ta) {
  ta.style.height = "auto";
  ta.style.height = `${Math.max(44, ta.scrollHeight + 2)}px`;
}

let temporizador = null;
function guardarCeldas(ya = false) {
  clearTimeout(temporizador);
  const yo = abierto; // el cuaderno de ahora, aunque luego se abra otro
  const hacer = () => {
    if (!yo) return;
    const celdas = structuredClone(yo.celdas);
    if (yo.pasoId) {
      const d = estado.datos;
      d.progreso[yo.pasoId] = { ...(d.progreso[yo.pasoId] || { hecho: false }), cuaderno: celdas };
      guardar();
    } else guardarPreferencia(K_LIBRE, celdas);
  };
  if (ya) hacer(); else temporizador = setTimeout(hacer, 700);
}

async function correr(raiz, i, avanzar = false) {
  const { clave, celdas } = abierto;
  if (celdas[i]?.tipo !== "codigo") return;
  const misSalidas = salidas.get(clave);
  const caja = raiz.querySelector(`#salida-${i}`);
  if (caja) caja.innerHTML = salidaHTML("corriendo");
  actualizarEstado(raiz);
  let salida;
  try {
    const promesa = ejecutar(clave, celdas[i].fuente);
    actualizarEstado(raiz);
    salida = await promesa;
  } catch {
    salida = [{ tipo: "error", texto: "No se pudo cargar Python. ¿Hay internet? La primera carga lo necesita." }];
  }
  const n = (contadores.get(clave) || 0) + 1;
  contadores.set(clave, n);
  misSalidas.set(i, { n, salida });
  if (abierto?.clave !== clave) return salida;
  if (caja?.isConnected) {
    caja.innerHTML = salidaHTML(salida);
    const num = caja.closest(".celda")?.querySelector(".num-celda");
    if (num) num.textContent = `[${n}]`;
  }
  actualizarEstado(raiz);
  if (avanzar) {
    const sig = celdas.findIndex((c, j) => j > i && c.tipo === "codigo");
    if (sig >= 0) raiz.querySelector(`textarea[data-celda="${sig}"]`)?.focus();
  }
  return salida;
}

async function correrTodo(raiz) {
  if (corriendo) return;
  corriendo = true;
  const boton = raiz.querySelector("#correr-todo");
  if (boton) { boton.disabled = true; boton.textContent = "Ejecutando…"; }
  try {
    for (let i = 0; i < abierto.celdas.length; i++) {
      if (abierto.celdas[i].tipo !== "codigo") continue;
      const s = await correr(raiz, i);
      if (s?.some((o) => o.tipo === "error" && o.texto.startsWith("Traceback"))) break;
    }
  } finally {
    corriendo = false;
    if (boton?.isConnected) { boton.disabled = false; boton.textContent = "▶ Ejecutar todo"; }
  }
}

function actualizarEstado(raiz) {
  const p = raiz.querySelector("#estado-python");
  if (p) p.textContent = textoEstado();
}

async function quitar(raiz, i) {
  const c = abierto.celdas[i];
  if (c.fuente.trim() && !(await confirmar("¿Quitar esta celda?", { si: "Quitar", peligro: true }))) return;
  abierto.celdas.splice(i, 1);
  salidas.get(abierto.clave)?.clear();
  guardarCeldas(true);
  pintarCuaderno(raiz, abierto.pasoId);
}

function mover(raiz, i, paso) {
  const j = i + paso;
  const c = abierto.celdas;
  if (j < 0 || j >= c.length) return;
  [c[i], c[j]] = [c[j], c[i]];
  const s = salidas.get(abierto.clave);
  const si = s.get(i), sj = s.get(j);
  si ? s.set(j, si) : s.delete(j);
  sj ? s.set(i, sj) : s.delete(i);
  guardarCeldas(true);
  pintarCuaderno(raiz, abierto.pasoId);
}

function editarTexto(raiz, i) {
  const celda = raiz.querySelector(`.celda[data-i="${i}"]`);
  const md = celda?.querySelector(".md");
  if (!md) return;
  const ta = document.createElement("textarea");
  ta.className = "codigo texto-md";
  ta.value = abierto.celdas[i].fuente;
  md.replaceWith(ta);
  ajustarAltura(ta);
  ta.focus();
  ta.addEventListener("input", () => { abierto.celdas[i].fuente = ta.value; ajustarAltura(ta); guardarCeldas(); });
  const terminar = () => { guardarCeldas(true); pintarCuaderno(raiz, abierto.pasoId); };
  ta.addEventListener("blur", terminar, { once: true });
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); ta.blur(); } });
}

function descargarPy(x) {
  const nombre = (x ? x.paso.titulo : "cuaderno").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60).toLowerCase() || "cuaderno";
  const url = URL.createObjectURL(new Blob([escribirCuaderno(abierto.celdas)], { type: "text/x-python" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${nombre}.py` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Markdown mínimo para las celdas de texto: títulos, listas, negrita, cursiva, código y bloques con sangría.
export function markdown(texto) {
  const enLinea = (t) => escapar(t)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<i>$2</i>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  const html = [];
  let lista = null;
  let codigo = null;
  let parrafo = [];
  const cerrarParrafo = () => { if (parrafo.length) { html.push(`<p>${parrafo.map(enLinea).join(" ")}</p>`); parrafo = []; } };
  const cerrarLista = () => { if (lista) { html.push(`<${lista.tipo}>${lista.items.map((x) => `<li>${enLinea(x)}</li>`).join("")}</${lista.tipo}>`); lista = null; } };
  const cerrarCodigo = () => { if (codigo) { html.push(`<pre><code>${escapar(codigo.join("\n"))}</code></pre>`); codigo = null; } };
  for (const linea of texto.split("\n")) {
    if (lista && /^\s+\S/.test(linea)) { lista.items[lista.items.length - 1] += ` ${linea.trim()}`; continue; } // sigue el punto anterior
    if (/^( {4}|\t)/.test(linea)) { cerrarParrafo(); cerrarLista(); (codigo ||= []).push(linea.replace(/^( {4}|\t)/, "")); continue; }
    cerrarCodigo();
    const h = linea.match(/^(#{1,3})\s+(.*)$/);
    if (h) { cerrarParrafo(); cerrarLista(); html.push(`<h${h[1].length + 1}>${enLinea(h[2])}</h${h[1].length + 1}>`); continue; }
    const li = linea.match(/^\s*(?:[-*]|(\d+)\.)\s+(.*)$/);
    if (li) {
      cerrarParrafo();
      const tipo = li[1] ? "ol" : "ul";
      if (lista && lista.tipo !== tipo) cerrarLista();
      (lista ||= { tipo, items: [] }).items.push(li[2]);
      continue;
    }
    if (!linea.trim()) { cerrarParrafo(); cerrarLista(); continue; }
    cerrarLista();
    parrafo.push(linea.trim());
  }
  cerrarCodigo(); cerrarParrafo(); cerrarLista();
  return html.join("");
}

// Para que la vista se pueda usar ya cargada (pruebas) y precargar Python si se quiere.
export const precargarPython = () => cargarPython().catch(() => {});

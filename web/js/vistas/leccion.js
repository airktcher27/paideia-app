// Lecciones interactivas de la ruta de CBS: #leccion/rescorla-wagner (simulador) y #leccion/jspsych (una tarea de Stroop).
import { escapar, preferencia, guardarPreferencia } from "../nucleo.js";
import { ESCENARIOS, correrEscenario } from "../rescorla.js";
import { toast } from "../ui.js";

export const LECCIONES = {
  "rescorla-wagner": { nombre: "Simulador de Rescorla-Wagner" },
  jspsych: { nombre: "Tu primer experimento con jsPsych" },
};

export function pintarLeccion(raiz, id) {
  if (id === "rescorla-wagner") return pintarRW(raiz);
  if (id === "jspsych") return pintarJsPsych(raiz);
  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Lecciones</h1><p class="bajada">Prácticas interactivas que acompañan la ruta de CBS.</p></div></div>
    <div class="rejilla">${Object.entries(LECCIONES).map(([k, l]) => `<a class="tarjeta tarjeta-clic mv-vivo mv-vivo" href="#leccion/${k}" style="text-decoration:none"><b>${escapar(l.nombre)}</b></a>`).join("")}</div>`;
}

const volver = `<button type="button" class="boton fantasma" onclick="history.length > 1 ? history.back() : (location.hash = '#rutas')">← Volver</button>`;

// ---------- Rescorla-Wagner ----------
let rw = preferencia("leccion-rw", { escenario: "adquisicion", alfa: 0.3, lam: 1, n: 20 });
const COLORES = { A: "var(--acento)", B: "#d0699a", X: "#e0894a" };

function pintarRW(raiz) {
  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><p class="etiqueta">Lección · CBS</p><h1>Simulador de Rescorla-Wagner</h1>
      <p class="bajada">Lo que se aprende en cada ensayo es proporcional a la sorpresa: <span class="formula">ΔV = α · (λ − ΣV)</span></p></div>
      <div class="botones-fila">${volver}</div></div>
    <div class="chips" id="escenarios">${Object.entries(ESCENARIOS).map(([k, e]) => `<button type="button" class="chip" data-escenario="${k}" aria-pressed="${rw.escenario === k}">${escapar(e.nombre)}</button>`).join("")}</div>
    <div class="tarjeta simulador">
      <div class="controles-rw">
        ${deslizador("alfa", "α · tasa de aprendizaje", 0.02, 1, 0.01, rw.alfa)}
        ${deslizador("lam", "λ · tamaño de la comida", 0.2, 1, 0.05, rw.lam)}
        ${deslizador("n", "Ensayos por fase", 5, 60, 1, rw.n)}
      </div>
      <div id="grafica-rw" class="grafica-rw"></div>
      <div id="finales-rw" class="finales-rw"></div>
    </div>
    <div class="tarjeta" id="explicacion-rw"></div>
    <p class="ayuda">V es la fuerza asociativa: cuánto predice cada estímulo la comida. Cuando lo tengas claro, prográmalo tú en el cuaderno de Python del módulo 3 (paso «Implementa Rescorla-Wagner»).</p>`;

  const redibujar = () => {
    guardarPreferencia("leccion-rw", rw);
    dibujarRW(raiz);
  };
  raiz.querySelectorAll("[data-escenario]").forEach((b) => b.addEventListener("click", () => {
    rw.escenario = b.dataset.escenario;
    raiz.querySelectorAll("[data-escenario]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    redibujar();
  }));
  raiz.querySelectorAll(".controles-rw input").forEach((inp) => inp.addEventListener("input", () => {
    rw[inp.name] = Number(inp.value);
    inp.closest("label").querySelector("output").textContent = formato(inp.name, rw[inp.name]);
    redibujar();
  }));
  dibujarRW(raiz);
  if (!pintarRW.oyente) {
    let espera = null;
    pintarRW.oyente = () => {
      clearTimeout(espera);
      espera = setTimeout(() => { const v = document.querySelector("#vista"); if (location.hash === "#leccion/rescorla-wagner" && v?.querySelector("#grafica-rw")) dibujarRW(v); }, 150);
    };
    window.addEventListener("resize", pintarRW.oyente);
  }
}

const formato = (k, v) => (k === "n" ? String(v) : Number(v).toFixed(2));
const deslizador = (nombre, etiqueta, min, max, paso, valor) => `<label class="deslizador"><span>${etiqueta} <output>${formato(nombre, valor)}</output></span>
  <input type="range" name="${nombre}" min="${min}" max="${max}" step="${paso}" value="${valor}"></label>`;

function dibujarRW(raiz) {
  const esc = ESCENARIOS[rw.escenario];
  const r = correrEscenario(rw.escenario, rw);
  // El ancho real del contenedor: así el texto de la gráfica conserva su tamaño también en el celular.
  const ancho = raiz.querySelector("#grafica-rw")?.clientWidth || 640;
  const W = Math.round(Math.max(300, Math.min(720, ancho))), H = W < 480 ? 240 : 300, m = { i: 40, d: 12, a: 26, b: 34 };
  const corto = W < 560 && r.fases.length > 1; // en pantallas angostas, «Fase 1, 2» en la gráfica y los nombres debajo
  const todos = [...Object.values(r.serie).flat(), ...(r.control ? Object.values(r.control.serie).flat() : [])];
  const yMin = Math.min(0, Math.floor(Math.min(...todos) * 5) / 5);
  const yMax = Math.max(1, Math.ceil(Math.max(...todos) * 5) / 5);
  const x = (t) => m.i + (t / r.total) * (W - m.i - m.d);
  const y = (v) => H - m.b - ((v - yMin) / (yMax - yMin)) * (H - m.a - m.b);
  const linea = (vals, desfase = 0) => vals.map((v, t) => `${t ? "L" : "M"}${x(t + desfase).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const marcas = [];
  for (let v = yMin; v <= yMax + 1e-9; v += 0.2) marcas.push(Math.round(v * 10) / 10);
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Fuerza asociativa por ensayo">
    ${marcas.map((v) => `<line x1="${m.i}" x2="${W - m.d}" y1="${y(v)}" y2="${y(v)}" class="rejilla-rw ${v === 0 ? "cero" : ""}"/><text x="${m.i - 8}" y="${y(v) + 4}" text-anchor="end" class="eje-rw">${v.toFixed(1)}</text>`).join("")}
    <line x1="${m.i}" x2="${W - m.d}" y1="${y(rw.lam)}" y2="${y(rw.lam)}" class="lambda-rw"/><text x="${W - m.d}" y="${y(rw.lam) - 6}" text-anchor="end" class="eje-rw">λ</text>
    ${r.fases.map((f, i) => `${i ? `<line x1="${x(f.desde)}" x2="${x(f.desde)}" y1="${m.a - 8}" y2="${H - m.b}" class="corte-rw"/>` : ""}<text x="${x(f.desde) + 6}" y="${m.a - 10}" class="fase-rw">${escapar(corto ? `Fase ${i + 1}` : f.nombre)}</text>`).join("")}
    ${r.control ? Object.entries(r.control.serie).filter(([e]) => e === "X").map(([e, vals]) => `<path d="${linea(vals, r.control.desfase)}" class="serie-rw control" style="stroke:${COLORES[e]}"/>`).join("") : ""}
    ${Object.entries(r.serie).map(([e, vals]) => `<path d="${linea(vals)}" class="serie-rw" style="stroke:${COLORES[e]}"/>`).join("")}
    <text x="${(W + m.i) / 2}" y="${H - 6}" text-anchor="middle" class="eje-rw">Ensayo</text>
  </svg>
  ${corto ? `<p class="fases-rw">${r.fases.map((f, i) => `<b>Fase ${i + 1}:</b> ${escapar(f.nombre)}`).join(" · ")}</p>` : ""}
  <div class="leyenda-rw">${r.estimulos.map((e) => `<span><i style="background:${COLORES[e]}"></i>V(${e})</span>`).join("")}${r.control ? `<span><svg width="22" height="6" aria-hidden="true"><line x1="0" y1="3" x2="22" y2="3" stroke="${COLORES.X}" stroke-width="2" stroke-dasharray="4 3"/></svg> V(X) en el grupo control</span>` : ""}</div>`;
  raiz.querySelector("#grafica-rw").innerHTML = svg;
  raiz.querySelector("#finales-rw").innerHTML = `<table class="tabla-chica"><thead><tr><th>Al final de</th>${r.estimulos.map((e) => `<th>V(${e})</th>`).join("")}${r.control ? "<th>V(X) control</th>" : ""}</tr></thead>
    <tbody>${r.fases.map((f, i) => `<tr><td>${escapar(f.nombre)}</td>${r.estimulos.map((e) => `<td>${r.finales[i][e].toFixed(2)}</td>`).join("")}${r.control ? `<td>${i === r.fases.length - 1 ? r.control.serie.X.at(-1).toFixed(2) : "—"}</td>` : ""}</tr>`).join("")}</tbody></table>`;
  raiz.querySelector("#explicacion-rw").innerHTML = `<p class="subtitulo" style="margin-top:0">${escapar(esc.nombre)}</p><p>${escapar(esc.explicacion)}</p>
    <p class="subtitulo">Prueba</p><ul>${esc.prueba.map((p) => `<li>${escapar(p)}</li>`).join("")}</ul>`;
}

// ---------- jsPsych ----------
const COLORES_STROOP = { rojo: "#e5484d", verde: "#30a46c", azul: "#3e63dd" };
const TECLAS = { rojo: "r", verde: "v", azul: "a" };
let ultimoCSV = "";
let resultados = null;

function cargarScript(src) {
  return new Promise((ok, mal) => {
    if (document.querySelector(`script[data-src="${src}"]`)) { ok(); return; }
    const s = Object.assign(document.createElement("script"), { src, async: false });
    s.dataset.src = src;
    s.onload = ok;
    s.onerror = () => mal(new Error(`No cargó ${src}`));
    document.head.append(s);
  });
}

async function cargarJsPsych() {
  if (!document.querySelector('link[data-jspsych]')) {
    const l = Object.assign(document.createElement("link"), { rel: "stylesheet", href: "js/vendor/jspsych/jspsych.css" });
    l.dataset.jspsych = "1";
    document.head.append(l);
  }
  await cargarScript("js/vendor/jspsych/jspsych.min.js");
  await cargarScript("js/vendor/jspsych/plugin-html-keyboard-response.min.js");
  await cargarScript("js/vendor/jspsych/plugin-html-button-response.min.js");
}

// La línea de tiempo del experimento: 12 ensayos de Stroop (6 congruentes y 6 incongruentes) en orden aleatorio.
export function ensayosStroop() {
  const colores = Object.keys(COLORES_STROOP);
  const lista = [];
  for (const palabra of colores) {
    lista.push({ palabra, color: palabra, condicion: "congruente" }, { palabra, color: palabra, condicion: "congruente" });
    for (const color of colores.filter((c) => c !== palabra)) lista.push({ palabra, color, condicion: "incongruente" });
  }
  return lista;
}

export function resumirStroop(filas) {
  const ensayos = filas.filter((f) => f.tarea === "stroop");
  const por = (c) => ensayos.filter((f) => f.condicion === c);
  const media = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  const trCorrectos = (c) => media(por(c).filter((f) => f.correcto && f.rt != null).map((f) => f.rt));
  const resumen = {
    congruente: { tr: trCorrectos("congruente"), aciertos: por("congruente").filter((f) => f.correcto).length, n: por("congruente").length },
    incongruente: { tr: trCorrectos("incongruente"), aciertos: por("incongruente").filter((f) => f.correcto).length, n: por("incongruente").length },
  };
  resumen.efecto = resumen.congruente.tr != null && resumen.incongruente.tr != null ? resumen.incongruente.tr - resumen.congruente.tr : null;
  return resumen;
}

const tactil = () => matchMedia("(pointer: coarse)").matches;

const CODIGO_EJEMPLO = `const jsPsych = initJsPsych({ on_finish: () => jsPsych.data.get().localSave("csv", "stroop.csv") });

const ensayo = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: () => \`<p style="font-size:56px;color:\${jsPsych.evaluateTimelineVariable("color")}">
                     \${jsPsych.evaluateTimelineVariable("palabra").toUpperCase()}</p>\`,
  choices: ["r", "v", "a"],
  data: { tarea: "stroop", condicion: jsPsych.timelineVariable("condicion"), color: jsPsych.timelineVariable("color") },
  on_finish: (d) => { d.correcto = d.response === { rojo: "r", verde: "v", azul: "a" }[d.color]; },
};
const fijacion = { type: jsPsychHtmlKeyboardResponse, stimulus: "<p style='font-size:40px'>+</p>", choices: "NO_KEYS", trial_duration: 500 };

jsPsych.run([
  { type: jsPsychHtmlKeyboardResponse, stimulus: "<p>Di el COLOR de la tinta, no la palabra. Pulsa una tecla para empezar.</p>" },
  { timeline: [fijacion, ensayo], timeline_variables: ensayos, randomize_order: true },
]);`;

function pintarJsPsych(raiz) {
  const r = resultados;
  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><p class="etiqueta">Lección · CBS</p><h1>Tu primer experimento con jsPsych</h1>
      <p class="bajada">Una tarea de Stroop de 12 ensayos (unos 2 minutos), hecha con jsPsych, la librería con la que vas a programar tus experimentos.</p></div>
      <div class="botones-fila">${volver}</div></div>
    <div class="tarjeta">
      <p style="margin-top:0">Verás palabras de colores. Responde el <b>color de la tinta</b>, no lo que dice la palabra, lo más rápido que puedas sin equivocarte.
      ${tactil() ? "Toca el botón del color." : "Teclas: <kbd>R</kbd> rojo · <kbd>V</kbd> verde · <kbd>A</kbd> azul."}</p>
      <div class="botones-fila"><button type="button" class="boton primario" id="empezar-stroop">${r ? "Repetir" : "Empezar"}</button>
        ${r ? `<button type="button" class="boton" id="csv-stroop">Descargar datos (CSV)</button>` : ""}</div></div>
    <div id="pantalla-jspsych" class="pantalla-jspsych" hidden></div>
    ${r ? `<p class="subtitulo">Tus resultados</p><div class="tarjeta"><table class="tabla-chica"><thead><tr><th>Condición</th><th>Tiempo medio (aciertos)</th><th>Aciertos</th></tr></thead><tbody>
      ${["congruente", "incongruente"].map((c) => `<tr><td>${c[0].toUpperCase() + c.slice(1)}</td><td>${r[c].tr != null ? `${r[c].tr} ms` : "—"}</td><td>${r[c].aciertos} de ${r[c].n}</td></tr>`).join("")}</tbody></table>
      <p>${r.efecto != null ? `Efecto Stroop: <b>${r.efecto > 0 ? "+" : ""}${r.efecto} ms</b>. ${r.efecto > 0 ? "Leer es tan automático que la palabra interfiere con nombrar el color." : "Con tan pocos ensayos el efecto puede no aparecer: el ruido pesa mucho. Por eso los experimentos reales tienen decenas de ensayos por condición."}` : "Faltan aciertos para calcular el efecto."}</p>
      <p class="ayuda" style="margin-bottom:0">El CSV tiene una fila por pantalla (rt, response, condicion, color, correcto…). Ábrelo con pandas en el cuaderno de tiempos de reacción.</p></div>` : ""}
    <details class="tarjeta codigo-ejemplo"><summary>Así se programa (versión con teclado)</summary><pre><code>${escapar(CODIGO_EJEMPLO)}</code></pre>
      <p class="ayuda">En el módulo 5 armas la tuya y la publicas en GitHub Pages. Documentación: jspsych.org.</p></details>`;

  raiz.querySelector("#empezar-stroop").addEventListener("click", () => correrStroop(raiz));
  raiz.querySelector("#csv-stroop")?.addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([ultimoCSV], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `stroop-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
}

async function correrStroop(raiz) {
  try { await cargarJsPsych(); } catch { toast("No pude cargar jsPsych."); return; }
  const pantalla = raiz.querySelector("#pantalla-jspsych");
  pantalla.hidden = false;
  pantalla.innerHTML = "";
  raiz.querySelectorAll(".tarjeta, .subtitulo, details").forEach((el) => { el.hidden = true; });
  pantalla.scrollIntoView({ block: "start" });
  const usarBotones = tactil();
  const nombres = Object.keys(COLORES_STROOP);
  const jsPsych = window.initJsPsych({
    display_element: pantalla,
    on_finish: () => {
      const filas = jsPsych.data.get().values();
      resultados = resumirStroop(filas);
      ultimoCSV = jsPsych.data.get().filter({ tarea: "stroop" }).csv();
      if (location.hash === "#leccion/jspsych") pintarJsPsych(raiz);
    },
  });
  const estimulo = () => {
    const c = jsPsych.evaluateTimelineVariable("color");
    return `<p class="estimulo-stroop" style="color:${COLORES_STROOP[c]}">${jsPsych.evaluateTimelineVariable("palabra").toUpperCase()}</p>`;
  };
  const ensayo = usarBotones
    ? { type: window.jsPsychHtmlButtonResponse, stimulus: estimulo, choices: nombres.map((n) => n[0].toUpperCase() + n.slice(1)) }
    : { type: window.jsPsychHtmlKeyboardResponse, stimulus: estimulo, choices: Object.values(TECLAS) };
  Object.assign(ensayo, {
    data: { tarea: "stroop", condicion: jsPsych.timelineVariable("condicion"), color: jsPsych.timelineVariable("color"), palabra: jsPsych.timelineVariable("palabra") },
    on_finish: (d) => { d.correcto = usarBotones ? nombres[d.response] === d.color : d.response === TECLAS[d.color]; },
  });
  const fijacion = { type: window.jsPsychHtmlKeyboardResponse, stimulus: `<p class="estimulo-stroop">+</p>`, choices: "NO_KEYS", trial_duration: 500 };
  const inicio = usarBotones
    ? { type: window.jsPsychHtmlButtonResponse, stimulus: "<p>Responde el <b>color de la tinta</b>.</p>", choices: ["Empezar"] }
    : { type: window.jsPsychHtmlKeyboardResponse, stimulus: "<p>Responde el <b>color de la tinta</b> con R, V o A.</p><p>Pulsa cualquier tecla para empezar.</p>" };
  jsPsych.run([inicio, { timeline: [fijacion, ensayo], timeline_variables: ensayosStroop(), randomize_order: true }]);
}

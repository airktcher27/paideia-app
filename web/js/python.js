// Python dentro de Paideia con Pyodide (CPython compilado a WebAssembly): corre en tu dispositivo, sin servidor.
// La primera vez descarga el intérprete (~10 MB) y luego cada paquete que importes (numpy, pandas, matplotlib, scipy…);
// el navegador los guarda en caché. Para un NAS sin internet se puede servir Pyodide en casa y poner su dirección en
// localStorage "paideia:pyodide" (por ejemplo https://pi.tu-tailnet.ts.net/pyodide/).
export const VERSION_PYODIDE = "314.0.8";
const MARCA_IMAGEN = "@@paideia-img@@";

export const urlPyodide = () => {
  try { return localStorage.getItem("paideia:pyodide") || `https://cdn.jsdelivr.net/pyodide/v${VERSION_PYODIDE}/full/`; } catch { return `https://cdn.jsdelivr.net/pyodide/v${VERSION_PYODIDE}/full/`; }
};

// Backend de matplotlib que, en vez de abrir una ventana, manda cada figura como imagen a la salida de la celda.
const BACKEND = `
from matplotlib.backends.backend_agg import FigureCanvasAgg as FigureCanvas
import io, base64

def show(*args, **kwargs):
    import matplotlib.pyplot as plt
    for n in plt.get_fignums():
        fig = plt.figure(n)
        b = io.BytesIO()
        fig.savefig(b, format="png", dpi=110, bbox_inches="tight")
        print("${MARCA_IMAGEN}" + base64.b64encode(b.getvalue()).decode(), flush=True)
    plt.close("all")
`;

const PRELUDIO = `
import os, sys, warnings
os.environ["MPLBACKEND"] = "module://paideia_mpl"
warnings.filterwarnings("ignore", message=".*non-interactive.*")

def _paideia_figuras_pendientes():
    if "matplotlib.pyplot" in sys.modules:
        import matplotlib.pyplot as plt
        if plt.get_fignums():
            plt.show()
`;

let promesa = null;
let estadoCarga = "sin-cargar"; // sin-cargar · cargando · listo · error
let salidaActual = null;
export const estadoPython = () => estadoCarga;

export function cargarPython() {
  if (promesa) return promesa;
  estadoCarga = "cargando";
  promesa = (async () => {
    const base = urlPyodide();
    const { loadPyodide } = await import(/* sin empaquetador */ `${base}pyodide.mjs`);
    const py = await loadPyodide({ indexURL: base });
    py.FS.writeFile("/home/pyodide/paideia_mpl.py", BACKEND);
    await py.runPythonAsync(`import sys\nif "/home/pyodide" not in sys.path: sys.path.insert(0, "/home/pyodide")\n${PRELUDIO}`);
    const escribir = (tipo) => (linea) => {
      if (!salidaActual) return;
      if (linea.startsWith(MARCA_IMAGEN)) salidaActual.push({ tipo: "imagen", datos: linea.slice(MARCA_IMAGEN.length) });
      else salidaActual.push({ tipo, texto: linea });
    };
    py.setStdout({ batched: escribir("texto") });
    py.setStderr({ batched: escribir("error") });
    estadoCarga = "listo";
    return py;
  })().catch((e) => { estadoCarga = "error"; promesa = null; throw e; });
  return promesa;
}

// Un espacio de nombres por cuaderno: las variables de una celda las ven las siguientes del mismo cuaderno.
const espacios = new Map();
export function reiniciar(clave) {
  espacios.get(clave)?.destroy?.();
  espacios.delete(clave);
}

// Ejecuta código y devuelve la salida en orden: [{ tipo: texto|error|imagen|valor, texto|datos }].
export async function ejecutar(clave, codigo) {
  const py = await cargarPython();
  if (!espacios.has(clave)) espacios.set(clave, py.toPy({ __name__: "__main__" }));
  const globals = espacios.get(clave);
  const salida = [];
  salidaActual = salida;
  try {
    await py.loadPackagesFromImports(codigo, { messageCallback: () => {}, errorCallback: () => {} });
    const valor = await py.runPythonAsync(codigo, { globals });
    await py.runPythonAsync("_paideia_figuras_pendientes()", { globals: py.globals });
    if (valor !== undefined && valor !== null) {
      const texto = typeof valor === "object" && valor.toString ? valor.toString() : String(valor);
      valor.destroy?.();
      salida.push({ tipo: "valor", texto });
    }
  } catch (e) {
    // Solo la parte útil del traceback: desde el código del cuaderno.
    const t = String(e?.message || e);
    const i = t.indexOf('File "<exec>"');
    salida.push({ tipo: "error", texto: i >= 0 ? `Traceback:\n  ${t.slice(i)}`.trim() : t.trim() });
  } finally {
    salidaActual = null;
  }
  return salida;
}

// ---------- formato de archivo: "percent" (# %%), el mismo de VS Code, Spyder y Jupytext ----------
export function leerCuaderno(texto) {
  const celdas = [];
  let actual = null;
  for (const linea of String(texto || "").replace(/\r/g, "").split("\n")) {
    const m = linea.match(/^# %%(.*)$/);
    if (m) {
      actual = { tipo: /\[markdown\]/i.test(m[1]) ? "texto" : "codigo", fuente: [] };
      celdas.push(actual);
      continue;
    }
    if (!actual) { actual = { tipo: "codigo", fuente: [] }; celdas.push(actual); }
    actual.fuente.push(actual.tipo === "texto" ? linea.replace(/^# ?/, "") : linea);
  }
  return celdas.map((c) => ({ tipo: c.tipo, fuente: c.fuente.join("\n").replace(/^\n+|\n+$/g, "") })).filter((c) => c.fuente || c.tipo === "codigo");
}

export function escribirCuaderno(celdas) {
  return celdas.map((c) => c.tipo === "texto"
    ? `# %% [markdown]\n${c.fuente.split("\n").map((l) => (l ? `# ${l}` : "#")).join("\n")}`
    : `# %%\n${c.fuente}`).join("\n\n") + "\n";
}

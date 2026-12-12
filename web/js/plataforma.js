// Diferencias entre la app nativa (Tauri: Windows, Linux, Android) y la versión web.
// En Tauri, `window.__TAURI__` existe porque tauri.conf.json activa `withGlobalTauri`.

const tauri = () => globalThis.__TAURI__ || null;
export const enTauri = () => !!tauri();

export function plataforma() {
  const ua = navigator.userAgent || "";
  const so = /Android/i.test(ua) ? "Android" : /Windows/i.test(ua) ? "Windows" : /Linux/i.test(ua) ? "Linux" : /Mac/i.test(ua) ? "Mac" : "Otro";
  return { so, nativa: enTauri(), nombre: enTauri() ? `App nativa · ${so}` : `Web · ${so}` };
}

// fetch que en la app nativa salta las restricciones CORS (plugin http de Tauri); en la web es el fetch normal.
export async function pedir(url, opciones = {}) {
  const t = tauri();
  if (t?.http?.fetch) {
    try { return await t.http.fetch(url, opciones); } catch (e) { if (!/scope|not allowed/i.test(String(e))) throw e; }
  }
  return fetch(url, opciones);
}

export async function pedirJSON(url, opciones = {}) {
  const r = await pedir(url, { ...opciones, headers: { Accept: "application/json", ...(opciones.headers || {}) } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

// Abre un enlace en el navegador del sistema (en la app nativa, con el plugin opener).
export function abrirEnlace(url) {
  if (!url) return;
  const t = tauri();
  if (t?.opener?.openUrl) { t.opener.openUrl(url).catch(() => window.open(url, "_blank", "noopener")); return; }
  window.open(url, "_blank", "noopener");
}

// ---------- Pantalla completa en el escritorio (F11) ----------
// La ventana de Tauri no trae F11 como un navegador: hay que pedírselo a la ventana. En la web F11 ya lo hace el navegador.
export const puedePantallaCompleta = () => !!tauri()?.window?.getCurrentWindow && plataforma().so !== "Android";
export async function pantallaCompleta(activar) {
  const w = tauri()?.window?.getCurrentWindow?.();
  if (!w) return false;
  const ya = await w.isFullscreen();
  const nuevo = activar === undefined ? !ya : !!activar;
  if (nuevo !== ya) await w.setFullscreen(nuevo);
  return nuevo;
}

// ---------- Actualizaciones de la app de escritorio (plugin updater de Tauri) ----------
// En la web y en Android no hace nada: la web siempre está al día y Android se actualiza con Obtainium.
export const puedeActualizarse = () => !!tauri()?.updater?.check;

// Devuelve { version, notas, instalar(alProgreso) } si hay versión nueva; null si no la hay o si no se pudo revisar.
export async function buscarActualizacion() {
  const t = tauri();
  if (!t?.updater?.check) return null;
  try {
    const u = await t.updater.check();
    if (!u) return null;
    return {
      version: u.version,
      notas: u.body || "",
      async instalar(alProgreso = () => {}) {
        let total = 0; let bajado = 0;
        await u.downloadAndInstall((e) => {
          if (e.event === "Started") total = e.data?.contentLength || 0;
          else if (e.event === "Progress") { bajado += e.data?.chunkLength || 0; alProgreso(total ? Math.round((bajado / total) * 100) : null); }
        });
        await t.process?.relaunch?.();
      },
    };
  } catch (e) {
    throw new Error(String(e?.message || e));
  }
}

// ---------- Archivos de lectura (app nativa) ----------
// Escritorio: comandos propios de Paideia en src-tauri/src/lib.rs (listar_lecturas, abrir_lectura), con la ruta de la carpeta.
// Android: plugin «lecturas» (src-tauri/plugins/tauri-plugin-lecturas): la carpeta se elige con el selector del sistema
// y se guarda como un permiso (una dirección content://), no como una ruta escrita.
const invocar = (cmd, args) => tauri().core.invoke(cmd, args);
export const enAndroid = () => enTauri() && plataforma().so === "Android";
export const puedeAbrirArchivos = () => !!tauri()?.core?.invoke;
export const elegirCarpetaLecturas = () => invocar("plugin:lecturas|elegir_carpeta"); // → { raiz, nombre }
export async function listarLecturas(raiz) {
  if (enAndroid()) return (await invocar("plugin:lecturas|listar", { raiz })).archivos || [];
  return invocar("listar_lecturas", { raiz });
}
// Leer un PDF dentro de Paideia: en el escritorio, los bytes salen de la carpeta de lecturas (comando leer_lectura).
export const puedeLeerPdfAqui = () => puedeAbrirArchivos() && !enAndroid();
export async function leerPdfLocal(raiz, relativa) {
  const r = await invocar("leer_lectura", { raiz, relativa });
  return r instanceof ArrayBuffer ? new Uint8Array(r) : new Uint8Array(r);
}
export const abrirLectura = (raiz, relativa) => enAndroid() ? invocar("plugin:lecturas|abrir", { raiz, relativa }) : invocar("abrir_lectura", { raiz, relativa });

// ---------- KOReader (escritorio) ----------
// Comandos propios en src-tauri/src/lib.rs: solo listan y leen statistics.sqlite3 y los metadata.*.lua de los libros.
export const puedeLeerKoreader = () => puedeAbrirArchivos() && !enAndroid();
export const buscarKoreader = (raiz) => invocar("buscar_koreader", { raiz }); // → [{ rel, mtime }]
export async function leerArchivoKoreader(raiz, relativa) {
  const r = await invocar("leer_koreader", { raiz, relativa });
  return r instanceof ArrayBuffer ? new Uint8Array(r) : new Uint8Array(r);
}

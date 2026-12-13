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

// ---------- KOReader ----------
// Escritorio: comandos propios en src-tauri/src/lib.rs. Android (0.9): el plugin «lecturas», con la carpeta elegida en el
// selector del sistema. En los dos solo se listan y leen statistics.sqlite3, los respaldos .zip y los metadata.*.lua.
export const puedeLeerKoreader = () => puedeAbrirArchivos();
export const elegirCarpetaKoreader = () => invocar("plugin:lecturas|elegir_carpeta"); // solo Android → { raiz, nombre }
export async function buscarKoreader(raiz) { // → [{ rel, mtime }]
  if (enAndroid()) return (await invocar("plugin:lecturas|buscar_koreader", { raiz })).archivos || [];
  return invocar("buscar_koreader", { raiz });
}
const desdeBase64 = (b64) => { const s = atob(b64 || ""); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
export async function leerArchivoKoreader(raiz, relativa) {
  if (enAndroid()) return desdeBase64((await invocar("plugin:lecturas|leer_koreader", { raiz, relativa })).base64);
  const r = await invocar("leer_koreader", { raiz, relativa });
  return r instanceof ArrayBuffer ? new Uint8Array(r) : new Uint8Array(r);
}

// ---------- Llavero del sistema (0.9) ----------
// Escritorio: Administrador de credenciales de Windows o el llavero de Linux (Secret Service), comandos secreto_* de lib.rs.
// Android: el plugin cifra con una llave del Android Keystore. En la web no hay: null, y todo sigue en localStorage.
export function secretos() {
  if (!tauri()?.core?.invoke) return null;
  const pre = enAndroid() ? "plugin:lecturas|" : "";
  return {
    async leer(clave) { const r = await invocar(`${pre}secreto_leer`, { clave: nombreSecreto(clave) }); return (enAndroid() ? r?.valor : r) ?? null; },
    guardar: (clave, valor) => invocar(`${pre}secreto_guardar`, { clave: nombreSecreto(clave), valor }),
    borrar: (clave) => invocar(`${pre}secreto_borrar`, { clave: nombreSecreto(clave) }),
  };
}
const nombreSecreto = (clave) => String(clave).replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 64);

// ---------- Bandeja del sistema (escritorio, 0.9) ----------
export const tieneBandeja = () => !!tauri()?.core?.invoke && !enAndroid();
export function estadoBandeja(texto) { if (tieneBandeja()) invocar("bandeja_estado", { texto: String(texto || "").slice(0, 80) }).catch(() => {}); }
export function cerrarALaBandeja(activo) { if (tieneBandeja()) invocar("bandeja_cerrar_oculta", { activo: !!activo }).catch(() => {}); }
// alElegir(id) con id «hoy» o «repaso» cuando se elige esa opción en el menú de la bandeja.
export function alMenuBandeja(alElegir) { tauri()?.event?.listen?.("bandeja", (e) => alElegir(e.payload)); }

// ---------- Avisos propios (0.9, plugin notification de Tauri) ----------
// Android: el aviso diario queda programado en el sistema y suena aunque Paideia esté cerrada.
// Escritorio: Tauri no programa avisos; se muestra a su hora mientras la app esté abierta (o en la bandeja).
export const puedeAvisar = () => !!tauri()?.core?.invoke;
export async function permisoAvisos(pedir = false) {
  const N = globalThis.Notification;
  if (!N) return false;
  if (N.permission === "granted") return true;
  if (!pedir) return false;
  try { return (await N.requestPermission()) === "granted"; } catch { return false; }
}
export const avisarAhora = (titulo, cuerpo, id = 1) => invocar("plugin:notification|notify", { options: { id, title: titulo, body: cuerpo } });
export const programarAviso = (id, fecha, titulo, cuerpo) => invocar("plugin:notification|notify", {
  options: { id, title: titulo, body: cuerpo, schedule: { at: { date: fecha, repeating: false, allowWhileIdle: true } } },
});
export const cancelarAviso = (id) => invocar("plugin:notification|cancel", { notifications: [id] }).catch(() => {});

// ---------- Compartir desde otras apps (Android, 0.9) ----------
// Lo que llega por «Compartir → Paideia» queda guardado en el plugin hasta que la app lo recoge.
export async function recogerCompartidos() {
  if (!enAndroid()) return [];
  try { return (await invocar("plugin:lecturas|compartidos")).lista || []; } catch { return []; }
}

// ---------- Widget (Android, 0.9) ----------
export function actualizarWidget({ repasos = "", siguiente = "", fecha = "" }) {
  if (enAndroid()) invocar("plugin:lecturas|actualizar_widget", { repasos, siguiente, fecha }).catch(() => {});
}

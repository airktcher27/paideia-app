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
  } catch {
    return null;
  }
}

// ---------- Archivos de lectura en el computador (solo app de escritorio) ----------
// Comandos propios de Paideia en src-tauri/src/lib.rs: listar_lecturas y abrir_lectura.
const invocar = (cmd, args) => tauri().core.invoke(cmd, args);
export const puedeAbrirArchivos = () => !!tauri()?.core?.invoke && plataforma().so !== "Android";
export const listarLecturas = (raiz) => invocar("listar_lecturas", { raiz });
export const abrirLectura = (raiz, relativa) => invocar("abrir_lectura", { raiz, relativa });

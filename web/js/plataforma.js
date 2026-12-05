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

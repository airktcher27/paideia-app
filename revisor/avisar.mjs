// Paideia · aviso de repaso por ntfy. Lo corre GitHub Actions cada hora (o un cron en tu Raspberry Pi).
//
// 1. Baja tus datos cifrados de paideia-datos y los descifra con tu contraseña (secreto PAIDEIA_CLAVE).
// 2. Si ya es la hora que elegiste en Paideia (Ajustes → Avisos) y hay tarjetas para repasar, manda UN aviso al día.
//    El aviso solo dice cuántas tarjetas son: nunca el contenido.
// 3. Anota en paideia-datos (cifrado) que ese día ya avisó, para no repetir.
//
// Este repositorio es público: el registro de cada ejecución lo puede ver cualquiera, así que aquí nunca se imprime
// nada de tus datos; solo si se mandó o no el aviso.
import { createGithub } from "../web/js/comun/github.js";
import { createForgejo } from "../web/js/comun/forgejo.js";
import { runSync } from "../web/js/comun/sync.js";
import { desdeRegistros } from "../web/js/registros.js";
import { normalizarDatos } from "../web/js/modelo.js";
import { colaRepaso } from "../web/js/estudio.js";
import { pathToFileURL } from "node:url";

export const VERSION = "0.4.7";
const H = 3600e3;
const MARGEN_HORAS = 3; // si GitHub se retrasa, todavía avisa hasta 3 horas después de la hora elegida

export function memoria() {
  const registros = new Map();
  const meta = new Map();
  return {
    async getAllRecords() { return [...registros.values()].map((r) => ({ ...r })); },
    async putRecords(lista) { for (const r of lista) registros.set(`${r.col}/${r.id}`, { ...r }); },
    async getMeta(k) { return meta.get(k); },
    async setMeta(k, v) { meta.set(k, v); },
    async delMeta(k) { meta.delete(k); },
  };
}

// Fecha y hora en Colombia (UTC−5 todo el año).
export function horaLocal(ms, zonaHoras = -5) {
  const d = new Date(ms + zonaHoras * H);
  return { fecha: d.toISOString().slice(0, 10), hora: d.getUTCHours() };
}

// ¿Toca avisar? Devuelve el aviso o null.
export function decidir(d, yaAvisado, ahora) {
  const a = d.ajustes || {};
  if (!a.ntfyTema || !a.avisoRepaso) return null;
  const { fecha, hora } = horaLocal(ahora);
  const objetivo = Number(String(a.horaAviso || "19:00").split(":")[0]) || 19;
  if (hora < objetivo || hora > objetivo + MARGEN_HORAS || yaAvisado === fecha) return null;
  const cola = colaRepaso(d, new Date(ahora));
  if (!cola.total) return null;
  const minutos = Math.max(1, Math.round((cola.vencidas.length * 8 + cola.nuevas.length * 20) / 60));
  return {
    fecha,
    titulo: `Paideia · ${cola.total} ${cola.total === 1 ? "tarjeta" : "tarjetas"} para repasar`,
    mensaje: `Unos ${minutos} min. Toca para empezar.`,
    prioridad: 3, etiquetas: ["books"],
  };
}

export async function mandar(ajustes, aviso, { fetchFn = fetch, url = "" } = {}) {
  const servidor = (ajustes.ntfyServidor || "https://ntfy.sh").replace(/\/+$/, "");
  const cuerpo = { topic: ajustes.ntfyTema.trim(), title: aviso.titulo, message: aviso.mensaje, priority: aviso.prioridad, tags: aviso.etiquetas };
  if (url) cuerpo.click = url;
  const headers = { "Content-Type": "application/json" };
  if (ajustes.ntfyToken) headers.Authorization = `Bearer ${ajustes.ntfyToken}`;
  try {
    const r = await fetchFn(servidor + "/", { method: "POST", headers, body: JSON.stringify(cuerpo) });
    return r.ok;
  } catch {
    return false;
  }
}

export async function ejecutar({ gh, clave, ahora = () => Date.now(), fetchFn = fetch, urlApp = "", log = () => {} }) {
  if (!(await gh.get())) { log("Todavía no hay datos: abre Paideia y conéctala."); return { mandado: false }; }
  const store = memoria();
  const getPassphrase = async () => clave;
  await runSync({ store, gh, getPassphrase });
  const vivos = (await store.getAllRecords()).filter((r) => !r.deleted);
  const d = normalizarDatos(desdeRegistros(vivos));
  // "config" es una colección interna del motor de sincronización: la app no la toca al guardar.
  const marca = vivos.find((r) => r.col === "config" && r.id === "aviso-repaso");
  const aviso = decidir(d, marca?.fecha, ahora());
  if (!aviso) { log("Nada que avisar ahora."); return { mandado: false }; }
  const ok = await mandar(d.ajustes, aviso, { fetchFn, url: urlApp ? `${urlApp}#repaso` : "" });
  if (!ok) { log("::warning::ntfy no recibió el aviso."); return { mandado: false }; }
  await store.putRecords([{ col: "config", id: "aviso-repaso", fecha: aviso.fecha, t: ahora(), version: VERSION, updatedAt: ahora(), dev: "revisor", deleted: false }]);
  await runSync({ store, gh, getPassphrase });
  log("Aviso de repaso mandado.");
  return { mandado: true, aviso };
}

export async function principal(env = process.env) {
  const token = env.PAIDEIA_TOKEN;
  const clave = env.PAIDEIA_CLAVE;
  if (!token || !clave) {
    console.log("::notice::Falta configurar los secretos PAIDEIA_TOKEN y PAIDEIA_CLAVE (ver README). No se revisó nada.");
    return 0;
  }
  const [owner, repo] = (env.PAIDEIA_DATOS || "").split("/");
  // En un servidor propio (Forgejo): PAIDEIA_SERVIDOR=https://forgejo.mi-casa.ts.net
  const gh = env.PAIDEIA_SERVIDOR
    ? createForgejo({ servidor: env.PAIDEIA_SERVIDOR, owner, repo: repo || "paideia-datos", branch: "main", path: "datos.enc.json", token })
    : createGithub({ owner, repo: repo || "paideia-datos", branch: "main", path: "datos.enc.json", token, fetchFn: fetch });
  const urlApp = env.PAIDEIA_URL || (owner ? `https://${owner.toLowerCase()}.github.io/paideia-app/` : "");
  await ejecutar({ gh, clave, urlApp, log: (m) => console.log(m) });
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal().then(
    (c) => process.exit(c),
    (e) => {
      const pistas = {
        WRONG_KEY: "La contraseña (PAIDEIA_CLAVE) no abre los datos.",
        BAD_TOKEN: "El token (PAIDEIA_TOKEN) no es válido o venció.",
        REPO_NOT_FOUND: "No encuentro paideia-datos con ese token.",
      };
      console.log(`::error::${pistas[e.code] || `Falló la revisión (${e.code || "error"}).`}`);
      process.exit(1);
    }
  );
}

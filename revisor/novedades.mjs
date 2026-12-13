// Paideia · novedades de la semana. Lo corre GitHub Actions cada domingo (o un cron en tu Raspberry Pi).
//
// 1. Baja tus datos cifrados de paideia-datos y los descifra con tu contraseña (secreto PAIDEIA_CLAVE).
// 2. Busca lo nuevo de lo que sigues en Paideia (Novedades): papers en OpenAlex y videos de los canales de YouTube.
// 3. Lo guarda cifrado en paideia-datos; la app lo muestra en Novedades para pasarlo a la bandeja o descartarlo.
// 4. Si lo activaste (Ajustes → Avisos), manda un aviso por ntfy con cuántas novedades llegaron (nunca cuáles).
//
// El repositorio es público y el registro de cada ejecución se ve: aquí solo se imprimen números, nunca lo que sigues.
import { createGithub } from "../web/js/comun/github.js";
import { createForgejo } from "../web/js/comun/forgejo.js";
import { runSync } from "../web/js/comun/sync.js";
import { desdeRegistros } from "../web/js/registros.js";
import { normalizarDatos } from "../web/js/modelo.js";
import { buscarNovedades, podar, fuentes } from "../web/js/novedades.js";
import { memoria, mandar } from "./avisar.mjs";
import { pathToFileURL } from "node:url";

export const VERSION = "0.10.0";
const DIA = 864e5;
const NAVEGADOR = { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "Accept-Language": "es-CO,es;q=0.9,en;q=0.8" };

export function pedidores(fetchFn = fetch) {
  return {
    async pedirJSON(url) {
      const r = await fetchFn(url, { headers: { Accept: "application/json", "User-Agent": "Paideia (revision semanal)" } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    },
    async pedirTexto(url) {
      const r = await fetchFn(url, { headers: NAVEGADOR });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.text();
    },
  };
}

export async function ejecutar({ gh, clave, ahora = () => Date.now(), fetchFn = fetch, urlApp = "", forzar = false, log = () => {} }) {
  if (!(await gh.get())) { log("Todavía no hay datos: abre Paideia y conéctala."); return { nuevas: 0 }; }
  const store = memoria();
  const getPassphrase = async () => clave;
  await runSync({ store, gh, getPassphrase });
  const vivos = (await store.getAllRecords()).filter((r) => !r.deleted);
  const d = normalizarDatos(desdeRegistros(vivos));
  const activas = fuentes(d).filter((f) => !f.pausada);
  if (!activas.length) { log("No sigues nada todavía (Paideia → Novedades)."); return { nuevas: 0 }; }
  const marca = vivos.find((r) => r.col === "config" && r.id === "novedades-revision");
  if (!forzar && marca?.t && ahora() - marca.t < 5 * DIA) { log("Ya se revisó esta semana."); return { nuevas: 0 }; }

  const { pedirJSON, pedirTexto } = pedidores(fetchFn);
  const { nuevas, errores } = await buscarNovedades(d, { pedirJSON, pedirTexto, ahora: new Date(ahora()), clave: d.ajustes.claves?.openalex || "" });
  const antes = new Set(d.novedades.map((n) => n.id));
  const fuera = podar(d, ahora());
  const t = ahora();
  const sello = { updatedAt: t, dev: "revisor" };
  const registros = [
    ...nuevas.filter((n) => !antes.has(n.id)).map(({ id, ...n }) => ({ ...n, col: "novedades", id, ...sello, deleted: false })),
    ...fuera.map((id) => ({ col: "novedades", id, ...sello, deleted: true })),
    { col: "config", id: "novedades-revision", t, nuevas: nuevas.length, errores: errores.length, version: VERSION, ...sello, deleted: false },
  ];
  await store.putRecords(registros);
  await runSync({ store, gh, getPassphrase });
  log(`${activas.length} fuentes revisadas · ${nuevas.length} novedades${errores.length ? ` · ${errores.length} no respondieron` : ""}${fuera.length ? ` · ${fuera.length} viejas archivadas` : ""}.`);

  let avisado = false;
  if (nuevas.length && d.ajustes.ntfyTema && d.ajustes.avisoNovedades) {
    avisado = await mandar(d.ajustes, {
      titulo: `Paideia · ${nuevas.length} ${nuevas.length === 1 ? "novedad" : "novedades"}`,
      mensaje: "Lo nuevo de lo que sigues. Toca para revisarlo.",
      prioridad: 2, etiquetas: ["sparkles"],
    }, { fetchFn, url: urlApp ? `${urlApp}#novedades` : "" });
    if (!avisado) log("::warning::ntfy no recibió el aviso.");
  }
  return { nuevas: nuevas.length, errores: errores.length, podadas: fuera.length, avisado };
}

export async function principal(env = process.env) {
  const token = env.PAIDEIA_TOKEN;
  const clave = env.PAIDEIA_CLAVE;
  if (!token || !clave) {
    console.log("::notice::Falta configurar los secretos PAIDEIA_TOKEN y PAIDEIA_CLAVE (ver README). No se revisó nada.");
    return 0;
  }
  const [owner, repo] = (env.PAIDEIA_DATOS || "").split("/");
  const gh = env.PAIDEIA_SERVIDOR
    ? createForgejo({ servidor: env.PAIDEIA_SERVIDOR, owner, repo: repo || "paideia-datos", branch: "main", path: "datos.enc.json", token })
    : createGithub({ owner, repo: repo || "paideia-datos", branch: "main", path: "datos.enc.json", token, fetchFn: fetch });
  const urlApp = env.PAIDEIA_URL || (owner ? `https://${owner.toLowerCase()}.github.io/paideia-app/` : "");
  await ejecutar({ gh, clave, urlApp, forzar: env.PAIDEIA_FORZAR === "1", log: (m) => console.log(m) });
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

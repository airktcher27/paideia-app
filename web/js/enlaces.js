// Enlaces de las rutas que no respondían en la última revisión semanal (web/enlaces.json, lo genera
// «Publicar web» los lunes). En la app nativa se pide a la versión publicada.
import { enTauri, pedirJSON } from "./plataforma.js";

const PUBLICADA = "https://airktcher27.github.io/paideia-app/enlaces.json";
let informe = null;
let pedido = null;

export function cargarEnlaces() {
  if (pedido) return pedido;
  pedido = pedirJSON(enTauri() ? PUBLICADA : "./enlaces.json")
    .then((j) => { informe = j && Array.isArray(j.rotos) ? j : null; return informe; })
    .catch(() => null);
  return pedido;
}

const sinBarra = (u) => String(u || "").replace(/\/+$/, "");
export function enlaceRoto(url) {
  if (!informe || !url) return null;
  const r = informe.rotos.find((x) => sinBarra(x.url) === sinBarra(url));
  return r ? { ...r, fecha: informe.fecha } : null;
}
export const informeEnlaces = () => informe;

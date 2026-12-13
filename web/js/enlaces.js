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
  const r = informe.rotos.find((x) => !x.doi && !x.isbn && sinBarra(x.url) === sinBarra(url));
  return r ? { ...r, fecha: informe.fecha } : null;
}
// 0.9 · DOI e ISBN de un recurso que no pasaron la revisión (el DOI no existe o el ISBN tiene un dígito mal).
const limpio = (x) => String(x || "").trim().toLowerCase().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/, "").replace(/[^0-9a-z./()_;:-]/g, "");
export function identificadorRoto(r) {
  if (!informe || !r) return null;
  const doi = r.doi ? limpio(r.doi) : "";
  const isbn = r.isbn ? String(r.isbn).replace(/[^0-9Xx]/g, "").toUpperCase() : "";
  const x = informe.rotos.find((e) => (doi && e.doi && limpio(e.doi) === doi) || (isbn && e.isbn === isbn));
  return x ? { ...x, fecha: informe.fecha } : null;
}
export const informeEnlaces = () => informe;

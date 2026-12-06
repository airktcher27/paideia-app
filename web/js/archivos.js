// Empareja los archivos de la carpeta de lecturas con los recursos del catálogo.
// Cada recurso guarda sus archivos en `archivos`: rutas relativas a esa carpeta («CBS/Parte 1/Autor - Título.pdf»),
// así el vínculo sirve en todos los equipos aunque la carpeta esté en otro lugar en cada uno.

const VACIAS = new Set(("de la el los las lo y e en a al del un una unos unas o u por para sobre su sus con sin que como se " +
  "the of and in on for to an with from by at is its or into ed edicion edition 1a 2a 3a 4a 5a").split(" "));
const sinTildes = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const fichas = (t) => sinTildes(t).replace(/[^a-z0-9]+/g, " ").split(" ")
  .filter((x) => x.length > 1 && !VACIAS.has(x) && !/^\d+$/.test(x));

export function partesDeArchivo(rel) {
  const trozos = rel.split("/");
  const nombre = trozos.pop().replace(/\.[a-z0-9]+$/i, "");
  const carpeta = trozos.join("/");
  const i = nombre.indexOf(" - ");
  return { carpeta, nombre, autor: i > 0 ? nombre.slice(0, i) : "", titulo: i > 0 ? nombre.slice(i + 3) : nombre };
}

// Apellidos de «Jean Laplanche y Jean-Bertrand Pontalis» → laplanche, pontalis (no «jean», que comparten).
export function apellidosDe(autor) {
  return String(autor || "").split(/\s+y\s+|,|;|\s+and\s+|\s+&\s+/)
    .map((n) => fichas(n.replace(/\((ed|eds|coord|coords|comp)\.?\)|\b(ed|eds|coord|coords)\./gi, "")).filter((x) => x.length > 2).pop())
    .filter(Boolean);
}

// Qué tanto se parece un archivo a un recurso: 0 a 1, y si coincide el autor.
export function parecido(archivo, r) {
  const tf = fichas(archivo.titulo); const tr = fichas(r.titulo);
  if (!tf.length || !tr.length) return { s: 0, autor: false };
  const conjunto = new Set(tr);
  const comunes = [...new Set(tf)].filter((x) => conjunto.has(x)).length;
  const enArchivo = new Set(fichas(archivo.autor || archivo.nombre));
  const autor = apellidosDe(r.autor).some((x) => enArchivo.has(x));
  const unaSola = new Set(tf).size === 1 && comunes === 1 && (tr.length === 1 || (autor && tf[0].length >= 6));
  const s = comunes >= 2 || unaSola ? Math.max(comunes / new Set(tf).size, comunes / conjunto.size) : 0;
  return { s, autor };
}

// Recursos que una ruta de la serie y la parte de la carpeta («Psicología/Parte 3») usa.
function recursosDeCarpeta(d, carpeta) {
  const m = /^(.+)\/Parte (\d+)$/.exec(carpeta || "");
  if (!m) return [];
  const ids = new Set();
  for (const ruta of d.rutas) {
    if (sinTildes(ruta.serie) !== sinTildes(m[1]) || Number(ruta.parte) !== Number(m[2])) continue;
    for (const mod of ruta.modulos) for (const p of mod.pasos) if (p.recursoId) ids.add(p.recursoId);
  }
  return d.recursos.filter((r) => ids.has(r.id));
}

// Los nombres pueden venir con las tildes en dos formas Unicode (según el sistema): se comparan siempre en NFC.
export const nfc = (s) => String(s || "").normalize("NFC");
export const yaVinculados = (d) => new Set(d.recursos.flatMap((r) => (r.archivos || []).map(nfc)));
export const enEstructura = (rel) => /^[^/]+\/Parte \d+\//.test(rel);

// Vincula solo lo que es seguro y propone candidatos para el resto. No toca vínculos que ya existen.
export function emparejar(d, archivos) {
  const tomados = yaVinculados(d);
  const nuevos = []; const dudosos = []; const esperan = [];
  for (const rel of archivos.map(nfc)) {
    if (tomados.has(rel)) continue;
    const a = partesDeArchivo(rel);
    const cerca = recursosDeCarpeta(d, a.carpeta);
    // Carpeta de una parte que todavía no agregaste: se vincula cuando la agregues y vuelvas a buscar.
    if (!cerca.length && /\/Parte \d+$/.test(a.carpeta)) { esperan.push(rel); continue; }
    const lista = (cerca.length ? cerca : d.recursos).map((r) => ({ r, ...parecido(a, r) }));
    const buenos = lista.filter((x) => x.s >= 0.7 && (x.autor || !x.r.autor)).sort((x, y) => y.s - x.s);
    let elegido = buenos.length && (buenos.length === 1 || buenos[0].s > buenos[1].s) ? buenos[0].r : null;
    if (!elegido && a.autor) {
      const delAutor = lista.filter((x) => x.autor);
      if (delAutor.length === 1) elegido = delAutor[0].r;
    }
    // Fuera de la estructura Área/Parte N nada se vincula solo: puede ser otra lectura con un título parecido.
    if (elegido && cerca.length) { nuevos.push({ rel, recurso: elegido }); continue; }
    const candidatos = lista.filter((x) => x.s > 0 || x.autor).sort((x, y) => (y.autor - x.autor) || (y.s - x.s)).map((x) => x.r);
    dudosos.push({ rel, candidatos, cerca });
  }
  return { nuevos, dudosos, esperan };
}

export function vincular(r, rel) {
  r.archivos = [...new Set([...(r.archivos || []), rel].map(nfc))];
  r.editado = Date.now();
}

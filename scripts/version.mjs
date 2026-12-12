// Cambia el número de versión en todos lados y rehace la lista de archivos del service worker.
// Uso: node scripts/version.mjs 0.3.0
//      node scripts/version.mjs --comprobar   (no cambia nada: falla si algún archivo quedó con otra versión
//                                              o si la lista del service worker no coincide con web/)
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const raiz = new URL("..", import.meta.url).pathname;
const comprobar = process.argv[2] === "--comprobar";
const v = comprobar ? JSON.parse(readFileSync(join(raiz, "package.json"), "utf8")).version : process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(v || "")) { console.error("Uso: node scripts/version.mjs 0.3.0"); process.exit(1); }
const distintos = [];
const cambiar = (archivo, fn) => {
  const p = join(raiz, archivo);
  const antes = readFileSync(p, "utf8");
  const despues = fn(antes);
  if (comprobar) { if (antes !== despues) distintos.push(archivo); return; }
  writeFileSync(p, despues); console.log("·", archivo);
};

cambiar("package.json", (s) => s.replace(/"version": "[^"]+"/, `"version": "${v}"`));
cambiar("src-tauri/tauri.conf.json", (s) => s.replace(/"version": "[^"]+"/, `"version": "${v}"`));
cambiar("src-tauri/Cargo.toml", (s) => s.replace(/^version = "[^"]+"/m, `version = "${v}"`));
cambiar("src-tauri/Cargo.lock", (s) => s.replace(/(name = "paideia"\nversion = )"[^"]+"/, `$1"${v}"`));
cambiar("web/js/nucleo.js", (s) => s.replace(/export const VERSION = "[^"]+";/, `export const VERSION = "${v}";`));
cambiar("web/index.html", (s) => s.replace(/\?v=[\d.]+/g, `?v=${v}`));
for (const r of ["revisor/avisar.mjs", "revisor/novedades.mjs"]) cambiar(r, (s) => s.replace(/export const VERSION = "[^"]+";/, `export const VERSION = "${v}";`));

// Todo lo de web/ menos el propio service worker y los íconos grandes (solo los usa la instalación).
// enlaces.json lo genera la publicación semanal: se pide siempre a la red.
const fuera = new Set(["sw.js", "enlaces.json", "img/icono-1024.png", "img/icono-512.png", "img/icono-maskable-512.png"]);
const web = join(raiz, "web");
const lista = [];
(function recorrer(dir) {
  for (const n of readdirSync(dir).sort()) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) recorrer(p);
    else {
      const r = relative(web, p).split("\\").join("/");
      if (!fuera.has(r) && !/(^|\/)\.|LICENSE|LEEME\.md$/.test(r)) lista.push(r);
    }
  }
})(web);
cambiar("web/sw.js", (s) => s
  .replace(/const CACHE = "paideia-v[^"]+";/, `const CACHE = "paideia-v${v}";`)
  .replace(/const ARCHIVOS = \[[\s\S]*?\];/, `const ARCHIVOS = [\n  "./",\n${lista.map((x) => `  "${x}"`).join(",\n")}\n];`));
if (comprobar) {
  if (distintos.length) { console.error(`Versión ${v}: no coinciden ${distintos.join(", ")}. Corre node scripts/version.mjs ${v}`); process.exit(1); }
  console.log(`Versión ${v} igual en todos lados · ${lista.length} archivos en la caché sin internet.`);
} else console.log(`Versión ${v} · ${lista.length} archivos en la caché sin internet.`);

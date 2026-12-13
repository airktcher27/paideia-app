// Pruebas en un navegador de verdad (Chromium sin pantalla), para GitHub Actions.
// 1) Recorre todas las vistas en el PC y en el celular sin errores de JavaScript.
// 2) Dos dispositivos se sincronizan con un GitHub de mentira (todo queda en memoria).
// 3) Una tarjeta de imagen con zonas se crea dibujando con el ratón y se repasa.
// Uso: npm install --no-save playwright && npx playwright install --with-deps chromium && node pruebas/navegador-ci.mjs
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { chromium } from "playwright";

const WEB = fileURLToPath(new URL("../web/", import.meta.url));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".md": "text/markdown", ".wasm": "application/wasm", ".webmanifest": "application/manifest+json" };

const servidor = createServer(async (req, res) => {
  const ruta = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  const archivo = join(WEB, ruta.endsWith("/") ? `${ruta}index.html` : ruta);
  try {
    const cuerpo = await readFile(archivo);
    res.writeHead(200, { "Content-Type": TIPOS[extname(archivo)] || "application/octet-stream" });
    res.end(cuerpo);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${servidor.address().port}/`;

// ---------- GitHub de mentira: un archivo, con sha y ETag ----------
const remoto = { sha: null, texto: null, n: 0, subidas: 0, condicionales: 0 };
async function github(route) {
  const req = route.request();
  const url = new URL(req.url());
  const p = url.pathname;
  const json = (status, cuerpo, headers = {}) => route.fulfill({ status, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "ETag", ...headers }, body: cuerpo === undefined ? "" : JSON.stringify(cuerpo) });
  if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, PUT, POST, PATCH" } });
  if (p.endsWith("/contents/datos.enc.json")) {
    if (req.method() === "GET") {
      if (!remoto.sha) return json(404, { message: "Not Found" });
      const etag = `"${remoto.sha}"`;
      if (req.headers()["if-none-match"] === etag) { remoto.condicionales++; return json(304, undefined, { ETag: etag }); }
      return json(200, { sha: remoto.sha, encoding: "base64", content: Buffer.from(remoto.texto).toString("base64") }, { ETag: etag });
    }
    if (req.method() === "PUT") {
      const b = JSON.parse(req.postData());
      if ((b.sha || null) !== remoto.sha) return json(409, { message: "sha does not match" });
      remoto.texto = Buffer.from(b.content, "base64").toString("utf8");
      remoto.sha = `s${++remoto.n}`;
      remoto.subidas++;
      return json(200, { content: { sha: remoto.sha } });
    }
  }
  if (p.endsWith("/git/refs/heads/main")) return json(200, { object: { sha: "c1" } });
  if (p.endsWith("/commits")) return json(200, []);
  if (/^\/repos\/[^/]+\/[^/]+$/.test(p)) return json(200, { size: 10 });
  return json(404, { message: "Not Found" });
}

// ---------- una imagen de 400 × 300 para la tarjeta con zonas ----------
function png(ancho, alto) {
  const crc = (buf) => { let c = ~0; for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
  const trozo = (tipo, datos) => { const t = Buffer.from(tipo); const l = Buffer.alloc(4); l.writeUInt32BE(datos.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([t, datos]))); return Buffer.concat([l, t, datos, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(ancho, 0); ihdr.writeUInt32BE(alto, 4); ihdr[8] = 8; ihdr[9] = 2;
  const filas = [];
  for (let y = 0; y < alto; y++) { const f = Buffer.alloc(1 + ancho * 3); for (let x = 0; x < ancho; x++) { f[1 + x * 3] = (x * 255 / ancho) | 0; f[2 + x * 3] = (y * 255 / alto) | 0; f[3 + x * 3] = 160; } filas.push(f); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo("IHDR", ihdr), trozo("IDAT", deflateSync(Buffer.concat(filas))), trozo("IEND", Buffer.alloc(0))]);
}

const errores = [];
const fallas = [];
const esperar = (pg, ms) => pg.waitForTimeout(ms);
function vigilar(pg, nombre) {
  pg.on("pageerror", (e) => errores.push(`${nombre}: ${e.message}`));
  pg.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (/Failed to load resource|net::ERR_|ERR_FAILED|blocked by CORS|127\.0\.0\.1:47820/.test(t)) return; // lo de afuera está bloqueado a propósito
    errores.push(`${nombre} (consola): ${t}`);
  });
}
function comprobar(condicion, texto) {
  if (condicion) console.log(`  ok · ${texto}`);
  else { console.log(`  FALLA · ${texto}`); fallas.push(texto); }
}

async function contexto(navegador, opciones = {}) {
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 860 }, locale: "es-CO", serviceWorkers: "block", ...opciones });
  // Nada sale a internet: GitHub es el de mentira y lo demás (letras, CDN, Eco) se bloquea.
  await ctx.route((url) => !url.href.startsWith(BASE), (route) => (route.request().url().startsWith("https://api.github.com/") ? github(route) : route.abort()));
  return ctx;
}

async function abrir(pg) {
  await pg.goto(BASE, { waitUntil: "load" });
  await pg.waitForSelector("#vista", { state: "attached" });
  await esperar(pg, 400);
}

async function rutasIniciales(pg) {
  await pg.click('[data-accion="semillas"]');
  await pg.waitForSelector(".lista-semillas");
  await pg.click("#dialogo .dialogo-pie .primario");
  await esperar(pg, 800);
}

const VISTAS = ["hoy", "rutas", "recursos", "recursos/bandeja", "areas", "repaso", "glosario", "mapa", "linea", "progreso", "semana", "novedades", "bocetos"];
async function recorrer(pg, nombre) {
  for (const v of VISTAS) {
    await pg.goto(`${BASE}#${v}`);
    await esperar(pg, 250);
    const vacia = await pg.evaluate(() => !document.querySelector("#vista")?.innerHTML.trim());
    comprobar(!vacia, `${nombre}: #${v} se pinta`);
  }
  // Una ruta, su primer paso y una ficha.
  await pg.goto(`${BASE}#rutas`); await esperar(pg, 250);
  const ruta = await pg.getAttribute(".rejilla a.tarjeta", "href");
  await pg.goto(`${BASE}${ruta}`); await esperar(pg, 300);
  comprobar(await pg.isVisible(".paso"), `${nombre}: la ruta muestra sus pasos`);
  await pg.goto(`${BASE}#recursos/todos`); await esperar(pg, 250);
  await pg.click(".recurso"); await esperar(pg, 300);
  await pg.keyboard.press("Escape");
  await pg.click("#boton-ajustes"); await esperar(pg, 300);
  comprobar(await pg.isVisible("#ajustes-sync"), `${nombre}: Ajustes abre`);
  await pg.keyboard.press("Escape");
}

async function conectar(pg, { nueva }) {
  await pg.click("#boton-ajustes");
  await pg.waitForSelector("#ajustes-sync");
  await pg.fill('#dialogo [name="usuario"]', "alguien");
  await pg.fill('#dialogo [name="repo"]', "paideia-datos");
  await pg.fill('#dialogo [name="token"]', "token-de-prueba");
  await pg.click('#dialogo [data-ajuste="conectar"]');
  await pg.waitForSelector('#dialogo-2 [name="c"]');
  await pg.fill('#dialogo-2 [name="c"]', "una contraseña larga");
  if (nueva) await pg.fill('#dialogo-2 [name="c2"]', "una contraseña larga");
  await pg.click('#dialogo-2 .dialogo-pie .primario');
  await pg.waitForFunction(() => document.querySelector("#boton-sync")?.dataset.estado === "sincronizado", null, { timeout: 30000 });
  await pg.keyboard.press("Escape");
}

const cuenta = (pg, que) => pg.evaluate((q) => document.querySelectorAll(q).length, que);

const navegador = await chromium.launch();
try {
  console.log("Vistas en el PC");
  const a = await contexto(navegador);
  const pa = await a.newPage();
  vigilar(pa, "PC");
  await abrir(pa);
  await rutasIniciales(pa);
  await recorrer(pa, "PC");

  console.log("Vistas en el celular");
  const m = await contexto(navegador, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const pm = await m.newPage();
  vigilar(pm, "celular");
  await abrir(pm);
  await rutasIniciales(pm);
  await recorrer(pm, "celular");
  await m.close();

  console.log("Imagen con zonas");
  await pa.goto(`${BASE}#repaso`); await esperar(pa, 300);
  await pa.click('[data-accion="nueva-tarjeta"]');
  await pa.click("#dialogo [data-oclusion]");
  await pa.setInputFiles('#dialogo [name="archivo"]', { name: "lamina.png", mimeType: "image/png", buffer: png(400, 300) });
  await pa.waitForSelector("#dialogo [data-lienzo] img");
  await esperar(pa, 300);
  const caja = await (await pa.$("#dialogo [data-lienzo] img")).boundingBox();
  for (const [x0, y0] of [[0.1, 0.1], [0.55, 0.5]]) {
    await pa.mouse.move(caja.x + caja.width * x0, caja.y + caja.height * y0);
    await pa.mouse.down();
    await pa.mouse.move(caja.x + caja.width * (x0 + 0.25), caja.y + caja.height * (y0 + 0.2), { steps: 6 });
    await pa.mouse.up();
    await pa.fill('#dialogo [name="etiqueta"]', x0 < 0.5 ? "hipocampo" : "amígdala");
  }
  comprobar((await cuenta(pa, "#dialogo .zona-oclusion")) === 2, "se dibujan dos zonas");
  await pa.check('#dialogo [name="porZona"]');
  await pa.click("#dialogo .dialogo-pie .primario");
  await esperar(pa, 500);
  await pa.goto(`${BASE}#repaso`); await esperar(pa, 300);
  comprobar((await pa.locator(".recurso .portada", { hasText: "▦" }).count()) === 2, "quedan dos tarjetas, una por zona");

  console.log("Sincronizar dos dispositivos");
  await conectar(pa, { nueva: true });
  comprobar(remoto.subidas >= 1, "el PC sube sus datos cifrados");
  comprobar(!/hipocampo|Psicolog/.test(remoto.texto || ""), "lo que se sube va cifrado");
  const rutasPC = await (async () => { await pa.goto(`${BASE}#rutas`); await esperar(pa, 300); return cuenta(pa, ".rejilla a.tarjeta"); })();

  const b = await contexto(navegador, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const pb = await b.newPage();
  vigilar(pb, "celular 2");
  await abrir(pb);
  await conectar(pb, { nueva: false });
  await pb.goto(`${BASE}#rutas`); await esperar(pb, 500);
  comprobar((await cuenta(pb, ".rejilla a.tarjeta")) === rutasPC && rutasPC > 0, `el celular recibe las ${rutasPC} rutas`);
  await pb.goto(`${BASE}#repaso`); await esperar(pb, 300);
  comprobar((await pb.locator(".recurso .portada", { hasText: "▦" }).count()) === 2, "y las tarjetas con zonas");

  // Un cambio en el celular llega al PC.
  const subidasAntes = remoto.subidas;
  await pb.click('[data-accion="nueva-tarjeta"]');
  await pb.fill('#dialogo [name="frente"]', "Tarjeta hecha en el celular");
  await pb.fill('#dialogo [name="reverso"]', "sí");
  await pb.click("#dialogo .dialogo-pie .primario");
  await pb.waitForFunction(() => document.querySelector("#boton-sync")?.dataset.estado === "sincronizado", null, { timeout: 30000 });
  await esperar(pb, 4500); // la subida espera 3 s después del último cambio
  comprobar(remoto.subidas > subidasAntes, "el celular sube su cambio");
  await pa.click("#boton-sync");
  await esperar(pa, 1500);
  await pa.waitForFunction(() => document.querySelector("#boton-sync")?.dataset.estado === "sincronizado", null, { timeout: 30000 });
  await pa.goto(`${BASE}#repaso`); await esperar(pa, 400);
  comprobar((await pa.locator(".recurso-titulo", { hasText: "Tarjeta hecha en el celular" }).count()) === 1, "el PC recibe la tarjeta del celular");

  // Sin cambios en ningún lado, la siguiente sincronización no vuelve a bajar el archivo.
  const condicionalesAntes = remoto.condicionales;
  await pa.click("#boton-sync"); await esperar(pa, 1500);
  comprobar(remoto.condicionales > condicionalesAntes, "si nada cambió, GitHub responde 304 y no se baja de nuevo");
  await b.close();
  await a.close();
} catch (e) {
  fallas.push(`la prueba se detuvo: ${e.message}`);
  console.log(e);
} finally {
  await navegador.close();
  servidor.close();
}

if (errores.length) { console.log("\nErrores de JavaScript:"); for (const e of errores) console.log(`  ${e}`); }
if (fallas.length || errores.length) {
  console.log(`\n${fallas.length} comprobaciones fallaron y hubo ${errores.length} errores.`);
  process.exit(1);
}
console.log("\nnavegador: ok");

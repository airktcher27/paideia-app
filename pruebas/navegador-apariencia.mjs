// 0.10 · Apariencia en un Chromium de verdad (GitHub Actions): los 6 estilos en claro, oscuro y negro,
// Sobrio en varios tonos, los tres niveles de movimiento y la app sin internet (service worker).
// Guarda capturas en pruebas/capturas/ para mirarlas a ojo. Falla si hay errores de JavaScript.
// Uso: npm install --no-save playwright && node pruebas/navegador-apariencia.mjs
import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const WEB = fileURLToPath(new URL("../web/", import.meta.url));
const CAPTURAS = fileURLToPath(new URL("./capturas/", import.meta.url));
await mkdir(CAPTURAS, { recursive: true });
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".md": "text/markdown", ".wasm": "application/wasm", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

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

const errores = [];
const fallas = [];
const esperar = (pg, ms) => pg.waitForTimeout(ms);
function vigilar(pg, nombre) {
  pg.on("pageerror", (e) => errores.push(`${nombre}: ${e.message}`));
  pg.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (/Failed to load resource|net::ERR_|ERR_FAILED|ERR_INTERNET_DISCONNECTED/.test(t)) return;
    errores.push(`${nombre} (consola): ${t}`);
  });
}
function comprobar(condicion, texto) {
  if (condicion) console.log(`  ok · ${texto}`);
  else { console.log(`  FALLA · ${texto}`); fallas.push(texto); }
}
async function contexto(navegador, opciones = {}) {
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 860 }, locale: "es-CO", serviceWorkers: "block", ...opciones });
  await ctx.route((url) => !url.href.startsWith(BASE), (route) => route.abort());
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
async function ajustes(pg, fn) {
  await pg.click("#boton-ajustes");
  await pg.waitForSelector("#opciones-estilo");
  await fn();
  await esperar(pg, 450);
  await pg.keyboard.press("Escape");
  await esperar(pg, 300);
}
const foto = (pg, nombre) => pg.screenshot({ path: `${CAPTURAS}${nombre}.png` });
const raiz = (pg) => pg.evaluate(() => { const r = document.documentElement; const cs = getComputedStyle(r); return { estilo: r.dataset.estilo, modo: r.dataset.modo, tono: r.dataset.tono, mov: r.dataset.movimiento, bg: cs.getPropertyValue("--bg").trim(), rail: cs.getPropertyValue("--rail").trim() }; });

const ESTILOS = ["sereno", "daylight", "panel", "gatitos", "tinta", "sobrio"];
const MODOS = ["claro", "oscuro", "negro"];

const navegador = await chromium.launch();
try {
  const a = await contexto(navegador);
  const pa = await a.newPage();
  vigilar(pa, "PC");
  await abrir(pa);
  await rutasIniciales(pa);
  await pa.goto(`${BASE}#rutas`); await esperar(pa, 300);
  const rutaHref = await pa.getAttribute(".rejilla a.tarjeta", "href");

  console.log("Estilos × modos");
  const fondos = new Set();
  for (const estilo of ESTILOS) {
    for (const modo of MODOS) {
      await pa.goto(`${BASE}#hoy`); await esperar(pa, 250);
      await ajustes(pa, async () => {
        await pa.click(`#opciones-estilo button[data-estilo="${estilo}"]`);
        await esperar(pa, 200);
        await pa.click(`#opciones-tema button[data-tema="${modo}"]`);
        await esperar(pa, 200);
        const tonoVisible = await pa.isVisible("#fila-tono");
        comprobar(tonoVisible === (estilo === "sobrio"), `${estilo}/${modo}: la fila Tono ${estilo === "sobrio" ? "aparece" : "no aparece"}`);
        comprobar(await pa.isVisible("#opciones-movimiento .ap-opcion"), `${estilo}/${modo}: la fila Movimiento tiene botones`);
      });
      const r = await raiz(pa);
      comprobar(r.estilo === estilo && r.modo === modo, `${estilo}/${modo} se aplica`);
      fondos.add(r.bg);
      await foto(pa, `estilo-${estilo}-${modo}-hoy`);
      await pa.goto(`${BASE}#rutas`); await esperar(pa, 400);
      await foto(pa, `estilo-${estilo}-${modo}-rutas`);
    }
  }
  comprobar(fondos.size >= 12, `los fondos cambian entre estilos y modos (${fondos.size} distintos)`);
  const letra = await pa.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px "Plus Jakarta Sans"'); });
  comprobar(letra, "Sobrio carga su letra (Plus Jakarta Sans) desde la app");

  console.log("Sobrio en varios tonos");
  await ajustes(pa, () => pa.click('#opciones-tema button[data-tema="claro"]'));
  for (const tono of ["Azul", "Lila", "Dorado", "Grafito"]) {
    await ajustes(pa, () => pa.click(`#opciones-tono .ap-opcion:has-text("${tono}")`));
    const r = await raiz(pa);
    comprobar(r.tono === tono.toLowerCase(), `el tono ${tono} se aplica (rail ${r.rail})`);
    await pa.goto(`${BASE}#rutas`); await esperar(pa, 400);
    await foto(pa, `sobrio-tono-${tono.toLowerCase()}`);
  }

  console.log("Una ruta: índice de módulos, progreso de lectura y volver arriba");
  await pa.goto(`${BASE}${rutaHref}`); await esperar(pa, 500);
  comprobar(await pa.evaluate(() => document.body.dataset.lectura === "si"), "la ruta cuenta como lectura");
  const hayIndice = await pa.$(".indice-ruta");
  if (hayIndice) {
    const enlaces = await pa.$$eval(".indice-ruta a", (as) => as.map((x) => x.getAttribute("href")));
    await pa.click(`.indice-ruta a[href="${enlaces[enlaces.length - 1]}"]`);
    await esperar(pa, 1200);
    const enPantalla = await pa.evaluate((h) => { const r = document.querySelector(h).getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }, enlaces[enlaces.length - 1]);
    comprobar(enPantalla, "el índice lleva al último módulo");
    comprobar(await pa.evaluate(() => location.hash.startsWith("#ruta/")), "y no cambia de vista");
    await foto(pa, "ruta-indice-abajo");
  } else console.log("  (esta ruta tiene menos de 3 módulos: sin índice)");
  await pa.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await esperar(pa, 600);
  const arriba = await pa.$(".mv-arriba");
  comprobar(!!arriba, "hay botón para volver arriba");
  await foto(pa, "ruta-final");

  console.log("Movimiento: completo, suave y apagado");
  for (const nivel of ["Completo", "Suave", "Apagado"]) {
    await ajustes(pa, () => pa.click(`#opciones-movimiento .ap-opcion:has-text("${nivel}")`));
    comprobar((await raiz(pa)).mov === nivel.toLowerCase(), `movimiento ${nivel} se aplica`);
    for (const v of ["hoy", "rutas", "recursos", "repaso", "novedades"]) {
      await pa.goto(`${BASE}#${v}`); await esperar(pa, 500);
      await pa.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await esperar(pa, 500);
      const escondidos = await pa.evaluate(() => [...document.querySelectorAll("#vista .mv-aparece")].filter((x) => { const r = x.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && Number(getComputedStyle(x).opacity) < 0.5; }).length);
      comprobar(escondidos === 0, `${nivel} · #${v}: nada visible se queda transparente`);
    }
    await pa.goto(`${BASE}#hoy`); await esperar(pa, 300);
    await foto(pa, `movimiento-${nivel.toLowerCase()}`);
  }
  // El aviso (toast) se va también con el movimiento apagado.
  await a.close();

  console.log("Celular con Sobrio");
  const m = await contexto(navegador, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const pm = await m.newPage();
  vigilar(pm, "celular");
  await abrir(pm);
  await rutasIniciales(pm);
  await ajustes(pm, async () => { await pm.click('#opciones-estilo button[data-estilo="sobrio"]'); await pm.click('#opciones-tema button[data-tema="oscuro"]'); });
  await pm.goto(`${BASE}#hoy`); await esperar(pm, 400); await foto(pm, "celular-sobrio-hoy");
  await pm.goto(`${BASE}#rutas`); await esperar(pm, 400);
  await pm.goto(`${BASE}${await pm.getAttribute(".rejilla a.tarjeta", "href")}`); await esperar(pm, 600); await foto(pm, "celular-sobrio-ruta");
  await pm.evaluate(() => window.scrollTo(0, 900)); await esperar(pm, 500); await foto(pm, "celular-sobrio-ruta-abajo");
  await pm.goto(`${BASE}#ruta/no-existe`); await esperar(pm, 600); await foto(pm, "celular-ruta-que-no-existe");
  await pm.click("#boton-ajustes"); await esperar(pm, 500); await foto(pm, "celular-sobrio-ajustes");
  await m.close();

  console.log("Sin internet");
  const s = await navegador.newContext({ viewport: { width: 1280, height: 860 }, locale: "es-CO", serviceWorkers: "allow" });
  const ps = await s.newPage();
  vigilar(ps, "sin internet");
  await ps.goto(BASE, { waitUntil: "load" });
  await ps.evaluate(async () => { localStorage.setItem("apps:estilo", "sobrio"); await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready; });
  await ps.reload({ waitUntil: "load" }); await esperar(ps, 800);
  const cache = await ps.evaluate(async () => { const k = await caches.keys(); const c = await caches.open(k.find((x) => x.startsWith("paideia-v"))); const ls = (await c.keys()).map((r) => new URL(r.url).pathname); return { k, sobrio: ls.some((p) => p.endsWith("fuentes-sobrio.css")), mov: ls.some((p) => p.endsWith("js/movimiento.js")), letra: ls.some((p) => p.includes("plus-jakarta")) }; });
  comprobar(cache.k.includes("paideia-v0.10.0"), `caché paideia-v0.10.0 (${cache.k.join(", ")})`);
  comprobar(cache.sobrio && cache.mov && cache.letra, "Sobrio, el movimiento y su letra quedan guardados para usar sin internet");
  await s.setOffline(true);
  await ps.reload({ waitUntil: "load" }); await esperar(ps, 1000);
  comprobar(await ps.evaluate(() => !!document.querySelector("#vista")?.innerHTML.trim() && !!window.Movimiento && !!window.Apariencia), "sin internet la app abre con Sobrio y el movimiento");
  await foto(ps, "sin-internet");
  await s.close();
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
console.log("\napariencia: ok");

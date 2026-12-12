// Permite abrir Paideia sin internet (solo en la versión web; la app nativa ya trae sus archivos).
// Siempre intenta traer la versión nueva primero.
const CACHE = "paideia-v0.7.0";
const ARCHIVOS = [
  "./",
  "css/estilos.css",
  "css/gatitos.css",
  "css/temas.css",
  "cuadernos/ajuste-alfa.py",
  "cuadernos/dados.py",
  "cuadernos/deteccion-senales.py",
  "cuadernos/rescorla-wagner.py",
  "cuadernos/tiempos-reaccion.py",
  "img/gatos/bolsa-sticker.webp",
  "img/gatos/frasco-sticker.webp",
  "img/icono-192.png",
  "img/icono.svg",
  "index.html",
  "js/app.js",
  "js/aprendizaje.js",
  "js/archivos.js",
  "js/citas.js",
  "js/comun/crypto.js",
  "js/comun/documento.js",
  "js/comun/errors.js",
  "js/comun/forgejo.js",
  "js/comun/github.js",
  "js/comun/merge.js",
  "js/comun/store.js",
  "js/comun/sync.js",
  "js/eco.js",
  "js/enlaces.js",
  "js/estudio.js",
  "js/koreader.js",
  "js/linea.js",
  "js/mapa.js",
  "js/metadatos.js",
  "js/modelo.js",
  "js/novedades.js",
  "js/nucleo.js",
  "js/plataforma.js",
  "js/python.js",
  "js/registros.js",
  "js/rescorla.js",
  "js/rutas-md.js",
  "js/semana.js",
  "js/semillas.js",
  "js/ui.js",
  "js/vendor/jspsych/LEEME.txt",
  "js/vendor/jspsych/jspsych.css",
  "js/vendor/jspsych/jspsych.min.js",
  "js/vendor/jspsych/plugin-html-button-response.min.js",
  "js/vendor/jspsych/plugin-html-keyboard-response.min.js",
  "js/vendor/pdfjs/pdf.min.mjs",
  "js/vendor/pdfjs/pdf.worker.min.mjs",
  "js/vendor/sqljs/LEEME.txt",
  "js/vendor/sqljs/sql-wasm.js",
  "js/vendor/sqljs/sql-wasm.wasm",
  "js/vendor/ts-fsrs.mjs",
  "js/vistas/areas.js",
  "js/vistas/bocetos.js",
  "js/vistas/citas.js",
  "js/vistas/cuaderno.js",
  "js/vistas/eco.js",
  "js/vistas/extras.js",
  "js/vistas/ficha.js",
  "js/vistas/glosario.js",
  "js/vistas/hoy.js",
  "js/vistas/koreader.js",
  "js/vistas/leccion.js",
  "js/vistas/lector.js",
  "js/vistas/lecturas.js",
  "js/vistas/linea.js",
  "js/vistas/mapa.js",
  "js/vistas/novedades.js",
  "js/vistas/paleta.js",
  "js/vistas/paso.js",
  "js/vistas/progreso.js",
  "js/vistas/recursos.js",
  "js/vistas/repaso.js",
  "js/vistas/rutas.js",
  "js/vistas/semana.js",
  "js/vistas/sintesis.js",
  "js/zip.js",
  "manifest.webmanifest",
  "rutas/artes-1.md",
  "rutas/artes-2.md",
  "rutas/artes-3.md",
  "rutas/artes-4.md",
  "rutas/cbs-1.md",
  "rutas/cbs-2.md",
  "rutas/cbs-3.md",
  "rutas/cbs-4.md",
  "rutas/filosofia-1.md",
  "rutas/filosofia-2.md",
  "rutas/filosofia-3.md",
  "rutas/filosofia-4.md",
  "rutas/historia-1.md",
  "rutas/historia-2.md",
  "rutas/historia-3.md",
  "rutas/historia-4.md",
  "rutas/idiomas-1.md",
  "rutas/idiomas-2.md",
  "rutas/idiomas-3.md",
  "rutas/idiomas-4.md",
  "rutas/literatura-1.md",
  "rutas/literatura-2.md",
  "rutas/literatura-3.md",
  "rutas/literatura-4.md",
  "rutas/politica-1.md",
  "rutas/politica-2.md",
  "rutas/politica-3.md",
  "rutas/politica-4.md",
  "rutas/programacion-1.md",
  "rutas/programacion-2.md",
  "rutas/programacion-3.md",
  "rutas/programacion-4.md",
  "rutas/psicologia-1.md",
  "rutas/psicologia-10.md",
  "rutas/psicologia-2.md",
  "rutas/psicologia-3.md",
  "rutas/psicologia-4.md",
  "rutas/psicologia-5.md",
  "rutas/psicologia-6.md",
  "rutas/psicologia-7.md",
  "rutas/psicologia-8.md",
  "rutas/psicologia-9.md"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

// Todas tus apps comparten el mismo origen (airktcher27.github.io): solo se borran las cachés viejas de ESTA app.
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k.startsWith("paideia-")).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // APIs externas: nunca se cachean
  e.respondWith(
    fetch(e.request.url, { cache: "no-cache" })
      .then((r) => {
        const copia = r.clone();
        if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, copia));
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

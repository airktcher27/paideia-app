// Permite abrir Paideia sin internet (solo en la versión web; la app nativa ya trae sus archivos).
// Siempre intenta traer la versión nueva primero.
const CACHE = "paideia-v0.3.1";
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
  "js/comun/crypto.js",
  "js/comun/documento.js",
  "js/comun/errors.js",
  "js/comun/forgejo.js",
  "js/comun/github.js",
  "js/comun/merge.js",
  "js/comun/store.js",
  "js/comun/sync.js",
  "js/estudio.js",
  "js/linea.js",
  "js/metadatos.js",
  "js/modelo.js",
  "js/novedades.js",
  "js/nucleo.js",
  "js/plataforma.js",
  "js/python.js",
  "js/registros.js",
  "js/rescorla.js",
  "js/rutas-md.js",
  "js/semillas.js",
  "js/ui.js",
  "js/vendor/jspsych/LEEME.txt",
  "js/vendor/jspsych/jspsych.css",
  "js/vendor/jspsych/jspsych.min.js",
  "js/vendor/jspsych/plugin-html-button-response.min.js",
  "js/vendor/jspsych/plugin-html-keyboard-response.min.js",
  "js/vendor/ts-fsrs.mjs",
  "js/vistas/areas.js",
  "js/vistas/bocetos.js",
  "js/vistas/cuaderno.js",
  "js/vistas/extras.js",
  "js/vistas/ficha.js",
  "js/vistas/glosario.js",
  "js/vistas/hoy.js",
  "js/vistas/leccion.js",
  "js/vistas/linea.js",
  "js/vistas/novedades.js",
  "js/vistas/paso.js",
  "js/vistas/progreso.js",
  "js/vistas/recursos.js",
  "js/vistas/repaso.js",
  "js/vistas/rutas.js",
  "js/zip.js",
  "manifest.webmanifest",
  "rutas/artes.md",
  "rutas/cbs.md",
  "rutas/filosofia.md",
  "rutas/historia.md",
  "rutas/idiomas.md",
  "rutas/literatura.md",
  "rutas/politica.md",
  "rutas/programacion.md",
  "rutas/psicologia.md"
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

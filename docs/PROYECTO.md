# Paideia · guía para retomar el proyecto

Léela antes de trabajar en Paideia (personas o asistentes). Explica qué es, cómo está armada, cómo se publica y qué está pendiente. Las decisiones con su porqué están en [DECISIONES.md](DECISIONES.md) y el historial por versión en [CAMBIOS.md](CAMBIOS.md). El README tiene la guía de uso y de publicación paso a paso.

## Qué es

Un centro de aprendizaje profundo por áreas (Filosofía, Psicología, Artes, Historia, Política, Programación, CBS, Idiomas/Portugués, Literatura). Reúne recursos (libros, artículos, videos, cursos) y los ordena en **rutas progresivas**: 9 series (4 partes cada una; Psicología tiene 10), 42 rutas, unos 1150 pasos, de principiante a muy avanzado. Alrededor de las rutas hay repaso con tarjetas (FSRS), glosario y mapa de conceptos, fichas de lectura con citas APA y BibTeX, el puente con KOReader (tiempo de lectura y subrayados), resumen de la semana, línea de tiempo común, bocetos, progreso, novedades semanales, cuadernos de Python y lecciones interactivas de CBS.

Sin metas ni rachas: solo un calendario de constancia. Sin servidor propio: los datos viven en cada equipo y se sincronizan cifrados con un repo privado de GitHub.

## Dónde corre

| Plataforma | Cómo | Se actualiza |
| --- | --- | --- |
| Web | GitHub Pages desde `web/` (workflow `pages.yml` en cada push a `main`) | Sola, al recargar (service worker con versión) |
| Windows y Linux | Tauri 2 (`src-tauri/`), instaladores en Releases | Actualizador de Tauri con `latest.json` firmado |
| Android | Tauri 2, APK en Releases | Obtainium leyendo los Releases |

Repos: `airktcher27/paideia-app` (código, **público**) y `airktcher27/paideia-datos` (datos cifrados, privado).

## Cómo está armada

- `web/` es toda la app (HTML, CSS y módulos JS sin compilación). Tauri la empaqueta tal cual (`frontendDist: ../web`).
  - `js/nucleo.js` estado, preferencias por equipo (localStorage `paideia:*`), utilidades. `VERSION` vive aquí.
  - `js/modelo.js` datos y reglas: rutas, pasos, recursos, progreso, importar de Biblioteca, actualizar rutas a su versión nueva (`actualizarRutaDesde`, huella `firmaRuta`).
  - `js/rutas-md.js` formato Markdown de rutas (leer y escribir). `js/semillas.js` lista de las 42 rutas iniciales (`web/rutas/*.md`); cada serie dice cuántas partes tiene (4 por defecto).
  - `js/archivos.js` empareja archivos de lectura con recursos. `js/vistas/lecturas.js` el diálogo y los botones «Abrir PDF».
  - `js/koreader.js` KOReader: lector de tablas Lua (metadatos `.sdr`), subrayados (formato `annotations` y el viejo `highlight`), estadísticas de `statistics.sqlite3` con sql.js (`vendor/sqljs/`), emparejar libros con recursos (md5 → `doc_path` → nombre de archivo → título exacto) y sesiones `origen: "koreader"` con id `ko-<md5>-<fecha>` (idempotentes; solo crecen). `js/vistas/koreader.js` el diálogo, la carpeta por equipo (`paideia:carpetaKoreader`) y la importación al abrir (escritorio).
  - `js/semana.js` resumen de una semana (lunes a domingo) y la colección `semanas` (id = lunes, con la reflexión). `js/vistas/semana.js` la vista `#semana[/lunes]` y el aviso de Hoy.
  - `js/mapa.js` grafo del glosario (relaciones, mismo recurso, recursos como nodos) y disposición Fruchterman-Reingold con semilla fija; `js/vistas/mapa.js` el SVG con zoom, arrastre, filtros y detalle.
  - `js/eco.js` buscar por idea con Eco: primero Eco en el PC (`127.0.0.1:47820`, solo escritorio); si no, el índice del celular que Eco sube cifrado a `eco-datos` (`movil/manifiesto.enc.json` y 64 partes `movil/NN.enc.json`, una sola sal, vectores int8 con escala por trozo). Las partes se guardan en IndexedDB (`paideia-eco`) por huella y solo se bajan las que cambian; la pregunta se vuelve vector con Transformers.js (`Xenova/multilingual-e5-small`, q8, prefijo `query: `). Búsqueda híbrida (coseno + palabras, mezcladas con RRF) en funciones puras probadas con una muestra cifrada por el código de Eco (`pruebas/eco-muestra.json`). La configuración (usuario, repo, token de solo lectura, contraseña) es del equipo (`localStorage paideia:eco`), no se sincroniza. `js/vistas/eco.js` la vista `#eco/<pregunta>`.
  - `js/citas.js` autores (nombres, instituciones, varios autores), referencia APA 7 en partes con cursiva, cita en el texto, BibTeX con claves únicas. `js/vistas/citas.js` el diálogo Citar y Exportar BibTeX.
  - `js/plataforma.js` todo lo que difiere entre web, escritorio y Android (http sin CORS, actualizador, archivos, pantalla completa con F11).
  - `js/comun/` módulo de sincronización compartido con las otras apps (cifrado AES-GCM, mezcla registro por registro). Ver su `LEEME.md`; se copia idéntico entre apps.
  - `js/vistas/*` una vista por sección. `js/python.js` Pyodide; `js/rescorla.js` y `vistas/leccion.js` lecciones de CBS; `vendor/` jsPsych.
- `src-tauri/` la app nativa.
  - `src/lib.rs` plugins (opener, http; updater y process solo en escritorio) y los comandos propios `listar_lecturas`, `abrir_lectura`, `buscar_koreader` y `leer_koreader` (escritorio; los de KOReader solo leen dentro de la carpeta elegida, hasta 8 niveles y 256 MB por archivo).
  - `plugins/tauri-plugin-lecturas/` plugin propio para Android (Kotlin): elegir carpeta con el selector del sistema, listarla y abrir archivos.
  - `capabilities/` permisos: `default.json`, `escritorio.json` (updater y pantalla completa), `android.json` (plugin de lecturas).
- `revisor/` scripts de GitHub Actions: `avisar.mjs` (aviso de repaso por ntfy, cada hora) y `novedades.mjs` (papers de OpenAlex y videos de YouTube, domingos).
- `.github/workflows/` `pages.yml` (pruebas y web), `release.yml` (instaladores y APK al crear una etiqueta), `avisar.yml`, `novedades.yml`.
- `pruebas/` pruebas de Node (`npm run probar`) y de navegador con Playwright (`python3 pruebas/navegador*.py`). Las de navegador simulan Tauri cuando hace falta.
- `scripts/version.mjs` sube la versión en todos los lugares a la vez (package.json, tauri.conf, Cargo, nucleo, index.html, sw.js, revisor).

## Datos

Cada cosa es un registro con colección e id (`rutas`, `recursos`, `tarjetas`, `conceptos`, `fichas`, `linea`, `novedades`, `semanas`, …). La mezcla gana por registro, así que editar cosas distintas en dos equipos no choca. Lo que es de un solo equipo (la carpeta de lecturas, filtros, tema) va en preferencias locales, no en los datos.

Rutas iniciales: cada ruta agregada guarda `semilla` (p. ej. `cbs-1`) y `semillaFirma`. Si el archivo de la semilla cambia en una versión nueva, la ruta muestra **Actualizar**, que conserva el avance de los pasos que siguen.

Archivos de lectura: cada recurso puede tener `archivos`, rutas relativas a la carpeta de lecturas (`CBS/Parte 1/Autor - Título.pdf`), en NFC. La carpeta se elige en cada equipo (escritorio: ruta escrita; Android: permiso del selector, guardado como `content://`).

## Publicar una versión

1. Cambios y pruebas: `npm run probar` y las pruebas de navegador que toquen.
2. `node scripts/version.mjs X.Y.Z` (siempre antes de etiquetar).
3. Commit y push a `main`: la web se publica sola.
4. Crear la etiqueta `vX.Y.Z` en GitHub (la crea Mateo; desde los chats no se pueden empujar etiquetas). `release.yml` se detiene si la etiqueta no coincide con la versión del código.
5. El flujo arma Windows (.exe, .msi), Linux (.AppImage, .deb, .rpm), Android (.apk) y `latest.json` firmado.

Secretos del repo: `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, `TAURI_UPDATER_PUBKEY`, `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `PAIDEIA_TOKEN`, `PAIDEIA_CLAVE`. Nunca se suben llaves ni keystores al repo.

## Cómo trabajar desde un chat

- En los chats no siempre se puede bajar Chrome para Playwright; en ese caso, además de `npm run probar`, se puede montar las vistas con jsdom (simulando `showModal`) para una prueba de humo.
- Clonar el repo, trabajar en una copia (las pruebas de navegador buscan la app en `/home/claude/paideia/web`: un enlace simbólico al clon basta) y sincronizar al clon antes de cada commit; correr las pruebas antes de subir.
- El repo es público: nada personal en él (rutas de carpetas del usuario, su lista de libros, datos de Biblioteca). La muestra de Biblioteca para pruebas vive solo en `pruebas/datos/`, que está en `.gitignore`.
- Para Android no hay SDK en el entorno de los chats: la parte Kotlin solo se compila en GitHub Actions al etiquetar. Revisar el resultado del trabajo `android` después de cada etiqueta que la toque.
- Al cambiar algo importante, actualizar este archivo, `DECISIONES.md` y `CAMBIOS.md` en el mismo commit.

## Pendiente e ideas

- Agregar una ruta, una parte o una serie nueva: el archivo en `web/rutas/`, la serie en `js/semillas.js` (con su número de partes si no son 4), la lista de `sw.js` y los conteos de `pruebas/modelo.test.mjs`. Si cambia la numeración de una serie, avisar al usuario: sus archivos de lectura están en carpetas `Área/Parte N`.

- Fase 4 hecha en la 0.7 con Eco (app aparte, repo privado `eco-app`): buscar por idea y su servidor MCP viven en Eco; Paideia le pregunta o usa su índice del celular. El modelo en el celular (Transformers.js) no se pudo probar desde los chats (no hay acceso a la CDN ni a Hugging Face): revisar la primera búsqueda en Android.
- KOReader: los respaldos comprimidos en .zip no se leen todavía; en Android y la web solo se elige `statistics.sqlite3` (los subrayados automáticos son de escritorio). Falta saber dónde y cómo guarda la Estación del lector su respaldo.
- Ideas que quedaron de la lista de diciembre: casos clínicos para practicar, síntesis al cerrar cada parte, revisión semanal de enlaces rotos, leer el PDF dentro de Paideia.
- La Estación del lector (app aparte, en Python) podría enviar al lector los PDFs de los pasos activos; los subrayados y el tiempo ya vuelven por la carpeta de KOReader (0.6).
- Posible migración a un NAS o una Raspberry Pi (ver README, «Migrar»).

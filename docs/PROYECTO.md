# Paideia · guía para retomar el proyecto

Léela antes de trabajar en Paideia (personas o asistentes). Explica qué es, cómo está armada, cómo se publica y qué está pendiente. Las decisiones con su porqué están en [DECISIONES.md](DECISIONES.md) y el historial por versión en [CAMBIOS.md](CAMBIOS.md). El README tiene la guía de uso y de publicación paso a paso.

## Qué es

Un centro de aprendizaje profundo por áreas (Filosofía, Psicología, Artes, Historia, Política, Programación, CBS, Idiomas/Portugués, Literatura). Reúne recursos (libros, artículos, videos, cursos) y los ordena en **rutas progresivas**: 10 series (4 partes cada una; Psicología tiene 10; Telefonía IP tiene 5 y va dentro del área Programación), 47 rutas, unos 1410 pasos, de principiante a muy avanzado. Alrededor de las rutas hay repaso con tarjetas (FSRS), glosario y mapa de conceptos, fichas de lectura con citas APA y BibTeX, lector de PDF, controles con clave y casos simulados, síntesis por módulo, el puente con KOReader (tiempo de lectura y subrayados), resumen de la semana, línea de tiempo común, bocetos, progreso, novedades semanales, cuadernos de Python y lecciones interactivas de CBS.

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
  - `js/rutas-md.js` formato Markdown de rutas (leer y escribir). `js/semillas.js` lista de las 47 rutas iniciales (`web/rutas/*.md`); cada serie dice cuántas partes tiene (4 por defecto).
  - `js/archivos.js` empareja archivos de lectura con recursos. `js/vistas/lecturas.js` el diálogo y los botones «Abrir PDF».
  - `js/koreader.js` KOReader: lector de tablas Lua (metadatos `.sdr`), subrayados (formato `annotations` y el viejo `highlight`), estadísticas de `statistics.sqlite3` con sql.js (`vendor/sqljs/`), emparejar libros con recursos (md5 → `doc_path` → nombre de archivo → título exacto) y sesiones `origen: "koreader"` con id `ko-<md5>-<fecha>` (idempotentes; solo crecen). `js/vistas/koreader.js` el diálogo, la carpeta por equipo (`paideia:carpetaKoreader`) y la importación al abrir (escritorio).
  - `js/semana.js` resumen de una semana (lunes a domingo) y la colección `semanas` (id = lunes, con la reflexión). `js/vistas/semana.js` la vista `#semana[/lunes]` y el aviso de Hoy.
  - `js/mapa.js` grafo del glosario (relaciones, mismo recurso, recursos como nodos) y disposición Fruchterman-Reingold con semilla fija; `js/vistas/mapa.js` el SVG con zoom, arrastre, filtros y detalle.
  - `js/eco.js` buscar por idea con Eco: primero Eco en el PC (`127.0.0.1:47820`, solo escritorio); si no, el índice del celular que Eco sube cifrado a `eco-datos` (`movil/manifiesto.enc.json` y 64 partes `movil/NN.enc.json`, una sola sal, vectores int8 con escala por trozo). Las partes se guardan en IndexedDB (`paideia-eco`) por huella y solo se bajan las que cambian; la pregunta se vuelve vector con Transformers.js (`Xenova/multilingual-e5-small`, q8, prefijo `query: `). Búsqueda híbrida (coseno + palabras, mezcladas con RRF) en funciones puras probadas con una muestra cifrada por el código de Eco (`pruebas/eco-muestra.json`). La configuración (usuario, repo, token de solo lectura, contraseña) es del equipo (`localStorage paideia:eco`), no se sincroniza. `js/vistas/eco.js` la vista `#eco/<pregunta>`.
  - `js/aprendizaje.js` (0.8) reglas de los pasos con respuesta (clave, criterios, tarjeta de la respuesta), preguntas de lectura, comentario de texto por partes, relecturas, pregunta al tutor, síntesis por módulo y parte (colección `sintesis`), preguntas puente entre áreas, prueba de entrada, tarjetas con imagen o audio, segundos por tarjeta y el plan de hoy. Todo puro y probado en Node. `js/vistas/sintesis.js` los diálogos de síntesis, puente y prueba.
  - `js/vistas/lector.js` (0.8) lector de PDF (`#leer/<recurso>`) con pdf.js vendorizado (`vendor/pdfjs/`, carga diferida): archivo local por `leer_lectura` en el escritorio, la url del recurso si es un PDF o un archivo elegido. Página guardada en la preferencia `pagina-<id>`; las citas llevan `pagina`.
  - `js/vistas/paleta.js` (0.8) paleta Ctrl+K (secciones, acciones, rutas, recursos, conceptos; sin tildes y con todas las palabras).
  - `js/zip-leer.js` (0.8) lector de .zip propio (guardado y deflate) para los respaldos de KOReader. `js/zip.js` es el escritor (bocetos).
  - `js/enlaces.js` (0.8) lee `enlaces.json` (lo genera `revisor/enlaces.mjs` los lunes y lo publica Pages) y marca los enlaces caídos en el paso.
  - `fuentes/` (0.8) las letras de los cinco estilos en woff2 con sus licencias OFL; `index.html` carga `fuentes/fuentes.css`.
  - `js/conexiones.js` (puro, probado en Node) arma lo que se manda a otras apps: la nota de una ficha para Notas (id `paideia-ficha-<recurso>`, enlace `#ficha/<id>` de vuelta), la referencia para Biblioteca (sin pisar una que ya existe: solo suma colección, etiqueta y `paideia`) con la colección del proyecto de Tesis (`tesis-<id>`), y el paquete `#enviar=` que abren las apps nativas. `js/vistas/enviar.js` el diálogo «Enviar a…» de la ficha y la recepción de `#enviar=` en la web.
  - `js/otras-apps.js` y `js/referencias.js` copias **idénticas** de las de Biblioteca y Tesis (leer y escribir en las bases de las otras apps del mismo sitio; referencia APA 7 de Referencias). Si cambias una, cámbiala en las tres.
  - `js/citas.js` autores (nombres, instituciones, varios autores), referencia APA 7 en partes con cursiva, cita en el texto, BibTeX con claves únicas. `js/vistas/citas.js` el diálogo Citar y Exportar BibTeX.
  - `js/plataforma.js` todo lo que difiere entre web, escritorio y Android (http sin CORS, actualizador, archivos, pantalla completa con F11, llavero, bandeja, avisos, compartidos, widget). `js/nativo.js` (0.9) junta lo nativo: texto de la bandeja, widget, avisos propios de repaso (Android los programa 7 días; el escritorio revisa cada minuto) y lo compartido desde otras apps; con sus ajustes por equipo `cerrarBandeja` y `avisosPropios`.
  - `js/vistas/oclusion.js` (0.9) tarjetas de imagen con zonas: el editor (arrastrar para dibujar) y cómo se ven en el repaso. La maestra guarda imagen y zonas; las de cada zona (`grupo`, `zona`) no repiten la imagen (`estudio.js`: `sincronizarOclusion`).
  - `js/fsrs-optimizar.js` y `js/fsrs-trabajador.js` (0.9) el optimizador de los 21 pesos FSRS-6 dentro de la app (descenso de gradiente sobre el historial, en un Worker); Ajustes → Repaso → «Ajustar a mi memoria».
  - `js/ui.js` también tiene las listas por tandas (`listaPorTandas`, `vigilarTandas`, 0.9).
  - `js/comun/` módulo de sincronización compartido con las otras apps (cifrado AES-GCM, mezcla registro por registro, token en el llavero con la opción `secretos`, comparación rápida al guardar y descarga condicional desde la 0.9). Ver su `LEEME.md`; se copia idéntico entre apps.
  - `js/vistas/*` una vista por sección. `js/python.js` Pyodide; `js/rescorla.js` y `vistas/leccion.js` lecciones de CBS; `vendor/` jsPsych.
- `src-tauri/` la app nativa.
  - `src/lib.rs` plugins (opener, http, notification; updater y process solo en escritorio), el llavero (`secreto_guardar/leer/borrar`, crate `keyring`), la bandeja (`bandeja_estado`, `bandeja_cerrar_oculta`, evento `bandeja`) y los comandos propios `listar_lecturas`, `abrir_lectura`, `leer_lectura` (0.8, PDF hasta 300 MB), `buscar_koreader` y `leer_koreader` (aceptan también `.zip`) (escritorio; los de KOReader solo leen dentro de la carpeta elegida, hasta 8 niveles y 256 MB por archivo).
  - `plugins/tauri-plugin-lecturas/` plugin propio para Android (Kotlin): elegir carpeta con el selector del sistema, listarla y abrir archivos; desde la 0.9 también el almacén de claves (`secretoGuardar/Leer/Borrar`), lo compartido (`CompartirActivity` y `compartidos`), el widget (`PaideiaWidget`, `actualizarWidget`) y KOReader (`buscarKoreader`, `leerKoreader`). Ver `java/Extras.kt`.
  - `capabilities/` permisos: `default.json` (con avisos), `escritorio.json` (updater, pantalla completa, eventos y ventana para la bandeja), `android.json` (plugin de lecturas).
- `revisor/` scripts de GitHub Actions: `avisar.mjs` (aviso de repaso por ntfy, cada hora; desde la 0.9 también el de enlaces, DOI e ISBN rotos de tus rutas, los lunes), `novedades.mjs` (papers de OpenAlex y videos de YouTube, domingos) y `enlaces.mjs` (enlaces, DOI e ISBN de las rutas, lunes).
- `.github/workflows/` `pages.yml` (pruebas, web y los lunes la revisión de enlaces), `pruebas.yml` (pruebas de Node, `cargo check` y desde la 0.9 las de navegador con Playwright, en cada push a una rama), `android.yml` (0.9: APK de prueba en cada rama que toca `src-tauri` o a mano; con etiqueta lo llama `release.yml`), `release.yml` (instaladores y APK al crear una etiqueta), `avisar.yml`, `novedades.yml`.
- `pruebas/` pruebas de Node (`npm run probar`) y de navegador con Playwright: `pruebas/navegador-ci.mjs` (0.9) es la que corre en GitHub Actions, con un GitHub de mentira; las viejas `python3 pruebas/navegador*.py` son para los chats y simulan Tauri cuando hace falta.
- `scripts/version.mjs` sube la versión en todos los lugares a la vez (package.json, tauri.conf, Cargo, nucleo, index.html, sw.js, revisor) y rehace la lista de archivos de `sw.js`; `--comprobar` solo revisa. `scripts/optimizar-fsrs.py` calcula pesos FSRS propios desde el CSV de «Exportar repasos» con el paquete oficial (desde la 0.9 también se puede dentro de la app).

## Datos

Cada cosa es un registro con colección e id (`rutas`, `recursos`, `tarjetas`, `conceptos`, `fichas`, `linea`, `novedades`, `semanas`, `sintesis`, …). Cada tarjeta guarda su `historial` (hasta 400 repasos con fecha `f`, hora `t` y segundos `s`). La mezcla gana por registro, así que editar cosas distintas en dos equipos no choca. Lo que es de un solo equipo (la carpeta de lecturas, filtros, tema) va en preferencias locales, no en los datos.

Rutas iniciales: cada ruta agregada guarda `semilla` (p. ej. `cbs-1`) y `semillaFirma`. Si el archivo de la semilla cambia en una versión nueva, la ruta muestra **Actualizar**, que conserva el avance de los pasos que siguen.

Archivos de lectura: cada recurso puede tener `archivos`, rutas relativas a la carpeta de lecturas (`CBS/Parte 1/Autor - Título.pdf`), en NFC. La carpeta se elige en cada equipo (escritorio: ruta escrita; Android: permiso del selector, guardado como `content://`).

## Publicar una versión

1. Cambios y pruebas: `npm run probar` y las pruebas de navegador que toquen.
2. `node scripts/version.mjs X.Y.Z` (siempre antes de etiquetar).
3. Commit y push a `main`: la web se publica sola.
4. Crear la etiqueta `vX.Y.Z` en GitHub (la crea Mateo; desde los chats no se pueden empujar etiquetas). `release.yml` se detiene si la etiqueta no coincide con la versión del código.
5. El flujo crea el release en borrador, arma Windows (.exe, .msi), Linux (.AppImage, .deb, .rpm), Android (.apk) y `latest.json` firmado, y lo publica solo si todo salió bien. Si un trabajo falla, queda en borrador: repetir ese trabajo y luego «publicar».

Secretos del repo: `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, `TAURI_UPDATER_PUBKEY`, `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `PAIDEIA_TOKEN`, `PAIDEIA_CLAVE`. Nunca se suben llaves ni keystores al repo.

## Cómo trabajar desde un chat

- En los chats no siempre se puede bajar Chrome para Playwright; en ese caso, además de `npm run probar`, se puede montar las vistas con jsdom (simulando `showModal`) para una prueba de humo.
- Clonar el repo, trabajar en una copia (las pruebas de navegador buscan la app en `/home/claude/paideia/web`: un enlace simbólico al clon basta) y sincronizar al clon antes de cada commit; correr las pruebas antes de subir.
- El repo es público: nada personal en él (rutas de carpetas del usuario, su lista de libros, datos de Biblioteca). La muestra de Biblioteca para pruebas vive solo en `pruebas/datos/`, que está en `.gitignore`.
- Para Android no hay SDK en el entorno de los chats: la parte Kotlin se compila en GitHub Actions (`android.yml`) en cada push a una rama que toque `src-tauri`. Revisar ese resultado antes de juntar con `main`.
- Las pruebas de navegador de los chats a veces no pueden bajar Chrome: empujar a una rama y mirar el trabajo `navegador` de «Pruebas».
- Al cambiar algo importante, actualizar este archivo, `DECISIONES.md` y `CAMBIOS.md` en el mismo commit.

## Pendiente e ideas

- Agregar una ruta, una parte o una serie nueva: el archivo en `web/rutas/`, la serie en `js/semillas.js` (con su número de partes si no son 4), la lista de `sw.js` y los conteos de `pruebas/modelo.test.mjs`. Si cambia la numeración de una serie, avisar al usuario: sus archivos de lectura están en carpetas `Área/Parte N`.
- **Contenido por series (plan de diciembre, fase 1).** Serie 1 (0.8): Psicología 1 a 5 y CBS 1 y 2. Serie 2: Psicología 6 a 10 y CBS 3 y 4. Cada una trae claves y criterios en todos los controles y un caso simulado por parte de Psicología (salvo la 9, que es un panorama). Series 3 a 6 (13 dic): Filosofía, Política, Historia, Literatura, Artes, Programación y Portugués con claves y criterios en todos los controles, un caso simulado por parte y comentarios de texto en humanidades; segundo caso en Psicología (dos en la 9), dos casos por parte en CBS; en las 42 rutas, preguntas de lectura en los pasos de recurso, alternativas abiertas donde las hay y `revisada: 2026-12`. Total: 56 casos, 42 comentarios, unas 1370 preguntas y 196 alternativas. Las URL de las alternativas las revisa `revisor/enlaces.mjs` cada lunes. El formato está al inicio de `js/rutas-md.js`.
- **Telefonía IP (0.11.0, quinta parte en 0.12.0)**: serie de 5 partes en el área Programación (clave `telefonia`), con preguntas de lectura, claves y criterios en todos los controles y un caso simulado por parte. Los ejercicios hablan de «tu laboratorio» en general: nada del laboratorio ni del sitio del usuario va al repo público.
- **Conexiones con otras apps (dic 2026, plan fase 5)**: tarjeta en Inicio (en `inicio-app` desde su 0.20), «Enviar a…» Notas, Referencias y Tesis, libros terminados en Biblioteca que marcan pasos al abrir la web, y Rutas de Biblioteca de consulta (Biblioteca 0.6). Periódico ya trae preguntas de repaso de Paideia en su sección de repaso. Falta: la Estación del lector (su código no está en GitHub) y el tutor con Claude (descartado por ahora). No se probó en un navegador real desde los chats: revisar el primer «Enviar a…».
- **Lo que quedó fuera de la 0.8** se hizo en la 0.9, salvo dividir la sincronización por colección (Inicio y Periódico leen el archivo entero; ver DECISIONES) y la Estación. El tutor con Claude quedó descartado por ahora.
- **Sin probar en un equipo real desde los chats (0.9)**: el llavero en Windows, Linux y Android, la bandeja, los avisos propios, Compartir y el widget en Android, KOReader en Android con el selector de carpetas, y el optimizador de FSRS con datos reales. El APK compila en Actions y las vistas web pasan en Chromium.
- **Sin probar en un equipo real desde los chats**: el lector de PDF en el navegador y en las apps, la política de seguridad del escritorio, el comando `leer_lectura` (solo `cargo check`), las letras locales y el optimizador de FSRS. Revisar después de la primera etiqueta 0.8.
- Fase 4 hecha en la 0.7 con Eco (app aparte, repo privado `eco-app`): buscar por idea y su servidor MCP viven en Eco; Paideia le pregunta o usa su índice del celular. El modelo en el celular (Transformers.js) no se pudo probar desde los chats: revisar la primera búsqueda en Android.
- KOReader: en Android y la web solo se elige `statistics.sqlite3` o un .zip (los subrayados automáticos son de escritorio). Falta saber dónde y cómo guarda la Estación del lector su respaldo.
- La Estación del lector (app aparte, en Python) podría enviar al lector los PDFs de los pasos activos.
- Posible migración a un NAS o una Raspberry Pi (ver README, «Migrar»).

# Decisiones

Cada decisión con su porqué, para no volver a discutirla sin necesidad. Las más nuevas arriba.

## Telefonía IP (dic 2026, v0.11.0)

- **Es una serie nueva, no un área nueva.** Va en el área Programación (redes, servidores y código), con su propia clave de serie (`telefonia`) para que se encadenen sus partes y para que sus archivos de lectura vayan a `Telefonía IP/Parte N`. Así no cambia la lista fija de áreas ni se crean áreas en los equipos que ya tienen datos.
- **Cuatro partes, en el orden en que se necesitan para montar la central**: redes, Linux y la voz en la red; Asterisk y el repartidor en Python; WebRTC y el borde con Kamailio y rtpengine; red del sitio, alta disponibilidad, carga y operación. Cada parte termina con un caso simulado de una falla real de telefonía.
- **Sin datos del laboratorio ni del sitio del usuario**: el repo es público, así que los ejercicios hablan de «tu laboratorio» y los ejemplos usan direcciones de documentación.
- **Quinta parte en 0.12.0 para la aplicación**, en vez de repartir esos temas en las partes 2 a 4: así no cambian las rutas que ya estaban agregadas (sin aviso de Actualizar) y la parte 4 sigue terminando en la central lista para un piloto. La quinta va después porque usa todo lo anterior (repartidor, consola, Kamailio, pruebas de carga).
- **Se estudia en Asterisk 22 LTS y se apunta a 24 LTS para producción**, por el ciclo de soporte publicado en la documentación de Asterisk.

## Lo que faltaba del plan (dic 2026, v0.9.0)

- **Sin el tutor con Claude**, a pedido del usuario.
- **La sincronización sigue siendo un solo archivo** (`datos.enc.json`), no partes por colección. Inicio (su tarjeta de Paideia), Periódico (sus preguntas de repaso) y los scripts de `revisor/` leen ese archivo entero; partirlo los dejaría sin tarjetas ni pasos, y desde este chat no se pudieron revisar ni cambiar esas apps. En su lugar: la descarga es condicional (ETag → 304, no cuenta para el límite de GitHub) y el guardado es más liviano. Si algún día se parte, hace falta un lector común en `comun/` y que Inicio y Periódico lo usen primero.
- **El guardado ya no copia todo el documento.** `comun/documento.js` recuerda el `JSON.stringify` de cada registro y solo hace la comparación con claves ordenadas (`estable`) cuando cambió; copia solo los registros que van a la base. La app le pasa su propio objeto.
- **Listas por tandas, no virtualizadas**: se pintan 80 y se agregan más al acercarse al final (IntersectionObserver, con botón de respaldo), y cada lista recuerda cuántas mostró para que un repintado no la corte. Virtualizar de verdad (filas que se reciclan) complicaría todas las vistas para poca ganancia.
- **El token va al llavero del sistema** solo en las apps nativas (crate `keyring` en Windows y Linux; Android Keystore con AES-GCM en el plugin). Si el llavero falla, se queda en el almacenamiento local como antes: nunca se pierde la conexión. En la web no hay llavero: sigue igual.
- **Avisos propios además de ntfy**: en Android se programan con el sistema (siete días por adelantado); en el escritorio la app revisa cada minuto mientras está abierta o en la bandeja. ntfy sigue siendo lo que avisa con la app cerrada.
- **Compartir en Android guarda en una cola** (preferencias de Android) que la app recoge al abrir o volver: así funciona aunque la app esté cerrada.
- **KOReader en Android** usa el selector de carpetas del sistema (permiso persistente) y lee `statistics.sqlite3` y los `.sdr` desde ahí; no hace falta el permiso de todos los archivos.
- **Imagen con zonas**: la imagen vive solo en la tarjeta maestra; las de cada zona la toman de ella (`grupo`, `zona`), para no repetir la imagen en la sincronización. Zonas en fracciones (0 a 1) para que sirvan a cualquier tamaño de pantalla.
- **El optimizador de FSRS ahora sí corre en la app** (contra la decisión de la 0.8): con el historial guardado basta un descenso de gradiente sobre los 21 pesos dentro de sus límites, en un Worker y sin dependencias; tarda segundos. El script de Python queda para quien prefiera el oficial.
- **DOI e ISBN se revisan con fuentes abiertas y sin llave** (doi.org, Open Library, Google Books). Un ISBN que ninguna conoce queda «dudoso», no roto.
- **Las pruebas de navegador corren con Playwright en GitHub Actions** (Chromium, `ubuntu-24.04`) contra un GitHub de mentira dentro de la prueba: nunca tocan datos reales ni necesitan secretos.
- **El APK de prueba se firma con una llave temporal** en cada build sin etiqueta: sirve para probar, pero Android no lo deja instalar encima del oficial (otra firma).

## Plan de mejoras en una tanda (dic 2026, v0.8.0)

- **Todo el código de las seis fases sale junto en la 0.8; el contenido nuevo va por series.** El usuario prefirió una sola versión. Escribir claves, criterios y casos para 42 rutas toma más que el código, así que se hace serie por serie (primero Psicología 1 a 5 y CBS 1 y 2) y cada serie cambia la huella de sus rutas (aviso «Actualizar»).
- **Los detalles de un paso son líneas con sangría debajo del paso**, no un formato aparte: el Markdown sigue siendo legible y las rutas viejas se leen igual.
- **La huella de una ruta solo incluye los detalles cuando existen**, para que las rutas sin detalles no muestren «Actualizar» por la versión nueva del formato.
- **El historial de repasos vive dentro de cada tarjeta** (hasta 400, con hora y segundos), no en una colección `repasos` aparte: la mezcla gana por registro y una colección de un registro por repaso crecería sin límite en la sincronización. El CSV exportado es lo que lee el optimizador de FSRS.
- **Los pesos FSRS propios se calculan fuera de la app** (`scripts/optimizar-fsrs.py`, con el paquete `fsrs` de Python) y se pegan en Ajustes: optimizar en el navegador pediría una dependencia pesada para algo que se hace una vez al año. *(Cambió en la 0.9: ver arriba.)*
- **El lector de PDF usa pdf.js vendorizado** (`vendor/pdfjs/`, compilación legacy) y se carga solo al abrirlo. En el escritorio el archivo se lee con un comando propio (`leer_lectura`) que solo abre PDF dentro de la carpeta de lecturas, hasta 300 MB.
- **La política de seguridad del escritorio conserva `'unsafe-inline'`** para estilos y scripts en línea (la app los usa en el HTML y en las vistas); lo que se cerró es la red (`https://*` en el permiso http) y el origen de los scripts.
- **Las letras van dentro de la app** (woff2 de Fontsource, solo latín, unos 316 KB): la app funciona sin internet desde la primera vez y no le avisa a Google cada vez que se abre.
- **El lector de .zip es código propio** (`zip-leer.js`, sin ZIP64 ni cifrado) con `DecompressionStream`, en vez de sumar una librería; el escritor que ya había (`zip.js`, el de Notas) no se tocó.
- **Eco busca solo en cada paso si está a mano** (Eco en el PC o el índice ya cargado); si no, muestra un botón, para no bajar el índice del celular cada vez que se abre un paso.
- **`enlaces.json` lo publica Pages** después de la revisión semanal, y la app lo lee de ahí: así no hace falta un commit por semana.
- **La prueba de la parte nativa es `cargo check` en GitHub Actions**, porque en los chats no hay GTK para compilarla.

## Buscar por idea con Eco (dic 2026, v0.7.0)

- **El índice lo arma Eco en el PC, no Paideia.** Indexar PDFs, clases y notas pide Python, OCR y GPU; Paideia solo pregunta. Así el mismo índice sirve a Inicio, Paideia, Claude Code (MCP) y el celular.
- **En el celular, copia ligera y cifrada en `eco-datos`**: vectores en int8 con escala por trozo (4 veces más chicos que float32) y el texto de los PDFs recortado, en 64 partes repartidas por documento para bajar solo lo que cambió. Todas las partes usan la misma sal para derivar la clave una vez (PBKDF2 de 310 000 iteraciones es lento en un celular).
- **La pregunta se vuelve vector en el celular** con la versión q8 del mismo modelo que usa Eco, para que los vectores sean comparables sin servidor. Si el modelo no carga, se busca solo por palabras y se avisa.
- **Búsqueda híbrida con RRF** (por idea y por palabra), como en Eco: la idea encuentra sinónimos y otros idiomas; la palabra, nombres propios y términos exactos.
- **Los datos de conexión del índice son del equipo**, no viajan con los datos de Paideia: el token es de solo lectura y la contraseña solo abre ese índice.

## Psicología en diez partes (dic 2026, v0.5.0)

- **Psicología tiene 10 partes; las demás series siguen con 4.** Cuatro partes no alcanzaban para cubrir a fondo la clínica psicodinámica (Freud, Klein, relaciones objetales, self, intersubjetividad, Grupo de Boston, técnica, modelos breves y para la personalidad), la humanista y existencial, y la terapia de pareja, familia y grupos, más un panorama breve de otros enfoques y la especialización forense. Por eso cada serie declara cuántas partes tiene en `semillas.js`.
- **Las partes 1 y 2 conservan su número** (el usuario ya las tenía agregadas y con archivos); la antigua parte 3 (técnica) pasa a ser la 5 y la forense, de la 4 a la 10. Los archivos de lectura de la antigua Parte 3 se mueven a su parte nueva.
- **La parte 5 sigue el arco de un proceso real** (primeras entrevistas, formulación, alianza y rupturas, interpretación y transferencia, lenguaje terapéutico, contratransferencia, terminación y riesgos del oficio), el mismo orden de un curso universitario de procesos psicoterapéuticos.

## Archivos de lectura (dic 2026, v0.4.3 a 0.4.7)

- **Los vínculos se guardan en el recurso como rutas relativas**, no absolutas: la carpeta está en otro lugar en cada equipo (Windows, Linux, Android), pero dentro se ve igual porque se sincroniza.
- **La carpeta es una preferencia del equipo**, no un dato sincronizado, por la misma razón.
- **Estructura `Lecturas/Paideia/Área/Parte N/Autor - Título.pdf`.** La carpeta de la parte deja vincular traducciones y archivos con títulos distintos (único libro del autor en esa parte). Fuera de esa estructura nada se vincula solo: había falsos positivos con otras lecturas.
- **Solo se abren archivos de lectura y solo dentro de la carpeta elegida**, para que un comando nativo no sirva para abrir ejecutables.
- **Android con un plugin propio (Kotlin) y el selector del sistema**: una app de Android no puede leer cualquier carpeta; el selector da un permiso persistente sobre la carpeta elegida y el archivo se abre con la app que el usuario prefiera.
- **Nombres en NFC**: las tildes pueden venir en dos formas Unicode según el sistema.

## Rutas (dic 2026, v0.4.0 a 0.4.2)

- **Varias rutas encadenadas por área (4 partes; Psicología 10 desde la 0.5)** en vez de una ruta larga: cada parte se termina en semanas y la siguiente se ofrece al terminar.
- **Programación es ingeniería de software y va separada de CBS**; CBS usa Python para hacer ciencia.
- **Los libros de la Biblioteca del usuario entran donde son la mejor opción, no por estar en el estante.** Un análisis de calidad (doc «Paideia · Análisis de calidad de las 36 rutas») cambió los recursos donde había uno mejor.
- **Las rutas iniciales se pueden actualizar sin perder avance**: se emparejan pasos por tipo y título; los retirados con avance van a «De la versión anterior».
- **Los libros leídos en Biblioteca marcan pasos como hechos** sin inflar el calendario de constancia (`previo: true`, sin fecha).

## Plataformas y publicación

- **Tauri 2** para tener apps nativas (Windows, Linux, Android) con el mismo código web.
- **Releases de GitHub como canal**: Obtainium en Android, actualizador firmado en el escritorio. Sin tiendas.
- **La etiqueta la crea el usuario** y debe coincidir con la versión del código (el flujo lo verifica desde la 0.4.6).
- **El release nace como borrador y se publica al final** (desde la 0.8.1): el actualizador lee `releases/latest/download/latest.json`, y un release publicado sin archivos todavía lo dejaba sin JSON durante los 10 minutos de compilación. Si un trabajo falla, el release queda en borrador hasta repetirlo.
- **Los datos y el código en repos distintos**: el de código es público; el de datos es privado y solo guarda texto cifrado.

## Producto

- **Sin metas ni rachas**, solo calendario de constancia.
- **La universidad se queda en la app Semestre**; Paideia es estudio propio.
- **Rutas escritas en Markdown importable**, para poder escribirlas a mano o con un asistente y compartirlas.
- **Novedades semanales por GitHub Actions** (OpenAlex y YouTube) con aviso por ntfy, sin servidor.
- **Diseño pensado para migrar a un NAS o una Raspberry Pi** más adelante.
- **KOReader por archivos, no por red** (0.6): Paideia lee la carpeta del lector o el respaldo que deja la Estación; no habla con KOReader ni necesita un plugin. Solo cuenta el tiempo de los libros que son recursos de Paideia, porque lo de la universidad va en Semestre. Emparejar es estricto (md5, ruta, nombre de archivo, título exacto): mejor un libro sin contar que tiempo mal atribuido. Las sesiones de KOReader se distinguen por `origen` y su id por libro y día, así reimportar no duplica.
- **SQLite con sql.js vendorizado** en vez de un comando de Rust: el mismo código sirve en escritorio, Android (archivo elegido) y web, y se prueba en Node.
- **Resumen semanal sin metas**: muestra lo hecho y deja escribir una reflexión; no compara con semanas anteriores ni marca objetivos.
- **Mapa de conceptos sin librería de grafos**: un modelo de fuerzas propio de ~80 líneas con semilla fija (el mismo glosario se dibuja siempre igual) y SVG; evita sumar dependencias a una app sin compilación.
- **Citas en APA 7 en español por defecto** («y», «s. f.», sin coma antes de «y»), con inglés a un toque. El autor sigue siendo un solo texto: los dos apellidos se escriben «García Márquez, Gabriel». BibTeX en UTF-8 con campos de biblatex (`journaltitle`, `langid`), que Zotero y biber leen.
- **Conexiones con otras apps por la base del mismo sitio** (dic 2026): Paideia web escribe en Notas y Biblioteca con `otras-apps.js`, igual que Biblioteca y Tesis entre sí, y sube con la sincronización de cada app. Las apps nativas tienen otro origen y no ven esas bases: «Enviar a…» abre Paideia web con `#enviar=` (la ficha comprimida en la dirección) y se confirma ahí. Sin servidor ni tokens extra.
- **Enviar a Referencias no pisa**: si la referencia ya está (mismo recurso, DOI, PMID, ISBN o título y año), solo suma la colección de Tesis, la etiqueta `paideia` y el enlace a la ficha; la matriz y lo que editaste en Biblioteca quedan igual. Enviar a Notas reemplaza la nota de esa ficha, con confirmación.
- **Dos módulos de citas**: Citar sigue con `citas.js` (cubre video, pódcast y cursos, y BibTeX con claves únicas); Referencias usa el `referencias.js` compartido. Unirlos cambiaría las citas que ya usas.
- **Libros de Biblioteca solo avanzan**: al abrir la web, un libro terminado marca sus pasos, pero nada vuelve atrás ni se agregan obras o rutas nuevas; eso sigue siendo el botón de Ajustes. Las rutas se editan solo en Paideia.

# Paideia

Tu centro de aprendizaje profundo: **áreas** (Filosofía, Psicología, Artes, Historia, Política, Programación, CBS, Idiomas, Literatura y las que crees), un **catálogo** de libros, papers, videos, cursos y obras, y **rutas** que te llevan paso a paso de lo básico a lo avanzado.
Es la misma app en **Windows, Linux y Android (nativas, con Tauri)** y en la **web**. Funciona sin internet y se sincroniza cifrada con un repo privado de GitHub, igual que tus otras apps.

*Paideia* era la palabra griega para la formación completa de una persona; Werner Jaeger tituló así su gran obra sobre la educación griega.

**Versión 0.8.1** (fases 1, 2 y 3, rutas por niveles, KOReader, resumen semanal, mapa de conceptos, citas, buscar por idea con Eco y el plan de mejoras de diciembre: lector de PDF, controles con clave, casos, síntesis, repaso con huecos y voz, paleta Ctrl+K)

> Para retomar el proyecto (arquitectura, decisiones, historial y pendientes) ver [docs/PROYECTO.md](docs/PROYECTO.md).

## Qué hace

- **Hoy:** el siguiente paso de tu ruta principal en grande, las demás rutas activas, una sugerencia corta («si tienes 15 minutos»), la bandeja de entrada y el **calendario de constancia** (sin metas ni rachas: solo los días en que estudiaste, más intensos cuanto más tiempo).
- **Rutas** por módulos y pasos. Cada paso es un recurso del catálogo (libro, capítulo, paper, video, curso…) o una actividad (ejercicio, dibujo, proyecto, control de comprensión, repaso de términos). Ves el avance, las horas que faltan y una fecha estimada según tu ritmo real.
  - Máximo **3 rutas activas** a la vez (se cambia en Ajustes); el resto queda *por empezar*, *en pausa*, *terminada* o *archivada*.
  - **Modo edición** para mover, editar, añadir o quitar pasos y módulos.
  - **Importar y exportar en Markdown:** escribe o pega una ruta en texto (formato abajo) y queda armada; cualquier ruta se descarga como `.md`.
- **Estudiar un paso:** se abre la ficha con el recurso (abrir, buscar en Open Library o Buscalibre), un **cronómetro de sesión** que sigue corriendo aunque cierres la app, tus notas o la respuesta al control, y qué tanto lo entendiste (1–4). Al marcarlo hecho pasa al siguiente.
- **Recursos:** el catálogo completo, por estado (por ver, en curso, hecho, abandonado), área y tipo. **Buscar datos** rellena título, autor, año, portada y duración a partir de un ISBN, DOI, enlace de YouTube o cualquier enlace. Al **abandonar** un recurso eliges el motivo (muy difícil, no era lo que buscaba, mala edición…). Estrellas y reseña.
- **Bandeja:** lo que compartes desde el celular (en la app de Android y en la versión web instalada aparece *Paideia* en el menú **Compartir**) o anotas rápido llega aquí hasta que le asignas un área.
- **Áreas** con su color, sus rutas, recursos y horas dedicadas.
- **Traer desde Biblioteca:** importa las obras y las rutas de lectura de tu app Biblioteca (en la web la lee directo del mismo navegador; en la app nativa, desde el JSON que exporta Biblioteca).
- **Repaso espaciado (FSRS):** tarjetas que vuelven justo antes de que las olvides. Salen del glosario, de los pasos de *repaso* (escribes la definición de cada término), de los *controles* (tu respuesta pasa al reverso) y de tus subrayados. Sesión con teclado (espacio para ver la respuesta, 1–4 para calificar), pronóstico de los próximos 14 días, y en Ajustes cuántas nuevas por día y cuánto quieres recordar.
- **Glosario** por área: cada concepto con tu definición, un ejemplo, sus fuentes del catálogo y conceptos relacionados (en los dos sentidos). Los que faltan por definir quedan arriba.
- **Ficha de lectura** de cada recurso: resumen, ideas centrales y preguntas (se guardan solas), los subrayados y las notas del video; se copia en Markdown para Notas u Obsidian. **Enviar a…** la manda directo a Notas (con un enlace de vuelta a la ficha) o a Referencias de Biblioteca, y de paso a la colección de un proyecto de Tesis.
- **Subrayados de KOReader:** en la app de Windows o Linux llegan solos desde la carpeta de KOReader (o el respaldo de la Estación del lector) cada vez que abres Paideia; en cualquier versión también importas el JSON o el Markdown que exporta (o pegas pasajes). Con tu código de colores, los **amarillos** se proponen para el glosario (intenta adivinar el término) y los **morados** y **rojos** para tarjetas; los cian y grises quedan en la ficha.
- **Tiempo de lectura de KOReader:** Paideia lee las estadísticas de KOReader (`statistics.sqlite3`) y suma al calendario de constancia, como sesiones, el tiempo que leíste cada día los libros que son recursos de tus rutas, sin usar el cronómetro. Lo que lees fuera de Paideia (las lecturas de la universidad, por ejemplo) no cuenta. En escritorio y en la app de Android va solo con la carpeta de *Ajustes → Rutas → KOReader* (en Android la eliges una vez con el selector del sistema); en la web eliges el archivo.
- **Resumen de la semana** (*Semana*): tiempo por día y por área, pasos hechos, recursos terminados, repasos, conceptos nuevos, subrayados y lectura en KOReader, con una reflexión tuya que se guarda sola. Se puede ver cualquier semana y copiar en Markdown. Los domingos y lunes Hoy lo recuerda. Sin metas.
- **Mapa de conceptos** (*Mapa de conceptos*, o el botón *Mapa* del glosario): el glosario como red. Las líneas llenas son las relaciones que marcas entre conceptos (más gruesas si unen dos áreas); las punteadas, conceptos que salen del mismo recurso. Filtras por área, muestras los recursos como nodos, buscas, acercas y arrastras; al tocar un concepto ves su definición y sus vecinos. Siempre se dibuja igual.
- **Buscar por idea** (*Buscar por idea*, o el enlace que aparece al buscar): encuentra pasajes de tus lecturas, subrayados, clases y notas por lo que dicen, aunque no uses las mismas palabras. En el PC le pregunta a **Eco** (la app de escritorio que indexa todo); en el celular usa la copia cifrada que Eco sube a tu repo privado y convierte la pregunta en vector en el propio celular (Ajustes → Buscar por idea). Cada pasaje se abre en su PDF, su clase, su nota o su recurso; *Parecidos* trae otros pasajes de la misma idea. Desde un recurso, *En tus lecturas* busca lo relacionado.
- **Citar (APA 7 y BibTeX):** en la ficha de cada recurso, *Citar* arma la referencia para la lista final (con cursivas al pegarla en Word o Docs), la cita en el texto («(Winnicott, 1971)» y «Winnicott (1971)») y la entrada BibTeX, en español o en inglés. En *Recursos*, *Exportar BibTeX* descarga un `.bib` con la lista que estás viendo o todo el catálogo, para Zotero o LaTeX. Si un autor tiene dos apellidos, escríbelo como «García Márquez, Gabriel».
- **Videos con notas por minuto:** en los pasos con un video de YouTube, lo ves dentro del paso y anotas con el minuto en que ibas; tocar el minuto salta a ese punto. Si YouTube no deja reproducirlo ahí, lo abres aparte y anotas el minuto a mano.
- **Bocetos:** en los pasos de dibujo subes la foto (con la cámara en el celular); la galería los ordena por mes para ver tu avance. Las fotos quedan solo en ese dispositivo (son pesadas para la sincronización) y se descargan todas en un .zip.
- **Progreso:** tiempo total, del mes y de la semana, minutos por semana, horas por área, avance y comprensión media de cada ruta con fecha estimada, recursos terminados por mes, abandonados por motivo, repasos y el calendario del año. Sin metas ni rachas.
- **Aviso de repaso al celular** por ntfy, una vez al día a la hora que elijas, solo si hay tarjetas pendientes (dice cuántas, nunca cuáles). En las apps nativas también hay **avisos propios del sistema** sin ntfy (*Ajustes → En este teléfono/equipo*). Los lunes, si quieres, otro aviso cuando se cae un enlace, DOI o ISBN de tus rutas.
- **En el PC:** icono en la bandeja del sistema con los repasos de hoy o la sesión en curso; puedes cerrar la ventana y que Paideia siga en la bandeja. **En Android:** un widget con los repasos de hoy y el siguiente paso.
- **El token, en el llavero:** en las apps nativas, el token de sincronización y el de Eco se guardan en el llavero del sistema (Windows, Linux) o en el almacén de claves de Android.
- **Línea de tiempo común:** un carril por área con personas (como barras de vida), obras, eventos y periodos en un solo eje, para ver que Freud, Dostoievski y Kropotkin fueron contemporáneos. Trae fechas verificadas de las rutas iniciales y suma lo que agregues y los recursos de tu catálogo con año.
- **Novedades:** sigues temas («computational psychiatry»), autores (eliges a la persona correcta en OpenAlex, sin homónimos) o canales de YouTube. Cada domingo una revisión automática trae lo publicado en la semana y lo deja en *Novedades*; lo que te sirva pasa a la bandeja con su área y su resumen, lo demás se descarta. También hay un botón **Buscar ahora**. Si quieres, un aviso por ntfy dice cuántas llegaron.
- **Cuadernos de Python** dentro de la app (Pyodide: Python 3.14 compilado para el navegador, sin instalar nada ni servidor). Los pasos prácticos de CBS y Programación traen su cuaderno armado (Rescorla-Wagner, ajuste de α por máxima verosimilitud, tiempos de reacción, detección de señales, dados con NumPy); numpy, pandas, matplotlib y scipy se cargan al importarlos y las gráficas salen debajo de la celda. Tu código se guarda y sincroniza con el paso; se descarga como `.py` (formato `# %%`, el de VS Code, Spyder y Jupytext). Desde el botón **+** también hay un cuaderno libre.
- **Lecciones interactivas** de la ruta de CBS: un **simulador de Rescorla-Wagner** (adquisición y extinción, bloqueo de Kamin con su grupo control, sobreexpectativa e inhibición condicionada, con deslizadores para α, λ y ensayos) y **tu primer experimento con jsPsych**: una tarea de Stroop de 12 ensayos con teclado (o botones en el celular), tus tiempos por condición, el efecto Stroop y los datos en CSV.
- **Controles con clave y casos simulados:** los controles traen una respuesta de referencia y criterios para compararte después de escribir la tuya, y cada ruta trae casos simulados para aplicar lo leído (dos casos clínicos por parte en Psicología, dos problemas de investigación en CBS y uno por parte en las demás áreas). Los pasos de lectura traen preguntas para recordar lo leído (tus respuestas pueden pasar a tarjetas) y, cuando el libro es difícil de conseguir, una alternativa abierta. Cada ruta dice cuándo se revisó. Los *comentarios de texto* se escriben por partes (tesis, argumento, objeciones, tu postura).
- **Si algo no quedó claro:** al marcar que entendiste poco, Paideia te propone releer en tres días o copiar una pregunta para un tutor con el contexto del paso.
- **Síntesis y puentes:** al terminar un módulo o una parte, una síntesis corta con tus palabras (se puede apagar); en Hoy, de vez en cuando, una pregunta que une dos de tus áreas; al empezar una parte, una prueba de entrada opcional.
- **Repaso con huecos, imagen, zonas y voz:** tarjetas tipo «La {{amígdala}} procesa el miedo», con foto, de **imagen con zonas** (dibujas rectángulos sobre una lámina y se pregunta lo tapado, todo junto o zona por zona), y con lectura en voz alta (tecla v; las de portugués con voz de Brasil). Las sesiones mezclan las áreas, cada área puede tener su retención y con **Ajustar a mi memoria** (Ajustes → Repaso) Paideia calcula pesos FSRS a tu medida con tu historial, dentro de la app.
- **Leer el PDF dentro de Paideia:** *Leer aquí* en el paso o la ficha abre el PDF con páginas, zoom y modo enfocado; recuerda dónde ibas (Hoy lo muestra) y lo que seleccionas se guarda como cita con su página.
- **Plan de hoy y paleta:** Hoy propone un orden posible (repasos, relecturas, siguiente paso) con el tiempo según tu ritmo; **Ctrl+K** busca y salta a cualquier sección, ruta, recurso o concepto. El menú agrupa lo menos usado en *Conceptos* y *Seguimiento*; en el celular, *Más* abre el menú completo.
- **Diagnóstico** en Ajustes, para copiar al pedir ayuda (tamaño de los datos, tiempo de guardado, última sincronización), y aviso de enlaces, DOI e ISBN caídos en los pasos (se revisan cada lunes).
- Búsqueda en todo, los cinco estilos de tus apps (Sereno, Daylight, Panel, Gatitos y Tinta) en claro, oscuro o negro, exportar JSON y copia cifrada.

## Rutas que trae

Nueve áreas, cada una en **partes encadenadas** de inicial a muy avanzado: cuatro por área y diez en Psicología, más la serie Telefonía IP dentro de Programación (47 rutas, unos 1410 pasos). Usan tus ediciones de Biblioteca cuando son la mejor opción para ese paso; en diciembre de 2026 se revisaron una por una y se cambiaron los recursos donde había uno mejor. En **Rutas → Rutas iniciales** eliges cuáles agregar (vienen marcadas las primeras partes; *CBS 1* y *Psicología 1* empiezan activas). Cada ruta muestra en qué parte vas, y al terminar una Paideia te ofrece agregar la siguiente. Cuando una ruta inicial cambia en una versión nueva de Paideia, la ruta que ya agregaste muestra un aviso **Actualizar**: los pasos que siguen igual conservan tu avance, tus notas y tus tarjetas, y los que tenían avance y ya no están se guardan en un módulo «De la versión anterior».

**Archivos de lectura (app nativa).** En Ajustes → *Archivos de lectura en este equipo*, en Windows o Linux pegas la carpeta donde guardas los PDF y EPUB de Paideia (por ejemplo `Lecturas\Paideia`, con subcarpetas `Área\Parte N`). Paideia vincula cada archivo con su recurso por el nombre (`Autor - Título.pdf`) y te pide elegir a mano solo los dudosos, como las traducciones. Desde ese momento el paso y la ficha de lectura muestran **Abrir PDF**, que lo abre con el lector del sistema. La carpeta se recuerda en cada equipo; los vínculos se guardan como rutas relativas y llegan a tus otros equipos con la sincronización. En Android tocas **Elegir carpeta** y escoges con el selector del sistema la misma carpeta `Paideia` que sincronizas (por ejemplo con Syncthing); Android da el permiso una vez y el archivo se abre con la app que prefieras (lo hace el plugin propio `src-tauri/plugins/tauri-plugin-lecturas`). Solo se abren archivos de lectura (PDF, EPUB, DjVu, MOBI…) dentro de esa carpeta.

| Serie | Parte | Nivel | Pasos | Horas |
|---|---|---|---|---|
| **CBS** | 1 · Datos y estadística para la conducta | inicial | 22 | 55 |
|  | 2 · Modelos de aprendizaje y decisión | intermedio | 31 | 82 |
|  | 3 · Bayes, modelos jerárquicos y experimentos propios | avanzado | 24 | 80 |
|  | 4 · Fronteras: lenguaje, agentes, psiquiatría computacional y forense | muy avanzado | 33 | 83 |
| **Psicología** | 1 · Fundamentos de la clínica | inicial | 27 | 59 |
|  | 2 · Psicoanálisis clásico: Freud y Klein | intermedio | 34 | 81 |
|  | 3 · Relaciones objetales: la escuela británica | intermedio | 41 | 105 |
|  | 4 · El self, la intersubjetividad y el giro relacional | avanzado | 34 | 99 |
|  | 5 · El proceso psicoterapéutico psicodinámico | avanzado | 47 | 125 |
|  | 6 · Psicoterapias psicodinámicas: breves y para la personalidad | avanzado | 25 | 64 |
|  | 7 · Psicoterapia humanista, existencial y experiencial | avanzado | 33 | 92 |
|  | 8 · Psicoterapia de pareja, familia y grupos | muy avanzado | 38 | 133 |
|  | 9 · Otros enfoques en psicoterapia | intermedio | 19 | 45 |
|  | 10 · Psicología forense | muy avanzado | 33 | 82 |
| **Filosofía** | 1 · Fundamentos: de los griegos a Kant | inicial | 41 | 79 |
|  | 2 · Sistemas y sospecha: de Hegel a Nietzsche | intermedio | 31 | 78 |
|  | 3 · Siglo XX: existencia, fenomenología y teoría crítica | avanzado | 45 | 123 |
|  | 4 · Genealogía del poder y pensamiento contemporáneo | muy avanzado | 49 | 83 |
| **Política** | 1 · Fundamentos: los clásicos del pensamiento político | inicial | 28 | 50 |
|  | 2 · Ideologías modernas: liberalismo, conservadurismo, socialismo y anarquismo | intermedio | 42 | 67 |
|  | 3 · Teoría política contemporánea: justicia, hegemonía y lo político | avanzado | 34 | 72 |
|  | 4 · Poder, Estado y autonomía hoy | muy avanzado | 27 | 77 |
| **Historia** | 1 · Panorama: el mundo, América Latina y Colombia | inicial | 23 | 74 |
|  | 2 · El largo siglo XIX: revoluciones, capital e imperio | intermedio | 23 | 58 |
|  | 3 · El siglo XX: guerras, totalitarismos y posguerra | avanzado | 27 | 111 |
|  | 4 · El oficio del historiador y la violencia en Colombia | muy avanzado | 27 | 92 |
| **Literatura** | 1 · Aprender a leer: cuento y novela corta | inicial | 23 | 49 |
|  | 2 · La novela rusa: Dostoievski y Tolstói | intermedio | 27 | 105 |
|  | 3 · La novela europea del siglo XX: conciencia, absurdo y totalitarismo | avanzado | 30 | 117 |
|  | 4 · Latinoamérica, Colombia hoy y la teoría literaria | muy avanzado | 31 | 168 |
| **Artes** | 1 · Ver y construir: línea, forma y perspectiva | inicial | 31 | 67 |
|  | 2 · La figura humana: gesto, anatomía y cabezas | intermedio | 31 | 63 |
|  | 3 · Luz, valor y color, del papel a la pintura digital | avanzado | 25 | 74 |
|  | 4 · Estilo propio: anime, manga y narración visual | muy avanzado | 25 | 74 |
| **Programación** | 1 · Fundamentos de computación | inicial | 24 | 83 |
|  | 2 · La web: HTML, CSS y JavaScript | intermedio | 26 | 92 |
|  | 3 · Algoritmos, diseño de software y bases de datos | avanzado | 21 | 140 |
|  | 4 · Sistemas: Rust, apps nativas, redes y seguridad | muy avanzado | 31 | 163 |
| **Telefonía IP** | 1 · Redes, Linux y la voz en la red | inicial | 35 | 115 |
|  | 2 · Asterisk por dentro y un repartidor de llamadas en Python | intermedio | 33 | 97 |
|  | 3 · WebRTC, la consola del agente y el borde con Kamailio y rtpengine | avanzado | 28 | 77 |
|  | 4 · Red del sitio, alta disponibilidad, pruebas de carga y operación | muy avanzado | 31 | 129 |
|  | 5 · La aplicación de la central: roles, casos, WhatsApp, supervisión y pruebas | muy avanzado | 43 | 151 |
| **Portugués** | 1 · A1-A2 desde el español | inicial | 23 | 60 |
|  | 2 · B1: gramática completa y escucha diaria | intermedio | 21 | 66 |
|  | 3 · B2: literatura, prensa y Celpe-Bras intermedio | avanzado | 20 | 85 |
|  | 4 · C1: portugués académico y psicología en portugués | muy avanzado | 20 | 66 |

Están en `web/rutas/*.md`: puedes corregirlas ahí mismo. Programación es ingeniería de software (CS50, la web, algoritmos, Rust y Tauri); el análisis de datos y los modelos están en CBS. Telefonía IP (área Programación) enseña a montar y mantener una central de llamadas propia: redes, Linux, SIP y RTP, Asterisk, un repartidor en Python, WebRTC, Kamailio y rtpengine, alta disponibilidad y pruebas de carga, y en la quinta parte la aplicación completa: usuarios con roles y segundo factor, casos en PostgreSQL, tablero en vivo, escucha del supervisor, llamadas salientes, WhatsApp, pruebas con Playwright y manuales de falla.

**Traer libros de Biblioteca** (*Ajustes → Rutas*): pasa tus obras al catálogo con su estado (leído, leyendo) y su área, y marca como hechos, sin sumar tiempo al calendario, los pasos de tus rutas que usan libros que ya leíste. Después, cada vez que abres Paideia web, los libros que marcaste como *Terminado* en Biblioteca marcan solos sus pasos (no agrega libros nuevos). Las rutas de lectura se arman aquí: en Biblioteca (0.6) quedan de consulta.

## Escribir una ruta en texto

```markdown
# Nombre de la ruta
área: Psicología, CBS
serie: Psicología
parte: 2
nivel: intermedio
objetivo: Qué vas a poder hacer al terminar.
requiere: Psicología 1 · Fundamentos de la clínica

Descripción libre (opcional).

## Módulo 1 · Fundamentos
objetivo: Lo que cubre este módulo.
- [libro] Título del libro — para qué sirve · 6 h · autor: Nombre · ed: Editorial · isbn: 9788400000000
- [paper] Título del paper · 40 min · doi: 10.7554/eLife.49547
- [video] Título · 25 min · url: https://www.youtube.com/watch?v=…
- [ejercicio] Lo que hay que hacer · 30 min
- [control] ¿Pregunta para comprobar que lo entendiste?
- [repaso] Términos: refuerzo, extinción, generalización
- [video] Algo que no es obligatorio · 15 min · opcional
```

Tipos de recurso: `libro`, `capítulo`, `artículo`, `paper`, `enciclopedia`, `video`, `curso`, `podcast`, `web`, `obra`, `notebook`. Actividades: `actividad`, `ejercicio`, `dibujo`, `proyecto`, `control`, `repaso`. La duración acepta `45 min`, `2 h`, `1 h 30 min`. Si un recurso ya está en tu catálogo (mismo ISBN, DOI o enlace), se reutiliza.

En los pasos prácticos puedes agregar `cuaderno: rescorla-wagner` (abre `web/cuadernos/rescorla-wagner.py` como cuaderno de Python) o `lección: jspsych` / `lección: rescorla-wagner` (abre la lección interactiva). Un paso `[notebook]` sin plantilla abre un cuaderno en blanco.

## Publicarla (una sola vez)

### 1. Los repos y la web

1. Crea en GitHub el repo **público** `paideia-app` y sube esta carpeta completa.
2. En *Settings → Pages → Source* elige **GitHub Actions**. Cada cambio en `main` publica la web en `https://airktcher27.github.io/paideia-app/`.
3. Crea el repo **privado** `paideia-datos` (vacío).
4. Crea un token *fine-grained* con permiso **Contents: Read and write** solo sobre `paideia-datos`.
5. Abre la web, entra a **Ajustes → Sincronización**, escribe usuario, repo y token, y crea la contraseña de cifrado (la misma en todos tus dispositivos).

### 2. La llave para firmar el APK de Android (una vez, en tu PC)

Android solo deja actualizar una app si la nueva versión viene firmada con la misma llave. Créala con `keytool` (viene con Java):

```bash
keytool -genkeypair -v -keystore paideia.jks -alias paideia -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 paideia.jks > paideia.jks.b64      # en Windows: certutil -encode paideia.jks paideia.jks.b64
```

En el repo `paideia-app` → *Settings → Secrets and variables → Actions* crea estos secretos:

| Secreto | Valor |
|---|---|
| `ANDROID_KEYSTORE_B64` | el contenido de `paideia.jks.b64` |
| `ANDROID_KEYSTORE_PASSWORD` | la contraseña del almacén que pusiste en keytool |
| `ANDROID_KEY_ALIAS` | `paideia` |
| `ANDROID_KEY_PASSWORD` | la contraseña de la llave (si no pusiste otra, la misma) |

Guarda `paideia.jks` y las contraseñas en un lugar seguro (por ejemplo tu gestor de contraseñas). **Nunca la subas al repo**: el `.gitignore` ya la excluye. Si la pierdes, tendrás que desinstalar e instalar de nuevo en el celular (los datos vuelven con la sincronización).

Si publicas una versión sin estos secretos, el APK sale con una firma temporal (archivo `…-firma-temporal.apk`): sirve para probar, pero la siguiente versión no se podrá instalar encima.

### 3. El aviso de repaso y las novedades (opcional)

En el repo `paideia-app` → *Settings → Secrets and variables → Actions* agrega:

| Secreto | Valor |
|---|---|
| `PAIDEIA_TOKEN` | un token con **Contents: Read and write** sobre `paideia-datos` (puede ser el mismo de la app) |
| `PAIDEIA_CLAVE` | tu contraseña de cifrado de Paideia |

Luego, en Paideia → *Ajustes → Avisos al celular*, activa el aviso, elige la hora y escribe tu tema de ntfy (el mismo de Vigía o Viaje sirve). El flujo `avisar.yml` corre cada hora y avisa una vez al día. Para probarlo ya: *Actions → Aviso de repaso → Run workflow* (solo avisa si ya pasó la hora elegida).

Los mismos dos secretos sirven para las **novedades**: el flujo `novedades.yml` corre los domingos a las 6:41 a. m., revisa lo que sigues en *Novedades* y deja lo nuevo cifrado en `paideia-datos`. Para la primera búsqueda: *Actions → Novedades de la semana → Run workflow*. El registro de cada ejecución es público, así que solo imprime números (cuántas fuentes, cuántas novedades), nunca qué sigues. Si en *Ajustes → Avisos* marcas «Avisarme los domingos», también te llega un aviso por ntfy.

### 4. Sacar una versión

```bash
git tag v0.1.0
git push --tags
```

GitHub Actions construye todo (unos 20–30 minutos la primera vez) y lo deja en **Releases**:

- **Windows:** `Paideia_0.1.0_x64-setup.exe` (o el `.msi`). Windows SmartScreen puede advertir porque la app no está firmada con un certificado comercial: *Más información → Ejecutar de todas formas*.
- **Linux:** `.AppImage` (cualquier distro, también CachyOS), `.deb` o `.rpm`.
- **Android:** `Paideia-v0.1.0-android.apk`. Lo mejor es instalarla con **[Obtainium](https://obtainium.imranr.dev/)**: le das la dirección `https://github.com/airktcher27/paideia-app` y te avisa e instala cada versión nueva.

Para la próxima versión: `npm run version 0.4.2` (cambia el número en todos lados y rehace la lista del service worker), sube los cambios y la etiqueta `v0.4.2`.

**APK de prueba sin etiqueta:** cada push a una rama que toca `src-tauri` compila el APK (*Actions → Android*), y también se puede lanzar a mano con *Run workflow*. Queda como artefacto `paideia-android-prueba` por 7 días, firmado con una llave temporal: sirve para probar en un celular sin la app oficial, no para instalarlo encima de ella.

### 5. Actualizaciones automáticas en el PC (una vez)

Con esto, la app de Windows y Linux revisa Releases al abrirse y te ofrece instalar la versión nueva con un botón (también en *Ajustes → Buscar actualizaciones*). Cada instalador va firmado con una llave tuya, para que la app solo acepte actualizaciones que vienen de ti.

1. Instala Node.js si no lo tienes (en Windows: `winget install OpenJS.NodeJS.LTS`, y abre una terminal nueva).
2. Crea la llave (te pide una contraseña dos veces):
   ```
   npx @tauri-apps/cli signer generate -w "%USERPROFILE%\.tauri\paideia.key"
   ```
   En Linux: `npx @tauri-apps/cli signer generate -w ~/.tauri/paideia.key`. Quedan dos archivos: `paideia.key` (privada) y `paideia.key.pub` (pública).
3. En *Settings → Secrets and variables → Actions* crea:

| Secreto | Valor |
|---|---|
| `TAURI_SIGNING_PRIVATE_KEY` | el contenido de `paideia.key` (ábrelo con el Bloc de notas y copia todo) |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | la contraseña que pusiste |
| `TAURI_UPDATER_PUBKEY` | el contenido de `paideia.key.pub` |

4. Saca una versión nueva (paso 4) e **instálala a mano una última vez**. Desde esa versión en adelante, las siguientes llegan solas.

Guarda `paideia.key` y su contraseña con la llave de Android: si las pierdes, tendrías que crear otras e instalar a mano una vez más. Sin estos secretos todo sigue funcionando; solo que la app de escritorio no se actualiza sola.

### 6. Tus otras apps

- **Inicio** (0.20 o más nueva) trae la tarjeta de Paideia: siguiente paso de tus rutas, repaso de hoy y tiempo de la semana. Lee la versión web de Paideia del mismo navegador, o lo último de `paideia-datos` si la conectaste ahí.
- **Enviar a Notas, Referencias o Tesis** y los **libros terminados en Biblioteca** funcionan en Paideia web, porque comparte sitio con esas apps (`airktcher27.github.io`). Abre cada una al menos una vez en ese navegador. En las apps nativas, *Enviar a…* abre Paideia web con la ficha y confirmas ahí.

## Cómo se guarda

- Todo vive primero en el dispositivo (IndexedDB) y funciona sin internet.
- Cada área, recurso, ruta, paso hecho y sesión es un registro aparte (módulo común `js/comun/`): si avanzas en el PC y en el celular sin sincronizar, se conservan las dos cosas. Si editas **lo mismo** en los dos, gana lo último.
- En el repo privado solo hay datos cifrados (AES-GCM con una llave derivada de tu contraseña); ni GitHub puede leerlos.
- La app nativa y la web de un mismo dispositivo tienen almacenes distintos: las une la sincronización.

## Migrar a un NAS o una Raspberry Pi

Nada de Paideia depende de GitHub salvo dos cosas, y las dos se cambian sin tocar el código:

1. **Datos:** en *Ajustes → Sincronización* elige **Forgejo** y escribe la dirección de tu servidor (por ejemplo `https://pi.tu-tailnet.ts.net`). Forgejo es un GitHub casero que corre bien en una Raspberry Pi; con Tailscale lo alcanzas desde cualquier lado sin abrir puertos. Antes de cambiar, descarga la copia cifrada y restáurala después.
2. **Web:** la carpeta `web/` es estática: sirve igual con Caddy o Nginx en el NAS.

El aviso de repaso (`revisor/avisar.mjs`) y las novedades (`revisor/novedades.mjs`) son scripts de Node: en la Pi corren igual con `cron` (el aviso cada hora, las novedades los domingos), con las variables `PAIDEIA_SERVIDOR=https://tu-forgejo PAIDEIA_DATOS=usuario/paideia-datos PAIDEIA_TOKEN=… PAIDEIA_CLAVE=…`, o con Forgejo Actions; ntfy también se puede alojar en la misma Pi.

Los cuadernos de Python bajan Pyodide de jsDelivr la primera vez. Para no depender de internet, copia la carpeta `full/` de la [versión 314.0.8 de Pyodide](https://github.com/pyodide/pyodide/releases) en el servidor y, en la consola del navegador de cada dispositivo, `localStorage.setItem("paideia:pyodide", "https://tu-servidor/pyodide/")`.

## Desarrollo

```bash
npm install
npm run web               # versión web en http://localhost:8080
npm run tauri dev         # app de escritorio (necesita Rust y, en Linux, libwebkit2gtk-4.1-dev)
npm run probar            # pruebas de Node: rutas, modelo, repaso, línea, aviso, novedades, lecciones, archivos, KOReader, semana, mapa y citas
node pruebas/navegador-ci.mjs        # pruebas en Chromium con Playwright (las mismas de GitHub Actions; npm install --no-save playwright y npx playwright install chromium)
```

Para Android en tu PC necesitas Android Studio (SDK + NDK); luego `npx tauri android init` y `npx tauri android dev`.

## Estructura

| Archivo | Para qué |
|---|---|
| `web/index.html`, `web/css/estilos.css` | La interfaz (la misma en la web y en las apps nativas) |
| `web/js/app.js` | Arranque, navegación, ajustes, sincronización |
| `web/js/vistas/` | Hoy, rutas, estudiar un paso, recursos, áreas |
| `web/js/modelo.js` | Rutas, avance, calendario, ritmo, importar de Biblioteca |
| `web/js/estudio.js` | Repaso FSRS, glosario, fichas, subrayados y notas de video |
| `web/js/vistas/repaso.js`, `glosario.js`, `ficha.js`, `bocetos.js`, `progreso.js` | Las vistas de la fase 2 |
| `web/js/linea.js`, `web/js/vistas/linea.js` | Línea de tiempo común y sus fechas iniciales |
| `web/js/novedades.js`, `web/js/vistas/novedades.js` | Novedades: OpenAlex, RSS de YouTube, bandeja |
| `web/js/python.js`, `web/js/vistas/cuaderno.js`, `web/cuadernos/` | Cuadernos de Python con Pyodide y sus plantillas (`# %%`) |
| `web/js/rescorla.js`, `web/js/vistas/leccion.js` | Simulador de Rescorla-Wagner y la tarea de Stroop |
| `web/js/vendor/jspsych/` | [jsPsych](https://www.jspsych.org) 8.4.0 y dos plugins, licencia MIT |
| `web/js/vendor/ts-fsrs.mjs` | [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) 5.4.2 (algoritmo FSRS-6), licencia MIT |
| `web/js/koreader.js`, `web/js/vistas/koreader.js` | KOReader: tiempo de lectura (estadísticas en SQLite) y subrayados de las carpetas `.sdr` |
| `web/js/vendor/sqljs/` | [sql.js](https://sql.js.org) 1.13.0 (SQLite en WebAssembly), licencia MIT |
| `web/js/semana.js`, `web/js/vistas/semana.js` | Resumen de la semana y su reflexión |
| `web/js/mapa.js`, `web/js/vistas/mapa.js` | Mapa de conceptos: grafo y disposición por fuerzas, sin librerías |
| `web/js/eco.js`, `web/js/vistas/eco.js` | Buscar por idea: Eco en el PC o el índice cifrado del celular (Transformers.js), búsqueda híbrida y vista |
| `web/js/citas.js`, `web/js/vistas/citas.js` | Citas APA 7, cita en el texto y BibTeX |
| `web/js/conexiones.js`, `web/js/vistas/enviar.js` | Enviar una ficha a Notas o a Referencias (y a Tesis) |
| `web/js/otras-apps.js`, `web/js/referencias.js` | Leer y escribir en tus otras apps y el módulo APA 7 de Referencias (copias idénticas a las de Biblioteca y Tesis) |
| `web/js/zip.js` | Descargar los bocetos en .zip (el mismo de Notas) |
| `web/js/rutas-md.js` | Leer y escribir rutas en Markdown |
| `web/js/metadatos.js` | Open Library, Crossref, OpenAlex, YouTube |
| `web/js/plataforma.js`, `web/js/nativo.js` | Diferencias entre app nativa y web; bandeja, widget, avisos propios y lo compartido |
| `web/js/vistas/oclusion.js` | Tarjetas de imagen con zonas |
| `web/js/fsrs-optimizar.js`, `web/js/fsrs-trabajador.js` | «Ajustar a mi memoria»: pesos FSRS propios dentro de la app |
| `web/js/comun/` | Sincronización cifrada compartida con tus otras apps (+ cliente Forgejo) |
| `web/rutas/` | Las nueve rutas en Markdown |
| `src-tauri/` | El envoltorio nativo (Rust, Tauri 2): ventana, enlaces externos, peticiones sin CORS, llavero, bandeja y avisos; el plugin de Android (Kotlin) con carpetas, Compartir, widget y KOReader |
| `.github/workflows/` | Publicar la web (`pages.yml`), pruebas en cada rama (`pruebas.yml`, con navegador), APK de prueba (`android.yml`), construir las apps (`release.yml`), el aviso de repaso (`avisar.yml`) y las novedades (`novedades.yml`) |
| `revisor/avisar.mjs`, `revisor/novedades.mjs`, `revisor/enlaces.mjs` | Los avisos por ntfy (repaso y enlaces rotos), la revisión semanal de novedades y la de enlaces, DOI e ISBN |
| `scripts/version.mjs` | Subir el número de versión |
| `pruebas/` | Pruebas de Node y pruebas en navegador con Playwright |

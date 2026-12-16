# Cambios

## 0.12.0 · 16 dic 2026
Quinta parte de la serie **Telefonía IP**.

- **Telefonía IP 5 · La aplicación de la central: roles, casos, WhatsApp, supervisión y pruebas** (muy avanzado): usuarios con contraseñas Argon2id, segundo factor TOTP y sesiones; permisos por rol revisados en la API; casos e historial en PostgreSQL con edición concurrente; tablero en vivo con WebSocket y Redis pub/sub; escuchar, susurrar e intervenir con canales espía de ARI; llamadas salientes con drouting de Kamailio y límites contra fraude; WhatsApp con la API de Meta (webhook firmado, ventana de 24 horas, plantillas, estados); pruebas de navegador con Playwright y micrófono falso; manuales de falla y ensayos.
- Trae preguntas de lectura, controles con clave y criterios en los seis módulos, un proyecto final de la serie y un caso simulado. Si ya agregaste Telefonía IP 4, Paideia te ofrece la 5 al terminarla; también está en **Rutas → Rutas iniciales**.

## 0.11.0 · 16 dic 2026
Serie nueva **Telefonía IP**, en el área Programación: cuatro partes para montar, entender y mantener una central de llamadas propia con Asterisk.

- **Telefonía IP 1 · Redes, Linux y la voz en la red** (inicial): capas, subredes, DHCP, NAT y VLAN; Linux en el servidor; capturas con tcpdump, Wireshark y sngrep; SIP, SDP, RTP, códecs y calidad de la voz.
- **Telefonía IP 2 · Asterisk por dentro y un repartidor de llamadas en Python** (intermedio): arquitectura, PJSIP y NAT, dialplan y colas, ARI y AMI, Python asíncrono, Redis y PostgreSQL.
- **Telefonía IP 3 · WebRTC, la consola del agente y el borde con Kamailio y rtpengine** (avanzado): TLS y certificados propios, WebRTC por dentro, SIP.js y FastAPI, Kamailio con dispatcher y rtpengine.
- **Telefonía IP 4 · Red del sitio, alta disponibilidad, pruebas de carga y operación** (muy avanzado): planear y simular la red en GNS3, QoS y ancho de banda, keepalived y Ansible, SIPp, grabación, Prometheus y HOMER, seguridad y troncales.
- Cada parte trae preguntas de lectura, controles con clave y criterios, ejercicios de laboratorio y un caso simulado. Se agregan desde **Rutas → Rutas iniciales**.

## 0.10.0 · 13 dic 2026
Tema **Sobrio** y **movimiento**, con la base común de todas las apps (diseno-apps 1.0).

**Ajustes → Apariencia**
- Estilo nuevo **Sobrio**: menú lateral y barra de abajo oscuros, tarjetas de rutas y áreas en cuatro pasteles, letra Plus Jakarta Sans (va dentro de la app, también sin internet).
- **Tono** (solo con Sobrio): 12 colores. **Movimiento**: Según el sistema, Completo, Suave o Apagado. El estilo, el tono y el movimiento se comparten con tus otras apps; el modo sigue siendo de cada dispositivo.

**Efectos**
- Cambio de vista con transición (hacia adentro o hacia atrás según adónde vas), menú y barras que no parpadean.
- Botones y chips que se hunden al presionar; tarjetas que se levantan al pasar el ratón.
- Cambio de estilo, modo o tono que se extiende en círculo desde el botón.
- Listas que entran escalonadas, filas que aparecen al bajar, barras de progreso que se llenan.
- Diálogos y avisos que entran y salen suave; check que se dibuja al sincronizar y al guardar una ficha.
- En una ruta y en una ficha, una línea arriba muestra cuánto llevas leído. Las rutas con 3 módulos o más tienen un índice pegado arriba que marca el módulo donde vas.
- En Hoy, un fondo suave detrás del saludo baja más lento que la página. Botón para volver arriba en las páginas largas.
- Con «reducir movimiento» del sistema queda en Suave (solo fundidos); Apagado quita todo.

## 0.9.0 · 13 dic 2026
Lo que quedaba del plan de mejoras de diciembre (sin el tutor con Claude).

**Repaso**
- Tarjetas de **imagen con zonas**: subes una lámina, dibujas rectángulos sobre lo que quieres tapar y escribes la respuesta de cada uno. Se preguntan todas juntas o una tarjeta por zona.
- **Ajustar a mi memoria** (Ajustes → Repaso): calcula tus pesos FSRS dentro de la app, con tu historial (desde unos 400 repasos), sin Python. Muestra cuánto mejora la predicción y tú decides si los guardas.

**En el celular y el PC (apps nativas)**
- El token de sincronización y el de Eco se guardan en el llavero del sistema (Windows, Linux) o en el almacén de claves de Android, no en el almacenamiento de la página. Se mudan solos al abrir.
- Avisos propios del sistema para el repaso, sin ntfy (Ajustes → En este teléfono/equipo).
- Escritorio: icono en la bandeja con los repasos de hoy o la sesión en curso, y la opción de cerrar a la bandeja.
- Android: **Compartir → Paideia** desde cualquier app deja el enlace en la bandeja; **widget** con los repasos de hoy y el siguiente paso; **KOReader automático** eligiendo una vez su carpeta.

**Rutas y avisos**
- La revisión de los lunes también comprueba los **DOI** (doi.org) y los **ISBN** (dígito de control, Open Library y Google Books). Un DOI o ISBN roto se ve en el paso.
- Aviso opcional por ntfy los lunes si se cayó un enlace, DOI o ISBN de **tus** rutas.
- Contenido de las series 3 a 6 (Filosofía, Política, Historia, Literatura, Artes, Programación y Portugués; segundo caso en Psicología y CBS).
- **Enviar a…** en la ficha de lectura: a Notas (nota con enlace de vuelta a la ficha, en el cuaderno que elijas) o a Referencias de Biblioteca, con la opción de sumarla a la colección de un proyecto de Tesis. En las apps nativas abre Paideia web para confirmar.
- Al abrir Paideia web, los libros que terminaste en Biblioteca marcan solos sus pasos.
- La tarjeta de Paideia ya está en Inicio 0.20 (se quitó `extras/inicio/`). Biblioteca 0.6 deja sus Rutas de consulta.

**Más rápida**
- Guardar ya no copia todo el documento: solo se comparan a fondo los registros que cambiaron (con tres años de datos, de unos 110 ms a unos 40 ms por guardado en la prueba).
- Al sincronizar, si nada cambió en GitHub no se vuelve a bajar el archivo (GitHub responde 304).
- Las listas largas (Recursos, Tarjetas) se pintan por tandas; antes las tarjetas se cortaban en 300.

**Por dentro**
- Pruebas en un Chromium de verdad en GitHub Actions (todas las vistas en PC y celular, dos dispositivos sincronizando y una tarjeta con zonas).
- El APK de Android se compila en cada rama que toca `src-tauri` (artefacto de prueba, firmado con una llave temporal) y también a mano desde Actions.
- `release.yml` crea el release como borrador y lo publica al final, con todos los archivos: mientras se arman los instaladores, «Buscar actualizaciones» ya no falla con «Could not fetch a valid release JSON» (pasó con la v0.8.1).
- `scripts/optimizar-fsrs.py` avisa bien cuando a py-fsrs le falta el optimizador.

## 0.8.1 · 12 dic 2026
- Contenido, serie 2: claves y criterios en los 40 controles de Psicología 6 a 10 y CBS 3 y 4, y casos simulados en Psicología 6, 7, 8 y 10.

## 0.8.0 · 12 dic 2026
Todo el plan de mejoras de diciembre en una tanda (doc «Paideia · Plan de mejoras (diciembre 2026)»).

**Aprender mejor**
- Los pasos pueden traer detalles en el Markdown (líneas con sangría): clave de respuesta, criterios, preguntas de lectura, viñeta de caso y alternativas para conseguir la lectura. Tipos nuevos `[caso]` (caso clínico simulado) y `[comentario]` (comentario de texto guiado por partes).
- Al responder un control o un caso, se compara con la clave y los criterios y la respuesta puede pasar a una tarjeta. Las preguntas de lectura también.
- Si marcas que entendiste poco, Paideia propone releer en tres días (aparece en Hoy) o preguntarle a un tutor con el contexto del paso copiado.
- Síntesis al cerrar cada módulo y cada parte (colección `sintesis`), prueba de entrada opcional al empezar una parte y una pregunta puente entre dos áreas en Hoy.
- «Agregar las partes que faltan» de una serie de un solo toque.

**Repaso**
- Tarjetas con huecos (`{{…}}`), con imagen y con voz («Escuchar», tecla v; portugués con voz pt-BR).
- Las sesiones mezclan las áreas (se puede apagar), cada área puede tener su propia retención y se puede usar pesos FSRS propios (`scripts/optimizar-fsrs.py` los calcula del historial exportado).
- Cada tarjeta guarda hasta 400 repasos con la hora y los segundos que tardaste; «Exportar repasos» en CSV.

**Leer**
- Lector de PDF dentro de Paideia (`#leer/<recurso>`, pdf.js): páginas, zoom, recuerda dónde ibas, guarda lo seleccionado como cita con su página y tiene modo enfocado. En Hoy, «Ibas en la página N».
- KOReader también lee los respaldos `.zip` (elegidos o dentro de la carpeta).
- En cada paso, «Relacionado en tus lecturas» con Eco.

**Moverse por la app**
- Menú agrupado (Conceptos y Seguimiento, plegables), paleta de búsqueda con Ctrl+K, enlace para saltar al contenido, foco visible y menos animación si el sistema lo pide. En el celular, el botón «Más» abre el menú completo.
- Plan de hoy: un orden posible con repasos, relecturas y el siguiente paso, con el tiempo estimado según tu ritmo.

**Por dentro**
- Las letras de los cinco estilos van dentro de la app (sin Google Fonts).
- Escritorio con política de seguridad de contenido y permisos de red solo para https.
- Revisión semanal de enlaces rotos (`revisor/enlaces.mjs`): Pages publica `enlaces.json` y la app marca los enlaces caídos.
- Diagnóstico en Ajustes (tamaño de los datos, tiempo de guardado, última sincronización) para copiar al pedir ayuda.
- Pruebas en cada push (`pruebas.yml`), con `cargo check` de la parte nativa; `version.mjs --comprobar` revisa que la versión sea la misma en todos lados.

## 0.7.0 · 12 dic 2026
- Buscar por idea (`#eco`): pasajes de tus lecturas, subrayados, clases y notas por lo que dicen, aunque no uses las mismas palabras. En el PC le pregunta a Eco; en el celular usa el índice cifrado que Eco sube a `eco-datos` y convierte la pregunta en vector ahí mismo (Transformers.js). Filtros por fuente, carpeta y fecha; Abrir (PDF en su página con Eco, recurso, nota), Parecidos y Copiar cita.
- Al buscar aparece «Buscar por idea»; en cada recurso, el botón «En tus lecturas».
- Ajustes → Buscar por idea: usuario, repo, token de solo lectura y contraseña del índice (se quedan en el equipo).

## 0.6.0 · 12 dic 2026
- KOReader: el tiempo que lees en el lector los libros de tus rutas se suma al calendario de constancia (estadísticas `statistics.sqlite3`, leídas con sql.js), y en Windows y Linux los subrayados llegan solos a la ficha de cada recurso desde la carpeta de KOReader o el respaldo de la Estación, cada vez que abres Paideia. Ajustes → Rutas → KOReader.
- Resumen de la semana (`#semana`): tiempo por día y área, pasos, recursos terminados, repasos, conceptos, subrayados, lectura en KOReader y una reflexión que se guarda y sincroniza (colección `semanas`). Copiar en Markdown; aviso en Hoy los domingos y lunes.
- Mapa de conceptos (`#mapa`): el glosario como red, con filtros por área, recursos como nodos, búsqueda, zoom y arrastre (también con dos dedos).
- Citar: en la ficha, referencia APA 7 (con cursivas al pegar), cita en el texto y BibTeX, en español o inglés; en Recursos, Exportar BibTeX (`.bib` para Zotero o LaTeX).
- README al día (versión, tabla de las 42 rutas con Psicología en 10 partes y horas recalculadas).

## 0.5.1 · 7 dic 2026
- La página de cada área muestra primero su serie en orden (parte 1, 2, 3…) y debajo, en «De otras áreas», las rutas de otras series que también la tocan (CBS y Portugués 4 en Psicología, Filosofía 4 en Política). El área principal de una ruta es la primera de su lista de áreas.

## 0.5.0 · 6 dic 2026
- Psicología pasa de 4 a 10 partes: 3 relaciones objetales (Fairbairn, Winnicott, Balint, Bion, Bowlby, Kernberg, Ogden), 4 self, intersubjetividad y giro relacional (Kohut, Stolorow, Mitchell, Benjamin, Stern y el Grupo de Boston, mentalización, Wachtel), 5 el proceso psicoterapéutico psicodinámico, 6 modelos breves y para la personalidad (TLDP, ISTDP, TFP, MBT), 7 humanista, existencial y experiencial, 8 pareja, familia y grupos, 9 otros enfoques (breve) y 10 forense. Las partes 1 y 2 suman Hill, Norcross y Alexander, Anna Freud y Mitchell y Black.
- Cada serie declara cuántas partes tiene; la vista de series muestra «parte n de N».
- F11 alterna la pantalla completa en la app de escritorio (Esc la quita).

## 0.4.7 · 5 dic 2026
- Archivos de lectura: lista de vínculos que apuntan a archivos que no están en la carpeta, con opción de quitarlos; aviso si la carpeta elegida no es la de Paideia; fuera de `Área/Parte N` nada se vincula solo; nombres comparados en NFC (también en Android al abrir).

## 0.4.6
- `release.yml` se detiene si la etiqueta no coincide con la versión del código (la v0.4.5 salió con código 0.4.4 y se borró).
- Archivos de lectura: el resumen cuenta archivos y muestra a qué recurso va cada uno, con «quitar».

## 0.4.4
- «Buscar actualizaciones» cierra Ajustes para que se vea el aviso y muestra el error si no puede revisar.

## 0.4.3
- Abrir los PDF y EPUB desde Paideia: carpeta de lecturas, vínculo automático por nombre y por carpeta, «Abrir PDF» en el paso y la ficha. Escritorio con comandos propios; Android con el plugin `tauri-plugin-lecturas`.

## 0.4.2
- Las 36 rutas aplican el análisis de calidad (recursos centrales nuevos, más equilibrio de perspectivas, ediciones al día, horas corregidas).
- Aviso «Actualizar» para pasar una ruta ya agregada a su versión nueva sin perder avance.

## 0.4.1
- Actualizaciones automáticas en Windows y Linux (plugin updater, `latest.json` firmado).

## 0.4.0
- 36 rutas por niveles (9 series de 4 partes) y los libros de Biblioteca dentro de las rutas.

## 0.3.1
- APK de Android en los Releases.

## Fases 1 a 3 (antes de 0.3)
- Fase 1: áreas, recursos, rutas en Markdown, repaso FSRS, glosario, fichas, progreso, sincronización cifrada, apps nativas.
- Fase 2: línea de tiempo común, bocetos, importar de Biblioteca, abandonar con motivo.
- Fase 3: novedades semanales (OpenAlex, YouTube, ntfy), cuadernos de Python con Pyodide, lecciones de CBS (Rescorla-Wagner, Stroop con jsPsych).

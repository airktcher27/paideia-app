# Telefonía IP 4 · Red del sitio, alta disponibilidad, pruebas de carga y operación
área: Programación
serie: Telefonía IP
parte: 4
nivel: muy avanzado
objetivo: Diseñar y simular la red de una central para cientos de agentes, hacerla resistente a la caída de cualquier equipo, probarla con carga real y operarla con grabación, métricas, seguridad y troncales de un operador.
requiere: Telefonía IP 3 · WebRTC, la consola del agente y el borde con Kamailio y rtpengine
fuente: Paideia · armada por Claude (dic 2026) para montar y mantener una central de llamadas propia con Asterisk
revisada: 2026-12
referencias: documentación de GNS3, SIPp, keepalived, Ansible y Prometheus; RFC 4594

La última parte es la que convierte un laboratorio en un servicio: la red del sitio planeada y simulada antes de comprar equipos, servidores duplicados que sobreviven a una falla, pruebas con cientos de llamadas falsas, y la operación diaria con grabaciones, métricas, alertas, seguridad y la conexión con el operador. Termina con un proyecto que junta todo antes de un piloto con pocos agentes.

## Módulo 1 · Planear y simular la red
objetivo: Diseñar VLAN, direcciones, QoS y ancho de banda, y probar el diseño en un emulador.
- [web] GNS3 — primeros pasos, la GNS3 VM, nodos Docker y QEMU, y conectar con la red real · 6 h · url:https://docs.gns3.com/docs · idioma: inglés
  pregunta: ¿Qué diferencia hay entre un simulador como Packet Tracer y un emulador como GNS3?
  pregunta: ¿Por qué las imágenes QEMU deben correr dentro de la GNS3 VM?
  alternativa: Containerlab, que describe la misma clase de laboratorio en un archivo de texto que se guarda en Git https://containerlab.dev/
- [web] RFC 4594, clases de servicio DiffServ — clases de telefonía (EF) y de señalización (CS3) · 2 h · url:https://www.rfc-editor.org/rfc/rfc4594 · idioma: inglés
  pregunta: ¿Por qué la voz va marcada EF (46) y la señalización CS3 (24), y qué hace un switch con esas marcas?
- [ejercicio] Modela en GNS3 la red de una central de 300 agentes: VLAN de gestión, servidores de voz, agentes (/23), supervisión, borde y almacenamiento; un firewall Debian con nftables entre ellas y una regla de prioridad para la voz · 10 h
- [ejercicio] Escribe la matriz de puertos del firewall (quién habla con quién, por qué protocolo y puerto) y el cálculo de ancho de banda para 400 llamadas con 30 % de margen · 2 h
- [repaso] VLAN, troncal 802.1Q, plan de direcciones, QoS, DSCP, EF, CS3, cola de prioridad, matriz de puertos, GNS3, Containerlab
- [control] ¿Por qué no basta con que el navegador del agente marque el audio con DSCP EF, y qué se hace en su lugar?
  clave: Porque en Windows el navegador no puede marcar DSCP de forma confiable (el sistema quita o ignora la marca si no hay una política) y, aunque la marcara, un equipo del usuario no debería decidir su propia prioridad. Por eso la marca se pone en la red: el switch de acceso clasifica por la dirección y el rango de puertos de rtpengine y marca EF, o el área de sistemas aplica una política de QoS de Windows por programa y puertos. Luego cada salto debe confiar en esa marca y darle una cola de prioridad, también en el enlace hacia el operador.
  criterios: dice que el navegador o Windows no marcan de forma confiable; propone que el switch clasifique por dirección y puertos; nombra la política de QoS de Windows como alternativa; dice que cada salto debe respetar la marca con una cola de prioridad

## Módulo 2 · Alta disponibilidad y configuración como código
objetivo: Que ninguna falla de un solo equipo deje la central sin recibir llamadas, y que todo servidor se pueda rehacer desde Git.
- [web] keepalived — VRRP y direcciones IP virtuales · 3 h · url:https://www.keepalived.org/ · idioma: inglés
  pregunta: ¿Cómo decide VRRP cuál de dos equipos tiene la dirección virtual y qué pasa cuando el principal se cae?
  pregunta: ¿Qué es un «split brain» y cómo se evita?
- [web] Ansible — primeros pasos: inventario, playbooks, roles y plantillas · 6 h · url:https://docs.ansible.com/ · idioma: inglés
  pregunta: ¿Qué significa que una tarea de Ansible sea idempotente y por qué importa?
- [ejercicio] Duplica Kamailio y rtpengine con una dirección virtual de keepalived y escribe en Ansible la configuración de un Asterisk para poder rehacerlo desde cero en minutos · 12 h
- [repaso] alta disponibilidad, punto único de falla, VRRP, dirección virtual, split brain, drenar un nodo, Ansible, idempotencia, inventario, plantilla
- [control] Explica cómo sacas un Asterisk de servicio para actualizarlo sin cortar llamadas.
  clave: Se drena: primero se marca el nodo como inactivo en el dispatcher de Kamailio, así ya no recibe llamadas nuevas pero las que tiene siguen; el repartidor tampoco le asigna agentes nuevos. Se espera a que sus llamadas en curso terminen (mirando `core show channels` o las métricas), y solo entonces se detiene, se actualiza con Ansible y se prueba con llamadas de prueba antes de devolverlo al dispatcher. Las llamadas en curso no se pueden mover de un Asterisk a otro, por eso hay que esperar en vez de apagar.
  criterios: marca el nodo inactivo en el dispatcher; dice que las llamadas en curso siguen; espera a que terminen; actualiza y prueba antes de devolverlo; explica por qué no se puede apagar sin más

## Módulo 3 · Pruebas de carga y de fallas
objetivo: Saber cuántas llamadas aguanta la central y qué pasa cuando algo se rompe, antes de que pase de verdad.
- [web] SIPp — escenarios integrados, escenarios XML, datos desde CSV, medios y estadísticas · 6 h · url:https://sipp.readthedocs.io/ · idioma: inglés
  pregunta: ¿Qué controlan las opciones -r, -l, -m y -d de SIPp?
  pregunta: ¿Cómo manda SIPp audio grabado en un pcap y por qué no sirve para probar WebRTC?
- [ejercicio] Con un SIPp haciendo de operador y otro de agentes que contestan, sube la carga de 50 en 50 hasta 400 llamadas simultáneas con grabación; anota CPU, disco, memoria y errores en cada escalón · 8 h
- [ejercicio] Rompe una cosa a la vez durante una prueba con carga (un Asterisk, un Kamailio, Redis, el repartidor, la base de datos) y escribe qué pasó con las llamadas en curso y con las nuevas · 6 h
- [repaso] SIPp, escenario, llamadas por segundo, llamadas simultáneas, prueba de carga, prueba de fallas, cuello de botella, línea base
- [control] La prueba de carga empieza a fallar en 250 llamadas simultáneas. ¿Cómo averiguas cuál es el cuello de botella?
  clave: Se repite la prueba subiendo despacio y mirando a la vez los recursos de cada pieza: CPU por núcleo y por proceso en Asterisk, rtpengine y Kamailio (un solo núcleo al 100 % basta para fallar), escritura en disco de las grabaciones, memoria, descriptores de archivo y la red. Se revisan los errores de SIPp (qué mensaje falla: 503, tiempo de espera, sin audio), los registros de cada servicio y las métricas del repartidor (eventos acumulados). Se cambia una sola cosa a la vez (por ejemplo apagar la grabación) y se vuelve a medir para confirmar la causa.
  criterios: sube la carga por escalones; mira CPU por núcleo y por proceso; revisa el disco de grabaciones; lee los errores de SIPp y de los registros; cambia una variable a la vez para confirmar

## Módulo 4 · Grabación y almacenamiento
objetivo: Grabar todas las llamadas, comprimirlas, guardarlas con copia y encontrarlas rápido.
- [capítulo] Asterisk: The Definitive Guide — capítulo 11 (funciones de la central, incluida la grabación) · 2 h · autor: Jim Van Meggelen, Leif Madsen y Russell Bryant · ed: O'Reilly · isbn:9781492031604 · idioma: inglés
  pregunta: ¿Qué diferencia hay entre grabar con MixMonitor y grabar desde ARI con un puente o un snoop?
- [ejercicio] Graba llamadas desde el repartidor, comprímelas a Opus o MP3 en segundo plano, guarda en PostgreSQL dónde está cada archivo y calcula cuánto disco ocupa un año con 300 agentes · 6 h
- [repaso] MixMonitor, snoop, grabación, compresión, retención, copia de seguridad, NAS, metadatos de la llamada
- [control] ¿Por qué no conviene comprimir cada grabación en el mismo servidor y al mismo tiempo que se atienden las llamadas?
  clave: Porque comprimir audio gasta CPU y disco, y en un servidor de voz la CPU que falta se nota enseguida como audio cortado o llamadas rechazadas. Se graba en un formato liviano (WAV o similar) y la compresión se hace después, con baja prioridad (nice, ionice), en horas de poca carga o en otro equipo. Así el pico de llamadas nunca compite con la compresión.
  criterios: dice que comprimir gasta CPU y disco; relaciona la falta de CPU con la calidad del audio; propone comprimir después, con baja prioridad o en otro equipo

## Módulo 5 · Observabilidad
objetivo: Saber en cada momento cómo está la central y encontrar qué le pasó a cualquier llamada.
- [web] Prometheus — vista general: métricas, consultas PromQL, exportadores y alertas · 4 h · url:https://prometheus.io/docs/introduction/overview/ · idioma: inglés
  pregunta: ¿Qué diferencia hay entre un contador y un medidor, y por qué se usa rate() sobre un contador?
  pregunta: ¿Cómo avisa Alertmanager cuando un Asterisk deja de reportar?
- [web] HOMER — captura y búsqueda de toda la señalización SIP · 3 h · url:https://github.com/sipcapture · idioma: inglés
  pregunta: ¿Qué gana una central al guardar toda la señalización SIP en vez de capturar solo cuando hay una queja?
- [proyecto] Tablero en vivo: llamadas en espera, agentes por estado, tiempo de espera y nodos caídos, con métricas de Asterisk (res_prometheus) y del repartidor, y una alerta cuando cae un nodo · 12 h
- [repaso] métrica, contador, medidor, PromQL, exportador, Alertmanager, HOMER, registro centralizado, Call-ID, nivel de servicio
- [control] Un supervisor pregunta qué le pasó a la llamada de un cliente a las 10:42. ¿Cómo lo averiguas en menos de cinco minutos?
  clave: Se busca la llamada por el número y la hora en la base de datos del repartidor, que guarda su identificador, el agente, el nodo y los tiempos (entrada, espera, contestada, colgada y quién colgó). Con el Call-ID o el número se busca en HOMER toda la señalización de esa llamada (operador, Kamailio, Asterisk y navegador), y si hace falta se escucha la grabación y se miran las métricas de ese nodo a esa hora (pérdida, CPU). Todo debe estar enlazado por un mismo identificador para no buscar a mano en cuatro sistemas.
  criterios: empieza por la base del repartidor; usa el Call-ID o el número en HOMER; nombra la grabación o las métricas; dice que todo se enlaza por un identificador común

## Módulo 6 · Seguridad y troncales del operador
objetivo: Proteger la central contra fraude y ataques, y conectarla con un operador SIP.
- [capítulo] Asterisk: The Definitive Guide — capítulos 7 (conexión con el exterior) y 22 (seguridad) · 4 h · autor: Jim Van Meggelen, Leif Madsen y Russell Bryant · ed: O'Reilly · isbn:9781492031604 · idioma: inglés
  pregunta: ¿Qué es el fraude telefónico por cuentas SIP robadas y qué tres medidas lo frenan?
  pregunta: ¿Qué diferencia hay entre una troncal que se registra y una que se autentica por dirección IP?
- [ejercicio] Endurece el laboratorio: firewall con nftables que solo deja entrar SIP y RTP desde las direcciones del operador y de los agentes, contraseñas largas, contextos sin salida internacional y límites de llamadas por minuto en Kamailio · 6 h
- [repaso] fraude telefónico, troncal SIP, registro saliente, autenticación por IP, nftables, ratelimit, contexto de salida, contraseña fuerte, TLS
- [control] Una mañana encuentras cientos de llamadas internacionales hechas de madrugada desde una extensión. ¿Qué haces primero y qué cambias para que no se repita?
  clave: Primero se corta: deshabilitar o cambiar la contraseña de esa extensión, bloquear en el firewall las direcciones de origen y suspender la salida internacional; luego se avisa al operador para que bloquee y revise los cargos. Después se averigua cómo entraron (contraseña débil, extensión expuesta a internet, registro desde un país sin relación) con los registros de Asterisk y de Kamailio. Para que no se repita: contraseñas largas al azar, registro solo desde las redes permitidas, contextos sin salida internacional para los agentes, límites de llamadas y de gasto con el operador, y alertas cuando las llamadas salientes se salen de lo normal.
  criterios: corta primero (contraseña, firewall, salida internacional); avisa al operador; investiga con los registros; propone contraseñas fuertes y restricción por red; propone límites y alertas
- [proyecto] Proyecto final: todo el camino del diseño funcionando en el laboratorio (operador falso → Kamailio y rtpengine duplicados → dos Asterisk → repartidor → consola web), con 400 llamadas de SIPp, grabación, tablero, alertas y un documento de operación (cómo arrancar, cómo drenar un nodo, cómo diagnosticar una llamada) · 30 h
- [caso] Se cae un nodo en plena operación (caso simulado) — escribe qué pasó, qué haces en los primeros minutos y qué cambias después · 1 h
  viñeta: Un martes a las 10:15, con 280 llamadas en curso repartidas entre tres Asterisk, uno de ellos se reinicia por falta de memoria. Los 95 clientes que hablaban en ese nodo quedan cortados. Durante los dos minutos siguientes, una de cada tres llamadas nuevas sigue yendo a ese nodo y falla con un 503; el tablero muestra los 95 agentes «en llamada» aunque ya no tienen a nadie.
  clave: Las llamadas en curso en un Asterisk que se reinicia se pierden: no hay forma de moverlas a otro nodo. Lo que sí falló fue la detección: el dispatcher siguió mandando llamadas porque revisa cada demasiado tiempo (o no revisa) y no reintentó en otro nodo ante el 503 (falta failure_route); y el repartidor no limpió el estado de los agentes porque no recibió los StasisEnd del nodo caído. En los primeros minutos: sacar el nodo del dispatcher a mano, liberar en el repartidor a los agentes de ese nodo y revisar por qué se quedó sin memoria. Después: chequeo más frecuente en el dispatcher y failure_route que reintente en otro nodo ante 503 o tiempo de espera; que el repartidor, al perder la conexión ARI de un nodo, pase a libres a sus agentes; alerta de memoria antes del límite; y una prueba de fallas que lo reproduzca.
  criterios: reconoce que las llamadas en curso del nodo se pierden; explica por qué el dispatcher siguió mandando llamadas; propone failure_route o un chequeo más frecuente; explica el estado viejo de los agentes y propone limpiarlo al perder la conexión ARI; propone alertas y una prueba que lo reproduzca

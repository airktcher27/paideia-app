# Telefonía IP 2 · Asterisk por dentro y un repartidor de llamadas en Python
área: Programación
serie: Telefonía IP
parte: 2
nivel: intermedio
objetivo: Entender la arquitectura de Asterisk (PJSIP, dialplan, colas, ARI y AMI) y escribir en Python asíncrono un repartidor que asigne llamadas a agentes con Redis y PostgreSQL.
requiere: Telefonía IP 1 · Redes, Linux y la voz en la red
fuente: Paideia · armada por Claude (dic 2026) para montar y mantener una central de llamadas propia con Asterisk
revisada: 2026-12
referencias: Van Meggelen, Bryant y Madsen, Asterisk: The Definitive Guide (5.ª ed.); documentación oficial de Asterisk; Fowler, Python Concurrency with asyncio

La segunda parte entra en Asterisk: cómo está armado, cómo se configuran las extensiones con PJSIP, cómo decide el dialplan y cómo se controla una llamada desde un programa propio con ARI. Termina con un repartidor de llamadas en Python, la pieza que en una central grande reemplaza a la cola integrada de Asterisk. Se estudia en Asterisk 22 LTS y se pasa a 24 LTS antes de producción (soporte de 24 hasta octubre de 2031).

## Módulo 1 · Arquitectura e instalación de Asterisk
objetivo: Saber cómo está armado Asterisk por dentro e instalarlo desde el código fuente.
- [libro] Asterisk: The Definitive Guide — 5.ª ed., capítulos 2 (arquitectura) y 3 (instalación) · 6 h · autor: Jim Van Meggelen, Leif Madsen y Russell Bryant · ed: O'Reilly · isbn:9781492031604 · idioma: inglés
  pregunta: ¿Qué son los módulos de Asterisk (canales, aplicaciones, funciones, recursos, códecs) y cómo se cargan?
  pregunta: ¿Qué es un canal en Asterisk y qué es un puente (bridge)?
  alternativa: documentación oficial de Asterisk, con la instalación desde el código y la lista de versiones con sus fechas de soporte https://docs.asterisk.org/
- [web] Documentación de Asterisk — versiones y su ciclo de soporte, e instalación desde el código fuente · 2 h · url:https://docs.asterisk.org/ · idioma: inglés
  pregunta: ¿Qué diferencia hay entre una versión estándar y una LTS de Asterisk, y hasta cuándo recibe arreglos de seguridad cada una?
- [ejercicio] Instala Asterisk LTS desde el código en un Debian de laboratorio (install_prereq, configure, menuselect, make, make install, make samples o configuración mínima) y deja anotado cada paso · 4 h
- [repaso] módulo, canal, puente, aplicación, función de dialplan, consola de Asterisk, LTS, menuselect
- [control] ¿Qué pasa por dentro de Asterisk cuando dos teléfonos SIP hablan entre sí?
  clave: Asterisk no deja pasar la llamada como un proxy: es un agente de dos lados (B2BUA). Por cada teléfono crea un canal (PJSIP/6001-… y PJSIP/6002-…); el dialplan decide qué hacer con el canal que llamó y la aplicación Dial crea el segundo canal y, cuando contestan, los une en un puente. El audio de cada canal entra a Asterisk y sale por el otro (salvo que se permita medios directos). Cada canal tiene su propio diálogo SIP con su teléfono, así que Asterisk puede grabar, transferir o cortar cualquiera de los dos lados.
  criterios: dice que Asterisk es un B2BUA y no un proxy; nombra los dos canales; explica que Dial crea el segundo canal; nombra el puente; menciona por dónde pasa el audio o los medios directos

## Módulo 2 · Extensiones con PJSIP y NAT
objetivo: Configurar endpoints, autenticación, transportes y NAT en pjsip.conf.
- [web] Documentación de Asterisk — Configuring res_pjsip: secciones y relaciones, autenticación, NAT, registros salientes y solución de problemas · 6 h · url:https://docs.asterisk.org/ · idioma: inglés
  pregunta: ¿Qué relación hay entre las secciones endpoint, aor, auth y transport de pjsip.conf?
  pregunta: ¿Qué hacen direct_media, rtp_symmetric, force_rport y rewrite_contact?
- [capítulo] Asterisk: The Definitive Guide — capítulo 5 (configuración de los dispositivos) · 3 h · autor: Jim Van Meggelen, Leif Madsen y Russell Bryant · ed: O'Reilly · isbn:9781492031604 · idioma: inglés
  pregunta: ¿Por qué el libro recomienda nombres de endpoint que no sean el número de la extensión?
- [ejercicio] Crea tres extensiones con PJSIP, regístralas desde un softphone de computador y otro de celular, y usa pjsip show endpoints, pjsip show contacts y pjsip set logger on para ver qué pasa · 2 h
- [repaso] endpoint, aor, auth, transport, contacto, registro, direct_media, rtp_symmetric, rewrite_contact, pjsip set logger
- [control] Un teléfono se registra pero no recibe llamadas después de unos minutos. ¿Qué revisas en PJSIP?
  clave: Casi siempre es NAT: el teléfono se registró desde una dirección y puerto que el router cerró porque no hubo tráfico. Se revisa con `pjsip show contacts` a qué dirección quedó registrado y si responde (qualify). Se corrige con `qualify_frequency` en el aor para mantener abierto el NAT, con `rewrite_contact=yes` para registrar la dirección real, y con un intervalo de registro más corto en el teléfono. También conviene mirar `max_contacts`, porque si el teléfono se registró dos veces puede estar llamando al contacto viejo.
  criterios: sospecha del NAT o del cierre del puerto; usa pjsip show contacts; propone qualify; propone rewrite_contact o un registro más frecuente; nombra max_contacts o contactos viejos

## Módulo 3 · Dialplan y colas
objetivo: Escribir el dialplan que decide qué hace cada llamada y conocer app_queue como respaldo.
- [capítulo] Asterisk: The Definitive Guide — capítulos 6 y 10 (dialplan básico y avanzado) · 6 h · autor: Jim Van Meggelen, Leif Madsen y Russell Bryant · ed: O'Reilly · isbn:9781492031604 · idioma: inglés
  pregunta: ¿Qué son un contexto, una extensión, una prioridad y un patrón como _600X?
  pregunta: ¿Por qué los contextos son también una frontera de seguridad?
- [capítulo] Asterisk: The Definitive Guide — capítulo 12 (colas ACD) · 3 h · autor: Jim Van Meggelen, Leif Madsen y Russell Bryant · ed: O'Reilly · isbn:9781492031604 · idioma: inglés
  pregunta: ¿Qué estrategias de reparto tiene app_queue y qué estado de los agentes guarda?
  pregunta: ¿Por qué una cola integrada se vuelve difícil de manejar con cientos de agentes repartidos en varios servidores?
- [ejercicio] Escribe un dialplan con un contexto interno, una extensión de eco, una que reproduzca un audio y una cola de respaldo con dos agentes · 2 h
- [repaso] contexto, extensión, prioridad, patrón, variable de canal, Dial, Queue, Stasis, Playback, Echo, include
- [control] ¿Cómo haces que una llamada vaya a tu programa propio y, si el programa no está, caiga en una cola de respaldo?
  clave: En el dialplan se manda la llamada a `Stasis(nombre-de-la-app)`. Si ninguna aplicación ARI con ese nombre está conectada, Stasis termina enseguida y deja la variable `STASISSTATUS` en FAILED; la siguiente prioridad revisa esa variable con `GotoIf($["${STASISSTATUS}" = "FAILED"]?respaldo)` y en esa etiqueta se llama a `Queue(respaldo)`. Así la central sigue recibiendo llamadas aunque el repartidor esté caído.
  criterios: usa Stasis; nombra STASISSTATUS; muestra el salto condicional; manda a una cola de respaldo; explica por qué importa para que la central no se caiga

## Módulo 4 · ARI y AMI
objetivo: Controlar llamadas desde un programa con ARI y leer eventos con AMI, CDR y CEL.
- [web] Documentación de Asterisk — Getting Started with ARI, canales, puentes, medios y Outbound Websockets · 6 h · url:https://docs.asterisk.org/ · idioma: inglés
  pregunta: ¿Qué hace una llamada al entrar a Stasis y qué eventos recibe la aplicación (StasisStart, StasisEnd)?
  pregunta: ¿Qué diferencia hay entre el modelo clásico (la aplicación se conecta a Asterisk) y los WebSockets salientes (Asterisk se conecta a la aplicación)?
- [capítulo] Asterisk: The Definitive Guide — capítulos 17 y 19 (AMI y ARI) · 4 h · autor: Jim Van Meggelen, Leif Madsen y Russell Bryant · ed: O'Reilly · isbn:9781492031604 · idioma: inglés
  pregunta: ¿Para qué sigue sirviendo AMI si ya existe ARI?
- [ejercicio] Configura http.conf y ari.conf, manda una llamada a Stasis(hola), mira los eventos con wscat y contéstala y reprodúcele un audio con curl · 2 h
- [repaso] ARI, Stasis, StasisStart, StasisEnd, canal, puente, playback, WebSocket, AMI, CDR, CEL
- [control] Describe la secuencia de llamadas ARI para unir a un cliente que espera con un agente.
  clave: Cuando llega StasisStart del cliente: contestar el canal (POST /channels/{id}/answer) y ponerle música de espera o un audio. Elegido el agente: crear un puente mixing (POST /bridges), originar la llamada al agente con la misma aplicación Stasis (POST /channels con endpoint PJSIP/agente y app), esperar su StasisStart, agregar los dos canales al puente (POST /bridges/{id}/addChannel) y quitar la música. Si el agente no contesta en un tiempo, colgar ese canal y buscar otro. Al terminar (StasisEnd o ChannelHangupRequest de uno), colgar el otro y destruir el puente.
  criterios: contesta el canal del cliente; crea un puente; origina al agente hacia la aplicación; agrega ambos canales al puente; trata el caso de que el agente no conteste o cuelgue

## Módulo 5 · Python asíncrono
objetivo: Escribir programas con asyncio que atiendan muchas llamadas a la vez sin hilos.
- [web] Documentación de Python — asyncio: corrutinas, tareas, colas y tiempos de espera · 5 h · url:https://docs.python.org/3/library/asyncio.html · idioma: inglés
  pregunta: ¿Qué diferencia hay entre llamar a una corrutina, esperarla con await y crear una tarea?
  pregunta: ¿Por qué una sola llamada bloqueante (por ejemplo time.sleep o una consulta síncrona) congela todo el programa?
- [libro] Python Concurrency with asyncio — capítulos 1 a 5 · 12 h · autor: Matthew Fowler · ed: Manning · isbn:9781617298660 · idioma: inglés
  pregunta: ¿Qué es el bucle de eventos y cómo decide cuál tarea corre?
  pregunta: ¿Qué hacen asyncio.gather, asyncio.wait_for y las colas de asyncio?
- [web] websockets y HTTPX — clientes asíncronos de WebSocket y de HTTP para Python · 3 h · url:https://websockets.readthedocs.io/ · idioma: inglés
  pregunta: ¿Cómo reconecta un cliente de websockets cuando el servidor se reinicia?
  alternativa: documentación de HTTPX, el cliente HTTP asíncrono https://www.python-httpx.org/
- [ejercicio] Escribe un cliente ARI mínimo en Python con websockets y httpx que escuche StasisStart, conteste la llamada y le reproduzca un audio, y que se reconecte solo si Asterisk se reinicia · 4 h
- [repaso] corrutina, await, tarea, bucle de eventos, asyncio.Queue, wait_for, cancelación, WebSocket, reconexión
- [control] Tu repartidor deja de atender llamadas durante 3 segundos cada vez que guarda en la base de datos. ¿Qué pasa y cómo lo arreglas?
  clave: Hay una llamada bloqueante dentro del bucle de eventos: probablemente una librería de base de datos síncrona. Mientras esa llamada espera, ninguna otra tarea corre, así que los eventos de Asterisk se acumulan. Se arregla usando un cliente asíncrono (asyncpg para PostgreSQL, redis.asyncio para Redis) y `await`, o, si no hay alternativa, mandando la llamada bloqueante a un hilo con `asyncio.to_thread`. Además conviene que guardar no sea parte del camino de la llamada: ponerlo en una cola y que otra tarea lo escriba.
  criterios: identifica una llamada bloqueante en el bucle; explica por qué frena todo; propone un cliente asíncrono; nombra to_thread como salida; propone sacar la escritura del camino crítico

## Módulo 6 · Redis, PostgreSQL y el repartidor
objetivo: Guardar el estado de los agentes en Redis, el historial en PostgreSQL, y asignar sin errores.
- [web] Tutorial de PostgreSQL — primeros pasos, SQL, transacciones y funciones de ventana · 6 h · url:https://www.postgresql.org/docs/current/tutorial.html · idioma: inglés
  pregunta: ¿Qué garantiza una transacción y qué pasa si el programa se cae en medio de ella?
  pregunta: ¿Para qué sirve una función de ventana en un informe de llamadas por hora?
- [web] Documentación de Redis — tipos de datos, conjuntos ordenados y Streams · 3 h · url:https://redis.io/docs/ · idioma: inglés
  pregunta: ¿Por qué ZPOPMIN saca al agente libre más antiguo sin que dos procesos lo saquen a la vez?
  pregunta: ¿Qué hacen XADD, XREADGROUP y XACK en un Stream?
- [web] asyncpg — cliente asíncrono de PostgreSQL para Python · 2 h · url:https://magicstack.github.io/asyncpg/current/ · idioma: inglés
  pregunta: ¿Para qué sirve un pool de conexiones?
- [proyecto] Repartidor mínimo: recibe la llamada en Stasis, saca de Redis el agente libre más antiguo, llama al agente, los une en un puente y guarda la llamada en PostgreSQL; pruébalo con 20 llamadas de SIPp · 15 h
- [repaso] Redis, conjunto ordenado, ZPOPMIN, Stream, PostgreSQL, transacción, índice, pool de conexiones, máquina de estados, idempotencia
- [control] ¿Qué estados tiene un agente en el repartidor y qué evento lo mueve de uno a otro?
  clave: Una máquina de estados sencilla: desconectado → libre cuando entra a la consola; libre → reservado cuando el repartidor lo saca de la lista para una llamada; reservado → en llamada cuando contesta (o → libre de nuevo si no contesta a tiempo, al final de la lista); en llamada → cierre (tiempo para notas) cuando se cuelga; cierre → libre al terminar; cualquiera → pausa por pedido del agente; y → desconectado si se cierra la consola. Cada cambio viene de un evento de ARI o de la consola, y solo se acepta si el estado actual lo permite.
  criterios: nombra libre, reservado, en llamada y pausa; nombra el cierre o tiempo posterior; dice qué evento produce cada cambio; trata el agente que no contesta; dice que se rechazan los cambios que no tocan
- [caso] Un agente con dos llamadas a la vez (caso simulado) — escribe el diagnóstico y la corrección · 45 min
  viñeta: En una prueba con 60 llamadas por minuto, el repartidor corre en dos procesos para repartir la carga. De vez en cuando un agente recibe dos llamadas al mismo tiempo. El código hace esto: lee con ZRANGE el primer agente del conjunto «libres», revisa en PostgreSQL que no tenga una llamada abierta y, si no la tiene, lo saca con ZREM y le marca la llamada.
  clave: Es una condición de carrera: entre leer al agente (ZRANGE) y sacarlo (ZREM) pasan milisegundos y una consulta a la base de datos; en ese tiempo el otro proceso lee el mismo agente y los dos le asignan una llamada. La lectura y la reserva tienen que ser una sola operación atómica: ZPOPMIN saca y devuelve el primero en un solo paso, así que solo un proceso lo obtiene (o un script Lua, o WATCH/MULTI). La revisión en PostgreSQL debe hacerse después, y si falla el agente se devuelve a la lista. Conviene además una prueba de carga que lo reproduzca antes y después.
  criterios: lo identifica como condición de carrera; explica la ventana entre leer y sacar; propone una operación atómica como ZPOPMIN o Lua; ordena la revisión después de reservar; propone una prueba que lo reproduzca

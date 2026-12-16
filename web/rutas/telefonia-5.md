# Telefonía IP 5 · La aplicación de la central: roles, casos, WhatsApp, supervisión y pruebas
área: Programación
serie: Telefonía IP
parte: 5
nivel: muy avanzado
objetivo: Construir la aplicación web que usan agentes, supervisores y administradores de una central: usuarios con roles y segundo factor, casos con historial, actualizaciones en vivo, escucha del supervisor, llamadas salientes, WhatsApp, pruebas en el navegador y manuales para cada falla.
requiere: Telefonía IP 4 · Red del sitio, alta disponibilidad, pruebas de carga y operación
fuente: Paideia · armada por Claude (dic 2026) para montar y mantener una central de llamadas propia con Asterisk
revisada: 2026-12
referencias: OWASP Cheat Sheet Series; RFC 6238; documentación de PostgreSQL, FastAPI, Redis, Asterisk (ARI y AMI), Kamailio, WhatsApp Business Platform y Playwright; Google, Site Reliability Engineering

Las partes anteriores dejan una central que reparte llamadas a una consola web. Esta parte convierte esa consola en la aplicación completa: cada persona entra con su usuario y ve solo lo que su rol permite, las llamadas y los chats quedan en casos con historial, el supervisor ve su mesa en vivo y puede escuchar, susurrar o entrar a una llamada, los agentes llaman hacia afuera y atienden WhatsApp desde el mismo panel, y todo eso se prueba en un navegador real y tiene un manual para cuando falle.

## Módulo 1 · Usuarios, roles y sesiones
objetivo: Que cada persona entre con su propia cuenta, con contraseña guardada como hash y segundo factor, y que la API revise cada permiso.
- [web] OWASP, Password Storage Cheat Sheet — Argon2id, scrypt, bcrypt y PBKDF2, sal y pimienta · 2 h · url:https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html · idioma: inglés
  pregunta: ¿Por qué una contraseña se guarda con un hash lento y no con un cifrado que se pueda revertir?
  pregunta: ¿Qué parámetros mínimos de Argon2id recomienda la guía y qué cambia si subes la memoria?
- [web] OWASP, Session Management Cheat Sheet — identificadores de sesión, cookies, tiempos de cierre y cierre en el servidor · 2 h · url:https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html · idioma: inglés
  pregunta: ¿Para qué sirven los atributos Secure, HttpOnly y SameSite de la cookie de sesión?
  pregunta: ¿Por qué hay que dar un identificador de sesión nuevo después de entrar o de subir de permisos?
- [web] RFC 6238, TOTP — contraseñas de un solo uso basadas en el tiempo · 2 h · url:https://www.rfc-editor.org/rfc/rfc6238 · idioma: inglés
  pregunta: ¿Qué dos datos combina el algoritmo para producir el código y por qué el reloj del servidor importa?
  alternativa: la documentación de PyOTP, con ejemplos en Python y su lista de cuidados de seguridad https://pyotp.readthedocs.io/en/stable/
- [web] OWASP, Authentication Cheat Sheet — ingreso, bloqueo tras intentos fallidos y mensajes de error · 2 h · url:https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html · idioma: inglés
  pregunta: ¿Por qué el mensaje de error al entrar no debe decir si falló el usuario o la contraseña?
- [ejercicio] Implementa el ingreso en FastAPI con argon2-cffi y pyotp: crear usuario, cambiar la contraseña al primer ingreso, bloqueo tras cinco intentos, segundo factor con código QR para una app del celular, rechazo de códigos reusados y una sola sesión por agente · 10 h
- [ejercicio] Guarda la tabla de permisos (rol, acción, alcance: lo suyo, su mesa o todo) en PostgreSQL y revísala en cada ruta de la API con una dependencia; escribe pruebas que llamen la API directo como agente y reciban 403 · 6 h
- [repaso] autenticación, autorización, rol, permiso por acción, alcance, hash de contraseña, sal, Argon2id, bloqueo, TOTP, segundo factor, sesión, cookie Secure, HttpOnly, SameSite, cierre por inactividad, cierre absoluto, registro de auditoría, borrado lógico
- [control] Un ayudante desactiva a un agente que tiene la consola abierta. ¿Qué debe pasar y cómo lo logras?
  clave: La cuenta queda inactiva y todas sus sesiones se invalidan en el servidor en ese momento, no solo cuando venza la cookie. Para eso las sesiones se guardan del lado del servidor (en Redis o PostgreSQL) y cada petición las revisa; al desactivar se borran. El WebSocket de la consola también se cierra desde el servidor y el repartidor saca al agente de la fila para que no le llegue otra llamada; si estaba en una llamada, se deja terminar o se pasa según la regla del sitio. Todo queda en el registro de auditoría.
  criterios: dice que las sesiones se invalidan en el servidor; explica que la sesión debe estar guardada del lado del servidor para poder borrarla; cierra el WebSocket; saca al agente del repartidor; registra el cambio en la auditoría

## Módulo 2 · Casos e historial en PostgreSQL
objetivo: Modelar contactos, casos y su historial para que nada se pierda, ni siquiera cuando dos personas editan a la vez.
- [web] PostgreSQL, Constraints — llaves primarias y foráneas, UNIQUE, CHECK y NOT NULL · 3 h · url:https://www.postgresql.org/docs/18/ddl-constraints.html · idioma: inglés
  pregunta: ¿Qué restricción usarías para que un mismo número de teléfono no quede en dos contactos?
  pregunta: ¿Qué hace ON DELETE RESTRICT y por qué conviene para una mesa que todavía tiene agentes?
- [web] PostgreSQL, Explicit Locking — bloqueos de fila, SELECT FOR UPDATE y bloqueos consultivos · 3 h · url:https://www.postgresql.org/docs/current/interactive/explicit-locking.html · idioma: inglés
  pregunta: ¿Qué le pasa a una segunda transacción que pide SELECT FOR UPDATE sobre una fila ya bloqueada?
  pregunta: ¿En qué se diferencia ese bloqueo de guardar una columna de versión y rechazar el cambio si no coincide?
- [ejercicio] Escribe el esquema de contactos, sitios, zonas, mesas, agentes, casos, eventos del caso, llamadas y chats, con sus restricciones, índices para casos abiertos por contacto y por mesa, y migraciones con Alembic · 8 h
- [ejercicio] Haz el historial de solo inserción (una nota no se edita: se agrega una corrección), el borrado lógico con recuperación durante 30 días y la carga de un CSV de contactos en una sola transacción que no guarda nada si una fila falla · 6 h
- [repaso] entidad, relación, llave primaria, llave foránea, UNIQUE, CHECK, índice, transacción, MVCC, SELECT FOR UPDATE, bloqueo optimista, columna de versión, historial de solo inserción, borrado lógico, migración, Alembic
- [control] Dos agentes abren el mismo caso, los dos escriben y guardan con segundos de diferencia. Explica cómo evitas que el segundo borre sin saberlo lo que guardó el primero.
  clave: Con bloqueo optimista: el caso tiene una columna de versión; al abrirlo, la consola guarda la versión que leyó, y al guardar la API hace el UPDATE solo si la versión sigue igual y la sube en uno. Si no coincide, ninguna fila cambia, la API responde con un conflicto y la consola le muestra al segundo agente la versión nueva junto con lo que él escribió, para que decida. Las notas no tienen este problema porque se insertan como eventos nuevos y nunca se sobrescriben. SELECT FOR UPDATE sirve dentro de una transacción corta, pero no para el tiempo que una persona tarda en escribir.
  criterios: propone una columna de versión o un mecanismo equivalente; explica que el UPDATE se condiciona a la versión; dice qué ve el segundo agente sin perder su texto; nota que las notas son inserciones y no chocan; explica por qué un bloqueo de fila no sirve mientras la persona escribe

## Módulo 3 · La consola y el tablero en vivo
objetivo: Que cada cambio de estado llegue en segundos a todos los navegadores que deben verlo, aunque la API corra en varios procesos.
- [web] FastAPI, WebSockets — aceptar, recibir, enviar, desconexiones y un administrador de conexiones · 2 h · url:https://fastapi.tiangolo.com/advanced/websockets/ · idioma: inglés
  pregunta: ¿Qué excepción avisa que el navegador se desconectó y dónde la atrapas?
  pregunta: ¿Por qué el ejemplo de la lista de conexiones solo funciona con un proceso?
- [web] Redis, Pub/sub — canales, suscripción y garantías de entrega · 2 h · url:https://redis.io/docs/latest/develop/pubsub/ · idioma: inglés
  pregunta: ¿Qué pasa con un mensaje publicado mientras un suscriptor está desconectado, y cómo lo compensa la consola?
- [web] Asterisk, especificación de AMI — acciones, respuestas, eventos y usuarios · 2 h · url:https://docs.asterisk.org/Configuration/Interfaces/Asterisk-Manager-Interface-AMI/AMI-v2-Specification/ · idioma: inglés
  pregunta: ¿Por qué la propia documentación dice que no hay que confiar en las clases de permiso de AMI como seguridad?
- [ejercicio] Pon dos procesos de la API detrás de nginx, reparte los eventos del repartidor con Redis pub/sub y muestra en dos navegadores el mismo tablero de mesa en vivo; al reconectar, la consola pide el estado completo y muestra de hace cuántos segundos son los datos · 8 h
- [repaso] WebSocket, cambio de protocolo, latido, reconexión, Redis pub/sub, entrega a lo sumo una vez, estado completo, AMI, evento, tablero en vivo, datos viejos
- [control] El tablero de un supervisor se queda congelado diez minutos sin que nadie lo note. ¿Qué falló en el diseño y cómo lo corriges?
  clave: El navegador perdió la conexión (o el proceso que lo atendía dejó de recibir eventos) y la página siguió mostrando las últimas cifras como si fueran nuevas. Se corrige con un latido entre servidor y navegador para detectar conexiones muertas, reconexión automática con espera creciente, pedir el estado completo al reconectar porque pub/sub no guarda lo que se perdió, y mostrar siempre la hora de los datos y un aviso visible cuando tienen más de unos segundos. Del lado del servidor, una métrica de conexiones abiertas y de eventos enviados ayuda a ver la falla antes que el supervisor.
  criterios: identifica la conexión perdida o el suscriptor caído; propone latido y reconexión automática; pide el estado completo al volver; muestra la hora de los datos y un aviso; agrega una métrica o alerta del lado del servidor

## Módulo 4 · Escuchar, susurrar e intervenir
objetivo: Darle al supervisor las tres herramientas sobre una llamada en curso usando canales espía de ARI.
- [web] Asterisk, Channels REST API — la operación snoop y sus parámetros spy y whisper · 2 h · url:https://docs.asterisk.org/Latest_API/API_Documentation/Asterisk_REST_Interface/Channels_REST_API · idioma: inglés
  pregunta: ¿Qué valores aceptan spy y whisper, y qué significa «in» y «out» desde el punto de vista del canal espiado?
  pregunta: ¿En qué aplicación Stasis queda el canal espía y qué tiene que hacer tu programa con él?
- [web] Asterisk, ChanSpy — la aplicación del dialplan para escuchar y susurrar · 1 h · url:https://docs.asterisk.org/Latest_API/API_Documentation/Dialplan_Applications/ChanSpy/ · idioma: inglés
  pregunta: ¿Qué hacen las opciones q, w, W y B?
- [ejercicio] Con dos agentes de prueba hablando, haz que un supervisor escuche sin ser oído, luego le susurre solo al agente y luego entre a la llamada, todo desde el repartidor con snoop y un bridge; anota en una tabla los valores de spy y whisper de cada caso · 6 h
- [ejercicio] Decide y programa qué pasa con la escucha cuando el agente transfiere la llamada a otra mesa, y deja cada escucha en el registro de auditoría · 3 h
- [repaso] canal espía, snoop, spy, whisper, in, out, both, bridge, intervenir, ChanSpy, plan B, registro de escuchas
- [control] Un supervisor quiere susurrarle al agente sin que el cliente lo oiga. ¿Qué parámetros usas en snoop y por qué?
  clave: Se crea el snoop sobre el canal del agente con whisper en la dirección que llega al agente (desde el punto de vista del canal del agente, el audio que él oye sale hacia él: «out») y spy en both para que el supervisor siga oyendo a los dos. El audio del supervisor se mete solo en el canal del agente, así que el cliente, que está en otro canal del bridge, no lo oye. Hay que probarlo en el laboratorio porque «in» y «out» se confunden fácil: se cuentan desde el canal espiado, no desde el supervisor.
  criterios: hace el snoop sobre el canal del agente y no sobre el del cliente; usa whisper hacia el agente; mantiene spy en both; explica por qué el cliente no lo oye; advierte que in y out son desde el canal espiado y que hay que probarlo

## Módulo 5 · Llamadas salientes y WhatsApp
objetivo: Que el agente llame hacia afuera por el operador correcto, con límites contra el fraude, y atienda WhatsApp desde la misma consola.
- [web] Kamailio, módulo drouting — gateways, reglas por prefijo y por horario, y conmutación al siguiente gateway · 3 h · url:https://kamailio.org/docs/modules/5.9.x/modules/drouting.html · idioma: inglés
  pregunta: ¿Cómo elige drouting la regla cuando varias coinciden con el número marcado?
  pregunta: ¿Qué hacen do_routing y next_routing en una ruta de falla?
- [web] WhatsApp Business Platform, números de negocio — registro, verificación por SMS o llamada, nombre visible y límites · 2 h · url:https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers/ · idioma: inglés
  pregunta: ¿Por qué un número registrado en la API ya no puede usarse en la app normal de WhatsApp?
- [web] WhatsApp Business Platform, crear el webhook — verificación con hub.challenge y firma X-Hub-Signature-256 · 2 h · url:https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/create-webhook-endpoint · idioma: inglés
  pregunta: ¿Cómo compruebas que un aviso viene de verdad de Meta y no de cualquiera que conozca la dirección?
  pregunta: ¿Por qué no sirve un certificado autofirmado para el webhook?
- [web] WhatsApp Business Platform, enviar mensajes — ventana de atención de 24 horas, plantillas y estados · 2 h · url:https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages · idioma: inglés
  pregunta: ¿Qué puedes enviar dentro de la ventana de 24 horas y qué fuera de ella?
  pregunta: ¿Por qué la respuesta de la API al enviar no prueba que el mensaje llegó?
- [ejercicio] Con dos Asterisk de prueba haciendo de operadores, programa en Kamailio la salida de celulares por uno y fijos por el otro, la conmutación cuando el primero falla, y en la API la validación del número, el bloqueo de internacionales y un tope de llamadas por agente por hora · 8 h
- [ejercicio] Con el número de prueba que Meta da al crear la app, recibe mensajes en tu webhook, verifica la firma, enlaza cada chat a su contacto y caso, responde dentro de la ventana y muestra en la consola los estados de entrega · 10 h
- [repaso] llamada saliente, normalización del número, drouting, gateway, regla por prefijo, failure_route, conmutación, fraude, tope por agente, webhook, verify_token, X-Hub-Signature-256, ventana de 24 horas, plantilla, consentimiento, estado de entrega, idempotencia
- [control] Meta manda dos veces el mismo aviso de mensaje entrante, y otra vez llega primero el «leído» que el «entregado». ¿Cómo diseñas el webhook para que esto no dañe los datos?
  clave: El webhook responde 200 rápido y deja el procesamiento para después, porque Meta reintenta si la respuesta tarda o falla, y eso produce repetidos. Cada mensaje trae su identificador: se guarda con una restricción UNIQUE y un aviso repetido se ignora (procesamiento idempotente). Los estados se guardan con su marca de tiempo y solo se avanza a un estado posterior (enviado, entregado, leído; fallido aparte), así un «entregado» que llega tarde no pisa un «leído». Antes de todo se verifica la firma X-Hub-Signature-256.
  criterios: responde rápido y procesa después; usa el identificador del mensaje con UNIQUE para ignorar repetidos; ordena los estados y no retrocede; verifica la firma antes de procesar

## Módulo 6 · Pruebas en el navegador y plan de contingencia
objetivo: Probar cada flujo de cada rol en un navegador real con micrófono falso, y tener un manual probado para cada falla.
- [web] Playwright, BrowserContext — contextos separados y grantPermissions · 2 h · url:https://playwright.dev/docs/api/class-browsercontext · idioma: inglés
  pregunta: ¿Para qué sirve abrir un contexto de navegador por cada agente simulado?
  pregunta: ¿Cómo das el permiso de micrófono sin que aparezca la ventana de permiso?
- [web] Chromium, banderas de medios — micrófono y cámara falsos y audio desde un archivo · 1 h · url:https://chromium.googlesource.com/chromium/src/media/+/refs/heads/main/base/media_switches.cc · idioma: inglés
  pregunta: ¿Qué hace cada una de estas banderas: --use-fake-ui-for-media-stream, --use-fake-device-for-media-stream y --use-file-for-fake-audio-capture?
- [capítulo] Google, Site Reliability Engineering — capítulo 14, Managing Incidents · 2 h · autor: Betsy Beyer, Chris Jones, Jennifer Petoff y Niall Richard Murphy (eds.) · ed: O'Reilly · url:https://sre.google/sre-book/incident-response/ · idioma: inglés
  pregunta: ¿Qué hacen el coordinador del incidente, el encargado de operaciones y el de comunicaciones?
  pregunta: ¿Cuándo dice el capítulo que hay que declarar un incidente?
  alternativa: el capítulo Incident Response del libro de ejercicios de SRE, con casos reales https://sre.google/workbook/incident-response/
- [ejercicio] Escribe con Playwright los flujos normales del agente, el supervisor y el ayudante, y una prueba por cada fila de «lo que puede salir mal» que puedas provocar (micrófono negado, pestaña cerrada en llamada, caso editado a la vez); córrelas en cada cambio de git · 10 h
- [ejercicio] Escribe el manual de tres fallas (los dos operadores caídos, el certificado vencido y la base de datos caída) con síntomas, cómo confirmarla, pasos, cómo saber que pasó y a quién avisar; provoca cada una en el laboratorio y deja que otra persona la resuelva solo con el manual · 8 h
- [repaso] prueba de punta a punta, Playwright, contexto de navegador, grantPermissions, micrófono falso, audio desde archivo, prueba de aceptación, manual de falla, coordinador del incidente, documento del incidente, revisión sin culpables, ensayo
- [control] ¿Por qué no basta con SIPp para probar la consola, y por qué no basta con Playwright para probar la capacidad de la central?
  clave: SIPp genera señalización y audio grabado al nivel de SIP y RTP, pero no abre un navegador: no prueba el inicio de sesión, el permiso del micrófono, WebRTC con DTLS e ICE, la interfaz ni lo que ve cada rol. Playwright maneja un navegador real y prueba justo eso, pero cada navegador consume mucha memoria y CPU, así que no se pueden simular cientos de agentes en una máquina de pruebas. Por eso se combinan: Playwright para los flujos de cada rol con unos pocos agentes, y SIPp para la carga de llamadas.
  criterios: dice que SIPp no prueba el navegador ni WebRTC; dice que Playwright sí prueba la interfaz y el micrófono; explica que Playwright no escala a cientos de agentes; propone combinarlos
- [proyecto] Proyecto final de la serie: la aplicación completa en el laboratorio con los cuatro roles, casos con historial, tablero en vivo, escucha del supervisor, salientes por dos operadores falsos y WhatsApp con el número de prueba de Meta, cubierta por pruebas de Playwright y con tres manuales de falla ensayados · 30 h
- [caso] Un agente desaparece en plena llamada (caso simulado) — escribe qué pasó, qué hace la aplicación en ese momento y qué cambias después · 1 h
  viñeta: Un jueves a las 3:40 p. m., una agente atiende a un cliente que reporta una falla urgente. Su portátil pierde el Wi-Fi durante 40 segundos. El cliente oye silencio y cuelga a los 20 segundos. Cuando la agente vuelve, su consola dice «disponible» y le entra otra llamada de inmediato, sin que haya podido escribir las notas. El caso del primer cliente quedó abierto sin ninguna nota, y en el tablero del supervisor la agente apareció en llamada todo el tiempo.
  clave: La llamada se perdió porque el audio WebRTC no sobrevive a 40 segundos sin red; eso no se puede evitar del todo, pero sí lo que pasó después. La aplicación debió detectar la caída (el WebSocket y el registro SIP de la consola dejan de responder) y, como dice el diseño, devolver al cliente al primer lugar de la fila de su mesa en vez de dejarlo en silencio, marcar el caso como «llamada cortada» y avisar al supervisor. Al reconectarse, la agente no debió quedar disponible sola: debió pasar por su tiempo de cierre para escribir la nota. El tablero mostró un estado viejo porque no marcó los datos como antiguos. Después: prueba de Playwright que corte la red de un agente en llamada, regla en el repartidor para el estado al reconectar y un manual de «llamada cortada por red del agente».
  criterios: explica por qué la llamada no se pudo mantener; propone detectar la caída y devolver al cliente a la fila; marca el caso como llamada cortada y avisa al supervisor; dice que al volver debe pasar por el tiempo de cierre; explica el estado viejo del tablero; propone una prueba y un manual

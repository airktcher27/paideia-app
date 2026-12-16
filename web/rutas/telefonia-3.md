# Telefonía IP 3 · WebRTC, la consola del agente y el borde con Kamailio y rtpengine
área: Programación
serie: Telefonía IP
parte: 3
nivel: avanzado
objetivo: Llevar las llamadas al navegador del agente con WebRTC y certificados propios, y poner delante de varios Asterisk un borde con Kamailio y rtpengine que reparta las llamadas y lleve el audio.
requiere: Telefonía IP 2 · Asterisk por dentro y un repartidor de llamadas en Python
fuente: Paideia · armada por Claude (dic 2026) para montar y mantener una central de llamadas propia con Asterisk
revisada: 2026-12
referencias: WebRTC for the Curious; MDN, WebRTC API; RFC 7118 y 5764; documentación de Kamailio y de rtpengine

La tercera parte cubre lo que separa un laboratorio de una central para cientos de agentes: la consola web (TLS, WebRTC, SIP sobre WebSocket y JavaScript) y el borde, donde Kamailio recibe la señalización del operador y de los navegadores y la reparte entre varios Asterisk, mientras rtpengine lleva el audio y traduce entre RTP y SRTP.

## Módulo 1 · TLS y certificados
objetivo: Entender cómo un navegador decide si confía en un servidor y montar una autoridad certificadora interna.
- [web] Let's Encrypt — cómo funciona: validación de dominio y emisión de certificados · 1 h · url:https://letsencrypt.org/how-it-works/ · idioma: inglés
  pregunta: ¿Qué prueba un servidor ante Let's Encrypt para obtener un certificado de su dominio?
  pregunta: ¿Por qué un certificado para una dirección IP privada no sirve con una autoridad pública?
- [web] WebRTC for the Curious — capítulo Securing (DTLS y SRTP) · 2 h · url:https://webrtcforthecurious.com/ · idioma: inglés
  pregunta: ¿Por qué WebRTC no deja mandar audio sin cifrar?
- [ejercicio] Crea con openssl una autoridad certificadora interna, firma con ella un certificado para un nombre del laboratorio (no una IP), instala la raíz en un computador y comprueba que el navegador abre la página sin advertencias · 3 h
- [repaso] TLS, certificado, autoridad certificadora, cadena de confianza, nombre alternativo (SAN), Let's Encrypt, desafío DNS, DTLS, SRTP
- [control] ¿Por qué el navegador se queja aunque el certificado sea válido y esté firmado por tu propia autoridad?
  clave: Porque el navegador solo confía en las autoridades que tiene instaladas; una autoridad propia hay que instalarla como raíz en cada equipo (o por política del dominio). Además el nombre con que se abre la página debe estar en el campo SAN del certificado: si el certificado es para central.lab.local y se abre por IP, falla. También fallan un certificado vencido, uno sin la cadena intermedia o un reloj del equipo mal puesto.
  criterios: dice que hay que instalar la raíz propia en cada equipo; nombra el campo SAN y el nombre con que se abre; nombra al menos otra causa (vencido, cadena incompleta, hora del equipo)

## Módulo 2 · WebRTC por dentro
objetivo: Saber qué pasa entre el navegador y el servidor desde que el agente pulsa Contestar hasta que se oye.
- [libro] WebRTC for the Curious — capítulos Signaling, Connecting, Real-time Networking, Media y Debugging · 8 h · autor: Sean DuBois y otros · url:https://webrtcforthecurious.com/ · idioma: inglés
  pregunta: ¿Qué hacen ICE, STUN y TURN, y qué es un candidato?
  pregunta: ¿Qué negocia DTLS y cómo salen de ahí las claves de SRTP?
  pregunta: ¿Qué hace el navegador cuando aumenta la pérdida de paquetes?
- [web] MDN — WebRTC API: protocolos, conectividad, ciclo de una sesión y señalización · 4 h · url:https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API · idioma: inglés
  pregunta: ¿Qué son RTCPeerConnection, la oferta y la respuesta, y los candidatos ICE en el código de una página?
- [ejercicio] Durante una llamada desde el navegador abre chrome://webrtc-internals y anota el par de candidatos elegido, el códec, el jitter y los paquetes perdidos · 1 h
- [repaso] WebRTC, RTCPeerConnection, ICE, STUN, TURN, candidato, DTLS, SRTP, rtcp-mux, webrtc-internals
- [control] ¿Qué activa en Asterisk la opción webrtc=yes de un endpoint PJSIP y por qué cada cosa?
  clave: Activa lo que un navegador exige: medios cifrados con DTLS-SRTP (`media_encryption=dtls`, `dtls_verify=fingerprint`, `dtls_setup=actpass`, porque WebRTC no admite audio sin cifrar), ICE (`ice_support`, porque el navegador busca el camino con candidatos), RTCP con retroalimentación (`use_avpf`), RTP y RTCP por el mismo puerto (`rtcp_mux`) y que el audio use el mismo transporte por el que llegó la señalización (`media_use_received_transport`). Además el transporte debe ser WebSocket seguro (wss), servido por el servidor HTTP de Asterisk con TLS.
  criterios: nombra DTLS-SRTP y por qué; nombra ICE; nombra AVPF o rtcp_mux; dice que la señalización va por WebSocket seguro; relaciona cada opción con una exigencia del navegador

## Módulo 3 · La consola del agente
objetivo: Escribir la página del agente con SIP.js y una API propia que hable con el repartidor.
- [web] MDN — guía de JavaScript: promesas, async y await, y módulos · 6 h · url:https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide · idioma: inglés
  pregunta: ¿Qué diferencia hay entre una promesa y un callback, y qué hace await dentro de una función async?
- [web] SIP.js — UserAgent, Registerer, Inviter e Invitation · 4 h · url:https://sipjs.com/ · idioma: inglés
  pregunta: ¿Qué diferencia hay entre SimpleUser y la API completa (UserAgent) de SIP.js, y cuándo hace falta la segunda?
  pregunta: ¿Qué estados recorre una sesión de SIP.js desde que llega hasta que termina?
  alternativa: JsSIP, otra librería de SIP para el navegador, por si SIP.js deja de mantenerse https://jssip.net/
- [web] RFC 7118, SIP sobre WebSocket · 1 h · url:https://www.rfc-editor.org/rfc/rfc7118 · idioma: inglés · opcional
  pregunta: ¿Por qué SIP sobre WebSocket necesita que el servidor reescriba el Contact del navegador?
- [web] FastAPI — tutorial: rutas, modelos y WebSockets · 5 h · url:https://fastapi.tiangolo.com/ · idioma: inglés
  pregunta: ¿Cómo manda FastAPI un aviso al navegador por WebSocket cuando cambia el estado de un agente?
- [proyecto] Consola del agente: página con SIP.js (UserAgent) servida desde tu propio servidor, con estados libre, en llamada y pausa que avisan al repartidor por una API en FastAPI · 15 h
- [repaso] promesa, async, await, módulo de JavaScript, SIP.js, UserAgent, Registerer, Invitation, WebSocket, FastAPI, CORS
- [control] ¿Por qué conviene servir SIP.js desde tu propio servidor y fijar su versión en vez de cargarlo desde un CDN?
  clave: Porque la consola de los agentes no debe depender de un servicio externo: si el CDN falla, cambia o está bloqueado en la red del sitio, nadie puede contestar. Fijar la versión evita que una actualización cambie el comportamiento sin que nadie lo pruebe. Además la librería se puede revisar y su hash queda bajo control. El costo es que las actualizaciones de seguridad hay que traerlas a mano.
  criterios: nombra la dependencia de un servicio externo; nombra el riesgo de cambios no probados; menciona control o revisión del código; reconoce el costo de actualizar a mano

## Módulo 4 · Kamailio
objetivo: Entender un proxy SIP y usar Kamailio para recibir, proteger y repartir las llamadas entre varios Asterisk.
- [web] Kamailio — Core Cookbook: estructura del archivo de configuración, rutas y variables · 6 h · url:https://www.kamailio.org/wikidocs/cookbooks/devel/core · idioma: inglés
  pregunta: ¿Qué son request_route, reply_route y failure_route en kamailio.cfg?
  pregunta: ¿Qué diferencia hay entre un proxy con estado de transacción y uno sin estado?
- [web] Kamailio — módulo dispatcher · 2 h · url:https://www.kamailio.org/docs/modules/6.0.x/modules/dispatcher.html · idioma: inglés
  pregunta: ¿Cómo sabe dispatcher que un Asterisk está caído y cómo deja de mandarle llamadas?
  pregunta: ¿Qué algoritmos de reparto ofrece y cuál conviene para que las llamadas de un mismo cliente vayan al mismo nodo?
- [ejercicio] Pon un Kamailio delante de dos Asterisk de laboratorio con dispatcher; apaga uno y comprueba que las llamadas nuevas van al otro · 6 h
- [repaso] proxy SIP, Kamailio, kamailio.cfg, request_route, failure_route, transacción, dispatcher, record_route, pike, ratelimit
- [control] ¿Por qué poner Kamailio delante de los Asterisk en vez de que el operador llame directo a uno?
  clave: Porque Kamailio es un proxy liviano que aguanta muchas más peticiones por segundo que Asterisk y puede repartir entre varios nodos (dispatcher), sacar de la lista al que se cae, reintentar en otro (failure_route) y presentarse al operador con una sola dirección. También filtra ataques y escaneos (pike, ratelimit, listas de direcciones) antes de que lleguen a Asterisk, y permite sacar un Asterisk para mantenimiento sin cortar el servicio. Asterisk queda solo para lo que sabe hacer: medios, colas, grabación y la lógica de la llamada.
  criterios: nombra el reparto entre nodos; nombra el retiro de nodos caídos o el reintento; nombra la dirección única hacia el operador; nombra la protección contra ataques; dice qué le queda a Asterisk

## Módulo 5 · rtpengine
objetivo: Llevar el audio en el borde, traducir entre RTP y SRTP y resolver el NAT de los medios.
- [web] rtpengine — documentación: vista general, protocolo NG, ICE, DTLS-SRTP y grabación · 4 h · url:https://rtpengine.readthedocs.io/ · idioma: inglés
  pregunta: ¿Qué gana rtpengine al reenviar los paquetes dentro del kernel?
  pregunta: ¿Cómo hace de puente entre un navegador (SRTP con ICE) y un operador (RTP sin cifrar)?
- [web] Kamailio — módulo rtpengine · 2 h · url:https://www.kamailio.org/docs/modules/6.0.x/modules/rtpengine.html · idioma: inglés
  pregunta: ¿Qué hacen rtpengine_offer, rtpengine_answer y rtpengine_delete en la configuración de Kamailio?
- [ejercicio] Agrega rtpengine al Kamailio de laboratorio para que un navegador llame a un Asterisk que solo habla RTP sin cifrar; verifica con capturas en los dos lados · 6 h
- [repaso] rtpengine, protocolo NG, reenvío en el kernel, puente RTP-SRTP, ICE lite, anclaje de medios, rango de puertos
- [control] Dibuja el camino del audio de un cliente que llama desde un operador hasta un agente en el navegador, con rtpengine y Asterisk.
  clave: Operador → rtpengine (RTP sin cifrar, en la red del borde) → Asterisk (RTP en la red de servidores; ahí se graba y se puentea) → rtpengine (RTP) → navegador del agente (SRTP con DTLS e ICE). rtpengine reescribe los SDP para que cada lado le mande el audio a él, y traduce el cifrado solo hacia el navegador. Así el operador y los navegadores nunca hablan directo con Asterisk, y el firewall solo abre el rango de puertos de rtpengine.
  criterios: pone a rtpengine en los dos extremos; pone a Asterisk en medio; dice dónde va cifrado y dónde no; menciona la reescritura del SDP; menciona la ventaja para el firewall
- [caso] El navegador timbra pero no se oye (caso simulado) — escribe el diagnóstico y la corrección · 45 min
  viñeta: En el laboratorio, la consola del agente recibe la llamada y la contesta. La señalización termina bien (200 OK y ACK), pero no hay audio en ningún sentido y a los 30 segundos el navegador cuelga solo. En chrome://webrtc-internals el estado de ICE queda en «checking» y luego pasa a «failed»; el SDP que recibió el navegador tiene un único candidato con la dirección 172.17.0.2, que es la del contenedor Docker donde corre rtpengine, y el computador del agente está en otra red.
  clave: ICE nunca encuentra un camino porque el único candidato que se le ofreció al navegador es una dirección interna del contenedor, a la que el computador del agente no puede llegar; sin un par de candidatos que funcione no hay DTLS ni audio, y el navegador corta. Se corrige haciendo que rtpengine anuncie una dirección alcanzable desde la red de los agentes: configurar su interfaz con la dirección pública o del borde (interface con «interna!anunciada»), o correr el contenedor con la red del equipo. Después se confirma en webrtc-internals que ICE llega a «connected» y que el par elegido usa la dirección correcta.
  criterios: identifica que el candidato ofrecido es inalcanzable; explica que sin ICE no hay DTLS ni audio; propone anunciar una dirección alcanzable o cambiar la red del contenedor; propone verificar en webrtc-internals

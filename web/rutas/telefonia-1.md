# Telefonía IP 1 · Redes, Linux y la voz en la red
área: Programación
serie: Telefonía IP
parte: 1
nivel: inicial
objetivo: Entender cómo viaja un paquete por una red IP, manejar un servidor Linux sin escritorio y leer en una captura cómo se arma y cómo suena una llamada por SIP y RTP.
fuente: Paideia · armada por Claude (dic 2026) para montar y mantener una central de llamadas propia con Asterisk
revisada: 2026-12
referencias: Kurose y Ross, Computer Networking (9.ª ed.); Johnston, SIP (4.ª ed.); RFC 3261, 8866 y 3550

Primera de cuatro partes para quien quiere montar, entender y arreglar por su cuenta una central de llamadas IP: redes, Linux, SIP, SDP, RTP y códecs. Todo se practica en un laboratorio pequeño: un PC viejo con Debian sin escritorio, un softphone en el computador y otro en el celular. Al final de la parte debes poder diagnosticar una llamada con audio en un solo sentido solo con capturas.

## Módulo 1 · Cómo viaja un paquete
objetivo: Saber qué hace cada capa (Ethernet, IP, UDP y TCP) y seguir un paquete de un equipo a otro.
- [curso] CompTIA Network+ N10-009 — modelo OSI, Ethernet, IP, TCP y UDP, puertos, switches y routers · 8 h · autor: Professor Messer · url:https://www.professormesser.com/ · idioma: inglés
  pregunta: ¿Qué información agrega cada capa (Ethernet, IP, UDP o TCP) a un paquete y quién la lee en cada salto?
  pregunta: ¿Qué diferencia hay entre lo que hace un switch (direcciones MAC) y lo que hace un router (direcciones IP)?
  alternativa: Kurose y Ross ofrecen en su sitio videos, diapositivas y laboratorios del libro https://gaia.cs.umass.edu/kurose_ross/
- [libro] Computer Networking: A Top-Down Approach — capítulos 1, 3 y 4 (introducción, transporte y capa de red) · 18 h · autor: James Kurose y Keith Ross · ed: Pearson · idioma: inglés
  pregunta: ¿Por qué la voz en tiempo real viaja sobre UDP y no sobre TCP, aunque UDP no garantice la entrega?
  pregunta: ¿Qué hace el reenvío en un router y qué hace el enrutamiento, y por qué el libro los separa?
- [web] Laboratorios de Wireshark del libro de Kurose y Ross — Getting Started, IP, UDP y TCP · 6 h · autor: James Kurose y Keith Ross · url:https://gaia.cs.umass.edu/kurose_ross/ · idioma: inglés
  pregunta: En tu captura de UDP, ¿qué campos tiene el encabezado y por qué es tanto más corto que el de TCP?
- [repaso] modelo de capas, dirección MAC, dirección IP, puerto, TCP, UDP, encapsulamiento, MTU, switch, router
- [control] Un softphone manda audio a un servidor en otra subred. Di qué direcciones MAC e IP lleva el paquete en el primer tramo y cuáles después del router.
  clave: En el primer tramo la IP de origen es la del softphone y la IP de destino la del servidor, pero la MAC de destino es la del router (su puerta de enlace), porque el servidor no está en la misma red local; el equipo la averigua con ARP. Después del router las direcciones IP no cambian (si no hay NAT), pero las MAC sí: ahora el origen es la MAC del router y el destino la del servidor. Las MAC solo valen dentro de cada red local; las IP van de punta a punta.
  criterios: distingue las direcciones IP (de punta a punta) de las MAC (por tramo); dice que la MAC de destino del primer tramo es la de la puerta de enlace; nombra ARP; dice que el router cambia las MAC y no las IP; aclara la excepción del NAT

## Módulo 2 · Direcciones, subredes, DHCP, DNS y NAT
objetivo: Calcular subredes, entender por qué dos redes no se ven y qué hace el NAT con la voz.
- [curso] CompTIA Network+ N10-009 — direcciones IPv4, subredes, DHCP, DNS, NAT y VLAN · 5 h · autor: Professor Messer · url:https://www.professormesser.com/ · idioma: inglés
  pregunta: ¿Qué es la máscara /23 y cuántos equipos caben en una red así?
  pregunta: ¿Qué pasa cuando un equipo no recibe respuesta de DHCP y se pone una dirección 169.254.x.x?
- [web] Cisco Packet Tracer — simulador gratuito de redes para practicar VLAN, rutas y DHCP · 2 h · url:https://www.netacad.com/cisco-packet-tracer · idioma: inglés
  pregunta: ¿Qué diferencia hay entre un puerto de acceso y un puerto troncal (802.1Q) en un switch?
- [ejercicio] Arma en Packet Tracer dos VLAN en un switch, un router que las une y un servidor DHCP para cada una; comprueba con ping qué se ve y qué no · 3 h
- [ejercicio] Dibuja la red de tu casa o tu laboratorio (routers, subredes, puertas de enlace) y explica por escrito qué equipos se ven entre sí y por qué · 1 h
- [repaso] subred, máscara, puerta de enlace, DHCP, DNS, NAT, VLAN, 802.1Q, ARP, dirección privada
- [control] Calcula la dirección de red, la de broadcast y el número de equipos de 10.10.30.0/23.
  clave: Un /23 deja 9 bits para equipos: 2^9 = 512 direcciones, de las que 510 sirven para equipos. La red es 10.10.30.0 y la de broadcast 10.10.31.255; los equipos van de 10.10.30.1 a 10.10.31.254. La máscara es 255.255.254.0.
  criterios: calcula 512 direcciones y 510 útiles; da la red 10.10.30.0 y el broadcast 10.10.31.255; da el rango de equipos; escribe la máscara 255.255.254.0
- [control] ¿Por qué el NAT rompe tantas llamadas SIP aunque la señalización funcione?
  clave: Porque SIP y SDP escriben direcciones IP y puertos dentro del mensaje (Contact, Via y la línea c= y m= del SDP). Un NAT cambia la dirección y el puerto del encabezado IP, pero no lo que va escrito dentro, así que el otro lado manda el audio a una dirección privada a la que no puede llegar. Por eso aparecen el audio en un solo sentido o el silencio. Se corrige haciendo que el servidor responda a la dirección de donde de verdad vino el paquete (rport, RFC 3581; en Asterisk force_rport, rewrite_contact y rtp_symmetric), o con ICE y STUN en WebRTC.
  criterios: explica que SIP y SDP llevan direcciones dentro del mensaje; dice que el NAT solo cambia el encabezado IP; relaciona eso con el audio en un solo sentido; nombra al menos una solución (rport, RTP simétrico, rewrite_contact, ICE o STUN)

## Módulo 3 · Linux en el servidor
objetivo: Administrar un servidor Debian sin escritorio: red, servicios, registros y permisos.
- [libro] The Linux Command Line — partes 1 y 2 (la shell, archivos, permisos, procesos, redes) · 15 h · autor: William Shotts · url:https://linuxcommand.org/tlcl.php · idioma: inglés
  pregunta: ¿Qué diferencia hay entre un proceso en primer plano, uno en segundo plano y un servicio que maneja systemd?
  pregunta: ¿Cómo se leen los permisos rwx de un archivo y por qué un programa que corre como usuario sin privilegios no puede abrir el puerto 80?
- [libro] The Debian Administrator's Handbook — capítulos de configuración de red, servicios (systemd) y registros · 8 h · autor: Raphaël Hertzog y Roland Mas · url:https://debian-handbook.info/ · idioma: inglés
  pregunta: ¿Dónde se configura una dirección IP fija en Debian y cómo se aplica sin reiniciar?
  pregunta: ¿Para qué sirve journalctl y cómo se ven los registros de un solo servicio desde el último arranque?
- [ejercicio] En tu servidor practica ip a, ip r, ss -tulpn, systemctl status, journalctl -u y nft list ruleset hasta usarlos sin buscarlos; anota para qué sirve cada uno · 3 h
- [repaso] shell, permisos, usuario root, sudo, proceso, systemd, journalctl, ip, ss, nftables, apt
- [control] Un servicio de voz no arranca después de cambiar su configuración. Describe los pasos para encontrar la causa en un servidor Debian.
  clave: Primero `systemctl status servicio` para ver si está fallando y las últimas líneas del registro; luego `journalctl -u servicio -b` para el registro completo desde el arranque, buscando la línea del error (un archivo de configuración mal escrito, un puerto ocupado o un permiso). Si dice que el puerto está en uso, `ss -tulpn` muestra qué proceso lo tiene. Si el programa tiene su propio registro o consola (por ejemplo `asterisk -rvvv` o /var/log/asterisk), se revisa también. Después de corregir, `systemctl restart` y otra vez `status`. Conviene haber guardado la configuración anterior (en Git) para comparar el cambio.
  criterios: usa systemctl status; usa journalctl con el servicio; nombra causas típicas (sintaxis, puerto, permisos); usa ss para puertos ocupados; propone comparar con la configuración anterior o tenerla en Git

## Módulo 4 · Capturar y leer paquetes
objetivo: Capturar en el servidor y analizar con Wireshark sin perderse.
- [web] Wireshark User's Guide — capturar, filtros de captura y de visualización, y el capítulo de telefonía · 5 h · autor: Wireshark Foundation · url:https://www.wireshark.org/docs/wsug_html_chunked/ · idioma: inglés
  pregunta: ¿Qué diferencia hay entre un filtro de captura y un filtro de visualización, y cuándo usas cada uno?
  pregunta: ¿Qué muestran los menús Telefonía → Llamadas VoIP y Telefonía → RTP → Analizar flujo?
- [libro] Practical Packet Analysis — 3.ª ed., capítulos de captura, Wireshark, tcpdump y TShark · 8 h · autor: Chris Sanders · ed: No Starch Press · isbn:9781593278021 · idioma: inglés
  pregunta: ¿Dónde conviene poner el punto de captura (en el equipo, en un puerto espejo, en un tap) y qué ves o dejas de ver en cada caso?
- [ejercicio] Instala tcpdump y sngrep en el servidor; captura con tcpdump -i any -s 0 -w llamada.pcap una llamada entre dos softphones y ábrela en Wireshark · 2 h
- [repaso] tcpdump, Wireshark, tshark, sngrep, filtro de captura, filtro de visualización, puerto espejo, pcap
- [control] Escribe un filtro de visualización de Wireshark que muestre solo la señalización SIP de una llamada y otro que muestre solo su audio.
  clave: Para la señalización, `sip.Call-ID == "valor"` con el Call-ID de la llamada (o `sip` para toda la señalización). Para el audio, `rtp.ssrc == 0x…` con el SSRC de cada sentido, o `rtp && ip.addr == x.x.x.x` con la dirección del teléfono. Si el RTP sale como UDP sin decodificar, se usa «Decodificar como» RTP o se activa la detección de RTP fuera de SIP.
  criterios: usa el Call-ID para la señalización; usa el SSRC o la dirección para el audio; sabe que cada sentido tiene su propio flujo; menciona qué hacer si Wireshark no reconoce el RTP

## Módulo 5 · SIP y SDP
objetivo: Leer de memoria una llamada SIP completa y entender la oferta y la respuesta de SDP.
- [libro] SIP: Understanding the Session Initiation Protocol — 4.ª ed., capítulos de los mensajes, las cabeceras, el registro y SDP · 15 h · autor: Alan B. Johnston · ed: Artech House · isbn:9781608078639 · idioma: inglés
  pregunta: ¿Qué hace cada mensaje de una llamada básica (REGISTER, INVITE, 100, 180, 200, ACK, BYE) y quién lo manda?
  pregunta: ¿Para qué sirven las cabeceras Via, Contact, From, To y Call-ID?
  pregunta: ¿Qué es un diálogo SIP y qué es una transacción?
- [web] RFC 3261, SIP — secciones de la vista general y del ejemplo de llamada básica · 4 h · url:https://www.rfc-editor.org/rfc/rfc3261 · idioma: inglés · opcional
  pregunta: ¿Qué hace un proxy SIP y en qué se diferencia de un servidor que, como Asterisk, termina la llamada (B2BUA)?
- [web] RFC 8866, SDP, y RFC 3264, modelo de oferta y respuesta · 2 h · url:https://www.rfc-editor.org/rfc/rfc8866 · idioma: inglés · opcional
  pregunta: ¿Qué dicen las líneas c=, m= y a=rtpmap de un SDP?
- [ejercicio] Con sngrep y Wireshark anota cada mensaje de una llamada de tu laboratorio y qué dice cada línea de su SDP; repite con una llamada que se rechaza y otra con un número que no existe · 2 h
- [repaso] REGISTER, INVITE, ACK, BYE, CANCEL, Via, Contact, Call-ID, diálogo, transacción, proxy, B2BUA, SDP, oferta, respuesta, códigos 1xx a 6xx
- [control] Una llamada timbra (180) pero al contestar se corta a los 32 segundos. ¿Qué mensaje falta y por qué?
  clave: Falta que llegue el ACK al que contestó. Después del 200 OK, quien llamó debe mandar ACK; si el 200 o el ACK se pierden, el que contestó retransmite el 200 OK y, cuando pasan unos 32 segundos (64 veces T1, el temporizador de SIP) sin ACK, da la llamada por fallida y cuelga con BYE. Suele ser un problema de NAT o de Contact: el ACK va a una dirección privada o a un puerto que no es. Se ve en la captura como 200 OK repetidos sin ACK.
  criterios: nombra el ACK; explica las retransmisiones del 200 OK; relaciona los 32 segundos con el temporizador 64×T1; propone NAT o Contact como causa; dice cómo se vería en la captura

## Módulo 6 · RTP, códecs y calidad de la voz
objetivo: Entender cómo se lleva el audio, cuánto ancho de banda usa y qué la daña.
- [web] RFC 3550, RTP — secciones del encabezado RTP, el número de secuencia, la marca de tiempo y los reportes RTCP · 3 h · url:https://www.rfc-editor.org/rfc/rfc3550 · idioma: inglés
  pregunta: ¿Para qué sirven el número de secuencia, la marca de tiempo y el SSRC del encabezado RTP?
  pregunta: ¿Cómo calcula RTCP el jitter y para qué lo informa?
- [web] RFC 4733, DTMF en RTP — vista general · 1 h · url:https://www.rfc-editor.org/rfc/rfc4733 · idioma: inglés · opcional
  pregunta: ¿Por qué los tonos de las teclas se mandan como eventos y no como audio cuando hay códecs comprimidos?
- [ejercicio] Calcula el ancho de banda de una llamada G.711 con paquetes de 20 ms en Ethernet (encabezados incluidos) y luego el de 400 llamadas · 1 h
- [ejercicio] En el servidor de laboratorio usa tc qdisc add dev eth0 root netem delay 80ms 20ms loss 1% (cambia el nombre de la interfaz); escucha llamadas con 0, 1, 3 y 5 % de pérdida y compara con el análisis RTP de Wireshark; quítalo con tc qdisc del dev eth0 root · 2 h
- [repaso] RTP, RTCP, SSRC, jitter, pérdida, latencia, búfer de jitter, G.711, G.729, Opus, DTMF, RFC 4733, MOS
- [control] ¿Cuánto ancho de banda ocupa una llamada G.711 de 20 ms por sentido en Ethernet? Muestra el cálculo.
  clave: Cada paquete lleva 160 bytes de voz (8000 muestras por segundo × 1 byte × 0,02 s), 40 de encabezados IP, UDP y RTP (20 + 8 + 12) y 18 de Ethernet: 218 bytes. Salen 50 paquetes por segundo. 218 × 8 × 50 = 87 200 bits por segundo, unos 87,2 kbit/s por sentido. Con SRTP se suman unos 10 bytes por paquete (unos 91,2 kbit/s).
  criterios: calcula los 160 bytes de voz; suma 40 de IP, UDP y RTP; suma los de Ethernet; usa 50 paquetes por segundo; llega a unos 87 kbit/s por sentido
- [caso] Audio en un solo sentido (caso simulado) — escribe el diagnóstico a partir de las capturas y la corrección · 45 min
  viñeta: En un laboratorio, un softphone en un portátil (192.168.1.50, detrás del router de la casa) llama a una extensión de Asterisk que está en un servidor en otra red (10.0.0.5). La llamada se conecta, el portátil oye al otro lado, pero el otro lado no oye nada. En la captura del servidor se ve que el SDP del INVITE dice c=IN IP4 192.168.1.50 y m=audio 4000, que el servidor manda su RTP a 192.168.1.50:4000 y que recibe RTP del portátil desde la dirección pública del router, puerto 61234.
  clave: El portátil anunció en el SDP su dirección privada y su puerto local; el servidor obedece y manda el audio a 192.168.1.50:4000, una dirección a la que no puede llegar desde su red. Aun así, el audio del portátil llega al servidor (desde la IP pública y el puerto 61234 del NAT), por eso un sentido funciona. La corrección es que el servidor mande el audio a donde de verdad le llega: en Asterisk, `rtp_symmetric=yes` (RTP simétrico), junto con `force_rport=yes` y `rewrite_contact=yes` para la señalización, y `direct_media=no` para que el audio pase por el servidor. Después se verifica con una captura que el RTP del servidor va a la IP pública y al puerto 61234.
  criterios: identifica la dirección privada del SDP como causa; explica por qué un sentido sí funciona; propone RTP simétrico; nombra force_rport o rewrite_contact para la señalización; propone verificar con una captura nueva

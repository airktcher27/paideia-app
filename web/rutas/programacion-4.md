# Programación 4 · Sistemas: Rust, apps nativas, redes y seguridad
área: Programación
serie: Programación
parte: 4
nivel: muy avanzado
objetivo: Bajar al nivel del sistema: sistemas operativos, Rust y Tauri para apps nativas, redes, criptografía aplicada y servidores propios, hasta poder llevar tus apps a tu Raspberry Pi o NAS.
requiere: Programación 3 · Algoritmos, diseño de software y bases de datos
fuente: Paideia · armada por Claude (dic 2026)
revisada: 2026-12

## Módulo 1 · Sistemas operativos
objetivo: Entender procesos, memoria y archivos.
- [curso] Nand2Tetris — de compuertas lógicas a un computador completo; el eslabón entre CS50 y este libro · 30 h · url:https://www.nand2tetris.org/ · idioma: inglés · opcional
  pregunta: ¿Cómo se pasa de una sola compuerta NAND a una unidad aritmética y lógica, y luego a un computador que ejecuta instrucciones?
  pregunta: ¿Qué hace cada capa de la cadena (compilador, máquina virtual, ensamblador) para que un programa de alto nivel llegue a ejecutarse en el hardware?
- [libro] Operating Systems: Three Easy Pieces — partes de virtualización y concurrencia · 22 h · autor: Remzi y Andrea Arpaci-Dusseau · url:https://pages.cs.wisc.edu/~remzi/OSTEP/ · idioma: inglés
  pregunta: ¿Qué significa que el sistema operativo virtualice la CPU y cómo lo logra con cambios de contexto y un planificador?
  pregunta: ¿Cómo traduce la paginación una dirección virtual a una física y para qué sirve la TLB?
  pregunta: ¿Por qué hace falta una variable de condición además de un lock para que un hilo espere a otro?
- [repaso] proceso, hilo, planificador, memoria virtual, paginación, condición de carrera, bloqueo (lock), sistema de archivos
- [control] ¿Qué es una condición de carrera y cómo la evita un lock?
  clave: Hay condición de carrera cuando dos hilos usan un dato compartido, al menos uno lo modifica, y el resultado depende del orden en que el planificador intercala sus instrucciones. Ejemplo: `contador++` son tres pasos (leer, sumar, escribir); si dos hilos leen el mismo valor antes de escribir, se pierde un incremento. Un lock protege la sección crítica: solo el hilo que lo tiene puede ejecutarla y los demás esperan, así que esos pasos se ven como uno solo (exclusión mutua). Sirve solo si todos los hilos que tocan el dato toman el mismo lock.
  criterios: define la carrera por el acceso concurrente a un dato compartido con escritura; da un ejemplo como el contador; explica la sección crítica y la exclusión mutua; dice que todos los accesos deben usar el mismo lock o menciona un costo (espera, bloqueo mutuo)

## Módulo 2 · Rust
objetivo: Programar en Rust con el modelo de propiedad.
- [libro] The Rust Programming Language — capítulos 1 a 10 · 20 h · autor: Steve Klabnik y Carol Nichols · url:https://doc.rust-lang.org/book/ · idioma: inglés
  pregunta: ¿Qué pasa con un `String` cuando lo asignas a otra variable (movimiento) y por qué con un entero no pasa lo mismo?
  pregunta: ¿Cuáles son las reglas de las referencias (muchas inmutables o una sola mutable) y qué errores evitan?
  pregunta: ¿Por qué Rust usa `Option` y `Result` en lugar de valores nulos y excepciones, y qué hace el operador `?`?
- [web] Rustlings — ejercicios pequeños para acompañar el libro · 8 h · url:https://github.com/rust-lang/rustlings · idioma: inglés
  pregunta: ¿Qué diferencia hay entre `String` y `&str`, y cuándo pide cada uno una función?
  pregunta: ¿Qué error del verificador de préstamos te costó más resolver y qué regla del lenguaje lo explicaba?
- [libro] The Rust Programming Language — capítulos 13, 15 y 16 (iteradores, punteros inteligentes, concurrencia) · 10 h · url:https://doc.rust-lang.org/book/ · idioma: inglés · opcional
  pregunta: ¿Qué diferencia hay entre `Box`, `Rc` y `RefCell`, y por qué para compartir datos entre hilos se usa `Arc<Mutex<T>>`?
- [repaso] propiedad (ownership), préstamo (borrowing), tiempo de vida, Result, Option, trait, Arc, Mutex
- [control] ¿Por qué Rust no necesita recolector de basura?
  clave: Porque decide en tiempo de compilación cuándo se libera cada valor. Cada valor tiene un solo dueño y, cuando el dueño sale de su alcance, Rust llama a `drop` y libera la memoria en ese punto exacto. Las referencias son préstamos que el verificador de préstamos (borrow checker) revisa al compilar: no pueden durar más que el dato ni coexistir una mutable con otras, lo que evita punteros colgantes y liberaciones dobles sin revisar nada en tiempo de ejecución. Cuando hace falta compartir la propiedad se usa conteo de referencias (`Rc`, `Arc`), que no recoge ciclos: un ciclo de `Rc` puede dejar memoria sin liberar.
  criterios: explica la regla de un solo dueño y la liberación al salir del alcance; menciona que la comprobación es en tiempo de compilación; nombra los préstamos y lo que evitan; menciona `Rc` o `Arc` como excepción por conteo de referencias

## Módulo 3 · Tauri: tus apps nativas
objetivo: Entender y extender el envoltorio nativo de Paideia.
- [web] Documentación de Tauri 2 — arquitectura, comandos, permisos (capabilities) y plugins · 6 h · url:https://v2.tauri.app/ · idioma: inglés
  pregunta: ¿Cómo llama el JavaScript de la webview a una función de Rust con `invoke`, y cómo viajan los argumentos y la respuesta?
  pregunta: ¿Qué es una capability y cómo une ventanas, permisos y alcances (scopes)?
  pregunta: ¿Qué diferencia hay entre un comando y un evento en Tauri?
- [ejercicio] Agrega a Paideia un comando en Rust (por ejemplo, abrir la carpeta de datos) y llámalo desde JavaScript · 4 h
- [repaso] webview, comando, evento, capability, plugin, IPC
- [control] ¿Por qué Tauri pide declarar permisos para cada plugin?
  clave: Por el principio de mínimo privilegio. La interfaz corre en una webview y su JavaScript puede quedar comprometido (una dependencia maliciosa, contenido importado que inyecta código), mientras que los plugins dan acceso a cosas poderosas del sistema: archivos, red, procesos. En Tauri 2 todo comando peligroso de un plugin está bloqueado por defecto y solo se habilita lo que una capability declara, para ciertas ventanas y con un alcance concreto (Paideia, por ejemplo, permite el plugin http solo hacia direcciones https). Así, si el frontend falla, el daño queda limitado a lo declarado, y los permisos sirven también de lista revisable de lo que la app puede hacer.
  criterios: nombra el mínimo privilegio; explica que el JavaScript de la webview puede quedar comprometido; dice que por defecto está bloqueado y la capability lo habilita; menciona los alcances o las ventanas; da un ejemplo de permiso
- [caso] Un permiso de lectura para todo el disco (caso simulado) — escribe qué riesgo crea esta configuración, cómo podría aprovecharse y cómo la corregirías · 45 min
  viñeta: Para que su app lea notas HTML exportadas de su e-reader desde cualquier carpeta, Julián agrega el plugin fs de Tauri y en la capability principal pone `{ "identifier": "fs:allow-read-text-file", "allow": [{ "path": "$HOME/**" }] }`. La vista de notas muestra el HTML importado con `innerHTML`, y la misma capability ya permitía el plugin http hacia `https://*`. Todo funciona y Julián publica la versión.
  clave: El alcance `$HOME/**` deja que cualquier JavaScript de la webview lea cualquier archivo de texto de la carpeta personal (llaves SSH, configuraciones con tokens, datos de otras apps), no solo las notas. Como el HTML importado se inserta con `innerHTML`, una nota manipulada puede ejecutar código (por ejemplo con un atributo `onerror` en una imagen); ese código podría leer archivos con el plugin fs y mandarlos a cualquier servidor con el plugin http: tres permisos razonables por separado suman una fuga. Corrección por mínimo privilegio: limitar el alcance a la carpeta de notas que el usuario elige (o a `$APPDATA`), o mejor, un comando propio en Rust que solo lea archivos dentro de esa carpeta y rechace rutas con `..`; mostrar el HTML saneado, como texto o en un iframe aislado (sandbox), con una política de seguridad de contenido; y restringir el http a los dominios que la app de verdad usa.
  criterios: identifica que el alcance cubre toda la carpeta personal; explica el riesgo de insertar HTML externo con `innerHTML`; muestra cómo se combinan lectura de archivos, ejecución de código y red para filtrar datos; propone restringir el alcance o un comando propio con validación de rutas; propone sanear el HTML o limitar el http

## Módulo 4 · Redes
objetivo: Entender qué pasa debajo de HTTP.
- [libro] Beej's Guide to Network Programming — capítulos 1 a 6 · 8 h · autor: Brian «Beej» Hall · url:https://beej.us/guide/bgnet/ · idioma: inglés
  pregunta: ¿Qué diferencia hay entre un socket de flujo (`SOCK_STREAM`) y uno de datagramas (`SOCK_DGRAM`), y qué protocolo usa cada uno?
  pregunta: ¿En qué orden llama un servidor TCP a `socket`, `bind`, `listen` y `accept`, y qué hace cada llamada?
  pregunta: ¿Por qué hay que convertir los números al orden de bytes de la red con funciones como `htons`?
- [repaso] IP, TCP, UDP, puerto, socket, DNS, TLS, NAT
- [control] ¿Qué hace TLS que TCP no hace?
  clave: TCP entrega un flujo de bytes confiable y en orden entre dos puntos, pero en claro: cualquiera en el camino puede leerlo o modificarlo, y su suma de verificación solo detecta errores accidentales. TLS, encima de TCP, agrega confidencialidad (cifra los datos con llaves de sesión acordadas en el saludo inicial), integridad frente a alteraciones intencionales (cifrado autenticado) y autenticación del servidor mediante un certificado firmado por una autoridad en la que confía el cliente. Sin esa autenticación, un atacante en medio podría hacerse pasar por el servidor.
  criterios: dice qué garantiza TCP (entrega confiable y ordenada); nombra la confidencialidad; nombra la integridad frente a ataques; nombra la autenticación con certificados; menciona el acuerdo de llaves del saludo o el ataque de intermediario

## Módulo 5 · Seguridad y criptografía aplicada
objetivo: Saber qué protege y qué no el cifrado de tus apps.
- [web] OWASP Top 10:2025 — los riesgos más comunes en aplicaciones web, en español · 3 h · url:https://owasp.org/Top10/2025/es/ · idioma: español
  pregunta: ¿Qué es una inyección y por qué las consultas parametrizadas la previenen mejor que escapar el texto a mano?
  pregunta: ¿Por qué las dependencias de terceros son un riesgo de seguridad y qué prácticas lo reducen?
  pregunta: ¿Qué riesgo de la lista te parece más relevante para una app local-first como Paideia y por qué?
- [libro] Serious Cryptography — 2.ª ed., capítulos sobre cifrado autenticado, hashes y derivación de claves · 8 h · autor: Jean-Philippe Aumasson · ed: No Starch Press · idioma: inglés
  pregunta: ¿Qué propiedades de seguridad se le piden a una función hash (resistencia a preimágenes y a colisiones) y en qué se diferencian?
  pregunta: ¿Por qué cifrar sin autenticar no basta y qué añade el cifrado autenticado?
  pregunta: ¿Por qué las funciones para derivar llaves desde contraseñas son lentas a propósito?
  alternativa: Crypto 101 (Laurens Van Houtven), libro introductorio libre y gratuito sobre criptografía aplicada
  alternativa: A Graduate Course in Applied Cryptography (Dan Boneh y Victor Shoup), libro libre en la web de los autores; más matemático
- [repaso] cifrado autenticado, AES-GCM, nonce, hash, PBKDF2, modelo de amenaza, XSS, inyección
- [control] ¿Qué pasaría si Paideia reutilizara el mismo nonce en AES-GCM?
  clave: AES-GCM cifra en modo contador: con la misma llave y el mismo nonce produce el mismo flujo de bytes que se combina (XOR) con el texto. Si dos archivos se cifran así, al combinar los dos textos cifrados el flujo se cancela y queda la combinación de los dos textos claros, de la que se puede deducir mucho, sobre todo con JSON de estructura predecible. Peor aún, con dos mensajes bajo el mismo nonce un atacante puede recuperar la llave de autenticación de GCM y falsificar archivos que la app aceptaría como válidos. Por eso Paideia genera un iv aleatorio de 12 bytes en cada cifrado; con nonces aleatorios de ese tamaño la recomendación del NIST es no pasar de unos 2³² cifrados con la misma llave.
  criterios: explica que mismo nonce y llave dan el mismo flujo de cifrado; explica la fuga por la combinación de dos textos cifrados; menciona la pérdida de autenticidad o la posibilidad de falsificar; dice cómo lo evita Paideia (iv aleatorio por cifrado); menciona el límite de cifrados por llave o la alternativa de un contador

## Módulo 6 · Sincronización local-first
objetivo: Entender a fondo cómo se sincronizan apps como Paideia sin un servidor central.
- [artículo] Local-first software: you own your data, in spite of the cloud (2019) · 2 h · autor: Martin Kleppmann, Adam Wiggins, Peter van Hardenberg y Mark McGranaghan · url:https://www.inkandswitch.com/local-first/ · idioma: inglés
  pregunta: ¿Cuáles son los siete ideales del software local-first y cuáles cumple ya Paideia?
  pregunta: ¿Por qué los autores ven en los CRDT una base prometedora y qué limitaciones les encontraron en sus prototipos?
- [libro] Designing Data-Intensive Applications — capítulos de replicación y de consistencia · 8 h · autor: Martin Kleppmann · ed: O'Reilly · idioma: inglés
  pregunta: ¿Qué diferencia hay entre la replicación con un solo líder, con varios líderes y sin líder?
  pregunta: ¿Qué riesgos tiene resolver conflictos con «el último en escribir gana» cuando los relojes de los equipos no coinciden?
  pregunta: ¿Qué es la consistencia eventual y qué garantías más fuertes (leer tus propias escrituras, lecturas monótonas) se pueden pedir?
  alternativa: notas y videos del curso Distributed Systems de Martin Kleppmann en la Universidad de Cambridge, libres en la web del autor
- [curso] CMU 15-445/645, Intro to Database Systems — para ver por dentro un motor de bases de datos · 12 h · url:https://15445.courses.cs.cmu.edu/ · idioma: inglés · opcional
  pregunta: ¿Cómo guarda un motor de bases de datos las filas en páginas y para qué sirve el gestor de búfer, y por qué sus índices suelen ser árboles B+?
- [ejercicio] Lee el código de fusión de Paideia (js/comun/) y escribe qué pasa si editas el mismo paso en dos equipos sin conexión · 2 h
- [repaso] local-first, replicación, conflicto, último en escribir gana, fusión por registro, CRDT, consistencia eventual
- [control] ¿Qué se pierde al fusionar por registro y qué ganaría Paideia con un CRDT?
  clave: Paideia mezcla registro por registro: si el mismo registro (por ejemplo, el progreso de un paso) cambió en dos equipos, se queda entero el que tenga el `updatedAt` más reciente (y si empatan, el del id de dispositivo mayor). Se pierde en silencio la edición del otro equipo, aunque haya tocado otro campo del mismo registro (por ejemplo, marcar el paso como hecho en un equipo y cambiar otro dato de ese paso en el otro); y si los relojes de los equipos no coinciden, puede ganar la edición que en realidad fue anterior. Un CRDT guarda las operaciones o el estado con metadatos que permiten combinar cambios concurrentes a grano fino (campo por campo, o letra por letra en un texto) y converger al mismo resultado en todos los equipos sin servidor central. El costo es más metadatos, más tamaño e historia, y más complejidad.
  criterios: describe la regla actual (gana el registro más reciente entero); da un ejemplo de edición perdida; menciona el problema de los relojes; explica que un CRDT combina cambios concurrentes a grano fino y converge; nombra un costo del CRDT

## Módulo 7 · Servidores propios
objetivo: Llevar tus apps a tu propio hardware.
- [web] Docker, guía de inicio · 4 h · url:https://docs.docker.com/get-started/ · idioma: inglés
  pregunta: ¿Qué diferencia hay entre una imagen y un contenedor?
  pregunta: ¿Por qué los datos que deben sobrevivir van en un volumen y no dentro del contenedor?
  pregunta: ¿Para qué sirve Docker Compose cuando una aplicación necesita varios servicios?
- [web] Documentación de Forgejo — instalación con Docker · 3 h · url:https://forgejo.org/docs/latest/ · idioma: inglés
  pregunta: ¿Qué datos guarda Forgejo en el volumen del contenedor y qué tendrías que respaldar para no perder tus repositorios?
  pregunta: ¿Qué debes configurar para que Forgejo sea accesible solo desde tus dispositivos y no desde todo internet?
- [web] Tailscale — cómo conectar tus dispositivos sin abrir puertos · 2 h · url:https://tailscale.com/kb · idioma: inglés
  pregunta: ¿Cómo logra Tailscale conectar tus dispositivos sin abrir puertos en el router?
  pregunta: ¿Para qué sirven MagicDNS y las listas de control de acceso de tu red?
- [proyecto] Monta Forgejo en tu Raspberry Pi o NAS con Tailscale y cambia la sincronización de Paideia a tu servidor · 10 h

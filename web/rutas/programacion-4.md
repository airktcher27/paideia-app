# Programación 4 · Sistemas: Rust, apps nativas, redes y seguridad
área: Programación
serie: Programación
parte: 4
nivel: muy avanzado
objetivo: Bajar al nivel del sistema: sistemas operativos, Rust y Tauri para apps nativas, redes, criptografía aplicada y servidores propios, hasta poder llevar tus apps a tu Raspberry Pi o NAS.
requiere: Programación 3 · Algoritmos, diseño de software y bases de datos
fuente: Paideia · armada por Claude (dic 2026)

## Módulo 1 · Sistemas operativos
objetivo: Entender procesos, memoria y archivos.
- [curso] Nand2Tetris — de compuertas lógicas a un computador completo; el eslabón entre CS50 y este libro · 30 h · url:https://www.nand2tetris.org/ · idioma: inglés · opcional
- [libro] Operating Systems: Three Easy Pieces — partes de virtualización y concurrencia · 22 h · autor: Remzi y Andrea Arpaci-Dusseau · url:https://pages.cs.wisc.edu/~remzi/OSTEP/ · idioma: inglés
- [repaso] proceso, hilo, planificador, memoria virtual, paginación, condición de carrera, bloqueo (lock), sistema de archivos
- [control] ¿Qué es una condición de carrera y cómo la evita un lock?

## Módulo 2 · Rust
objetivo: Programar en Rust con el modelo de propiedad.
- [libro] The Rust Programming Language — capítulos 1 a 10 · 20 h · autor: Steve Klabnik y Carol Nichols · url:https://doc.rust-lang.org/book/ · idioma: inglés
- [web] Rustlings — ejercicios pequeños para acompañar el libro · 8 h · url:https://github.com/rust-lang/rustlings · idioma: inglés
- [libro] The Rust Programming Language — capítulos 13, 15 y 16 (iteradores, punteros inteligentes, concurrencia) · 10 h · url:https://doc.rust-lang.org/book/ · idioma: inglés · opcional
- [repaso] propiedad (ownership), préstamo (borrowing), tiempo de vida, Result, Option, trait, Arc, Mutex
- [control] ¿Por qué Rust no necesita recolector de basura?

## Módulo 3 · Tauri: tus apps nativas
objetivo: Entender y extender el envoltorio nativo de Paideia.
- [web] Documentación de Tauri 2 — arquitectura, comandos, permisos (capabilities) y plugins · 6 h · url:https://v2.tauri.app/ · idioma: inglés
- [ejercicio] Agrega a Paideia un comando en Rust (por ejemplo, abrir la carpeta de datos) y llámalo desde JavaScript · 4 h
- [repaso] webview, comando, evento, capability, plugin, IPC
- [control] ¿Por qué Tauri pide declarar permisos para cada plugin?

## Módulo 4 · Redes
objetivo: Entender qué pasa debajo de HTTP.
- [libro] Beej's Guide to Network Programming — capítulos 1 a 6 · 8 h · autor: Brian «Beej» Hall · url:https://beej.us/guide/bgnet/ · idioma: inglés
- [repaso] IP, TCP, UDP, puerto, socket, DNS, TLS, NAT
- [control] ¿Qué hace TLS que TCP no hace?

## Módulo 5 · Seguridad y criptografía aplicada
objetivo: Saber qué protege y qué no el cifrado de tus apps.
- [web] OWASP Top 10:2025 — los riesgos más comunes en aplicaciones web, en español · 3 h · url:https://owasp.org/Top10/2025/es/ · idioma: español
- [libro] Serious Cryptography — 2.ª ed., capítulos sobre cifrado autenticado, hashes y derivación de claves · 8 h · autor: Jean-Philippe Aumasson · ed: No Starch Press · idioma: inglés
- [repaso] cifrado autenticado, AES-GCM, nonce, hash, PBKDF2, modelo de amenaza, XSS, inyección
- [control] ¿Qué pasaría si Paideia reutilizara el mismo nonce en AES-GCM?

## Módulo 6 · Sincronización local-first
objetivo: Entender a fondo cómo se sincronizan apps como Paideia sin un servidor central.
- [artículo] Local-first software: you own your data, in spite of the cloud (2019) · 2 h · autor: Martin Kleppmann, Adam Wiggins, Peter van Hardenberg y Mark McGranaghan · url:https://www.inkandswitch.com/local-first/ · idioma: inglés
- [libro] Designing Data-Intensive Applications — capítulos de replicación y de consistencia · 8 h · autor: Martin Kleppmann · ed: O'Reilly · idioma: inglés
- [curso] CMU 15-445/645, Intro to Database Systems — para ver por dentro un motor de bases de datos · 12 h · url:https://15445.courses.cs.cmu.edu/ · idioma: inglés · opcional
- [ejercicio] Lee el código de fusión de Paideia (js/comun/) y escribe qué pasa si editas el mismo paso en dos equipos sin conexión · 2 h
- [repaso] local-first, replicación, conflicto, último en escribir gana, fusión por registro, CRDT, consistencia eventual
- [control] ¿Qué se pierde al fusionar por registro y qué ganaría Paideia con un CRDT?

## Módulo 7 · Servidores propios
objetivo: Llevar tus apps a tu propio hardware.
- [web] Docker, guía de inicio · 4 h · url:https://docs.docker.com/get-started/ · idioma: inglés
- [web] Documentación de Forgejo — instalación con Docker · 3 h · url:https://forgejo.org/docs/latest/ · idioma: inglés
- [web] Tailscale — cómo conectar tus dispositivos sin abrir puertos · 2 h · url:https://tailscale.com/kb · idioma: inglés
- [proyecto] Monta Forgejo en tu Raspberry Pi o NAS con Tailscale y cambia la sincronización de Paideia a tu servidor · 10 h

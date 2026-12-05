# Programación 2 · La web: HTML, CSS y JavaScript
área: Programación
serie: Programación
parte: 2
nivel: intermedio
objetivo: Entender a fondo la tecnología de tus apps: HTML semántico, CSS moderno, JavaScript, el DOM, HTTP y el almacenamiento en el navegador, hasta construir una app instalable sin servidor.
requiere: Programación 1 · Fundamentos de computación
fuente: Paideia · armada por Claude (dic 2026)

Al terminar esta parte deberías poder leer el código de Paideia, Notas o Biblioteca y saber qué hace cada línea.

## Módulo 1 · HTML y CSS
objetivo: Maquetar páginas accesibles y adaptables.
- [curso] MDN, Aprende desarrollo web — estructura de HTML y CSS · 10 h · url:https://developer.mozilla.org/es/docs/Learn · idioma: español
- [web] Flexbox Froggy y Grid Garden — juegos para dominar flexbox y grid · 1 h · url:https://flexboxfroggy.com/#es · idioma: español
- [repaso] HTML semántico, caja (box model), especificidad, flexbox, grid, unidades relativas, media query, variable CSS
- [control] ¿Cuándo usarías grid y cuándo flexbox?

## Módulo 2 · JavaScript
objetivo: Dominar el lenguaje, no solo copiarlo.
- [curso] El tutorial de JavaScript moderno — parte 1, El lenguaje JavaScript · 25 h · url:https://es.javascript.info/ · idioma: español
- [repaso] let y const, clausura (closure), prototipo, this, módulo, promesa, async/await, bucle de eventos
- [control] Explica con un ejemplo qué es una clausura.

## Módulo 3 · El navegador
objetivo: Manipular la página y entender los eventos.
- [curso] El tutorial de JavaScript moderno — parte 2, Documento, eventos e interfaces · 12 h · url:https://es.javascript.info/ · idioma: español
- [ejercicio] Lee app.js de Paideia y dibuja en un papel cómo viaja un clic desde el botón hasta que se guarda el dato · 2 h
- [repaso] DOM, delegación de eventos, burbujeo, formulario, diálogo, historial y hash
- [control] ¿Por qué Paideia usa delegación de eventos en lugar de un oyente por botón?

## Módulo 4 · HTTP y la red
objetivo: Entender qué pasa entre tu app y GitHub cuando sincroniza.
- [web] MDN, Visión general de HTTP, CORS y fetch · 4 h · url:https://developer.mozilla.org/es/docs/Web/HTTP · idioma: español
- [ejercicio] Usa las herramientas de desarrollo del navegador para ver las peticiones que hace Paideia al sincronizar · 1 h
- [repaso] método HTTP, código de estado, cabecera, CORS, token, REST, JSON
- [control] ¿Por qué la versión web de Paideia no puede leer el RSS de YouTube y la nativa sí?

## Módulo 5 · Datos en el navegador y apps instalables
objetivo: Construir apps que funcionan sin internet.
- [web] MDN, IndexedDB, Service Worker API y manifiesto de aplicaciones web · 6 h · url:https://developer.mozilla.org/es/docs/Web/API/IndexedDB_API · idioma: español
- [web] MDN, Web Crypto API — SubtleCrypto, PBKDF2 y AES-GCM · 3 h · url:https://developer.mozilla.org/es/docs/Web/API/SubtleCrypto · idioma: español
- [repaso] IndexedDB, transacción, service worker, caché, PWA, cifrado simétrico, derivación de llave
- [control] Explica cómo cifra Paideia tus datos antes de subirlos a GitHub.

## Módulo 6 · Accesibilidad y pruebas
objetivo: Que tus apps funcionen para todos y que cambiarlas no dé miedo.
- [web] MDN, Accesibilidad — HTML accesible, WAI-ARIA y buenas prácticas · 4 h · url:https://developer.mozilla.org/es/docs/Web/Accessibility · idioma: español
- [web] Node.js, documentación de node:test — el ejecutor de pruebas que usa la carpeta pruebas/ de Paideia · 2 h · url:https://nodejs.org/api/test.html · idioma: inglés
- [ejercicio] Recorre Paideia solo con el teclado y anota tres cosas que no se pueden hacer · 1 h
- [repaso] HTML semántico, foco, contraste, etiqueta accesible, lector de pantalla, prueba unitaria, aserción
- [control] ¿Por qué un botón hecho con un div es un problema de accesibilidad?

## Módulo 7 · Proyecto
objetivo: Una app propia, de cero, sin frameworks.
- [proyecto] Una PWA pequeña e instalable con IndexedDB y modo sin internet (por ejemplo, un registro de lecturas o un contador de hábitos), publicada en GitHub Pages, con pruebas en node:test · 20 h

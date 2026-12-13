# Programación 2 · La web: HTML, CSS y JavaScript
área: Programación
serie: Programación
parte: 2
nivel: intermedio
objetivo: Entender a fondo la tecnología de tus apps: HTML semántico, CSS moderno, JavaScript, el DOM, HTTP y el almacenamiento en el navegador, hasta construir una app instalable sin servidor.
requiere: Programación 1 · Fundamentos de computación
fuente: Paideia · armada por Claude (dic 2026)
revisada: 2026-12

Al terminar esta parte deberías poder leer el código de Paideia, Notas o Biblioteca y saber qué hace cada línea.

## Módulo 1 · HTML y CSS
objetivo: Maquetar páginas accesibles y adaptables.
- [curso] MDN, Aprende desarrollo web — estructura de HTML y CSS · 10 h · url:https://developer.mozilla.org/es/docs/Learn · idioma: español
  pregunta: ¿Por qué conviene usar elementos semánticos como `<nav>`, `<main>` o `<article>` en lugar de `<div>` para todo?
  pregunta: ¿Qué es el modelo de caja y cómo cambia el tamaño final de un elemento con `box-sizing: border-box`?
  pregunta: ¿Cómo decide el navegador qué regla aplicar cuando dos reglas de CSS chocan sobre el mismo elemento (cascada y especificidad)?
  alternativa: MDN en inglés, sección Learn web development: la versión original, más completa y actualizada que la traducción
- [web] Flexbox Froggy y Grid Garden — juegos para dominar flexbox y grid · 1 h · url:https://flexboxfroggy.com/#es · idioma: español
  pregunta: ¿Qué diferencia hay entre `justify-content` y `align-items` en flexbox, y qué pasa con ellas al cambiar `flex-direction`?
  pregunta: ¿Cómo se ubica un elemento en una cuadrícula con `grid-column` y `grid-row`?
- [repaso] HTML semántico, caja (box model), especificidad, flexbox, grid, unidades relativas, media query, variable CSS
- [control] ¿Cuándo usarías grid y cuándo flexbox?
  clave: Flexbox reparte elementos en una sola dimensión (una fila o una columna) y deja que el contenido decida los tamaños: sirve para barras de herramientas, menús o alinear un ícono con un texto. Grid controla filas y columnas a la vez: sirve para el esqueleto de la página o para tarjetas que deben quedar alineadas en ambos ejes. No se excluyen: es común un grid para la página y flexbox dentro de cada parte.
  criterios: dice que flexbox es de una dimensión y grid de dos; da un ejemplo adecuado para cada uno; menciona que en flexbox manda el contenido y en grid la cuadrícula; dice que se pueden combinar

## Módulo 2 · JavaScript
objetivo: Dominar el lenguaje, no solo copiarlo.
- [curso] El tutorial de JavaScript moderno — parte 1, El lenguaje JavaScript · 25 h · url:https://es.javascript.info/ · idioma: español
  pregunta: ¿Qué diferencias hay entre `var`, `let` y `const` en alcance y reasignación?
  pregunta: ¿Cómo funciona la herencia por prototipos y qué pasa cuando pides una propiedad que el objeto no tiene?
  pregunta: ¿Qué problema resuelven las promesas y `async`/`await` frente a anidar funciones de retorno (callbacks)?
  alternativa: versión original en inglés del mismo tutorial, más completa que la traducción https://javascript.info/
- [repaso] let y const, clausura (closure), prototipo, this, módulo, promesa, async/await, bucle de eventos
- [control] Explica con un ejemplo qué es una clausura.
  clave: Una clausura es una función que recuerda las variables del lugar donde fue creada y puede seguir usándolas aunque esa función externa ya haya terminado. Ejemplo: `function contador() { let n = 0; return () => ++n; }`; con `const c = contador();` cada llamada `c()` devuelve 1, 2, 3…, porque la flecha guarda una referencia a su propia `n`. Cada llamada a `contador()` crea una `n` distinta, y nadie de afuera puede tocarla: sirve para estado privado y para funciones de retorno.
  criterios: define la clausura como función más el entorno léxico donde nació; da un ejemplo de código que funciona; explica por qué la variable sobrevive a la función externa; menciona que cada llamada crea un entorno independiente o un uso práctico

## Módulo 3 · El navegador
objetivo: Manipular la página y entender los eventos.
- [curso] El tutorial de JavaScript moderno — parte 2, Documento, eventos e interfaces · 12 h · url:https://es.javascript.info/ · idioma: español
  pregunta: ¿Qué es el DOM y cómo se relaciona el HTML que escribes con el árbol de nodos que ve JavaScript?
  pregunta: ¿Qué son el burbujeo y la captura de eventos, y cómo permiten la delegación?
  pregunta: ¿Para qué sirve `event.preventDefault()` al enviar un formulario?
  alternativa: versión original en inglés del mismo tutorial, parte 2 (Browser: Document, Events, Interfaces) https://javascript.info/
- [ejercicio] Lee app.js de Paideia y dibuja en un papel cómo viaja un clic desde el botón hasta que se guarda el dato · 2 h
- [repaso] DOM, delegación de eventos, burbujeo, formulario, diálogo, historial y hash
- [control] ¿Por qué Paideia usa delegación de eventos en lugar de un oyente por botón?
  clave: Porque Paideia repinta las vistas reemplazando su HTML (`innerHTML`), así que los botones se crean y se destruyen todo el tiempo. Con un oyente por botón habría que volver a ponerlos después de cada pintada, con riesgo de olvidar alguno o de duplicarlos. En cambio, app.js pone un oyente de clic general en `document`; como el evento sube (burbujea) desde el botón, ese oyente busca con `e.target.closest("[data-accion]")` el elemento marcado y llama a la acción que corresponde. Sirve para elementos que todavía no existen, usa menos memoria y deja la lógica en un solo lugar.
  criterios: dice que las vistas se repintan y los botones cambian; explica el burbujeo; menciona el oyente único y los atributos data- con `closest`; nombra al menos una ventaja (elementos nuevos, menos oyentes, código centralizado)
- [caso] Un clic que cuenta tres veces (caso simulado) — escribe el diagnóstico, cómo lo comprobarías en las herramientas de desarrollo y la corrección · 40 min
  viñeta: Tomás hace un contador de hábitos sin frameworks. Su función `pintar()` reconstruye la lista con `lista.innerHTML = …` y al final hace `document.addEventListener("click", (e) => sumar(e))`; llama a `pintar()` al abrir la app y después de cada cambio. El primer clic suma 1, el segundo suma 2, el tercero suma 3, y la app se pone cada vez más lenta.
  clave: Cada llamada a `pintar()` registra un oyente nuevo en `document`, que no se borra al cambiar el `innerHTML` de la lista; como cada flecha es una función distinta, el navegador no las reconoce como el mismo oyente y las acumula, así que un clic dispara tantos `sumar` como pintadas hubo. Se comprueba con un `console.log` en el oyente o en la pestaña de oyentes de eventos de las herramientas de desarrollo. La corrección es registrar un solo oyente delegado una vez, fuera de `pintar()`, que use `e.target.closest(…)` para saber qué se tocó; `pintar()` solo debe dibujar.
  criterios: identifica la acumulación de oyentes en cada pintada; explica por qué una función flecha nueva no se deduplica; propone registrar un solo oyente fuera de la función que pinta; relaciona la solución con la delegación de eventos; menciona cómo comprobarlo

## Módulo 4 · HTTP y la red
objetivo: Entender qué pasa entre tu app y GitHub cuando sincroniza.
- [web] MDN, Visión general de HTTP, CORS y fetch · 4 h · url:https://developer.mozilla.org/es/docs/Web/HTTP · idioma: español
  pregunta: ¿Qué partes tienen una petición y una respuesta HTTP, y qué indica cada familia de códigos de estado (2xx, 3xx, 4xx, 5xx)?
  pregunta: ¿Qué es una petición de comprobación previa (preflight) en CORS y cuándo la hace el navegador?
  pregunta: ¿Por qué `fetch` no rechaza la promesa cuando el servidor responde 404 o 500, y cómo se detecta ese error?
- [ejercicio] Usa las herramientas de desarrollo del navegador para ver las peticiones que hace Paideia al sincronizar · 1 h
- [repaso] método HTTP, código de estado, cabecera, CORS, token, REST, JSON
- [control] ¿Por qué la versión web de Paideia no puede leer el RSS de YouTube y la nativa sí?
  clave: Por la política del mismo origen: el navegador no deja que el JavaScript de una página lea la respuesta de otro dominio salvo que ese servidor lo autorice con cabeceras CORS, y el RSS de youtube.com no autoriza a la página de Paideia. La app nativa no hace la petición desde la webview sino con el plugin http de Tauri, que la hace desde Rust, fuera de las reglas del navegador, y que Paideia permite hacia cualquier dirección https en su capability. Por eso el código de novedades salta los canales de YouTube cuando corre en la web.
  criterios: nombra la política del mismo origen o CORS; dice que el servidor de YouTube no envía la autorización; explica que la app nativa hace la petición desde Rust con el plugin http; menciona que el permiso está declarado en la capability

## Módulo 5 · Datos en el navegador y apps instalables
objetivo: Construir apps que funcionan sin internet.
- [web] MDN, IndexedDB, Service Worker API y manifiesto de aplicaciones web · 6 h · url:https://developer.mozilla.org/es/docs/Web/API/IndexedDB_API · idioma: español
  pregunta: ¿Por qué IndexedDB agrupa las operaciones en transacciones y qué pasa con los cambios si una transacción falla a medias?
  pregunta: ¿Cómo permite un service worker que una app abra sin internet, y por qué hay que pensar cuándo actualizar lo que guarda en caché?
  pregunta: ¿Qué datos lleva el manifiesto de una aplicación web y para qué los usa el navegador al instalarla?
- [web] MDN, Web Crypto API — SubtleCrypto, PBKDF2 y AES-GCM · 3 h · url:https://developer.mozilla.org/es/docs/Web/API/SubtleCrypto · idioma: español
  pregunta: ¿Por qué no se usa la contraseña directamente como llave de AES y para qué sirven la sal y las iteraciones de PBKDF2?
  pregunta: ¿Qué garantiza AES-GCM además de que nadie pueda leer los datos?
  pregunta: ¿Qué condición debe cumplir el vector de inicialización (iv) cada vez que se cifra con la misma llave?
- [repaso] IndexedDB, transacción, service worker, caché, PWA, cifrado simétrico, derivación de llave
- [control] Explica cómo cifra Paideia tus datos antes de subirlos a GitHub.
  clave: De tu contraseña y una sal aleatoria de 16 bytes, PBKDF2 con SHA-256 y 310 000 iteraciones deriva una llave AES-GCM de 256 bits; la llave se guarda en IndexedDB como no extraíble, así que no hay que escribir la contraseña cada vez y nadie puede leerla como texto. Antes de subir, los registros se pasan a JSON, se comprimen con gzip y se cifran con AES-GCM usando un iv aleatorio de 12 bytes nuevo en cada cifrado. A GitHub sube solo un archivo con el texto cifrado y lo necesario para descifrar (sal, iteraciones, iv), nunca la contraseña. Como GCM es cifrado autenticado, una contraseña equivocada o un archivo alterado hacen fallar el descifrado.
  criterios: nombra PBKDF2 con sal e iteraciones para derivar la llave; nombra AES-GCM y el iv aleatorio por cifrado; dice que se comprime antes de cifrar; dice que la contraseña nunca sale del dispositivo y que solo sube texto cifrado; menciona la autenticación (detecta alteraciones o contraseña errada)

## Módulo 6 · Accesibilidad y pruebas
objetivo: Que tus apps funcionen para todos y que cambiarlas no dé miedo.
- [web] MDN, Accesibilidad — HTML accesible, WAI-ARIA y buenas prácticas · 4 h · url:https://developer.mozilla.org/es/docs/Web/Accessibility · idioma: español
  pregunta: ¿Por qué MDN recomienda usar primero los elementos HTML nativos y dejar ARIA solo para lo que HTML no puede expresar?
  pregunta: ¿Cómo compruebas que una página se puede usar solo con el teclado, y qué papel tiene el indicador de foco?
  pregunta: ¿Para qué sirve el texto alternativo de una imagen y cuándo debe quedar vacío?
- [web] Node.js, documentación de node:test — el ejecutor de pruebas que usa la carpeta pruebas/ de Paideia · 2 h · url:https://nodejs.org/api/test.html · idioma: inglés
  pregunta: ¿Cómo se escribe una prueba con `test` de `node:test` y una aserción de `node:assert`, y cómo se ejecutan con `node --test`?
  pregunta: ¿Qué diferencia hay entre comparar con `assert.strictEqual` y con `assert.deepStrictEqual`?
- [ejercicio] Recorre Paideia solo con el teclado y anota tres cosas que no se pueden hacer · 1 h
- [repaso] HTML semántico, foco, contraste, etiqueta accesible, lector de pantalla, prueba unitaria, aserción
- [control] ¿Por qué un botón hecho con un div es un problema de accesibilidad?
  clave: Porque un `<div>` no trae nada de lo que un `<button>` trae de fábrica: no recibe el foco con Tab, no se activa con Enter ni con la barra espaciadora y el lector de pantalla no lo anuncia como botón. Quien usa teclado o lector de pantalla no lo encuentra o no puede activarlo. Arreglarlo exige `role="button"`, `tabindex="0"` y manejar las teclas a mano; es más simple y seguro usar `<button>`.
  criterios: menciona que no recibe foco con el teclado; menciona que no responde a Enter o espacio; menciona que el lector de pantalla no lo reconoce como botón; propone usar `<button>` o nombra lo que habría que agregar

## Módulo 7 · Proyecto
objetivo: Una app propia, de cero, sin frameworks.
- [proyecto] Una PWA pequeña e instalable con IndexedDB y modo sin internet (por ejemplo, un registro de lecturas o un contador de hábitos), publicada en GitHub Pages, con pruebas en node:test · 20 h

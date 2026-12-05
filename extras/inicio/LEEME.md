# Tarjeta de Paideia para Inicio (Inicio 0.8.0)

Dos formas de ponerla en tu repo `inicio-app`:

- **Con git:** copia `inicio-0.8.0-paideia.patch` a la carpeta de `inicio-app` y corre `git apply inicio-0.8.0-paideia.patch`.
- **A mano:** copia el contenido de `archivos/` encima de `inicio-app` (reemplaza `README.md`, `index.html`, `sw.js`,
  `js/app.js`, `js/fuentes.js`, `js/nucleo.js` y agrega `js/tarjetas/paideia.js`).

Qué cambia: Paideia entra en la lista de apps (`fuentes.js`), su tarjeta (`tarjetas/paideia.js`) muestra el siguiente
paso de cada ruta activa, el repaso de hoy y el tiempo de estudio de hoy y de la semana; el repaso sale en *Hoy* y el
buscador encuentra rutas, recursos y conceptos. Versión 0.8.0 y caché nueva del service worker.

Inicio lee Paideia como a tus otras apps: por la base local del mismo sitio (`airktcher27.github.io`), así que ve la
**versión web** de Paideia. La app nativa (Tauri) guarda en otro lado; si abres Paideia web una vez en ese navegador y la
conectas, Inicio baja y descifra lo último del repo `paideia-datos` con la clave que dejó Paideia ahí.

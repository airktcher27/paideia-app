# Programación 1 · Fundamentos de computación
área: Programación
serie: Programación
parte: 1
nivel: inicial
objetivo: Entender cómo piensa una computadora y programar con soltura: C y Python a la manera de CS50, la terminal de Linux y Git.
fuente: Paideia · armada por Claude (dic 2026)
revisada: 2026-12

Primera de cuatro partes de ingeniería de software, pensadas para que entiendas y mejores tus propias apps. El análisis de datos y la estadística están en la serie de CBS.

## Módulo 1 · CS50: pensar como programador
objetivo: Pasar de Scratch a C entendiendo memoria y algoritmos básicos.
- [curso] CS50x — semanas 0 a 2 (Scratch, C, arreglos) con sus problemas · 15 h · url:https://cs50.harvard.edu/x/ · idioma: inglés
  pregunta: ¿Qué hace el compilador con tu programa en C y por qué hay que volver a compilar después de cada cambio?
  pregunta: ¿Cómo se guarda una cadena de texto en la memoria en C y para qué sirve el carácter nulo `\0` al final?
  pregunta: ¿Por qué en C cada variable tiene un tipo con un tamaño fijo y qué puede pasar cuando un entero se desborda?
- [curso] CS50x — semanas 3 a 5 (algoritmos, memoria, estructuras de datos) · 18 h · url:https://cs50.harvard.edu/x/ · idioma: inglés
  pregunta: ¿Por qué el ordenamiento por mezcla tarda del orden de n log n pasos y el de burbuja del orden de n²?
  pregunta: ¿Qué es un puntero y qué diferencia hay entre la memoria que se pide con `malloc` y la de las variables locales?
  pregunta: ¿Qué gana y qué pierde una lista enlazada frente a un arreglo, y cómo combina una tabla hash lo mejor de ambos?
- [repaso] variable, tipo, función, arreglo, puntero, memoria dinámica, búsqueda binaria, ordenamiento por mezcla, lista enlazada, tabla hash
- [control] ¿Por qué la búsqueda binaria necesita un arreglo ordenado y cuántos pasos tarda en el peor caso?
  clave: Porque en cada paso compara con el elemento del medio y descarta la mitad donde el valor no puede estar; eso solo es válido si el orden garantiza que todo lo de un lado es menor y todo lo del otro es mayor. En un arreglo desordenado la mitad descartada podría contener el valor. Como cada paso parte el rango a la mitad, el peor caso son unas log₂ n comparaciones (exactamente ⌊log₂ n⌋ + 1): para un millón de elementos, unas 20, frente al millón de la búsqueda lineal.
  criterios: explica que se descarta la mitad del rango en cada comparación; dice por qué eso exige orden; da el peor caso como logaritmo en base 2 de n u O(log n); compara con la búsqueda lineal o da un ejemplo numérico
- [caso] La búsqueda binaria que nunca termina (caso simulado) — escribe por qué se cuelga, con qué datos pasa y cómo lo corriges · 30 min
  viñeta: Andrea escribe en C una búsqueda binaria sobre un arreglo ordenado de años de publicación: `int lo = 0, hi = n - 1; while (lo < hi) { int mid = (lo + hi) / 2; if (a[mid] < x) lo = mid; else hi = mid; }` y al final revisa si `a[lo] == x`. Con algunos valores funciona (por ejemplo, si busca el primer año del arreglo), pero con otros, como el último, el programa se queda pegado sin imprimir nada.
  clave: Es un bucle infinito: cuando el rango queda de dos elementos (hi = lo + 1), la división entera da mid = lo, y si `a[mid] < x` la asignación `lo = mid` deja lo igual, así que el rango nunca se achica. Como `a[mid] < x` ya prueba que mid no es la respuesta, la corrección es `lo = mid + 1`; con `hi = mid` en la otra rama el bucle termina con lo == hi y la comprobación final funciona. La regla general: cada vuelta debe achicar estrictamente el rango. Como detalle extra, `mid = lo + (hi - lo) / 2` evita el desbordamiento de `lo + hi` con arreglos enormes.
  criterios: identifica el bucle infinito y el caso de dos elementos; explica por qué la división entera hace mid = lo; propone `lo = mid + 1` y justifica por qué no pierde la respuesta; enuncia que cada vuelta debe achicar el rango; menciona cómo probarlo (casos al borde: primer elemento, último, ausente)

## Módulo 2 · Python
objetivo: Escribir programas pequeños en Python sin copiar y pegar.
- [curso] CS50's Introduction to Programming with Python — solo los problemas de las clases 0 a 9; mira la clase únicamente cuando un problema te trabe, porque ya sabes Python · 12 h · url:https://cs50.harvard.edu/python/ · idioma: inglés
  pregunta: ¿Cómo manejas en Python una entrada inválida del usuario con `try` y `except` sin que el programa se caiga?
  pregunta: ¿Qué casos conviene cubrir al escribir pruebas con pytest para una función, además del caso normal?
  pregunta: ¿Qué es una expresión regular y cuándo es mejor que comparar cadenas a mano?
- [curso] CS50P — clases 8 (programación orientada a objetos) y 9 (extras) completas, que es lo menos visto en Python de análisis de datos · 3 h · url:https://cs50.harvard.edu/python/ · idioma: inglés
  pregunta: ¿Qué diferencia hay entre una clase y un objeto, y para qué sirve el método `__init__`?
  pregunta: ¿Para qué sirve una propiedad (`@property`) y cómo ayuda a validar los datos de un objeto?
  pregunta: ¿Qué es un generador con `yield` y por qué gasta menos memoria que construir una lista completa?
- [notebook] 10 000 lanzamientos sin bucles: primer contacto con NumPy · 1 h · cuaderno: dados
  pregunta: ¿Por qué una operación de NumPy sobre un arreglo completo es mucho más rápida que un `for` de Python sobre los mismos 10 000 valores?
  pregunta: ¿Cómo se cuentan con NumPy las veces que salió cada cara sin escribir un bucle, y por qué la suma de dos dados sale 7 más que cualquier otro valor?
- [repaso] diccionario, excepción, prueba unitaria, biblioteca, expresión regular, clase, objeto
- [control] ¿Cuándo conviene una lista y cuándo un diccionario?
  clave: Una lista es una secuencia ordenada a la que se accede por posición: conviene cuando importa el orden, se recorre todo o puede haber repetidos. Un diccionario asocia claves únicas con valores y busca por clave en tiempo constante en promedio: conviene cuando quieres encontrar algo por un nombre o un id. Buscar con `x in lista` recorre la lista entera (O(n)), mientras que `x in dic` es O(1) en promedio; desde Python 3.7 el diccionario también conserva el orden de inserción.
  criterios: dice que la lista se indexa por posición y el diccionario por clave; menciona el costo de buscar en cada una; da un ejemplo adecuado para cada estructura; menciona que las claves del diccionario son únicas

## Módulo 3 · La terminal y las herramientas
objetivo: Moverte en Linux (tu CachyOS) sin miedo.
- [curso] The Missing Semester of Your CS Education, edición 2026 — clases de shell, entorno de línea de comandos, herramientas de desarrollo y depuración · 6 h · url:https://missing.csail.mit.edu/2026/ · idioma: inglés
  pregunta: ¿Qué diferencia hay entre redirigir la salida con `>` y encadenar programas con `|`?
  pregunta: ¿Qué es la variable de entorno PATH y qué hace la shell para encontrar el programa cuando escribes un comando?
  pregunta: ¿Qué ventajas tiene un depurador frente a llenar el código de `print` para encontrar un error?
- [ejercicio] Escribe un script de bash que haga copia de seguridad de una carpeta con fecha en el nombre · 1 h
- [repaso] shell, tubería (pipe), redirección, variable de entorno, permisos, proceso, SSH
- [control] ¿Qué hace `cat archivo | grep error | wc -l`?
  clave: Cuenta cuántas líneas del archivo contienen el texto «error». `cat` envía el contenido a su salida estándar, la tubería se la pasa a `grep`, que deja pasar solo las líneas que contienen esa cadena (distinguiendo mayúsculas), y `wc -l` cuenta las líneas que le llegan. El mismo resultado se obtiene con `grep -c error archivo`, sin el `cat`.
  criterios: dice que el resultado es un número de líneas; explica qué hace cada uno de los tres programas; explica que la tubería conecta la salida de uno con la entrada del siguiente; nota que cuenta líneas y no apariciones, o que distingue mayúsculas

## Módulo 4 · Programar con IA sin dejar de entender
objetivo: Usar asistentes de IA como lo hace un buen programador: revisando todo lo que proponen.
- [curso] Missing Semester 2026 — clases «Agentic Coding» y «Code Quality» · 2 h · url:https://missing.csail.mit.edu/2026/ · idioma: inglés
  pregunta: ¿Qué tareas de programación conviene delegar a un agente de IA y en cuáles hay que revisar con más cuidado lo que propone?
  pregunta: ¿Qué herramientas de calidad de código (formateador, linter, pruebas automáticas) ayudan a detectar errores en cambios que no escribiste tú?
- [actividad] Hábito: antes de aceptar un cambio que te proponga una IA en tus apps, explícalo en voz alta línea por línea; si no puedes, pregunta o no lo aceptes · 1 h
- [control] ¿Qué riesgos tiene aceptar código que funciona pero que no entiendes?
  clave: Que funcione en los casos que probaste no significa que sea correcto: puede fallar en casos al borde, tener huecos de seguridad (inyección, secretos en el código, permisos de más) o usar funciones o paquetes que no existen o no son los que crees. Si no lo entiendes, no puedes depurarlo ni cambiarlo cuando falle, y la deuda se acumula con cada cambio. Además dejas de aprender, que es justo lo que te permitiría revisar el siguiente cambio.
  criterios: distingue funcionar en un caso de ser correcto; nombra al menos un riesgo de seguridad; menciona la dificultad para mantener o depurar; menciona dependencias o APIs inventadas o no revisadas; dice algo sobre el aprendizaje propio

## Módulo 5 · Git y GitHub
objetivo: Versionar tu trabajo como lo hacen tus apps.
- [libro] Pro Git — capítulos 1 a 3 · 4 h · autor: Scott Chacon y Ben Straub · url:https://git-scm.com/book/es/v2 · idioma: español
  pregunta: ¿Cuáles son los tres estados de un archivo en Git (modificado, preparado y confirmado) y qué comandos lo mueven de uno a otro?
  pregunta: ¿Por qué crear una rama en Git es tan barato y qué es exactamente una rama?
  pregunta: ¿Qué es HEAD y qué pasa con él cuando cambias de rama?
- [libro] Pro Git — capítulos 5 y 6 (flujos de trabajo y GitHub) · 2 h · autor: Scott Chacon y Ben Straub · url:https://git-scm.com/book/es/v2 · idioma: español
  pregunta: ¿Qué diferencia hay entre el flujo de trabajo centralizado y el de un gestor de integración?
  pregunta: ¿Qué es un fork en GitHub y cómo sirve para proponer cambios a un proyecto en el que no tienes permiso de escritura?
- [ejercicio] En Paideia: crea una rama, cambia algo pequeño, haz un pull request a ti mismo y fusiónalo · 1 h
- [curso] Missing Semester 2026 — clase «Version Control and Git» · 1 h · url:https://missing.csail.mit.edu/2026/ · idioma: inglés
  pregunta: ¿Cómo guarda Git la historia con blobs, árboles y commits, y por qué se dice que la historia es un grafo?
  pregunta: ¿Qué diferencia hay entre el área de preparación y el directorio de trabajo, y para qué sirve tener las dos?
- [repaso] commit, rama, fusión (merge), rebase, remoto, pull request, conflicto
- [control] ¿Qué diferencia hay entre `git merge` y `git rebase`?
  clave: Los dos integran los cambios de una rama en otra. `git merge` une las dos historias tal como pasaron y, si no es un avance rápido, crea un commit de fusión con dos padres. `git rebase` toma los commits de tu rama y los vuelve a aplicar uno por uno encima de la otra base: crea commits nuevos (con otros hashes) y deja una historia lineal. Por eso la regla de Pro Git es no hacer rebase de commits que ya publicaste y otros pueden haber usado.
  criterios: dice que ambos integran cambios; explica el commit de fusión del merge; explica que rebase reescribe los commits con hashes nuevos; menciona la historia lineal frente a la ramificada; menciona el riesgo de hacer rebase de commits compartidos

## Módulo 6 · Proyecto final de CS50P
objetivo: Terminar un programa completo propio.
- [proyecto] Proyecto final de CS50P: una herramienta de línea de comandos en Python que uses de verdad (por ejemplo, exportar tus notas de Paideia a Markdown) · 15 h

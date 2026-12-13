# Programación 3 · Algoritmos, diseño de software y bases de datos
área: Programación
serie: Programación
parte: 3
nivel: avanzado
objetivo: Dominar algoritmos y estructuras de datos, programar de forma composicional, diseñar software mantenible con pruebas y trabajar con bases de datos SQL.
requiere: Programación 2 · La web: HTML, CSS y JavaScript
fuente: Paideia · armada por Claude (dic 2026)
revisada: 2026-12

## Módulo 1 · Programar con abstracciones
objetivo: Pensar en funciones, recursión y abstracción como en Berkeley.
- [libro] Composing Programs — capítulos 1 y 2 · 20 h · autor: John DeNero · url:https://www.composingprograms.com/ · idioma: inglés
  pregunta: ¿Qué es una función de orden superior y por qué permite expresar un método general de cálculo una sola vez?
  pregunta: ¿Qué es una barrera de abstracción en la abstracción de datos y qué gana el programa al respetarla?
  pregunta: ¿Qué cambia en el razonamiento sobre un programa cuando aparecen los datos mutables y la asignación con `nonlocal`?
- [repaso] función de orden superior, recursión, abstracción de datos, mutabilidad, iterador, generador
- [control] Escribe una función recursiva que sume los dígitos de un número y explica su caso base.
  clave: En Python: `def suma_digitos(n): return n if n < 10 else n % 10 + suma_digitos(n // 10)` (para un entero no negativo). El caso base es un número de un solo dígito, cuya suma de dígitos es él mismo; ahí la recursión se detiene. En el caso recursivo, `n % 10` separa el último dígito y `n // 10` deja el resto del número, que es un problema más pequeño del mismo tipo; como cada llamada quita un dígito, siempre se llega al caso base.
  criterios: el código es correcto y termina; identifica el caso base y por qué devuelve n; explica cómo `% 10` y `// 10` parten el número; explica por qué cada llamada se acerca al caso base; menciona qué pasa con números negativos o cómo tratarlos

## Módulo 2 · Algoritmos y estructuras de datos
objetivo: Saber elegir la estructura correcta y estimar el costo.
- [libro] Grokking Algorithms — como puerta, si 6.006 se te hace empinado · 6 h · autor: Aditya Bhargava · ed: Manning · idioma: inglés · opcional
  pregunta: ¿Por qué la búsqueda en anchura encuentra el camino con menos aristas y por qué el algoritmo de Dijkstra no sirve con pesos negativos?
  alternativa: Open Data Structures (Pat Morin), libro libre y gratuito sobre estructuras de datos, en ediciones con pseudocódigo, Java y C++ https://opendatastructures.org/
- [curso] MIT 6.006 Introduction to Algorithms (primavera 2020, OCW) — clases 1 a 14 (hasta caminos más cortos) con sus problemas, en Python; programación dinámica si te queda energía · 24 h · autor: Erik Demaine, Jason Ku y Justin Solomon · url:https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/ · idioma: inglés
  pregunta: ¿Qué diferencia hace el curso entre una interfaz (qué operaciones se ofrecen) y una estructura de datos (cómo se implementan)?
  pregunta: ¿Por qué agregar al final de un arreglo dinámico cuesta O(1) amortizado aunque a veces haya que copiarlo todo?
  pregunta: ¿Cuándo basta BFS para caminos más cortos y cuándo hacen falta Dijkstra o Bellman-Ford?
- [curso] Algorithms, Part I — Princeton en Coursera; ojo: es en Java · 30 h · autor: Robert Sedgewick y Kevin Wayne · url:https://www.coursera.org/learn/algorithms-part1 · idioma: inglés · opcional
  pregunta: ¿Qué problema resuelve la estructura union-find y por qué la unión por tamaño y la compresión de caminos la hacen tan rápida?
  pregunta: ¿Por qué Sedgewick baraja el arreglo antes de aplicar quicksort?
  alternativa: sitio libre del libro Algorithms (Sedgewick y Wayne), con resúmenes y código de cada capítulo https://algs4.cs.princeton.edu/
- [ejercicio] 20 problemas de dificultad fácil y media en LeetCode o Codewars, en Python · 10 h
- [repaso] notación O grande, pila, cola, montículo, árbol binario de búsqueda, grafo, BFS, DFS, programación dinámica
- [control] ¿Por qué buscar en una tabla hash es O(1) en promedio y no siempre?
  clave: Porque la función hash convierte la clave en una posición del arreglo, y calcularla y saltar a esa posición cuesta lo mismo sin importar cuántos datos haya. Es O(1) en promedio porque supone que el hash reparte bien las claves y que la tabla crece cuando se llena (factor de carga acotado), así que cada casilla tiene pocas claves. En el peor caso muchas claves chocan en la misma casilla (un hash malo o datos hechos a propósito) y buscar cuesta O(n); además, el redimensionamiento ocasional cuesta O(n), aunque repartido entre muchas inserciones sigue siendo O(1) amortizado.
  criterios: explica que el hash da la posición directamente; nombra las colisiones; dice que el promedio depende de un buen hash y del factor de carga; da el peor caso O(n); menciona el redimensionamiento o el costo amortizado

## Módulo 3 · Diseño de software
objetivo: Escribir código que se pueda cambiar sin miedo.
- [libro] A Philosophy of Software Design — 2.ª ed. · 6 h · autor: John Ousterhout · ed: Yaknyam Press · idioma: inglés
  pregunta: ¿Qué entiende Ousterhout por complejidad y cuáles son sus síntomas (amplificación de cambios, carga cognitiva, incógnitas desconocidas)?
  pregunta: ¿Qué diferencia hay entre programación táctica y estratégica, y por qué la primera sale cara con el tiempo?
  pregunta: ¿Qué propone Ousterhout con «definir los errores para que no existan» y qué ejemplo te parece más claro?
  alternativa: charla de John Ousterhout en Talks at Google sobre el libro (YouTube, en inglés), que resume sus ideas centrales
- [ejercicio] Agrega cinco pruebas nuevas con node:test a las de Paideia (carpeta pruebas/) para una función que te parezca frágil · 3 h
- [repaso] complejidad, módulo profundo, acoplamiento, cohesión, prueba unitaria, prueba de integración, refactorización
- [control] ¿Qué entiende Ousterhout por un módulo «profundo»?
  clave: Un módulo cuya interfaz es pequeña y simple comparada con toda la funcionalidad que esconde: quien lo usa paga poco (lo que tiene que saber) y recibe mucho. Su ejemplo clásico es la entrada y salida de archivos de Unix, con unas pocas llamadas que ocultan discos, caché y permisos. Lo contrario es un módulo superficial, cuya interfaz es casi tan complicada como lo que hace; por eso critica partir el código en muchas clases pequeñas que no ocultan nada.
  criterios: compara el tamaño de la interfaz con la funcionalidad oculta; da un ejemplo (el de Unix u otro propio); define el módulo superficial por contraste; relaciona la profundidad con ocultar información o con reducir la complejidad

## Módulo 4 · Bases de datos
objetivo: Modelar datos y consultar con SQL.
- [curso] CS50's Introduction to Databases with SQL — de SQLite a PostgreSQL, con sus problemas · 15 h · url:https://cs50.harvard.edu/sql · idioma: inglés
  pregunta: ¿Qué diferencia hay entre una clave primaria y una clave foránea, y cómo se usan en un JOIN?
  pregunta: ¿Qué es la normalización y qué problemas evita al modelar una base de datos?
  pregunta: ¿Qué hace una transacción y qué significa cada letra de ACID?
- [web] SQLBolt — lecciones interactivas de SQL, para practicar rápido · 4 h · url:https://sqlbolt.com/ · idioma: inglés · opcional
  pregunta: ¿Qué diferencia hay entre INNER JOIN y LEFT JOIN, y en qué se distingue filtrar con WHERE de filtrar con HAVING?
- [ejercicio] Modela en SQLite los datos de tu Biblioteca (obras, ediciones, lecturas) y escribe 10 consultas útiles · 4 h
- [repaso] modelo relacional, clave primaria, clave foránea, normalización, JOIN, índice, transacción, ACID
- [control] ¿Qué problema resuelve un índice y qué costo tiene?
  clave: Sin índice, para encontrar las filas que cumplen una condición la base de datos recorre toda la tabla (O(n)). Un índice es una estructura aparte, casi siempre un árbol B, ordenada por una o más columnas, que permite encontrar esas filas en tiempo logarítmico y también ayuda a ordenar y a hacer JOIN. El costo es espacio extra y escrituras más lentas, porque cada INSERT, UPDATE o DELETE tiene que actualizar también cada índice; por eso se indexan las columnas que de verdad se consultan, no todas.
  criterios: dice que evita recorrer toda la tabla; nombra la estructura ordenada o el árbol B y el costo logarítmico; nombra el espacio extra; nombra el costo en escrituras; dice que hay que elegir qué indexar
- [caso] Una consulta que tarda 40 segundos (caso simulado) — escribe el diagnóstico a partir del plan de consulta y dos correcciones · 45 min
  viñeta: En la Biblioteca de Mariana la tabla `lecturas` tiene 300 000 filas. Para mostrar la última lectura de cada una de sus 2 000 obras, un script de Python recorre las obras y para cada una ejecuta `SELECT fecha FROM lecturas WHERE obra_id = ? ORDER BY fecha DESC LIMIT 1`; la pantalla tarda unos 40 segundos. `EXPLAIN QUERY PLAN` de esa consulta muestra `SCAN lecturas` y `USE TEMP B-TREE FOR ORDER BY`.
  clave: `SCAN lecturas` indica que cada consulta recorre la tabla completa porque no hay índice sobre `obra_id`, y `USE TEMP B-TREE FOR ORDER BY`, que además ordena aparte las filas encontradas en cada consulta; repetido 2 000 veces, son cientos de millones de filas leídas. Primera corrección: `CREATE INDEX idx_lecturas_obra_fecha ON lecturas(obra_id, fecha);`, con el que el plan pasa a `SEARCH` sobre el índice y ya no necesita ordenar, porque dentro de cada obra las fechas quedan en orden. Segunda: dejar el bucle de Python y pedirlo todo en una sola consulta, `SELECT obra_id, MAX(fecha) FROM lecturas GROUP BY obra_id`, que también aprovecha el índice. Hay que volver a medir y revisar el plan después de cada cambio.
  criterios: interpreta SCAN como recorrido completo por falta de índice; explica el ordenamiento temporal; propone un índice compuesto con la columna del filtro primero; identifica el problema de hacer una consulta por obra y propone una sola consulta agregada; propone medir de nuevo o revisar el plan

## Módulo 5 · Proyecto
objetivo: Una pieza de software bien diseñada y probada.
- [web] Documentación de pytest — cómo escribir y organizar pruebas en Python · 2 h · url:https://docs.pytest.org/ · idioma: inglés
  pregunta: ¿Cómo encuentra pytest los archivos y funciones de prueba sin que tengas que registrarlas?
  pregunta: ¿Qué es un fixture y para qué sirve, por ejemplo, para crear una base de datos de prueba?
  pregunta: ¿Cómo se usa `@pytest.mark.parametrize` para probar la misma función con muchos datos?
- [proyecto] Una API en Python (FastAPI) sobre SQLite para tus lecturas, con pruebas en pytest y documentación, publicada en GitHub · 15 h

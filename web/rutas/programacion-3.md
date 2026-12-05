# Programación 3 · Algoritmos, diseño de software y bases de datos
área: Programación
serie: Programación
parte: 3
nivel: avanzado
objetivo: Dominar algoritmos y estructuras de datos, programar de forma composicional, diseñar software mantenible con pruebas y trabajar con bases de datos SQL.
requiere: Programación 2 · La web: HTML, CSS y JavaScript
fuente: Paideia · armada por Claude (dic 2026)

## Módulo 1 · Programar con abstracciones
objetivo: Pensar en funciones, recursión y abstracción como en Berkeley.
- [libro] Composing Programs — capítulos 1 y 2 · 20 h · autor: John DeNero · url:https://www.composingprograms.com/ · idioma: inglés
- [repaso] función de orden superior, recursión, abstracción de datos, mutabilidad, iterador, generador
- [control] Escribe una función recursiva que sume los dígitos de un número y explica su caso base.

## Módulo 2 · Algoritmos y estructuras de datos
objetivo: Saber elegir la estructura correcta y estimar el costo.
- [libro] Grokking Algorithms — como puerta, si 6.006 se te hace empinado · 6 h · autor: Aditya Bhargava · ed: Manning · idioma: inglés · opcional
- [curso] MIT 6.006 Introduction to Algorithms (primavera 2020, OCW) — clases 1 a 14 (hasta caminos más cortos) con sus problemas, en Python; programación dinámica si te queda energía · 24 h · autor: Erik Demaine, Jason Ku y Justin Solomon · url:https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/ · idioma: inglés
- [curso] Algorithms, Part I — Princeton en Coursera; ojo: es en Java · 30 h · autor: Robert Sedgewick y Kevin Wayne · url:https://www.coursera.org/learn/algorithms-part1 · idioma: inglés · opcional
- [ejercicio] 20 problemas de dificultad fácil y media en LeetCode o Codewars, en Python · 10 h
- [repaso] notación O grande, pila, cola, montículo, árbol binario de búsqueda, grafo, BFS, DFS, programación dinámica
- [control] ¿Por qué buscar en una tabla hash es O(1) en promedio y no siempre?

## Módulo 3 · Diseño de software
objetivo: Escribir código que se pueda cambiar sin miedo.
- [libro] A Philosophy of Software Design — 2.ª ed. · 6 h · autor: John Ousterhout · ed: Yaknyam Press · idioma: inglés
- [ejercicio] Agrega cinco pruebas nuevas con node:test a las de Paideia (carpeta pruebas/) para una función que te parezca frágil · 3 h
- [repaso] complejidad, módulo profundo, acoplamiento, cohesión, prueba unitaria, prueba de integración, refactorización
- [control] ¿Qué entiende Ousterhout por un módulo «profundo»?

## Módulo 4 · Bases de datos
objetivo: Modelar datos y consultar con SQL.
- [curso] CS50's Introduction to Databases with SQL — de SQLite a PostgreSQL, con sus problemas · 15 h · url:https://cs50.harvard.edu/sql · idioma: inglés
- [web] SQLBolt — lecciones interactivas de SQL, para practicar rápido · 4 h · url:https://sqlbolt.com/ · idioma: inglés · opcional
- [ejercicio] Modela en SQLite los datos de tu Biblioteca (obras, ediciones, lecturas) y escribe 10 consultas útiles · 4 h
- [repaso] modelo relacional, clave primaria, clave foránea, normalización, JOIN, índice, transacción, ACID
- [control] ¿Qué problema resuelve un índice y qué costo tiene?

## Módulo 5 · Proyecto
objetivo: Una pieza de software bien diseñada y probada.
- [web] Documentación de pytest — cómo escribir y organizar pruebas en Python · 2 h · url:https://docs.pytest.org/ · idioma: inglés
- [proyecto] Una API en Python (FastAPI) sobre SQLite para tus lecturas, con pruebas en pytest y documentación, publicada en GitHub · 15 h

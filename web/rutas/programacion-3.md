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
- [libro] Grokking Algorithms — como puerta · 6 h · autor: Aditya Bhargava · ed: Manning · idioma: inglés
- [curso] Algorithms, Part I — Princeton en Coursera (gratis como oyente) · 30 h · autor: Robert Sedgewick y Kevin Wayne · url:https://www.coursera.org/learn/algorithms-part1 · idioma: inglés
- [ejercicio] 30 problemas de dificultad fácil y media en LeetCode o Codewars, en Python · 15 h
- [repaso] notación O grande, pila, cola, montículo, árbol binario de búsqueda, grafo, BFS, DFS, programación dinámica
- [control] ¿Por qué buscar en una tabla hash es O(1) en promedio y no siempre?

## Módulo 3 · Diseño de software
objetivo: Escribir código que se pueda cambiar sin miedo.
- [libro] A Philosophy of Software Design — 2.ª ed. · 6 h · autor: John Ousterhout · ed: Yaknyam Press · idioma: inglés
- [web] Documentación de pytest — cómo escribir y organizar pruebas · 3 h · url:https://docs.pytest.org/ · idioma: inglés
- [ejercicio] Agrega cinco pruebas nuevas a las de Paideia (carpeta pruebas/) para una función que te parezca frágil · 3 h
- [repaso] complejidad, módulo profundo, acoplamiento, cohesión, prueba unitaria, prueba de integración, refactorización
- [control] ¿Qué entiende Ousterhout por un módulo «profundo»?

## Módulo 4 · Bases de datos
objetivo: Modelar datos y consultar con SQL.
- [web] SQLBolt — lecciones interactivas de SQL · 4 h · url:https://sqlbolt.com/ · idioma: inglés
- [curso] CMU 15-445/645, Intro to Database Systems — primeras 8 clases en video · 12 h · url:https://15445.courses.cs.cmu.edu/ · idioma: inglés
- [ejercicio] Modela en SQLite los datos de tu Biblioteca (obras, ediciones, lecturas) y escribe 10 consultas útiles · 4 h
- [repaso] modelo relacional, clave primaria, clave foránea, normalización, JOIN, índice, transacción, ACID
- [control] ¿Qué problema resuelve un índice y qué costo tiene?

## Módulo 5 · Proyecto
objetivo: Una pieza de software bien diseñada y probada.
- [proyecto] Una API en Python (FastAPI) sobre SQLite para tus lecturas, con pruebas y documentación, publicada en GitHub · 20 h

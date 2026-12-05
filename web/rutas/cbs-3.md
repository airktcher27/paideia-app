# CBS 3 · Bayes, modelos jerárquicos y experimentos propios
área: CBS, Psicología
serie: CBS
parte: 3
nivel: avanzado
objetivo: Ajustar modelos cognitivos con inferencia bayesiana y jerárquica, programar experimentos con jsPsych y cerrar el ciclo con tus propios datos y un preregistro.
requiere: CBS 2 · Modelos de aprendizaje y decisión
fuente: Paideia · armada por Claude (dic 2026)

## Módulo 1 · Bayes con PyMC
objetivo: Ajustar el mismo modelo con inferencia bayesiana y modelos jerárquicos.
- [video] Statistical Rethinking 2025 — las clases de Markov Chain Monte Carlo y de modelos multinivel · 5 h · autor: Richard McElreath · url:https://github.com/rmcelreath/stat_rethinking_2025 · idioma: inglés
- [libro] Computational Modeling of Cognition and Behavior — capítulos de estimación bayesiana y modelos jerárquicos · 6 h · autor: Simon Farrell y Stephan Lewandowsky · ed: Cambridge University Press · idioma: inglés
- [web] Documentación de PyMC — guía de introducción · 2 h · url:https://www.pymc.io/ · idioma: inglés
- [notebook] Ajusta un Rescorla-Wagner jerárquico (una alfa por participante y una distribución grupal) · 4 h
- [web] hBayesDM — modelos jerárquicos bayesianos listos para tareas de decisión (bandidos, Rescorla-Wagner, difusión, teoría prospectiva), en Python y R · 3 h · autor: Woo-Young Ahn, Nathaniel Haines y Lei Zhang · url:https://github.com/CCS-Lab/hBayesDM · idioma: inglés
- [ejercicio] Ajusta con hBayesDM un modelo de bandido a datos de ejemplo y compara sus parámetros con los de tu modelo de PyMC · 3 h
- [repaso] MCMC, R-hat, agrupamiento parcial, prior, diagnóstico de cadenas
- [control] ¿Qué gana un modelo jerárquico frente a ajustar a cada participante por separado?

## Módulo 2 · Modelado cognitivo bayesiano
objetivo: Aplicar Bayes a modelos de la cognición, no solo a regresiones.
- [libro] Bayesian Cognitive Modeling: A Practical Course — partes I y II · 15 h · autor: Michael D. Lee y Eric-Jan Wagenmakers · ed: Cambridge University Press · idioma: inglés
- [repaso] modelo gráfico, variable latente, factor de Bayes, comparación de modelos, validación cruzada, LOO
- [control] ¿Qué diferencia hay entre comparar modelos con factor de Bayes y con validación cruzada?

## Módulo 3 · Experimentos con jsPsych
objetivo: Diseñar y publicar un experimento propio que genere datos para tus modelos.
- [actividad] Haz la tarea de Stroop de la lección de jsPsych y mira los datos que produce · 15 min · lección: jspsych
- [web] jsPsych — tutorial de la tarea de tiempo de reacción simple · 2 h · url:https://www.jspsych.org/ · idioma: inglés
- [proyecto] Programa una tarea de condicionamiento o de Stroop, publícala en GitHub Pages y guarda los datos en CSV · 6 h
- [ejercicio] Pilotea la tarea contigo mismo y ajusta tu modelo del módulo 3 a tus propios datos · 2 h
- [control] ¿Qué decisiones de diseño de la tarea afectan qué tan bien se puede recuperar alfa?

## Módulo 4 · Proyecto: tu primer estudio completo
objetivo: Cerrar el ciclo pregunta, preregistro, datos, modelo y reporte, en etapas.
- [proyecto] Etapa 1 · Pregunta y preregistro en OSF: hipótesis, tarea, modelo, análisis y criterio de exclusión · 4 h
- [control] ¿Tu preregistro dice qué resultado contradiría tu hipótesis?
- [proyecto] Etapa 2 · Piloto con 3 personas y recuperación de parámetros con datos simulados del mismo tamaño · 4 h
- [proyecto] Etapa 3 · Recolección: 10 a 20 personas voluntarias con consentimiento informado y datos anonimizados · 8 h
- [proyecto] Etapa 4 · Ajuste del modelo jerárquico, diagnóstico de cadenas y comparación con un modelo alternativo · 8 h
- [proyecto] Etapa 5 · Reporte de 3000 palabras con lo preregistrado separado de lo exploratorio · 6 h

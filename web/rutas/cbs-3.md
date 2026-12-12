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
  clave: Comparte información entre participantes: cada estimación individual se encoge hacia la media del grupo según lo poco o mucho que digan sus datos (agrupamiento parcial). Así las estimaciones son más estables y menos extremas con pocos ensayos, y además estima la variación entre personas, a medio camino entre ajustar todo junto y ajustar a cada uno solo.
  criterios: nombra el agrupamiento parcial o el encogimiento; dice que mejora estimaciones con pocos datos; menciona que estima la variación entre personas; lo contrasta con los dos extremos

## Módulo 2 · Modelado cognitivo bayesiano
objetivo: Aplicar Bayes a modelos de la cognición, no solo a regresiones.
- [libro] Bayesian Cognitive Modeling: A Practical Course — partes I y II · 15 h · autor: Michael D. Lee y Eric-Jan Wagenmakers · ed: Cambridge University Press · idioma: inglés
- [repaso] modelo gráfico, variable latente, factor de Bayes, comparación de modelos, validación cruzada, LOO
- [control] ¿Qué diferencia hay entre comparar modelos con factor de Bayes y con validación cruzada?
  clave: El factor de Bayes compara la evidencia marginal de cada modelo (qué tan bien predicen los datos promediando sobre sus priors) y depende mucho de esos priors. La validación cruzada (o LOO, WAIC) mide qué tan bien predice el modelo datos nuevos con sus parámetros ajustados, y es menos sensible a los priors. Responden a preguntas distintas.
  criterios: describe el factor de Bayes con la evidencia marginal; menciona su sensibilidad a los priors; describe la validación cruzada como predicción de datos nuevos; nombra LOO o WAIC

## Módulo 3 · Experimentos con jsPsych
objetivo: Diseñar y publicar un experimento propio que genere datos para tus modelos.
- [actividad] Haz la tarea de Stroop de la lección de jsPsych y mira los datos que produce · 15 min · lección: jspsych
- [web] jsPsych — tutorial de la tarea de tiempo de reacción simple · 2 h · url:https://www.jspsych.org/ · idioma: inglés
- [proyecto] Programa una tarea de condicionamiento o de Stroop, publícala en GitHub Pages y guarda los datos en CSV · 6 h
- [ejercicio] Pilotea la tarea contigo mismo y ajusta tu modelo del módulo 3 a tus propios datos · 2 h
- [control] ¿Qué decisiones de diseño de la tarea afectan qué tan bien se puede recuperar alfa?
  clave: El número de ensayos, la probabilidad de recompensa (contingencias muy deterministas o muy al azar dan poca información), los cambios de contingencia (reversiones) que obligan a aprender de nuevo, el número de opciones y que la elección dependa de lo aprendido. Hay que simular y recuperar parámetros antes de recolectar datos.
  criterios: nombra el número de ensayos; nombra las probabilidades o las reversiones; dice que alfa y beta pueden confundirse; propone simular y recuperar antes

## Módulo 4 · Proyecto: tu primer estudio completo
objetivo: Cerrar el ciclo pregunta, preregistro, datos, modelo y reporte, en etapas.
- [proyecto] Etapa 1 · Pregunta y preregistro en OSF: hipótesis, tarea, modelo, análisis y criterio de exclusión · 4 h
- [control] ¿Tu preregistro dice qué resultado contradiría tu hipótesis?
  clave: Pregunta sobre tu propio proyecto. Un buen preregistro dice de antemano qué resultado (dirección, tamaño mínimo de interés, prueba y umbral) contaría en contra de la hipótesis, y qué harás si los datos no son concluyentes.
  criterios: escribe una predicción falsable concreta; da la prueba y el umbral; da un tamaño mínimo de interés; dice qué pasa si el resultado es nulo
- [proyecto] Etapa 2 · Piloto con 3 personas y recuperación de parámetros con datos simulados del mismo tamaño · 4 h
- [proyecto] Etapa 3 · Recolección: 10 a 20 personas voluntarias con consentimiento informado y datos anonimizados · 8 h
- [proyecto] Etapa 4 · Ajuste del modelo jerárquico, diagnóstico de cadenas y comparación con un modelo alternativo · 8 h
- [proyecto] Etapa 5 · Reporte de 3000 palabras con lo preregistrado separado de lo exploratorio · 6 h

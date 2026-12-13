# CBS 3 · Bayes, modelos jerárquicos y experimentos propios
área: CBS, Psicología
serie: CBS
parte: 3
nivel: avanzado
objetivo: Ajustar modelos cognitivos con inferencia bayesiana y jerárquica, programar experimentos con jsPsych y cerrar el ciclo con tus propios datos y un preregistro.
requiere: CBS 2 · Modelos de aprendizaje y decisión
fuente: Paideia · armada por Claude (dic 2026)
revisada: 2026-12

## Módulo 1 · Bayes con PyMC
objetivo: Ajustar el mismo modelo con inferencia bayesiana y modelos jerárquicos.
- [video] Statistical Rethinking 2025 — las clases de Markov Chain Monte Carlo y de modelos multinivel · 5 h · autor: Richard McElreath · url:https://github.com/rmcelreath/stat_rethinking_2025 · idioma: inglés
  pregunta: ¿Por qué hace falta MCMC para obtener la distribución posterior, y qué idea básica tienen el algoritmo de Metropolis y el Monte Carlo hamiltoniano?
  pregunta: ¿Qué indican el R-hat y el tamaño efectivo de muestra, y qué haces si las cadenas no convergen?
  pregunta: ¿Qué es el agrupamiento parcial en un modelo multinivel y por qué McElreath lo prefiere a no agrupar o a agruparlo todo?
- [libro] Computational Modeling of Cognition and Behavior — capítulos de estimación bayesiana y modelos jerárquicos · 6 h · autor: Simon Farrell y Stephan Lewandowsky · ed: Cambridge University Press · idioma: inglés
  pregunta: ¿Cómo se combinan el prior y la verosimilitud para obtener la posterior de un parámetro de un modelo cognitivo?
  pregunta: ¿Qué estructura tiene un modelo jerárquico de varios participantes y qué representan los parámetros del nivel del grupo?
  alternativa: Think Bayes, 2.ª ed., de Allen B. Downey: libro libre en Python, con un capítulo sobre MCMC con PyMC https://allendowney.github.io/ThinkBayes2/
  alternativa: Bayes Rules! An Introduction to Applied Bayesian Modeling, de Alicia Johnson, Miles Ott y Mine Dogucu: libro libre en línea con una unidad sobre modelos jerárquicos (en R) https://www.bayesrulesbook.com/
- [web] Documentación de PyMC — guía de introducción · 2 h · url:https://www.pymc.io/ · idioma: inglés
  pregunta: ¿Cómo se escribe un modelo en PyMC (contexto del modelo, priors, verosimilitud con los datos observados) y cómo se obtiene la muestra de la posterior?
  pregunta: ¿Qué herramientas usa PyMC, a través de ArviZ, para resumir y diagnosticar la posterior?
- [notebook] Ajusta un Rescorla-Wagner jerárquico (una alfa por participante y una distribución grupal) · 4 h
  pregunta: ¿Por qué se modela alfa en una escala transformada (por ejemplo, logit) antes de ponerle una distribución grupal normal?
  pregunta: ¿Cuánto se encogieron hacia la media del grupo las alfas de los participantes con menos información, comparadas con sus estimaciones individuales por máxima verosimilitud?
  pregunta: ¿Qué te dijeron el R-hat y las divergencias, y qué cambia con una parametrización no centrada?
- [web] hBayesDM — modelos jerárquicos bayesianos listos para tareas de decisión (bandidos, Rescorla-Wagner, difusión, teoría prospectiva), en Python y R · 3 h · autor: Woo-Young Ahn, Nathaniel Haines y Lei Zhang · url:https://github.com/CCS-Lab/hBayesDM · idioma: inglés
  pregunta: ¿Qué hace hBayesDM por ti (modelo, priors, muestreo con Stan) y qué decisiones de modelado quedan escondidas que deberías revisar?
  pregunta: ¿Cómo compara hBayesDM varios modelos de una misma tarea y qué diagnósticos de convergencia te muestra?
- [ejercicio] Ajusta con hBayesDM un modelo de bandido a datos de ejemplo y compara sus parámetros con los de tu modelo de PyMC · 3 h
- [repaso] MCMC, R-hat, agrupamiento parcial, prior, diagnóstico de cadenas
- [control] ¿Qué gana un modelo jerárquico frente a ajustar a cada participante por separado?
  clave: Comparte información entre participantes: cada estimación individual se encoge hacia la media del grupo según lo poco o mucho que digan sus datos (agrupamiento parcial). Así las estimaciones son más estables y menos extremas con pocos ensayos, y además estima la variación entre personas, a medio camino entre ajustar todo junto y ajustar a cada uno solo.
  criterios: nombra el agrupamiento parcial o el encogimiento; dice que mejora estimaciones con pocos datos; menciona que estima la variación entre personas; lo contrasta con los dos extremos
- [caso] El revisor que desconfía del modelo jerárquico (caso simulado) — escribe la respuesta al revisor: por qué un modelo jerárquico y cómo meter los dos grupos · 50 min
  viñeta: Un equipo ajusta un Rescorla-Wagner con softmax a 15 personas con síntomas depresivos y 15 controles, con 80 ensayos cada una en una tarea de reversión. Con máxima verosimilitud individual, 9 de los 30 α quedan en los límites (0 o 1) y la prueba t entre grupos da p = 0,41. Luego ajustan un modelo jerárquico con una sola distribución grupal para las 30 personas (todas las R-hat por debajo de 1,01), toman la media posterior de α de cada persona y hacen otra prueba t: p = 0,62. Un revisor escribe: «el modelo jerárquico encoge las estimaciones y fabrica resultados; justifiquen su uso o vuelvan al ajuste individual».
  clave: El modelo jerárquico se justifica: 9 de 30 α en los límites indican que la verosimilitud individual informa poco, y el agrupamiento parcial da estimaciones más estables, encogiendo más a quien menos información aporta; además estima cuánto varían las personas. Pero el revisor acierta en parte sobre el análisis: con una sola distribución grupal para todos, el encogimiento empuja a los dos grupos hacia la misma media y sesga la diferencia hacia cero, y una prueba t sobre medias posteriores trata como datos independientes y sin error algo que no lo es. Lo correcto es meter el grupo en el modelo: una media grupal para cada grupo (o el grupo como predictor de la media en escala logit) y reportar la posterior de la diferencia con su intervalo. Además: recuperación de parámetros con el modelo jerárquico y el tamaño real de la muestra, chequeos predictivos previos y posteriores, sensibilidad a los priors y diagnóstico completo (R-hat, tamaño efectivo, divergencias).
  criterios: justifica el agrupamiento parcial con la poca información individual (α en los límites); reconoce que una sola distribución grupal sesga la diferencia entre grupos hacia cero; rechaza la prueba t sobre medias posteriores; propone modelar el grupo dentro del modelo y reportar la posterior de la diferencia; menciona chequeos como recuperación de parámetros, sensibilidad a los priors o predictivas

## Módulo 2 · Modelado cognitivo bayesiano
objetivo: Aplicar Bayes a modelos de la cognición, no solo a regresiones.
- [libro] Bayesian Cognitive Modeling: A Practical Course — partes I y II · 15 h · autor: Michael D. Lee y Eric-Jan Wagenmakers · ed: Cambridge University Press · idioma: inglés
  pregunta: ¿Qué es un modelo gráfico y cómo representa variables observadas y latentes, discretas y continuas?
  pregunta: ¿Qué es un modelo de mezcla latente y cómo lo usa el libro para separar a quienes responden al azar de quienes saben?
  pregunta: ¿Por qué el libro insiste en mirar la posterior completa y la predictiva posterior, y no solo un estimador puntual?
  alternativa: Número especial de Psychonomic Bulletin & Review (2018) sobre inferencia bayesiana para la psicología, de acceso abierto; por ejemplo, Etz y Vandekerckhove, Introduction to Bayesian inference for psychology
- [repaso] modelo gráfico, variable latente, factor de Bayes, comparación de modelos, validación cruzada, LOO
- [control] ¿Qué diferencia hay entre comparar modelos con factor de Bayes y con validación cruzada?
  clave: El factor de Bayes compara la evidencia marginal de cada modelo (qué tan bien predicen los datos promediando sobre sus priors) y depende mucho de esos priors. La validación cruzada (o LOO, WAIC) mide qué tan bien predice el modelo datos nuevos con sus parámetros ajustados, y es menos sensible a los priors. Responden a preguntas distintas.
  criterios: describe el factor de Bayes con la evidencia marginal; menciona su sensibilidad a los priors; describe la validación cruzada como predicción de datos nuevos; nombra LOO o WAIC
- [caso] Un factor de Bayes que depende del prior (caso simulado) — explica por qué cambian los resultados y cómo reportarías el análisis · 40 min
  viñeta: Una investigadora compara la tasa de aprendizaje de un mismo grupo en dos condiciones (con y sin distractor) con un modelo jerárquico en el que la diferencia se mide en escala logit. Para la hipótesis de que hay diferencia usa un prior normal de media 0 y desviación 10 sobre esa diferencia, obtiene un factor de Bayes de 12 a favor de la hipótesis nula y escribe que hay «evidencia fuerte de que el distractor no afecta el aprendizaje». Un colega repite el análisis con desviación 1 y obtiene un factor de 2,1 a favor de que sí hay diferencia. La posterior de la diferencia (con el prior más estrecho) tiene media 0,35 e intervalo de 95 % entre −0,05 y 0,75.
  clave: El factor de Bayes depende mucho del prior de la hipótesis alternativa. Un prior muy ancho reparte la probabilidad sobre diferencias enormes (en escala logit, una desviación de 10 cubre cambios que llevan α de casi 0 a casi 1), así que esa hipótesis predice mal cualquier dato realista y la nula gana casi por defecto; el fenómeno se conoce como paradoja de Bartlett, emparentada con la de Jeffreys-Lindley. El 12 a 1 no es evidencia fuerte de ausencia de efecto sino consecuencia de un prior poco plausible. Con un prior razonable la evidencia es débil, y la posterior es compatible tanto con un efecto pequeño como con ninguno. Lo que haría: elegir el prior a partir de tamaños de efecto plausibles, con simulación predictiva previa, y justificarlo (idealmente en el preregistro); reportar un análisis de robustez con varios anchos de prior y la posterior de la diferencia con su intervalo; y concluir que los datos no son concluyentes. Si interesa la predicción, complementar con LOO.
  criterios: explica que un prior muy ancho en la alternativa favorece a la nula; traduce la escala logit para mostrar que el prior es poco plausible; dice que el factor de 12 no prueba ausencia de efecto; propone elegir y justificar el prior y reportar un análisis de robustez; usa la posterior para concluir que la evidencia no es concluyente

## Módulo 3 · Experimentos con jsPsych
objetivo: Diseñar y publicar un experimento propio que genere datos para tus modelos.
- [actividad] Haz la tarea de Stroop de la lección de jsPsych y mira los datos que produce · 15 min · lección: jspsych
- [web] jsPsych — tutorial de la tarea de tiempo de reacción simple · 2 h · url:https://www.jspsych.org/ · idioma: inglés
  pregunta: ¿Qué es la línea de tiempo (timeline) de jsPsych y cómo se arman los ensayos con plugins y variables de línea de tiempo?
  pregunta: ¿Cómo se guardan y descargan los datos de cada ensayo, y cómo marcas cuáles son de práctica y cuáles de prueba?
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

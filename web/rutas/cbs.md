# Ciencia computacional del comportamiento: de Python a modelos de aprendizaje
área: CBS, Programación, Psicología
nivel: intermedio
objetivo: Pasar de manejar datos en Python a construir, ajustar y comparar modelos computacionales de conducta, con una rama aplicada a la psicología forense.
fuente: Paideia · armada por Claude a partir de tu roadmap de seis meses (dic 2026)

Sigue el orden de tu roadmap: cada módulo equivale más o menos a dos semanas. El hilo es el modelo de Rescorla-Wagner: aparece en el módulo 3, se ajusta con Bayes en el 4, se pone a prueba con un experimento propio en el 5 y termina como app en el 8.

## Módulo 1 · Python científico
objetivo: Cargar, limpiar, resumir y graficar datos de conducta sin buscar cada línea en internet.
- [libro] Python for Data Analysis, 3.ª ed. — capítulos 4 (NumPy) y 5 (pandas), gratis en la web del autor · 4 h · autor: Wes McKinney · url:https://wesmckinney.com/book/ · idioma: inglés
- [libro] Python Data Science Handbook — capítulo 4, visualización con Matplotlib · 2 h · autor: Jake VanderPlas · url:https://jakevdp.github.io/PythonDataScienceHandbook/ · idioma: inglés
- [ejercicio] Con una base pública de tiempos de reacción, calcula media, mediana y desviación por condición y haz un histograma por condición · 2 h · cuaderno: tiempos-reaccion
- [repaso] array, DataFrame, groupby, merge, vectorizar
- [control] ¿Por qué conviene vectorizar en NumPy en lugar de recorrer listas con for?

## Módulo 2 · Estadística para la conducta
objetivo: Pensar en modelos generativos antes que en pruebas sueltas.
- [video] Statistical Rethinking 2023 — clases 1 a 4 (The Golem of Prague a Categories & Curves) · 6 h · autor: Richard McElreath · idioma: inglés
- [libro] Statistical Rethinking, 2.ª ed. — capítulos 1 a 4, si quieres profundizar · 6 h · autor: Richard McElreath · opcional · idioma: inglés
- [ejercicio] Simula datos de un experimento de dos condiciones con un efecto conocido y comprueba si tu análisis lo recupera · 2 h
- [repaso] modelo generativo, distribución posterior, verosimilitud, confusor, DAG
- [control] Explica con tus palabras qué es un modelo generativo y por qué conviene simular antes de analizar.

## Módulo 3 · Modelos de aprendizaje: Rescorla-Wagner
objetivo: Implementar un modelo de aprendizaje asociativo, simularlo y ajustarlo a datos.
- [paper] Rescorla y Wagner (1972), A theory of Pavlovian conditioning: Variations in the effectiveness of reinforcement and nonreinforcement — el capítulo original · 2 h · idioma: inglés
- [paper] Wilson y Collins (2019), Ten simple rules for the computational modeling of behavioral data — eLife, acceso abierto · 2 h · doi:10.7554/eLife.49547 · idioma: inglés
- [libro] Computational Modeling of Cognition and Behavior — capítulos 1 a 3 · 5 h · autor: Simon Farrell y Stephan Lewandowsky · ed: Cambridge University Press · idioma: inglés
- [curso] Neuromatch Academy, Model Types (W1D1) — tutoriales 1 a 3: modelos "qué", "cómo" y "por qué" · 3 h · url:https://compneuro.neuromatch.io/tutorials/W1D1_ModelTypes/student/W1D1_Tutorial1.html · idioma: inglés
- [actividad] Juega con el simulador de Rescorla-Wagner antes de programarlo: adquisición, bloqueo, sobreexpectativa e inhibición · 30 min · lección: rescorla-wagner
- [notebook] Implementa Rescorla-Wagner en Python: simula adquisición, extinción y bloqueo de Kamin · 3 h · cuaderno: rescorla-wagner
- [ejercicio] Ajusta la tasa de aprendizaje (alfa) a datos simulados por máxima verosimilitud y comprueba que la recuperas · 3 h · cuaderno: ajuste-alfa
- [repaso] error de predicción, tasa de aprendizaje, bloqueo, extinción, recuperación de parámetros
- [control] ¿Por qué el modelo predice el bloqueo de Kamin y qué no puede explicar?

## Módulo 4 · Bayes con PyMC
objetivo: Ajustar el mismo modelo con inferencia bayesiana y modelos jerárquicos.
- [video] Statistical Rethinking 2023 — clases 8 (Markov Chain Monte Carlo), 12 y 13 (modelos multinivel) · 5 h · autor: Richard McElreath · idioma: inglés
- [web] Documentación de PyMC — guía de introducción · 2 h · url:https://www.pymc.io/ · idioma: inglés
- [notebook] Ajusta un Rescorla-Wagner jerárquico (una alfa por participante y una distribución grupal) · 4 h
- [repaso] MCMC, R-hat, agrupamiento parcial, prior, diagnóstico de cadenas
- [control] ¿Qué gana un modelo jerárquico frente a ajustar a cada participante por separado?

## Módulo 5 · Experimentos con jsPsych
objetivo: Diseñar y publicar un experimento propio que genere datos para tus modelos.
- [actividad] Haz la tarea de Stroop de la lección de jsPsych y mira los datos que produce · 15 min · lección: jspsych
- [web] jsPsych — tutorial de la tarea de tiempo de reacción simple · 2 h · url:https://www.jspsych.org/ · idioma: inglés
- [proyecto] Programa una tarea de condicionamiento o de Stroop, publícala en GitHub Pages y guarda los datos en CSV · 6 h
- [ejercicio] Pilotea la tarea contigo mismo y ajusta tu modelo del módulo 3 a tus propios datos · 2 h
- [control] ¿Qué decisiones de diseño de la tarea afectan qué tan bien se puede recuperar alfa?

## Módulo 6 · Texto y lenguaje con Hugging Face
objetivo: Usar modelos de lenguaje para medir variables en texto.
- [curso] LLM Course de Hugging Face — capítulos 1 a 3 · 6 h · url:https://huggingface.co/learn/llm-course/chapter1/1 · idioma: inglés
- [notebook] Clasifica el tono emocional de textos públicos (por ejemplo, reseñas) y valida contra una muestra que etiquetes a mano · 3 h
- [repaso] tokenizador, embedding, ajuste fino, pipeline
- [control] ¿Por qué hay que validar un clasificador automático contra codificación humana antes de usarlo en investigación?

## Módulo 7 · Modelos basados en agentes con Mesa
objetivo: Simular poblaciones que aprenden e interactúan.
- [web] Mesa — tutorial introductorio · 3 h · url:https://mesa.readthedocs.io/ · idioma: inglés
- [notebook] Agentes que aprenden con Rescorla-Wagner y comparten información: ¿cómo cambia el aprendizaje del grupo? · 4 h
- [control] ¿Qué puede mostrar un modelo de agentes que un modelo individual no?

## Módulo 8 · De modelo a app
objetivo: Mostrar tu trabajo en una app interactiva.
- [web] Streamlit — guía de inicio · 2 h · url:https://docs.streamlit.io/ · idioma: inglés
- [web] FastAPI — tutorial · 2 h · url:https://fastapi.tiangolo.com/ · opcional · idioma: inglés
- [proyecto] Simulador interactivo de Rescorla-Wagner: deslizadores para alfa y beta, gráficas de adquisición y bloqueo · 6 h
- [control] Escribe un README que explique el modelo a alguien de psicología sin formación en programación.

## Rama · CBS y psicología forense
objetivo: Llevar lo aprendido a memoria de testigos y predicción de reincidencia.
- [paper] Loftus y Palmer (1974), Reconstruction of automobile destruction — el efecto de la formulación de la pregunta · 1 h · opcional · idioma: inglés
- [paper] Wells (1978), Applied and estimator variables in eyewitness identification research · 1 h · opcional · idioma: inglés
- [paper] Wixted y Mickes (2014), A signal-detection-based diagnostic-feature-detection model of eyewitness identification — Psychological Review · 2 h · opcional · idioma: inglés
- [paper] Clark (2003), A memory and decision model for eyewitness identification (WITNESS) · 2 h · opcional · idioma: inglés
- [paper] Dressel y Farid (2018), The accuracy, fairness, and limits of predicting recidivism — Science Advances · 1 h · opcional · idioma: inglés
- [notebook] Simula ruedas de reconocimiento con detección de señales y calcula curvas ROC · 3 h · cuaderno: deteccion-senales · opcional
- [control] ¿Qué aporta modelar la identificación de testigos como detección de señales frente a contar aciertos?

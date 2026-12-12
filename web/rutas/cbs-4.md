# CBS 4 · Fronteras: lenguaje, agentes, psiquiatría computacional y forense
área: CBS, Psicología
serie: CBS
parte: 4
nivel: muy avanzado
objetivo: Llevar el modelado a los temas de frontera: aprendizaje automático, modelos de lenguaje, simulaciones de agentes, psiquiatría computacional y la psicología forense computacional (testimonio, reincidencia).
requiere: CBS 3 · Bayes, modelos jerárquicos y experimentos propios
fuente: Paideia · armada por Claude (dic 2026)

## Módulo 1 · Aprendizaje automático con criterio
objetivo: Predecir sin engañarte.
- [libro] An Introduction to Statistical Learning with Applications in Python — capítulos 2, 5 y 6 (aprendizaje estadístico, validación cruzada, regularización) · 12 h · autor: Gareth James y otros · url:https://www.statlearning.com/ · idioma: inglés
- [repaso] sobreajuste, validación cruzada, sesgo y varianza, regularización, árbol de decisión, curva ROC
- [control] ¿Por qué un modelo con 99 % de exactitud puede ser inútil?
  clave: Porque si la clase de interés es rara (por ejemplo, el 1 % de los casos), predecir siempre la mayoritaria ya da 99 % sin detectar ni un caso. Con clases desbalanceadas hay que mirar sensibilidad, especificidad, precisión, F1 o AUC, y comparar con una línea base.
  criterios: nombra el desbalance de clases; da el ejemplo de predecir siempre la mayoritaria; nombra métricas alternativas; propone comparar con una línea base

## Módulo 2 · Psiquiatría computacional
objetivo: Ver cómo los modelos de este camino se usan para entender trastornos.
- [paper] Huys, Maia y Frank (2016), Computational psychiatry as a bridge from neuroscience to clinical applications — Nature Neuroscience · 3 h · doi:10.1038/nn.4238 · idioma: inglés
- [libro] Computational Psychiatry: A Primer — capítulos sobre aprendizaje por refuerzo, inferencia bayesiana y sus aplicaciones a la depresión y la adicción · 10 h · autor: Peggy Seriès (ed.) · ed: MIT Press · idioma: inglés
- [paper] Huys, Pizzagalli, Bogdan y Dayan (2013), Mapping anhedonia onto reinforcement learning: a behavioural meta-analysis — Biology of Mood & Anxiety Disorders · 2 h · idioma: inglés
- [paper] Gillan, Kosinski, Whelan, Phelps y Daw (2016), Characterizing a psychiatric symptom dimension related to deficits in goal-directed control — eLife · 2 h · doi:10.7554/eLife.11305 · idioma: inglés
- [repaso] fenotipo computacional, enfoque guiado por teoría, enfoque guiado por datos, anhedonia y aprendizaje por refuerzo
- [control] ¿Qué diferencia hay entre el enfoque guiado por teoría y el guiado por datos en psiquiatría computacional?
  clave: El guiado por teoría usa modelos de procesos (aprendizaje por refuerzo, inferencia bayesiana) para estimar parámetros con sentido mecanístico y relacionarlos con síntomas. El guiado por datos usa aprendizaje automático sobre muchas variables para clasificar o predecir sin suponer un mecanismo. Huys, Maia y Frank proponen combinarlos.
  criterios: describe el enfoque guiado por teoría con parámetros interpretables; describe el guiado por datos con predicción; nombra una ventaja de cada uno; menciona a Huys y colegas o la combinación

## Módulo 3 · La mente como inferencia bayesiana
objetivo: Conocer el enfoque bayesiano de la cognición como marco general.
- [libro] Bayesian Models of Cognition: Reverse Engineering the Mind — capítulos introductorios y los de aprendizaje causal y categorización · 10 h · autor: Thomas L. Griffiths, Nick Chater y Joshua B. Tenenbaum · ed: MIT Press · idioma: inglés
- [repaso] análisis computacional (Marr), prior, inferencia inversa, aprendizaje causal, categorización, racionalidad acotada
- [control] ¿Qué significa decir que la mente hace inferencia bayesiana, y qué crítica le harías?
  clave: Que el cerebro combina sus expectativas previas con la evidencia sensorial, ponderadas por su fiabilidad, para inferir las causas de lo que percibe, como en el ajuste de señales o la integración multisensorial. Críticas: con priors y verosimilitudes elegidas a posteriori casi todo cabe (poca falsabilidad), y muchas conductas se desvían de lo óptimo.
  criterios: explica la combinación de prior y evidencia; menciona la ponderación por fiabilidad; da un ejemplo; plantea una crítica concreta

## Módulo 4 · Texto y lenguaje con Hugging Face
objetivo: Usar modelos de lenguaje para medir variables en texto.
- [curso] LLM Course de Hugging Face — capítulos 1 a 3 · 6 h · url:https://huggingface.co/learn/llm-course/chapter1/1 · idioma: inglés
- [notebook] Clasifica el tono emocional de textos públicos (por ejemplo, reseñas) y valida contra una muestra que etiquetes a mano · 3 h
- [repaso] tokenizador, embedding, ajuste fino, pipeline
- [control] ¿Por qué hay que validar un clasificador automático contra codificación humana antes de usarlo en investigación?
  clave: Porque un modelo preentrenado puede medir otra cosa que el constructo que te interesa, rendir peor en tu idioma, dominio o población y tener sesgos. Comparar con codificación humana confiable (acuerdo entre jueces, precisión y sensibilidad) en una muestra de tus datos dice si sus etiquetas valen como medida.
  criterios: dice que puede no medir el constructo; menciona dominio, idioma o sesgos; nombra el acuerdo con codificadores humanos; nombra métricas de validación

## Módulo 5 · Modelos basados en agentes con Mesa
objetivo: Simular poblaciones que aprenden e interactúan.
- [web] Mesa — tutorial introductorio · 3 h · url:https://mesa.readthedocs.io/ · idioma: inglés
- [notebook] Agentes que aprenden con Rescorla-Wagner y comparten información: ¿cómo cambia el aprendizaje del grupo? · 4 h
- [control] ¿Qué puede mostrar un modelo de agentes que un modelo individual no?
  clave: Fenómenos emergentes: patrones del grupo que salen de la interacción entre agentes con reglas simples y que no se deducen de un individuo aislado, como la segregación de Schelling, la difusión de normas o de conductas, o la polarización.
  criterios: nombra la emergencia; dice que sale de la interacción local; da un ejemplo como Schelling; contrasta con el modelo de un solo individuo

## Módulo 6 · CBS y psicología forense
objetivo: Llevar lo aprendido a memoria de testigos y predicción de reincidencia.
- [paper] Loftus y Palmer (1974), Reconstruction of automobile destruction — el efecto de la formulación de la pregunta · 1 h · idioma: inglés
- [paper] Wells (1978), Applied and estimator variables in eyewitness identification research · 1 h · idioma: inglés
- [paper] Wixted y Mickes (2014), A signal-detection-based diagnostic-feature-detection model of eyewitness identification — Psychological Review · 2 h · idioma: inglés
- [paper] Clark (2003), A memory and decision model for eyewitness identification (WITNESS) · 2 h · idioma: inglés
- [paper] Dressel y Farid (2018), The accuracy, fairness, and limits of predicting recidivism — Science Advances · 1 h · idioma: inglés
- [notebook] Simula ruedas de reconocimiento con detección de señales y calcula curvas ROC · 3 h · cuaderno: deteccion-senales
- [control] ¿Qué aporta modelar la identificación de testigos como detección de señales frente a contar aciertos?
  clave: Separa la capacidad de discriminar al culpable del inocente (d prima o el área bajo la curva ROC) del criterio de respuesta (qué tan dispuesto está el testigo a elegir). Contar aciertos los mezcla: un procedimiento puede subir aciertos solo porque la gente elige más, también a inocentes. Por eso Wixted y Mickes usan curvas ROC para comparar ruedas.
  criterios: nombra discriminabilidad y criterio; dice que los aciertos los mezclan; menciona las falsas identificaciones; nombra curvas ROC o a Wixted y Mickes

## Módulo 7 · De modelo a app
objetivo: Mostrar tu trabajo en una app interactiva.
- [web] Streamlit — guía de inicio · 2 h · url:https://docs.streamlit.io/ · idioma: inglés
- [web] FastAPI — tutorial · 2 h · url:https://fastapi.tiangolo.com/ · opcional · idioma: inglés
- [proyecto] App interactiva de tu modelo forense (por ejemplo, ruedas de reconocimiento con detección de señales): parámetros con deslizadores, curvas ROC y una explicación para abogados · 10 h
- [control] Escribe un README que explique el modelo a alguien de psicología sin formación en programación.
  clave: Tarea de escritura. Un buen README dice en palabras simples qué pregunta responde el modelo, cuál es la idea central (por ejemplo, aprender del error de predicción), qué significa cada parámetro con un ejemplo cotidiano, cómo se usa paso a paso y qué no puede concluirse.
  criterios: dice qué pregunta responde; explica los parámetros sin jerga; da instrucciones de uso; aclara los límites del modelo
- [actividad] Postula a Neuromatch Academy (curso en vivo y gratuito de julio; las aplicaciones abren en febrero y marzo) · 2 h · url:https://neuromatch.io/ · idioma: inglés

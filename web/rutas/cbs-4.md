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
- [libro] An Introduction to Statistical Learning with Applications in Python — capítulos 2 a 6 · 20 h · autor: Gareth James y otros · url:https://www.statlearning.com/ · idioma: inglés
- [repaso] sobreajuste, validación cruzada, sesgo y varianza, regularización, árbol de decisión, curva ROC
- [control] ¿Por qué un modelo con 99 % de exactitud puede ser inútil?

## Módulo 2 · Psiquiatría computacional
objetivo: Ver cómo los modelos de este camino se usan para entender trastornos.
- [paper] Huys, Maia y Frank (2016), Computational psychiatry as a bridge from neuroscience to clinical applications — Nature Neuroscience · 3 h · doi:10.1038/nn.4238 · idioma: inglés
- [repaso] fenotipo computacional, enfoque guiado por teoría, enfoque guiado por datos, anhedonia y aprendizaje por refuerzo
- [control] ¿Qué diferencia hay entre el enfoque guiado por teoría y el guiado por datos en psiquiatría computacional?

## Módulo 3 · Texto y lenguaje con Hugging Face
objetivo: Usar modelos de lenguaje para medir variables en texto.
- [curso] LLM Course de Hugging Face — capítulos 1 a 3 · 6 h · url:https://huggingface.co/learn/llm-course/chapter1/1 · idioma: inglés
- [notebook] Clasifica el tono emocional de textos públicos (por ejemplo, reseñas) y valida contra una muestra que etiquetes a mano · 3 h
- [repaso] tokenizador, embedding, ajuste fino, pipeline
- [control] ¿Por qué hay que validar un clasificador automático contra codificación humana antes de usarlo en investigación?

## Módulo 4 · Modelos basados en agentes con Mesa
objetivo: Simular poblaciones que aprenden e interactúan.
- [web] Mesa — tutorial introductorio · 3 h · url:https://mesa.readthedocs.io/ · idioma: inglés
- [notebook] Agentes que aprenden con Rescorla-Wagner y comparten información: ¿cómo cambia el aprendizaje del grupo? · 4 h
- [control] ¿Qué puede mostrar un modelo de agentes que un modelo individual no?

## Módulo 5 · CBS y psicología forense
objetivo: Llevar lo aprendido a memoria de testigos y predicción de reincidencia.
- [paper] Loftus y Palmer (1974), Reconstruction of automobile destruction — el efecto de la formulación de la pregunta · 1 h · idioma: inglés
- [paper] Wells (1978), Applied and estimator variables in eyewitness identification research · 1 h · idioma: inglés
- [paper] Wixted y Mickes (2014), A signal-detection-based diagnostic-feature-detection model of eyewitness identification — Psychological Review · 2 h · idioma: inglés
- [paper] Clark (2003), A memory and decision model for eyewitness identification (WITNESS) · 2 h · idioma: inglés
- [paper] Dressel y Farid (2018), The accuracy, fairness, and limits of predicting recidivism — Science Advances · 1 h · idioma: inglés
- [notebook] Simula ruedas de reconocimiento con detección de señales y calcula curvas ROC · 3 h · cuaderno: deteccion-senales
- [control] ¿Qué aporta modelar la identificación de testigos como detección de señales frente a contar aciertos?

## Módulo 6 · De modelo a app
objetivo: Mostrar tu trabajo en una app interactiva.
- [web] Streamlit — guía de inicio · 2 h · url:https://docs.streamlit.io/ · idioma: inglés
- [web] FastAPI — tutorial · 2 h · url:https://fastapi.tiangolo.com/ · opcional · idioma: inglés
- [proyecto] App interactiva de tu modelo forense (por ejemplo, ruedas de reconocimiento con detección de señales): parámetros con deslizadores, curvas ROC y una explicación para abogados · 10 h
- [control] Escribe un README que explique el modelo a alguien de psicología sin formación en programación.

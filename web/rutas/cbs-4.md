# CBS 4 · Fronteras: lenguaje, agentes, psiquiatría computacional y forense
área: CBS, Psicología
serie: CBS
parte: 4
nivel: muy avanzado
objetivo: Llevar el modelado a los temas de frontera: aprendizaje automático, modelos de lenguaje, simulaciones de agentes, psiquiatría computacional y la psicología forense computacional (testimonio, reincidencia).
requiere: CBS 3 · Bayes, modelos jerárquicos y experimentos propios
fuente: Paideia · armada por Claude (dic 2026)
revisada: 2026-12

## Módulo 1 · Aprendizaje automático con criterio
objetivo: Predecir sin engañarte.
- [libro] An Introduction to Statistical Learning with Applications in Python — capítulos 2, 5 y 6 (aprendizaje estadístico, validación cruzada, regularización) · 12 h · autor: Gareth James y otros · url:https://www.statlearning.com/ · idioma: inglés
  pregunta: ¿Qué es el intercambio entre sesgo y varianza y cómo se ve en el error de prueba de modelos cada vez más flexibles?
  pregunta: ¿Por qué el error de entrenamiento subestima el error con datos nuevos, y cómo lo estiman la validación cruzada de k partes y el bootstrap?
  pregunta: ¿Qué hacen la regresión ridge y el lasso, y por qué el lasso puede dejar coeficientes exactamente en cero?
- [repaso] sobreajuste, validación cruzada, sesgo y varianza, regularización, árbol de decisión, curva ROC
- [control] ¿Por qué un modelo con 99 % de exactitud puede ser inútil?
  clave: Porque si la clase de interés es rara (por ejemplo, el 1 % de los casos), predecir siempre la mayoritaria ya da 99 % sin detectar ni un caso. Con clases desbalanceadas hay que mirar sensibilidad, especificidad, precisión, F1 o AUC, y comparar con una línea base.
  criterios: nombra el desbalance de clases; da el ejemplo de predecir siempre la mayoritaria; nombra métricas alternativas; propone comparar con una línea base
- [caso] Predecir quién abandona la terapia (caso simulado) — encuentra el error de validación, di qué rendimiento esperar y rediseña el análisis · 50 min
  viñeta: Un grupo de una clínica universitaria quiere predecir qué pacientes abandonarán la terapia antes de la quinta sesión. Tienen 300 pacientes (90 abandonaron, el 30 %) y 2000 variables por paciente: ítems de escalas de ingreso, datos sociodemográficos y frases codificadas de la primera entrevista. Primero, con los 300 pacientes, eligen las 20 variables más correlacionadas con el abandono; luego entrenan una regresión logística con esas 20 y la evalúan con validación cruzada de 10 partes: AUC de 0,91. Quieren usarla para decidir a quién llamar antes de cada cita. Cuando otra sede de la clínica la prueba con 150 pacientes nuevos, el AUC cae a 0,57.
  clave: Hay fuga de información: las 20 variables se eligieron con todos los datos, incluidos los pacientes que luego sirvieron de prueba, así que la validación cruzada evalúa variables escogidas precisamente porque ya se correlacionaban con el abandono en esos mismos pacientes. Con 2000 variables y 300 casos, muchas se correlacionan por azar; incluso con etiquetas barajadas este procedimiento daría un AUC alto. El 0,57 de la otra sede está más cerca del rendimiento real (apenas por encima de 0,5, el azar), a lo que puede sumarse un cambio de población entre sedes. Lo que haría: meter la selección de variables (o una regularización como el lasso) dentro de cada partición, con validación cruzada anidada para los hiperparámetros; hacer una prueba de permutación con etiquetas barajadas para ver qué AUC da el azar; reservar desde el inicio un conjunto de prueba que no se toque; reportar calibración, sensibilidad y valor predictivo en el umbral de uso; y validar en otra sede antes de usarlo. Antes de decidir a quién llamar, pensar qué error cuesta más (no llamar a quien va a abandonar) y si el modelo podría perjudicar de forma desigual a algunos grupos de pacientes.
  criterios: identifica como fuga de información la selección de variables con todos los datos; explica que con muchas variables y pocos casos aparecen correlaciones por azar; interpreta la caída en la otra sede como el rendimiento real o un cambio de población; propone validación cruzada anidada o selección dentro de cada partición y una prueba de permutación; propone validación externa y métricas útiles para la decisión clínica

## Módulo 2 · Psiquiatría computacional
objetivo: Ver cómo los modelos de este camino se usan para entender trastornos.
- [paper] Huys, Maia y Frank (2016), Computational psychiatry as a bridge from neuroscience to clinical applications — Nature Neuroscience · 3 h · doi:10.1038/nn.4238 · idioma: inglés
  pregunta: ¿Qué distingue los enfoques guiados por datos y guiados por teoría, y qué ejemplos de aplicación clínica da el artículo de cada uno?
  pregunta: ¿Por qué los autores ven los modelos computacionales como un puente entre la neurociencia y la clínica, y qué obstáculos señalan?
  alternativa: La revista Computational Psychiatry, de acceso abierto, con revisiones introductorias del campo
- [libro] Computational Psychiatry: A Primer — capítulos sobre aprendizaje por refuerzo, inferencia bayesiana y sus aplicaciones a la depresión y la adicción · 10 h · autor: Peggy Seriès (ed.) · ed: MIT Press · idioma: inglés
  pregunta: ¿Cómo se usan los parámetros de los modelos de aprendizaje por refuerzo para describir la anhedonia o la depresión, y qué límites tiene esa traducción?
  pregunta: ¿Qué propone el enfoque bayesiano (por ejemplo, priors o precisiones alteradas) para entender síntomas como la ansiedad o la psicosis?
  pregunta: ¿Cómo se explica la adicción con las ideas de aprendizaje sin modelo y de hábito?
  alternativa: Computational Psychiatry Course de Zúrich (Translational Neuromodeling Unit), con clases grabadas libres en línea
- [paper] Huys, Pizzagalli, Bogdan y Dayan (2013), Mapping anhedonia onto reinforcement learning: a behavioural meta-analysis — Biology of Mood & Anxiety Disorders · 2 h · idioma: inglés
  pregunta: ¿Qué tarea y qué datos reunieron, y cómo separaron con un modelo la sensibilidad a la recompensa de la tasa de aprendizaje?
  pregunta: ¿Cuál de esos dos parámetros se relacionó con la anhedonia y la depresión, y qué implica eso para la idea de que en la depresión se aprende peor?
- [paper] Gillan, Kosinski, Whelan, Phelps y Daw (2016), Characterizing a psychiatric symptom dimension related to deficits in goal-directed control — eLife · 2 h · doi:10.7554/eLife.11305 · idioma: inglés
  pregunta: ¿Cómo midieron el control dirigido a metas en una muestra grande en línea, y por qué analizaron dimensiones de síntomas en vez de diagnósticos?
  pregunta: ¿Qué dimensión transdiagnóstica se asoció con menos control basado en modelo, y qué pasó con las otras dimensiones?
- [repaso] fenotipo computacional, enfoque guiado por teoría, enfoque guiado por datos, anhedonia y aprendizaje por refuerzo
- [control] ¿Qué diferencia hay entre el enfoque guiado por teoría y el guiado por datos en psiquiatría computacional?
  clave: El guiado por teoría usa modelos de procesos (aprendizaje por refuerzo, inferencia bayesiana) para estimar parámetros con sentido mecanístico y relacionarlos con síntomas. El guiado por datos usa aprendizaje automático sobre muchas variables para clasificar o predecir sin suponer un mecanismo. Huys, Maia y Frank proponen combinarlos.
  criterios: describe el enfoque guiado por teoría con parámetros interpretables; describe el guiado por datos con predicción; nombra una ventaja de cada uno; menciona a Huys y colegas o la combinación

## Módulo 3 · La mente como inferencia bayesiana
objetivo: Conocer el enfoque bayesiano de la cognición como marco general.
- [libro] Bayesian Models of Cognition: Reverse Engineering the Mind — capítulos introductorios y los de aprendizaje causal y categorización · 10 h · autor: Thomas L. Griffiths, Nick Chater y Joshua B. Tenenbaum · ed: MIT Press · idioma: inglés
  pregunta: ¿Qué significa estudiar la cognición en el nivel computacional de Marr, y por qué los autores lo llaman ingeniería inversa de la mente?
  pregunta: ¿Cómo modela el enfoque bayesiano el aprendizaje causal y la categorización a partir de pocos datos?
  pregunta: ¿Qué responde el enfoque a la crítica de que los modelos bayesianos suponen una racionalidad poco realista?
  alternativa: Probabilistic Models of Cognition, libro web libre de Noah D. Goodman, Joshua B. Tenenbaum y colaboradores https://probmods.org/
- [repaso] análisis computacional (Marr), prior, inferencia inversa, aprendizaje causal, categorización, racionalidad acotada
- [control] ¿Qué significa decir que la mente hace inferencia bayesiana, y qué crítica le harías?
  clave: Que el cerebro combina sus expectativas previas con la evidencia sensorial, ponderadas por su fiabilidad, para inferir las causas de lo que percibe, como en el ajuste de señales o la integración multisensorial. Críticas: con priors y verosimilitudes elegidas a posteriori casi todo cabe (poca falsabilidad), y muchas conductas se desvían de lo óptimo.
  criterios: explica la combinación de prior y evidencia; menciona la ponderación por fiabilidad; da un ejemplo; plantea una crítica concreta

## Módulo 4 · Texto y lenguaje con Hugging Face
objetivo: Usar modelos de lenguaje para medir variables en texto.
- [curso] LLM Course de Hugging Face — capítulos 1 a 3 · 6 h · url:https://huggingface.co/learn/llm-course/chapter1/1 · idioma: inglés
  pregunta: ¿Qué hace un tokenizador y por qué un modelo no puede leer el texto directamente?
  pregunta: ¿Qué diferencia hay entre usar un modelo preentrenado con un pipeline y ajustarlo (ajuste fino) a tus propios datos etiquetados?
  pregunta: ¿Qué diferencia hay entre los modelos de solo codificador, solo decodificador y codificador-decodificador, y para qué tareas sirve cada uno?
- [notebook] Clasifica el tono emocional de textos públicos (por ejemplo, reseñas) y valida contra una muestra que etiquetes a mano · 3 h
  pregunta: ¿Qué acuerdo encontraste entre el clasificador y tus etiquetas a mano, y en qué tipo de textos se equivocó más?
  pregunta: ¿Cómo elegiste la muestra que etiquetaste y por qué importa que no sean solo los textos más fáciles?
- [repaso] tokenizador, embedding, ajuste fino, pipeline
- [control] ¿Por qué hay que validar un clasificador automático contra codificación humana antes de usarlo en investigación?
  clave: Porque un modelo preentrenado puede medir otra cosa que el constructo que te interesa, rendir peor en tu idioma, dominio o población y tener sesgos. Comparar con codificación humana confiable (acuerdo entre jueces, precisión y sensibilidad) en una muestra de tus datos dice si sus etiquetas valen como medida.
  criterios: dice que puede no medir el constructo; menciona dominio, idioma o sesgos; nombra el acuerdo con codificadores humanos; nombra métricas de validación

## Módulo 5 · Modelos basados en agentes con Mesa
objetivo: Simular poblaciones que aprenden e interactúan.
- [web] Mesa — tutorial introductorio · 3 h · url:https://mesa.readthedocs.io/ · idioma: inglés
  pregunta: ¿Cuáles son las piezas básicas de un modelo en Mesa (el modelo, los agentes, el paso de tiempo y la recolección de datos)?
  pregunta: ¿Qué patrón aparece en el grupo, en el modelo de ejemplo del tutorial, que no está programado en ningún agente?
- [notebook] Agentes que aprenden con Rescorla-Wagner y comparten información: ¿cómo cambia el aprendizaje del grupo? · 4 h
  pregunta: ¿Cómo implementaste que los agentes compartan información y qué pasó con la velocidad y la precisión del aprendizaje del grupo?
  pregunta: ¿En qué condiciones compartir información hizo que el grupo se equivocara en conjunto, por ejemplo al propagarse una creencia falsa?
- [control] ¿Qué puede mostrar un modelo de agentes que un modelo individual no?
  clave: Fenómenos emergentes: patrones del grupo que salen de la interacción entre agentes con reglas simples y que no se deducen de un individuo aislado, como la segregación de Schelling, la difusión de normas o de conductas, o la polarización.
  criterios: nombra la emergencia; dice que sale de la interacción local; da un ejemplo como Schelling; contrasta con el modelo de un solo individuo

## Módulo 6 · CBS y psicología forense
objetivo: Llevar lo aprendido a memoria de testigos y predicción de reincidencia.
- [paper] Loftus y Palmer (1974), Reconstruction of automobile destruction — el efecto de la formulación de la pregunta · 1 h · idioma: inglés
  pregunta: ¿Qué manipularon en la pregunta sobre la velocidad de los autos y qué efecto tuvo en las estimaciones?
  pregunta: ¿Qué mostró el segundo experimento, el de los vidrios rotos, sobre si la pregunta cambia el recuerdo y no solo la respuesta?
- [paper] Wells (1978), Applied and estimator variables in eyewitness identification research · 1 h · idioma: inglés
  pregunta: ¿Qué diferencia hay entre las variables aplicadas (luego llamadas variables del sistema) y las variables de estimación, y por qué Wells pide estudiar sobre todo las primeras?
  pregunta: ¿Qué ejemplos de cada tipo de variable da, y cómo cambia esa distinción la utilidad de la investigación para la justicia?
- [paper] Wixted y Mickes (2014), A signal-detection-based diagnostic-feature-detection model of eyewitness identification — Psychological Review · 2 h · idioma: inglés
  pregunta: ¿Qué propone la teoría de detección de rasgos diagnósticos sobre por qué una rueda simultánea puede permitir discriminar mejor que una secuencial?
  pregunta: ¿Por qué la razón entre aciertos y falsas identificaciones (razón diagnóstica) no basta para comparar procedimientos, y qué aporta la curva ROC?
  pregunta: ¿Qué papel cumple la confianza del testigo en la construcción de esas curvas?
- [paper] Clark (2003), A memory and decision model for eyewitness identification (WITNESS) · 2 h · idioma: inglés
  pregunta: ¿Qué supone el modelo WITNESS sobre la memoria (la semejanza entre el rostro recordado y los de la rueda) y sobre la decisión de elegir o no elegir?
  pregunta: ¿Qué variables del sistema, como la composición de la rueda o las instrucciones, puede simular el modelo y para qué sirven esas simulaciones?
- [paper] Dressel y Farid (2018), The accuracy, fairness, and limits of predicting recidivism — Science Advances · 1 h · idioma: inglés
  pregunta: ¿Cómo compararon la exactitud de COMPAS con la de personas sin formación y con la de un modelo de pocas variables, y qué encontraron?
  pregunta: ¿Qué muestran sobre las tasas de falsos positivos y falsos negativos entre acusados negros y blancos, y por qué eso importa para la equidad?
- [notebook] Simula ruedas de reconocimiento con detección de señales y calcula curvas ROC · 3 h · cuaderno: deteccion-senales
  pregunta: ¿Qué cambia en tu curva ROC al mover d prima y qué cambia al mover solo el criterio?
  pregunta: ¿Por qué en las ruedas de reconocimiento la curva ROC solo llega hasta cierta tasa de falsas identificaciones y se compara un área parcial?
- [control] ¿Qué aporta modelar la identificación de testigos como detección de señales frente a contar aciertos?
  clave: Separa la capacidad de discriminar al culpable del inocente (d prima o el área bajo la curva ROC) del criterio de respuesta (qué tan dispuesto está el testigo a elegir). Contar aciertos los mezcla: un procedimiento puede subir aciertos solo porque la gente elige más, también a inocentes. Por eso Wixted y Mickes usan curvas ROC para comparar ruedas.
  criterios: nombra discriminabilidad y criterio; dice que los aciertos los mezclan; menciona las falsas identificaciones; nombra curvas ROC o a Wixted y Mickes
- [caso] Un puntaje de riesgo en una audiencia (caso simulado) — analiza el instrumento y escribe qué le dirías al juez · 60 min
  viñeta: En una audiencia del sistema de responsabilidad penal para adolescentes, la defensa te pide como perito revisar un instrumento automático que clasifica a los jóvenes en «riesgo alto» o «riesgo bajo» de reincidir en dos años. El fabricante asegura que es «igual de preciso para todos»: de los jóvenes clasificados en riesgo alto, el 70 % reincidió, tanto en la localidad A (con mucha presencia policial) como en la B. Sus datos de validación: en A, 500 jóvenes, de los cuales 200 reincidieron; el instrumento marcó en riesgo alto a 140 de los 200 reincidentes y a 60 de los 300 que no reincidieron. En B, 500 jóvenes, de los cuales 100 reincidieron; marcó a 70 de los 100 reincidentes y a 30 de los 400 que no. «Reincidir» se definió como volver a ser capturado. El joven de la audiencia vive en A y fue clasificado en riesgo alto.
  clave: El instrumento sí es igual en dos métricas: valor predictivo positivo de 70 % (140 de 200 marcados en A, 70 de 100 en B) y sensibilidad de 70 % (140 de 200 y 70 de 100). Pero la tasa de falsos positivos es muy distinta: 20 % en A (60 de 300) frente a 7,5 % en B (30 de 400), de modo que un joven de A que no va a reincidir tiene casi tres veces más probabilidad de ser marcado en riesgo alto. No es un error de cálculo: cuando las tasas base difieren (40 % frente a 20 %), no se pueden igualar a la vez el valor predictivo y las tasas de error. Además, la etiqueta mide recaptura y no delito: en una localidad con más presencia policial la misma conducta termina más veces en captura, así que la tasa base de A puede estar inflada por la vigilancia (sesgo en la etiqueta). Al juez le diría: que el puntaje es una frecuencia de grupo y no un hecho sobre este joven; que el 30 % de los marcados en A no reincidió; cuál es la tasa de falsos positivos en su localidad; que la etiqueta tiene un sesgo probable; y que estudios como el de Dressel y Farid muestran que modelos muy simples logran exactitudes parecidas a herramientas comerciales, así que el puntaje no debería ser la base única de una decisión sobre la libertad. Pediría la validación local, las variables que usa y su exactitud global.
  criterios: calcula valor predictivo, sensibilidad y falsos positivos por localidad y muestra que los dos primeros coinciden y el tercero no; explica la incompatibilidad entre igualar el valor predictivo y las tasas de error cuando las tasas base difieren; identifica que usar la recaptura como etiqueta introduce sesgo por la vigilancia; distingue la frecuencia de grupo de una conclusión sobre el individuo; redacta una comunicación al juez clara y limitada, sin que el puntaje sea la base única

## Módulo 7 · De modelo a app
objetivo: Mostrar tu trabajo en una app interactiva.
- [web] Streamlit — guía de inicio · 2 h · url:https://docs.streamlit.io/ · idioma: inglés
  pregunta: ¿Cómo vuelve a ejecutar Streamlit tu script cada vez que el usuario mueve un control, y para qué sirve el almacenamiento en caché?
  pregunta: ¿Qué elementos (deslizadores, gráficas, texto) necesitas para mostrar tu modelo y cómo se publica la app?
- [web] FastAPI — tutorial · 2 h · url:https://fastapi.tiangolo.com/ · opcional · idioma: inglés
  pregunta: ¿Qué ganas al declarar los tipos de los parámetros en FastAPI, en validación de datos y documentación automática?
- [proyecto] App interactiva de tu modelo forense (por ejemplo, ruedas de reconocimiento con detección de señales): parámetros con deslizadores, curvas ROC y una explicación para abogados · 10 h
- [control] Escribe un README que explique el modelo a alguien de psicología sin formación en programación.
  clave: Tarea de escritura. Un buen README dice en palabras simples qué pregunta responde el modelo, cuál es la idea central (por ejemplo, aprender del error de predicción), qué significa cada parámetro con un ejemplo cotidiano, cómo se usa paso a paso y qué no puede concluirse.
  criterios: dice qué pregunta responde; explica los parámetros sin jerga; da instrucciones de uso; aclara los límites del modelo
- [actividad] Postula a Neuromatch Academy (curso en vivo y gratuito de julio; las aplicaciones abren en febrero y marzo) · 2 h · url:https://neuromatch.io/ · idioma: inglés

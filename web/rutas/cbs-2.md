# CBS 2 · Modelos de aprendizaje y decisión
área: CBS, Psicología
serie: CBS
parte: 2
nivel: intermedio
objetivo: Construir, simular y ajustar los modelos clásicos de la conducta: Rescorla-Wagner, aprendizaje por refuerzo, difusión y teoría prospectiva.
requiere: CBS 1 · Datos y estadística para la conducta
fuente: Paideia · armada por Claude (dic 2026)

## Módulo 1 · Modelos de aprendizaje: Rescorla-Wagner
objetivo: Implementar un modelo de aprendizaje asociativo, simularlo y ajustarlo a datos.
- [paper] Rescorla y Wagner (1972), A theory of Pavlovian conditioning: Variations in the effectiveness of reinforcement and nonreinforcement — el capítulo original · 2 h · idioma: inglés
- [paper] Wilson y Collins (2019), Ten simple rules for the computational modeling of behavioral data — eLife, acceso abierto · 2 h · doi:10.7554/eLife.49547 · idioma: inglés
- [libro] Computational Modeling of Cognition and Behavior — capítulos 1 a 3 · 5 h · autor: Simon Farrell y Stephan Lewandowsky · ed: Cambridge University Press · idioma: inglés
- [curso] Neuromatch Academy, Model Types (W1D1) — tutoriales 1 a 3: modelos "qué", "cómo" y "por qué" · 3 h · url:https://compneuro.neuromatch.io/tutorials/W1D1_ModelTypes/student/W1D1_Tutorial1.html · idioma: inglés
- [actividad] Juega con el simulador de Rescorla-Wagner antes de programarlo: adquisición, bloqueo, sobreexpectativa e inhibición · 30 min · lección: rescorla-wagner
- [paper] Daw (2011), Trial-by-trial data analysis using computational models — en Decision Making, Affect, and Learning (Oxford University Press); el tutorial que casi todos los laboratorios dan primero · 3 h · idioma: inglés
- [notebook] Implementa Rescorla-Wagner en Python: simula adquisición, extinción y bloqueo de Kamin · 3 h · cuaderno: rescorla-wagner
- [ejercicio] Ajusta la tasa de aprendizaje (alfa) a datos simulados por máxima verosimilitud y comprueba que la recuperas · 3 h · cuaderno: ajuste-alfa
- [libro] Computational Modeling of Cognition and Behavior — capítulos sobre estimación por máxima verosimilitud · 5 h · autor: Simon Farrell y Stephan Lewandowsky · ed: Cambridge University Press · idioma: inglés
- [repaso] error de predicción, tasa de aprendizaje, bloqueo, extinción, recuperación de parámetros
- [control] ¿Por qué el modelo predice el bloqueo de Kamin y qué no puede explicar?
  clave: Porque el aprendizaje depende del error de predicción compartido: si A ya predice del todo el estímulo incondicionado, al presentar AB no hay error y B no aprende. No explica, entre otros, la inhibición latente, la recuperación espontánea, la renovación por contexto ni el desbloqueo por cambios de sorpresa o atención.
  criterios: nombra el error de predicción compartido; explica que B no aprende porque no hay sorpresa; nombra al menos un fenómeno que no explica; menciona modelos atencionales como Mackintosh o Pearce y Hall

## Módulo 2 · Aprendizaje por refuerzo
objetivo: Pasar del condicionamiento clásico a la elección de acciones.
- [libro] Reinforcement Learning: An Introduction — 2.ª ed., capítulos 1, 2 y 6 · 15 h · autor: Richard S. Sutton y Andrew G. Barto · url:http://incompleteideas.net/book/the-book-2nd.html · idioma: inglés
- [paper] Daw, Gershman, Seymour, Dayan y Dolan (2011), Model-based influences on humans' choices and striatal prediction errors — Neuron · 2 h · doi:10.1016/j.neuron.2011.02.027 · idioma: inglés
- [notebook] Bandido de dos brazos: simula un agente con Q-learning y softmax y recupera sus parámetros · 4 h
- [repaso] valor Q, softmax, exploración y explotación, diferencia temporal, aprendizaje basado en modelo, aprendizaje sin modelo
- [control] ¿Qué diferencia hay entre aprendizaje basado en modelo y sin modelo en la tarea de dos pasos?
  clave: El sin modelo repite lo que fue recompensado sin importar cómo llegó (transición común o rara). El basado en modelo usa el mapa de transiciones: tras una recompensa con transición rara, cambia de elección en el primer paso. La interacción recompensa por tipo de transición en la permanencia los distingue.
  criterios: describe el sin modelo como repetir lo recompensado; describe el basado en modelo como usar las transiciones; nombra transiciones comunes y raras; nombra el análisis de la probabilidad de repetir la elección

## Módulo 3 · Decisiones rápidas: el modelo de difusión
objetivo: Modelar a la vez tiempos de reacción y aciertos.
- [paper] Ratcliff y McKoon (2008), The diffusion decision model: theory and data for two-choice decision tasks — Neural Computation · 3 h · doi:10.1162/neco.2008.12-06-420 · idioma: inglés
- [notebook] Simula un proceso de difusión y mira cómo cambian los tiempos de reacción al mover el umbral y la tasa de deriva · 3 h
- [repaso] tasa de deriva, umbral, tiempo no decisional, intercambio velocidad-precisión
- [control] ¿Qué parámetro cambiarías para modelar a alguien que prioriza la precisión sobre la velocidad?
  clave: En el modelo de difusión, la separación de umbrales (el parámetro a): umbrales más separados piden más evidencia antes de responder, con lo que hay menos errores y tiempos de reacción más largos.
  criterios: nombra el umbral o separación de límites; dice que pide más evidencia; dice que baja los errores y sube el tiempo; distingue del ritmo de deriva

## Módulo 4 · Comparar y falsar modelos
objetivo: Saber cuándo un modelo gana de verdad y cuándo solo ajusta mejor.
- [paper] Palminteri, Wyart y Koechlin (2017), The importance of falsification in computational cognitive modeling — Trends in Cognitive Sciences · 2 h · doi:10.1016/j.tics.2017.03.011 · idioma: inglés
- [libro] Computational Modeling of Cognition and Behavior — capítulos sobre comparación de modelos · 4 h · autor: Simon Farrell y Stephan Lewandowsky · ed: Cambridge University Press · idioma: inglés
- [repaso] AIC, BIC, recuperación de modelos, matriz de confusión de modelos, falsación, simulación posterior
- [control] ¿Por qué un modelo con mejor BIC puede seguir siendo falso según Palminteri y colegas?
  clave: Porque compararlos solo dice cuál ajusta mejor entre los que se probaron, no que sea el verdadero. Un modelo puede ganar por BIC y no reproducir los patrones clave de los datos. Por eso proponen falsar: simular con los parámetros estimados y ver si el modelo genera los efectos que se observan.
  criterios: dice que la comparación es relativa a los modelos probados; menciona que puede no reproducir los datos; nombra la simulación o validación generativa; menciona la recuperación de modelos

## Módulo 5 · Proyecto
objetivo: Comparar modelos con datos simulados.
- [proyecto] Simula datos de un bandido con dos modelos distintos (Q-learning con y sin perseveración), ajústalos y compáralos con AIC o BIC: ¿recuperas el modelo verdadero? · 10 h

## Módulo 6 · Decisión bajo riesgo (opcional)
objetivo: Conocer la teoría prospectiva y sus parámetros.
- [libro] Pensar rápido, pensar despacio — partes III y IV, primero, como entrada · 8 h · autor: Daniel Kahneman · ed: Debate · opcional
- [paper] Kahneman y Tversky (1979), Prospect theory: an analysis of decision under risk — Econometrica · 3 h · doi:10.2307/1914185 · opcional · idioma: inglés
- [repaso] aversión a la pérdida, punto de referencia, ponderación de probabilidades, efecto marco
- [control] ¿Por qué la teoría prospectiva predice que la gente rechaza apuestas justas?
  clave: Por la aversión a la pérdida: perder duele más que ganar lo mismo alegra (la función de valor es más empinada en las pérdidas, más o menos el doble). En una apuesta de mitad y mitad por la misma cantidad, la pérdida pesa más y el valor total es negativo.
  criterios: nombra la aversión a la pérdida; describe la asimetría de la función de valor; menciona el punto de referencia; aplica a la apuesta de mitad y mitad

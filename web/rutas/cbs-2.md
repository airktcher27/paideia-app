# CBS 2 · Modelos de aprendizaje y decisión
área: CBS, Psicología
serie: CBS
parte: 2
nivel: intermedio
objetivo: Construir, simular y ajustar los modelos clásicos de la conducta: Rescorla-Wagner, aprendizaje por refuerzo, difusión y teoría prospectiva.
requiere: CBS 1 · Datos y estadística para la conducta
fuente: Paideia · armada por Claude (dic 2026)
revisada: 2026-12

## Módulo 1 · Modelos de aprendizaje: Rescorla-Wagner
objetivo: Implementar un modelo de aprendizaje asociativo, simularlo y ajustarlo a datos.
- [paper] Rescorla y Wagner (1972), A theory of Pavlovian conditioning: Variations in the effectiveness of reinforcement and nonreinforcement — el capítulo original · 2 h · idioma: inglés
  pregunta: ¿Cómo cambia la fuerza asociativa de un estímulo en un ensayo según la regla del modelo, y qué papel cumplen λ, las tasas de aprendizaje y la suma de las fuerzas de todos los estímulos presentes?
  pregunta: ¿Cómo explica el modelo el bloqueo y la inhibición condicionada a partir de esa suma?
  pregunta: ¿Por qué, según el modelo, la eficacia de un estímulo incondicionado depende de cuánto estaba ya predicho?
  alternativa: Sutton y Barto, Reinforcement Learning: An Introduction, 2.ª ed., capítulo 14 (Psicología), sección sobre el modelo de Rescorla-Wagner; libre en la web de los autores http://incompleteideas.net/book/the-book-2nd.html
  alternativa: Scholarpedia, entrada sobre el modelo de Rescorla-Wagner
- [paper] Wilson y Collins (2019), Ten simple rules for the computational modeling of behavioral data — eLife, acceso abierto · 2 h · doi:10.7554/eLife.49547 · idioma: inglés
  pregunta: ¿Qué es la recuperación de parámetros y por qué los autores piden hacerla antes de recolectar datos?
  pregunta: ¿Qué es la recuperación de modelos (la matriz de confusión) y qué te dice que no te dice la comparación con los datos reales?
  pregunta: ¿Por qué hay que validar el modelo ganador simulando con sus parámetros y comparando con los datos?
- [libro] Computational Modeling of Cognition and Behavior — capítulos 1 a 3 · 5 h · autor: Simon Farrell y Stephan Lewandowsky · ed: Cambridge University Press · idioma: inglés
  pregunta: ¿Por qué una teoría expresada solo con palabras puede quedar ambigua, y qué se gana al escribirla como modelo?
  pregunta: ¿Qué es una función de discrepancia (por ejemplo, el error cuadrático) y cómo la minimiza un algoritmo de búsqueda de parámetros?
  pregunta: ¿Qué problemas de la búsqueda de parámetros, como los mínimos locales, discuten los autores y cómo se enfrentan?
  alternativa: Wilson y Collins (2019), paso anterior de esta ruta: cubre en forma breve y abierta el ciclo de construir, simular y ajustar un modelo
  alternativa: Neuromatch Academy (Computational Neuroscience), tutoriales libres en Python sobre ajuste de modelos (model fitting)
- [curso] Neuromatch Academy, Model Types (W1D1) — tutoriales 1 a 3: modelos "qué", "cómo" y "por qué" · 3 h · url:https://compneuro.neuromatch.io/tutorials/W1D1_ModelTypes/student/W1D1_Tutorial1.html · idioma: inglés
  pregunta: ¿Qué pregunta responde un modelo «qué», uno «cómo» y uno «por qué», según el ejemplo de los tutoriales?
  pregunta: ¿Por qué un buen ajuste descriptivo (un modelo «qué») no explica el mecanismo que produce los datos?
- [actividad] Juega con el simulador de Rescorla-Wagner antes de programarlo: adquisición, bloqueo, sobreexpectativa e inhibición · 30 min · lección: rescorla-wagner
- [paper] Daw (2011), Trial-by-trial data analysis using computational models — en Decision Making, Affect, and Learning (Oxford University Press); el tutorial que casi todos los laboratorios dan primero · 3 h · idioma: inglés
  pregunta: ¿Cómo se calcula la verosimilitud de las elecciones de un participante, ensayo por ensayo, con un modelo de aprendizaje y una regla softmax?
  pregunta: ¿Qué opciones discute el capítulo para pasar de los parámetros individuales al grupo, y qué supone cada una?
  alternativa: Zhang, Lengersdorff, Mikus, Gläscher y Lamm (2020), Using reinforcement learning models in social neuroscience: frameworks, pitfalls and suggestions of best practices, en Social Cognitive and Affective Neuroscience; tutorial de buenas prácticas de acceso abierto
- [notebook] Implementa Rescorla-Wagner en Python: simula adquisición, extinción y bloqueo de Kamin · 3 h · cuaderno: rescorla-wagner
  pregunta: ¿Qué forma tiene la curva de adquisición que simulaste y cómo cambia al subir o bajar la tasa de aprendizaje?
  pregunta: ¿Por qué en tu simulación del bloqueo el estímulo B casi no gana fuerza asociativa, y qué pasaría si A no hubiera llegado a la asíntota?
  pregunta: ¿Qué predice el modelo sobre la extinción, y qué fenómeno real de la extinción, como la recuperación espontánea, no reproduce?
- [ejercicio] Ajusta la tasa de aprendizaje (alfa) a datos simulados por máxima verosimilitud y comprueba que la recuperas · 3 h · cuaderno: ajuste-alfa
- [libro] Computational Modeling of Cognition and Behavior — capítulos sobre estimación por máxima verosimilitud · 5 h · autor: Simon Farrell y Stephan Lewandowsky · ed: Cambridge University Press · idioma: inglés
  pregunta: ¿Qué es la función de verosimilitud y por qué se trabaja con su logaritmo negativo al estimar parámetros?
  pregunta: ¿Qué diferencia hay entre ajustar por mínimos cuadrados y por máxima verosimilitud?
  pregunta: ¿Cómo se estima la incertidumbre de un parámetro a partir de la forma de la verosimilitud cerca del máximo?
  alternativa: Neuromatch Academy (Computational Neuroscience), tutorial libre de regresión por máxima verosimilitud dentro de los tutoriales de ajuste de modelos
- [repaso] error de predicción, tasa de aprendizaje, bloqueo, extinción, recuperación de parámetros
- [control] ¿Por qué el modelo predice el bloqueo de Kamin y qué no puede explicar?
  clave: Porque el aprendizaje depende del error de predicción compartido: si A ya predice del todo el estímulo incondicionado, al presentar AB no hay error y B no aprende. No explica, entre otros, la inhibición latente, la recuperación espontánea, la renovación por contexto ni el desbloqueo por cambios de sorpresa o atención.
  criterios: nombra el error de predicción compartido; explica que B no aprende porque no hay sorpresa; nombra al menos un fenómeno que no explica; menciona modelos atencionales como Mackintosh o Pearce y Hall

## Módulo 2 · Aprendizaje por refuerzo
objetivo: Pasar del condicionamiento clásico a la elección de acciones.
- [libro] Reinforcement Learning: An Introduction — 2.ª ed., capítulos 1, 2 y 6 · 15 h · autor: Richard S. Sutton y Andrew G. Barto · url:http://incompleteideas.net/book/the-book-2nd.html · idioma: inglés
  pregunta: ¿Qué es el dilema entre exploración y explotación y cómo lo manejan los métodos ε-voraces y de selección suave en el bandido de varios brazos?
  pregunta: ¿Cómo se actualiza de forma incremental el valor de una acción, y qué cambia si el tamaño del paso es constante (problemas no estacionarios)?
  pregunta: ¿Qué es el error de diferencia temporal y en qué se diferencian Sarsa y Q-learning?
- [paper] Daw, Gershman, Seymour, Dayan y Dolan (2011), Model-based influences on humans' choices and striatal prediction errors — Neuron · 2 h · doi:10.1016/j.neuron.2011.02.027 · idioma: inglés
  pregunta: ¿Cómo está construida la tarea de dos pasos y por qué permite separar la conducta basada en modelo de la conducta sin modelo?
  pregunta: ¿Qué encontraron en las elecciones y en las señales de error de predicción del estriado, y por qué eso cuestiona la idea de que el estriado solo refleja aprendizaje sin modelo?
- [notebook] Bandido de dos brazos: simula un agente con Q-learning y softmax y recupera sus parámetros · 4 h
  pregunta: ¿Qué hace la temperatura inversa (β) del softmax con las elecciones de tu agente cuando la subes o la bajas?
  pregunta: ¿Qué tan bien recuperaste α y β, y en qué zonas de valores empeoró la recuperación?
- [repaso] valor Q, softmax, exploración y explotación, diferencia temporal, aprendizaje basado en modelo, aprendizaje sin modelo
- [control] ¿Qué diferencia hay entre aprendizaje basado en modelo y sin modelo en la tarea de dos pasos?
  clave: El sin modelo repite lo que fue recompensado sin importar cómo llegó (transición común o rara). El basado en modelo usa el mapa de transiciones: tras una recompensa con transición rara, cambia de elección en el primer paso. La interacción recompensa por tipo de transición en la permanencia los distingue.
  criterios: describe el sin modelo como repetir lo recompensado; describe el basado en modelo como usar las transiciones; nombra transiciones comunes y raras; nombra el análisis de la probabilidad de repetir la elección
- [caso] La tasa de aprendizaje que no se deja estimar (caso simulado) — di por qué α no se identifica y qué cambiarías en la tarea y en el análisis · 50 min
  viñeta: Una tesista ajusta un modelo de Rescorla-Wagner con regla softmax (α y β por participante, máxima verosimilitud) a 30 personas con ansiedad alta y 30 con ansiedad baja. La tarea es un bandido de dos opciones con 60 ensayos, probabilidades de recompensa fijas de 0,8 y 0,2 y sin reversiones; casi todos eligen la mejor opción desde el ensayo 15. Obtiene un α medio de 0,42 en ansiedad alta y de 0,61 en ansiedad baja (p = 0,03) y quiere concluir que la ansiedad enlentece el aprendizaje. Al revisar: 14 de los 60 α quedaron pegados a los límites (0,01 o 1), la correlación entre α y β estimados es de −0,68 y, al simular 200 agentes con parámetros conocidos y volver a ajustarlos, la correlación entre α verdadero y recuperado es de 0,24 (para β, 0,81). En varios participantes la verosimilitud es casi plana para α entre 0,2 y 0,9.
  clave: α no está identificado con este diseño. Sin reversiones y con contingencias estables, la tasa de aprendizaje solo influye en los primeros ensayos; después los valores se estabilizan y las elecciones casi no dependen de ella. Además α y β se compensan (aprender rápido con elecciones ruidosas se parece a aprender lento con elecciones más deterministas), de ahí la correlación negativa, la verosimilitud plana y los valores en los límites. Con una recuperación de 0,24, la diferencia entre grupos puede venir de β, del ruido de estimación o de cómo se reparten los participantes en los límites; no se puede leer como diferencia en aprendizaje. Lo que haría: no reportar esa conclusión; rediseñar con más ensayos, varias reversiones y probabilidades menos extremas, y repetir la recuperación de parámetros con el diseño nuevo antes de recolectar; usar un modelo jerárquico o priors débiles que estabilicen α; mirar el perfil de verosimilitud y reportar la incertidumbre; y comparar los grupos en ambos parámetros y en medidas sin modelo (por ejemplo, cambiar de opción tras perder) en lugar de α solo.
  criterios: explica por qué la tarea informa poco sobre α (sin reversiones, aprendizaje que se estabiliza pronto); nombra el intercambio entre α y β y lo liga a la correlación negativa y a la verosimilitud plana; usa la mala recuperación para decir que la diferencia entre grupos no es interpretable; propone cambios concretos de diseño y repetir la recuperación antes de recolectar; propone una salida de análisis como un modelo jerárquico, priors o el perfil de verosimilitud

## Módulo 3 · Decisiones rápidas: el modelo de difusión
objetivo: Modelar a la vez tiempos de reacción y aciertos.
- [paper] Ratcliff y McKoon (2008), The diffusion decision model: theory and data for two-choice decision tasks — Neural Computation · 3 h · doi:10.1162/neco.2008.12-06-420 · idioma: inglés
  pregunta: ¿Qué representan la tasa de deriva, la separación de umbrales, el punto de partida y el tiempo no decisional?
  pregunta: ¿Por qué el modelo debe explicar las distribuciones completas de tiempos de reacción de aciertos y de errores, y no solo las medias?
  pregunta: ¿Para qué se agrega variabilidad entre ensayos en la deriva y en el punto de partida, y qué patrones de errores rápidos o lentos explica cada una?
- [notebook] Simula un proceso de difusión y mira cómo cambian los tiempos de reacción al mover el umbral y la tasa de deriva · 3 h
  pregunta: ¿Qué le pasó a la distribución de tiempos de reacción, y en especial a su cola derecha, al subir el umbral?
  pregunta: ¿Cómo distinguirías, con aciertos y tiempos, a una persona más cautelosa de una que procesa peor la información?
- [repaso] tasa de deriva, umbral, tiempo no decisional, intercambio velocidad-precisión
- [control] ¿Qué parámetro cambiarías para modelar a alguien que prioriza la precisión sobre la velocidad?
  clave: En el modelo de difusión, la separación de umbrales (el parámetro a): umbrales más separados piden más evidencia antes de responder, con lo que hay menos errores y tiempos de reacción más largos.
  criterios: nombra el umbral o separación de límites; dice que pide más evidencia; dice que baja los errores y sube el tiempo; distingue del ritmo de deriva

## Módulo 4 · Comparar y falsar modelos
objetivo: Saber cuándo un modelo gana de verdad y cuándo solo ajusta mejor.
- [paper] Palminteri, Wyart y Koechlin (2017), The importance of falsification in computational cognitive modeling — Trends in Cognitive Sciences · 2 h · doi:10.1016/j.tics.2017.03.011 · idioma: inglés
  pregunta: ¿Qué diferencia hay entre comparar modelos por su ajuste y falsarlos por su desempeño generativo?
  pregunta: ¿Por qué un criterio como el BIC no garantiza que el modelo elegido reproduzca los efectos que interesan?
  pregunta: ¿Qué recomiendan hacer antes de interpretar los parámetros del modelo ganador?
  alternativa: Wilson y Collins (2019), en el módulo 1: sus reglas sobre recuperación de modelos y validación del modelo ganador con simulaciones (eLife, acceso abierto)
- [libro] Computational Modeling of Cognition and Behavior — capítulos sobre comparación de modelos · 4 h · autor: Simon Farrell y Stephan Lewandowsky · ed: Cambridge University Press · idioma: inglés
  pregunta: ¿Por qué la bondad de ajuste sola favorece al modelo más flexible, y cómo lo corrigen el AIC y el BIC?
  pregunta: ¿Qué intenta estimar el AIC y qué el BIC, y por qué pueden elegir modelos distintos con los mismos datos?
  pregunta: ¿Por qué la flexibilidad de un modelo no depende solo de su número de parámetros?
  alternativa: An Introduction to Statistical Learning, capítulos 5 y 6 (validación cruzada y selección de modelos), libre en https://www.statlearning.com/
- [repaso] AIC, BIC, recuperación de modelos, matriz de confusión de modelos, falsación, simulación posterior
- [control] ¿Por qué un modelo con mejor BIC puede seguir siendo falso según Palminteri y colegas?
  clave: Porque compararlos solo dice cuál ajusta mejor entre los que se probaron, no que sea el verdadero. Un modelo puede ganar por BIC y no reproducir los patrones clave de los datos. Por eso proponen falsar: simular con los parámetros estimados y ver si el modelo genera los efectos que se observan.
  criterios: dice que la comparación es relativa a los modelos probados; menciona que puede no reproducir los datos; nombra la simulación o validación generativa; menciona la recuperación de modelos
- [caso] El modelo de nueve parámetros que «ajusta mejor» (caso simulado) — revisa la comparación, recalcula los criterios y di qué modelo defenderías y con qué pruebas adicionales · 50 min
  viñeta: Un estudiante compara tres modelos anidados en un bandido con 25 participantes y 200 ensayos cada uno, ajustando por separado a cada participante. M1: Rescorla-Wagner con softmax, 2 parámetros. M2: tasas de aprendizaje distintas para ganancias y pérdidas más un parámetro de perseveración, 4 parámetros. M3: M2 más cinco parámetros que dejan cambiar la tasa de aprendizaje en cada uno de los cinco bloques, 9 parámetros. Reporta la suma del logaritmo negativo de la verosimilitud sobre los 25 participantes: M1 = 2900, M2 = 2840 y M3 = 2800. Concluye que M3 es el mejor porque «ajusta mejor» y que la gente cambia su forma de aprender en cada bloque. No hizo validación cruzada ni simulaciones con los parámetros estimados.
  clave: Con modelos anidados la verosimilitud cruda siempre favorece al más complejo, así que «ajusta mejor» no dice nada; hay que penalizar la flexibilidad. Los parámetros totales son 50, 100 y 225. AIC = 2k + 2·NLL da M1 = 5900, M2 = 5880 y M3 = 6050. BIC = k·ln(200) + 2·NLL (ln 200 ≈ 5,30) da cerca de 6065, 6210 y 6792. M3 pierde con los dos criterios. Entre M1 y M2 los criterios discrepan: el AIC prefiere M2 por 20 puntos y el BIC prefiere M1 por unos 145, porque el BIC castiga más cada parámetro con 200 ensayos por persona; la evidencia para M2 depende entonces del criterio. Lo que haría: validación cruzada dejando bloques fuera (ajustar con cuatro bloques y predecir el quinto); recuperación de modelos (simular con cada modelo y ver si el procedimiento elige el verdadero) para saber qué criterio distingue M1 de M2 con este diseño; y falsación al estilo de Palminteri y colegas: simular con los parámetros de cada modelo y ver si reproduce efectos clave, como la asimetría tras ganar o perder. La idea de que la gente cambia de forma de aprender por bloque no se sostiene.
  criterios: señala que la verosimilitud cruda favorece siempre al modelo anidado más complejo; calcula bien el AIC y el BIC con el número total de parámetros; nota que el AIC y el BIC discrepan entre M1 y M2 y explica por qué; propone validación cruzada y recuperación de modelos; propone simulaciones generativas para falsar antes de interpretar

## Módulo 5 · Proyecto
objetivo: Comparar modelos con datos simulados.
- [proyecto] Simula datos de un bandido con dos modelos distintos (Q-learning con y sin perseveración), ajústalos y compáralos con AIC o BIC: ¿recuperas el modelo verdadero? · 10 h

## Módulo 6 · Decisión bajo riesgo (opcional)
objetivo: Conocer la teoría prospectiva y sus parámetros.
- [libro] Pensar rápido, pensar despacio — partes III y IV, primero, como entrada · 8 h · autor: Daniel Kahneman · ed: Debate · opcional
  pregunta: ¿Qué es la aversión a la pérdida y cómo cambia una decisión según la misma opción se presente como ganancia o como pérdida?
  pregunta: ¿Por qué Kahneman dice que la teoría de la utilidad de Bernoulli olvida el punto de referencia?
- [paper] Kahneman y Tversky (1979), Prospect theory: an analysis of decision under risk — Econometrica · 3 h · doi:10.2307/1914185 · opcional · idioma: inglés
  pregunta: ¿Qué son el efecto de certeza y el efecto de reflejo, y por qué contradicen la teoría de la utilidad esperada?
  pregunta: ¿Qué forma tienen la función de valor y la función de ponderación de las probabilidades?
- [repaso] aversión a la pérdida, punto de referencia, ponderación de probabilidades, efecto marco
- [control] ¿Por qué la teoría prospectiva predice que la gente rechaza apuestas justas?
  clave: Por la aversión a la pérdida: perder duele más que ganar lo mismo alegra (la función de valor es más empinada en las pérdidas, más o menos el doble). En una apuesta de mitad y mitad por la misma cantidad, la pérdida pesa más y el valor total es negativo.
  criterios: nombra la aversión a la pérdida; describe la asimetría de la función de valor; menciona el punto de referencia; aplica a la apuesta de mitad y mitad

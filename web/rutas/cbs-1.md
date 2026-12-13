# CBS 1 · Datos y estadística para la conducta
área: CBS, Psicología
serie: CBS
parte: 1
nivel: inicial
objetivo: Manejar datos de conducta en Python, entender la estadística como modelado y diseñar estudios que se puedan replicar.
fuente: Paideia · armada por Claude (dic 2026)
revisada: 2026-12

Primera de cuatro partes de ciencia computacional del comportamiento. La programación general (CS50, Git, la web) está en la serie de Programación; aquí se usa Python para hacer ciencia.

## Módulo 1 · Python científico
objetivo: Cargar, limpiar, resumir y graficar datos de conducta sin buscar cada línea en internet.
- [libro] Python for Data Analysis, 3.ª ed. — capítulos 4 (NumPy) y 5 (pandas), gratis en la web del autor · 4 h · autor: Wes McKinney · url:https://wesmckinney.com/book/ · idioma: inglés
  pregunta: ¿Qué es un ndarray de NumPy y en qué se diferencia de una lista de Python en tipos de datos y en operaciones?
  pregunta: ¿Qué diferencia hay entre una Series y un DataFrame de pandas, y qué papel cumple el índice al alinear o combinar datos?
  pregunta: ¿Cómo seleccionas las filas que cumplen una condición (indexación booleana) y en qué se diferencian loc e iloc?
- [libro] Python Data Science Handbook — capítulo 4, visualización con Matplotlib · 2 h · autor: Jake VanderPlas · url:https://jakevdp.github.io/PythonDataScienceHandbook/ · idioma: inglés
  pregunta: ¿Qué diferencia hay entre la interfaz de pyplot (estilo MATLAB) y la interfaz orientada a objetos (figura y ejes) de Matplotlib, y cuándo conviene cada una?
  pregunta: ¿Qué tipo de gráfica elegirías para comparar la distribución de tiempos de reacción entre condiciones y por qué?
- [ejercicio] Con una base pública de tiempos de reacción, calcula media, mediana y desviación por condición y haz un histograma por condición · 2 h · cuaderno: tiempos-reaccion
- [repaso] array, DataFrame, groupby, merge, vectorizar
- [control] ¿Por qué conviene vectorizar en NumPy en lugar de recorrer listas con for?
  clave: Porque las operaciones de NumPy corren en código compilado sobre arreglos de un solo tipo guardados juntos en memoria, sin el costo de interpretar cada vuelta del for en Python; suelen ser decenas o cientos de veces más rápidas y el código queda más corto y cercano a la notación matemática.
  criterios: dice que corre en código compilado; menciona el costo del intérprete por vuelta; menciona la memoria contigua o el tipo único; dice que el código queda más claro

## Módulo 2 · Estadística desde cero
objetivo: Entender la estadística básica sin recetas.
- [libro] Statistical Thinking for the 21st Century — capítulos 1 a 10 · 12 h · autor: Russell A. Poldrack · url:https://statsthinking21.org/ · idioma: inglés
  pregunta: ¿Qué quiere decir que hacer estadística es ajustar modelos a los datos, y cómo se ve eso en el modelo más simple, la media?
  pregunta: ¿Qué es la distribución muestral de un estadístico y qué relación tiene con el error estándar y el teorema del límite central?
  pregunta: ¿Por qué el libro pide reportar tamaños del efecto e intervalos además del valor p, y qué es la potencia estadística?
- [libro] El cerebro matemático — como lectura de fondo sobre cómo el cerebro maneja números · 5 h · autor: Stanislas Dehaene · ed: Siglo XXI · isbn:9789876296212 · opcional
  pregunta: ¿Qué evidencia presenta Dehaene de que los bebés y algunos animales tienen un sentido aproximado del número?
- [repaso] distribución, media, varianza, muestreo, error estándar, intervalo de confianza, valor p, tamaño del efecto, potencia
- [control] ¿Qué dice y qué no dice un valor p?
  clave: Dice qué tan probable sería obtener datos tan extremos o más si la hipótesis nula fuera cierta. No dice la probabilidad de que la hipótesis nula sea cierta, ni el tamaño ni la importancia del efecto, ni la probabilidad de replicar el resultado.
  criterios: define el valor p como probabilidad de los datos dado H0; dice que no es la probabilidad de H0; dice que no mide el tamaño del efecto; menciona la declaración de la ASA o un error común
- [caso] El entrenamiento atencional que «no sirvió» (caso simulado) — di qué prueba se usó mal, cuál usarías y qué conclusión se puede sacar · 40 min
  viñeta: Un estudiante de semillero quiere saber si dos semanas de un videojuego de atención reducen el tiempo de reacción en una tarea de búsqueda visual. Mide a las mismas 20 personas antes y después del entrenamiento; no hay grupo control. Antes: media 548 ms (DE 80). Después: media 526 ms (DE 76). Compara las dos columnas con una prueba t para muestras independientes, obtiene t(38) = 0,89 y p = 0,38, y concluye que «el entrenamiento no tiene ningún efecto». En su base, la desviación estándar de las diferencias individuales (antes menos después) es de 30 ms y casi todos bajaron su tiempo.
  clave: La prueba está mal elegida: son las mismas personas medidas dos veces, las medidas están muy correlacionadas (aquí cerca de 0,93) y corresponde una prueba t para muestras relacionadas sobre las diferencias. Con diferencia media de 22 ms, DE de las diferencias de 30 y n = 20, el error estándar es 30/√20 ≈ 6,7 y t(19) ≈ 3,28, p ≈ 0,004 (IC 95 % de la diferencia, más o menos de 8 a 36 ms). La prueba independiente metió en el error la variación entre personas (unas son mucho más rápidas que otras) y por eso perdió casi toda la potencia. Además, un p = 0,38 nunca habría probado que no hay efecto. Pero tampoco se puede atribuir la mejora al videojuego: sin grupo control, bajar 22 ms puede ser práctica con la tarea, expectativas o simple paso del tiempo. Lo que haría: reportar la prueba pareada con el intervalo y un tamaño del efecto, decir que la conclusión causal no se sostiene y diseñar un estudio con un grupo control activo (otro videojuego) asignado al azar, preregistrado y con cálculo de potencia.
  criterios: identifica que son medidas repetidas y propone la prueba pareada; explica que la prueba independiente mete la variación entre personas en el error y pierde potencia; calcula o estima bien el t pareado; señala que un p alto no prueba ausencia de efecto; señala la falta de grupo control y propone un diseño aleatorizado

## Módulo 3 · Estadística como modelado
objetivo: Pensar en modelos generativos antes que en pruebas sueltas.
- [video] Statistical Rethinking 2025 — clases 1 a 4, con el material del curso en GitHub · 6 h · autor: Richard McElreath · url:https://github.com/rmcelreath/stat_rethinking_2025 · idioma: inglés
  pregunta: ¿Por qué McElreath compara los modelos estadísticos con gólems y qué implica eso para usarlos con cuidado?
  pregunta: ¿Cómo se pasa de contar las formas en que pudieron producirse los datos a una distribución posterior, en el ejemplo de lanzar el globo terráqueo?
  pregunta: ¿Por qué el curso pide pensar el modelo causal (el DAG) antes de elegir el modelo estadístico?
- [libro] Statistical Rethinking, 2.ª ed. — capítulos 1 a 4, si quieres profundizar · 6 h · autor: Richard McElreath · opcional · idioma: inglés
  pregunta: ¿Cómo se construye el modelo lineal de estatura y peso del capítulo 4, y para qué sirve simular desde los priors antes de ver los datos?
  alternativa: Think Bayes, 2.ª ed., de Allen B. Downey: introducción libre a la inferencia bayesiana en Python https://allendowney.github.io/ThinkBayes2/
  alternativa: Las clases grabadas y el material del curso Statistical Rethinking 2025 (paso anterior), que siguen el libro capítulo a capítulo https://github.com/rmcelreath/stat_rethinking_2025
- [ejercicio] Simula datos de un experimento de dos condiciones con un efecto conocido y comprueba si tu análisis lo recupera · 2 h
- [repaso] modelo generativo, distribución posterior, verosimilitud, confusor, DAG
- [control] Explica con tus palabras qué es un modelo generativo y por qué conviene simular antes de analizar.
  clave: Es un modelo que describe cómo se producen los datos: con unos parámetros, puede generar datos falsos parecidos a los reales. Simular antes deja comprobar que el análisis recupera los parámetros verdaderos, ver si el diseño tiene poder y entender qué patrones predice el modelo.
  criterios: dice que el modelo puede generar datos; menciona los parámetros; nombra la recuperación de parámetros; nombra otra ventaja como poder o predicciones
- [caso] La app de meditación y la ansiedad (caso simulado) — dibuja el DAG, di qué confunde el resultado y qué análisis o diseño harías · 45 min
  viñeta: Una encuesta en una universidad compara a 200 estudiantes que usan una app de meditación con 200 que no la usan. Tienen ansiedad alta (GAD-7 de 10 o más) el 30 % de los usuarios (60 de 200) y el 45 % de los no usuarios (90 de 200), y el informe concluye que la app reduce la ansiedad. La encuesta también preguntó si el estudiante trabaja además de estudiar. Entre los 200 que trabajan, 40 usan la app (20 con ansiedad alta) y 160 no la usan (80 con ansiedad alta). Entre los 200 que no trabajan, 160 usan la app (40 con ansiedad alta) y 40 no la usan (10 con ansiedad alta).
  clave: Trabajar es un confusor: hace más probable la ansiedad alta y menos probable usar la app (quien trabaja tiene menos tiempo), así que abre un camino no causal entre la app y la ansiedad. DAG: trabajo → uso de la app, trabajo → ansiedad, y la flecha app → ansiedad es la que se quiere estimar. Al estratificar, la diferencia desaparece: entre quienes trabajan, 50 % de ansiedad alta en usuarios (20 de 40) y en no usuarios (80 de 160); entre quienes no trabajan, 25 % en ambos (40 de 160 y 10 de 40). Los 15 puntos de diferencia del total salen de la composición de los grupos: los usuarios son sobre todo estudiantes que no trabajan. Ajustar por trabajo es correcto porque es anterior al uso de la app y no consecuencia de ella (no se ajusta por mediadores ni colisionadores). Con datos transversales quedan además otros confusores no medidos (ingresos, carga académica) y la posible causalidad inversa (quien está muy ansioso puede dejar la app). Lo que haría: reportar el análisis estratificado o una regresión logística con trabajo como covariable, explicitar el DAG con sus supuestos y, para la pregunta causal, proponer un ensayo aleatorizado (app frente a lista de espera o app control) con medida antes y después.
  criterios: dibuja un DAG con el trabajo como causa común del uso de la app y de la ansiedad; calcula las tasas por estrato y muestra que la diferencia desaparece; explica por qué el total engaña (composición de los grupos); justifica que se ajusta por un confusor previo y no por un mediador o colisionador; nombra otros confusores o la causalidad inversa y propone un diseño aleatorizado

## Módulo 4 · Ciencia abierta y replicabilidad
objetivo: Saber por qué muchos resultados no se replican y cómo evitarlo.
- [paper] Simmons, Nelson y Simonsohn (2011), False-positive psychology — Psychological Science · 1 h · doi:10.1177/0956797611417632 · idioma: inglés
  pregunta: ¿Qué decisiones flexibles del análisis simulan los autores y qué le pasa a la tasa de falsos positivos cuando se combinan?
  pregunta: ¿Qué muestra el estudio de la canción que supuestamente hace más joven a quien la escucha, y por qué lo incluyen?
  pregunta: ¿Qué requisitos proponen para los autores y qué pautas para los revisores?
- [paper] Open Science Collaboration (2015), Estimating the reproducibility of psychological science — Science · 1 h · doi:10.1126/science.aac4716 · idioma: inglés
  pregunta: ¿Cómo eligieron y llevaron a cabo las réplicas, y con qué indicadores decidieron si un resultado se había replicado?
  pregunta: ¿Qué pasó con los tamaños del efecto de las réplicas frente a los originales, y qué rasgos del estudio original predecían mejor la replicación?
  alternativa: Página del Reproducibility Project: Psychology en el Open Science Framework, con los datos, materiales e informes de cada réplica
- [web] Open Science Framework — cómo preregistrar un estudio · 1 h · url:https://osf.io/ · idioma: inglés
  pregunta: ¿Qué debe contener un preregistro (hipótesis, diseño, muestra, exclusiones, análisis) y qué plantillas ofrece OSF?
  pregunta: ¿Qué diferencia hay entre un preregistro y un informe registrado (registered report)?
- [repaso] grados de libertad del investigador, p-hacking, preregistro, replicación, poder estadístico
- [control] ¿Qué son los grados de libertad del investigador y cómo los limita un preregistro?
  clave: Son las muchas decisiones que se pueden tomar al analizar (qué excluir, qué variables, cuándo dejar de recolectar, qué prueba usar) y que, elegidas mirando los datos, inflan los falsos positivos. El preregistro fija hipótesis, diseño y análisis antes de ver los datos y separa lo confirmatorio de lo exploratorio.
  criterios: da ejemplos de decisiones analíticas; dice que inflan los falsos positivos; dice que el preregistro las fija antes de ver los datos; distingue confirmatorio y exploratorio

## Módulo 5 · Proyecto
objetivo: Un análisis completo y reproducible.
- [proyecto] Análisis reproducible de una base pública de psicología (OSF o una de OPAL): limpieza, descripción, tres gráficas y una pregunta respondida, en un cuaderno con README en GitHub · 12 h

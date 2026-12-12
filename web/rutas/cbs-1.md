# CBS 1 · Datos y estadística para la conducta
área: CBS, Psicología
serie: CBS
parte: 1
nivel: inicial
objetivo: Manejar datos de conducta en Python, entender la estadística como modelado y diseñar estudios que se puedan replicar.
fuente: Paideia · armada por Claude (dic 2026)

Primera de cuatro partes de ciencia computacional del comportamiento. La programación general (CS50, Git, la web) está en la serie de Programación; aquí se usa Python para hacer ciencia.

## Módulo 1 · Python científico
objetivo: Cargar, limpiar, resumir y graficar datos de conducta sin buscar cada línea en internet.
- [libro] Python for Data Analysis, 3.ª ed. — capítulos 4 (NumPy) y 5 (pandas), gratis en la web del autor · 4 h · autor: Wes McKinney · url:https://wesmckinney.com/book/ · idioma: inglés
- [libro] Python Data Science Handbook — capítulo 4, visualización con Matplotlib · 2 h · autor: Jake VanderPlas · url:https://jakevdp.github.io/PythonDataScienceHandbook/ · idioma: inglés
- [ejercicio] Con una base pública de tiempos de reacción, calcula media, mediana y desviación por condición y haz un histograma por condición · 2 h · cuaderno: tiempos-reaccion
- [repaso] array, DataFrame, groupby, merge, vectorizar
- [control] ¿Por qué conviene vectorizar en NumPy en lugar de recorrer listas con for?
  clave: Porque las operaciones de NumPy corren en código compilado sobre arreglos de un solo tipo guardados juntos en memoria, sin el costo de interpretar cada vuelta del for en Python; suelen ser decenas o cientos de veces más rápidas y el código queda más corto y cercano a la notación matemática.
  criterios: dice que corre en código compilado; menciona el costo del intérprete por vuelta; menciona la memoria contigua o el tipo único; dice que el código queda más claro

## Módulo 2 · Estadística desde cero
objetivo: Entender la estadística básica sin recetas.
- [libro] Statistical Thinking for the 21st Century — capítulos 1 a 10 · 12 h · autor: Russell A. Poldrack · url:https://statsthinking21.org/ · idioma: inglés
- [libro] El cerebro matemático — como lectura de fondo sobre cómo el cerebro maneja números · 5 h · autor: Stanislas Dehaene · ed: Siglo XXI · isbn:9789876296212 · opcional
- [repaso] distribución, media, varianza, muestreo, error estándar, intervalo de confianza, valor p, tamaño del efecto, potencia
- [control] ¿Qué dice y qué no dice un valor p?
  clave: Dice qué tan probable sería obtener datos tan extremos o más si la hipótesis nula fuera cierta. No dice la probabilidad de que la hipótesis nula sea cierta, ni el tamaño ni la importancia del efecto, ni la probabilidad de replicar el resultado.
  criterios: define el valor p como probabilidad de los datos dado H0; dice que no es la probabilidad de H0; dice que no mide el tamaño del efecto; menciona la declaración de la ASA o un error común

## Módulo 3 · Estadística como modelado
objetivo: Pensar en modelos generativos antes que en pruebas sueltas.
- [video] Statistical Rethinking 2025 — clases 1 a 4, con el material del curso en GitHub · 6 h · autor: Richard McElreath · url:https://github.com/rmcelreath/stat_rethinking_2025 · idioma: inglés
- [libro] Statistical Rethinking, 2.ª ed. — capítulos 1 a 4, si quieres profundizar · 6 h · autor: Richard McElreath · opcional · idioma: inglés
- [ejercicio] Simula datos de un experimento de dos condiciones con un efecto conocido y comprueba si tu análisis lo recupera · 2 h
- [repaso] modelo generativo, distribución posterior, verosimilitud, confusor, DAG
- [control] Explica con tus palabras qué es un modelo generativo y por qué conviene simular antes de analizar.
  clave: Es un modelo que describe cómo se producen los datos: con unos parámetros, puede generar datos falsos parecidos a los reales. Simular antes deja comprobar que el análisis recupera los parámetros verdaderos, ver si el diseño tiene poder y entender qué patrones predice el modelo.
  criterios: dice que el modelo puede generar datos; menciona los parámetros; nombra la recuperación de parámetros; nombra otra ventaja como poder o predicciones

## Módulo 4 · Ciencia abierta y replicabilidad
objetivo: Saber por qué muchos resultados no se replican y cómo evitarlo.
- [paper] Simmons, Nelson y Simonsohn (2011), False-positive psychology — Psychological Science · 1 h · doi:10.1177/0956797611417632 · idioma: inglés
- [paper] Open Science Collaboration (2015), Estimating the reproducibility of psychological science — Science · 1 h · doi:10.1126/science.aac4716 · idioma: inglés
- [web] Open Science Framework — cómo preregistrar un estudio · 1 h · url:https://osf.io/ · idioma: inglés
- [repaso] grados de libertad del investigador, p-hacking, preregistro, replicación, poder estadístico
- [control] ¿Qué son los grados de libertad del investigador y cómo los limita un preregistro?
  clave: Son las muchas decisiones que se pueden tomar al analizar (qué excluir, qué variables, cuándo dejar de recolectar, qué prueba usar) y que, elegidas mirando los datos, inflan los falsos positivos. El preregistro fija hipótesis, diseño y análisis antes de ver los datos y separa lo confirmatorio de lo exploratorio.
  criterios: da ejemplos de decisiones analíticas; dice que inflan los falsos positivos; dice que el preregistro las fija antes de ver los datos; distingue confirmatorio y exploratorio

## Módulo 5 · Proyecto
objetivo: Un análisis completo y reproducible.
- [proyecto] Análisis reproducible de una base pública de psicología (OSF o una de OPAL): limpieza, descripción, tres gráficas y una pregunta respondida, en un cuaderno con README en GitHub · 12 h

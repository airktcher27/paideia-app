# Decisiones

Cada decisión con su porqué, para no volver a discutirla sin necesidad. Las más nuevas arriba.

## Psicología en diez partes (dic 2026, v0.5.0)

- **Psicología tiene 10 partes; las demás series siguen con 4.** Cuatro partes no alcanzaban para cubrir a fondo la clínica psicodinámica (Freud, Klein, relaciones objetales, self, intersubjetividad, Grupo de Boston, técnica, modelos breves y para la personalidad), la humanista y existencial, y la terapia de pareja, familia y grupos, más un panorama breve de otros enfoques y la especialización forense. Por eso cada serie declara cuántas partes tiene en `semillas.js`.
- **Las partes 1 y 2 conservan su número** (el usuario ya las tenía agregadas y con archivos); la antigua parte 3 (técnica) pasa a ser la 5 y la forense, de la 4 a la 10. Los archivos de lectura de la antigua Parte 3 se mueven a su parte nueva.
- **La parte 5 sigue el arco de un proceso real** (primeras entrevistas, formulación, alianza y rupturas, interpretación y transferencia, lenguaje terapéutico, contratransferencia, terminación y riesgos del oficio), el mismo orden de un curso universitario de procesos psicoterapéuticos.

## Archivos de lectura (dic 2026, v0.4.3 a 0.4.7)

- **Los vínculos se guardan en el recurso como rutas relativas**, no absolutas: la carpeta está en otro lugar en cada equipo (Windows, Linux, Android), pero dentro se ve igual porque se sincroniza.
- **La carpeta es una preferencia del equipo**, no un dato sincronizado, por la misma razón.
- **Estructura `Lecturas/Paideia/Área/Parte N/Autor - Título.pdf`.** La carpeta de la parte deja vincular traducciones y archivos con títulos distintos (único libro del autor en esa parte). Fuera de esa estructura nada se vincula solo: había falsos positivos con otras lecturas.
- **Solo se abren archivos de lectura y solo dentro de la carpeta elegida**, para que un comando nativo no sirva para abrir ejecutables.
- **Android con un plugin propio (Kotlin) y el selector del sistema**: una app de Android no puede leer cualquier carpeta; el selector da un permiso persistente sobre la carpeta elegida y el archivo se abre con la app que el usuario prefiera.
- **Nombres en NFC**: las tildes pueden venir en dos formas Unicode según el sistema.

## Rutas (dic 2026, v0.4.0 a 0.4.2)

- **Varias rutas encadenadas por área (4 partes; Psicología 10 desde la 0.5)** en vez de una ruta larga: cada parte se termina en semanas y la siguiente se ofrece al terminar.
- **Programación es ingeniería de software y va separada de CBS**; CBS usa Python para hacer ciencia.
- **Los libros de la Biblioteca del usuario entran donde son la mejor opción, no por estar en el estante.** Un análisis de calidad (doc «Paideia · Análisis de calidad de las 36 rutas») cambió los recursos donde había uno mejor.
- **Las rutas iniciales se pueden actualizar sin perder avance**: se emparejan pasos por tipo y título; los retirados con avance van a «De la versión anterior».
- **Los libros leídos en Biblioteca marcan pasos como hechos** sin inflar el calendario de constancia (`previo: true`, sin fecha).

## Plataformas y publicación

- **Tauri 2** para tener apps nativas (Windows, Linux, Android) con el mismo código web.
- **Releases de GitHub como canal**: Obtainium en Android, actualizador firmado en el escritorio. Sin tiendas.
- **La etiqueta la crea el usuario** y debe coincidir con la versión del código (el flujo lo verifica desde la 0.4.6).
- **Los datos y el código en repos distintos**: el de código es público; el de datos es privado y solo guarda texto cifrado.

## Producto

- **Sin metas ni rachas**, solo calendario de constancia.
- **La universidad se queda en la app Semestre**; Paideia es estudio propio.
- **Rutas escritas en Markdown importable**, para poder escribirlas a mano o con un asistente y compartirlas.
- **Novedades semanales por GitHub Actions** (OpenAlex y YouTube) con aviso por ntfy, sin servidor.
- **Diseño pensado para migrar a un NAS o una Raspberry Pi** más adelante.

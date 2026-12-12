// Secciones de las fases 2 y 3: repaso, glosario, fichas, bocetos, progreso, línea de tiempo, novedades,
// cuadernos de Python y lecciones interactivas.
// pintarExtras devuelve true si la sección es suya.
import { pintarRepaso, accionesRepaso, manejarClicRepaso } from "./repaso.js";
import { pintarGlosario, accionesGlosario, manejarClicGlosario } from "./glosario.js";
import { pintarFicha, accionesFicha, manejarClicFicha } from "./ficha.js";
import { pintarBocetos } from "./bocetos.js";
import { pintarProgreso } from "./progreso.js";
import { pintarLinea, accionesLinea, manejarClicLinea } from "./linea.js";
import { pintarNovedades, accionesNovedades } from "./novedades.js";
import { pintarCuaderno } from "./cuaderno.js";
import { pintarLeccion } from "./leccion.js";
import { pintarSemana } from "./semana.js";
import { pintarMapa } from "./mapa.js";
import { pintarLector } from "./lector.js";

export function pintarExtras(raiz, seccion, id) {
  switch (seccion) {
    case "repaso": pintarRepaso(raiz); return true;
    case "glosario": pintarGlosario(raiz, id); return true;
    case "ficha": pintarFicha(raiz, id); return true;
    case "bocetos": pintarBocetos(raiz); return true;
    case "progreso": pintarProgreso(raiz); return true;
    case "semana": pintarSemana(raiz, id); return true;
    case "mapa": pintarMapa(raiz); return true;
    case "linea": pintarLinea(raiz); return true;
    case "novedades": pintarNovedades(raiz); return true;
    case "cuaderno": pintarCuaderno(raiz, id); return true;
    case "leccion": pintarLeccion(raiz, id); return true;
    case "leer": pintarLector(raiz, id); return true;
    default: return false;
  }
}

export const accionesExtras = { ...accionesRepaso, ...accionesGlosario, ...accionesFicha, ...accionesLinea, ...accionesNovedades };

export function manejarClicExtras(e) {
  return manejarClicFicha(e) || manejarClicRepaso(e) || manejarClicGlosario(e) || manejarClicLinea(e);
}

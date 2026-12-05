// Línea de tiempo común: personas, obras, eventos y periodos de todas tus áreas en un solo eje.
// Trae unas semillas (fechas verificadas, ligadas a las rutas iniciales) y se suman lo que agregues y, si quieres,
// los recursos de tu catálogo que tienen año. Lógica pura (se prueba en Node).
import { nuevoId, normalizar } from "./nucleo.js";

export const TIPOS_LINEA = {
  persona: { nombre: "Persona", icono: "●" },
  obra: { nombre: "Obra", icono: "▪" },
  evento: { nombre: "Evento", icono: "◆" },
  periodo: { nombre: "Periodo", icono: "▬" },
};

// [tipo, título, desde, hasta, área, nota]  · años negativos = a. C. · hasta null en persona = vive
const S = [
  // Filosofía · Genealogía del poder
  ["persona", "Friedrich Nietzsche", 1844, 1900, "filosofia"],
  ["obra", "La genealogía de la moral (Nietzsche)", 1887, null, "filosofia"],
  ["persona", "Michel Foucault", 1926, 1984, "filosofia"],
  ["obra", "Historia de la locura (Foucault)", 1961, null, "filosofia"],
  ["obra", "Vigilar y castigar (Foucault)", 1975, null, "filosofia"],
  ["obra", "La voluntad de saber (Foucault)", 1976, null, "filosofia", "Historia de la sexualidad, vol. 1"],
  ["persona", "Byung-Chul Han", 1959, null, "filosofia"],
  ["obra", "La sociedad del cansancio (Han)", 2010, null, "filosofia"],
  ["obra", "Psicopolítica (Han)", 2014, null, "filosofia"],
  // Psicología · formación psicoterapéutica
  ["persona", "Sigmund Freud", 1856, 1939, "psicologia"],
  ["obra", "La interpretación de los sueños (Freud)", 1900, null, "psicologia", "Salió en noviembre de 1899 con fecha de 1900."],
  ["persona", "Melanie Klein", 1882, 1960, "psicologia"],
  ["obra", "Envidia y gratitud (Klein)", 1957, null, "psicologia"],
  ["persona", "Carl Rogers", 1902, 1987, "psicologia"],
  ["obra", "Rogers: condiciones necesarias y suficientes del cambio terapéutico", 1957, null, "psicologia", "Journal of Consulting Psychology."],
  ["obra", "El proceso de convertirse en persona (Rogers)", 1961, null, "psicologia"],
  ["obra", "Psicoterapia individual y la ciencia de la psicodinámica (Malan)", 1979, null, "psicologia"],
  ["obra", "Psychoanalytic Diagnosis (McWilliams)", 1994, null, "psicologia", "2.ª edición en 2011."],
  ["obra", "El don de la terapia (Yalom)", 2002, null, "psicologia"],
  ["obra", "Psychodynamic Techniques (Maroda)", 2010, null, "psicologia"],
  // CBS
  ["persona", "Iván Pávlov", 1849, 1936, "cbs"],
  ["persona", "B. F. Skinner", 1904, 1990, "cbs"],
  ["evento", "Kamin describe el bloqueo", 1969, null, "cbs"],
  ["obra", "Modelo de Rescorla y Wagner", 1972, null, "cbs"],
  ["obra", "Schultz, Dayan y Montague: la dopamina como error de predicción", 1997, null, "cbs", "Science, 1997."],
  ["obra", "Reinforcement Learning: An Introduction (Sutton y Barto)", 1998, null, "cbs", "2.ª edición en 2018."],
  ["obra", "Diez reglas simples para modelar conducta (Wilson y Collins)", 2019, null, "cbs", "eLife, 2019."],
  // Historia · Hobsbawm
  ["periodo", "La era de la revolución", 1789, 1848, "historia", "Hobsbawm, primer tomo."],
  ["periodo", "La era del capital", 1848, 1875, "historia", "Hobsbawm, segundo tomo."],
  ["periodo", "La era del imperio", 1875, 1914, "historia", "Hobsbawm, tercer tomo."],
  ["periodo", "La era de los extremos", 1914, 1991, "historia", "Hobsbawm: el «siglo XX corto»."],
  ["evento", "Revolución francesa", 1789, null, "historia"],
  ["evento", "Revoluciones de 1848", 1848, null, "historia"],
  ["evento", "Primera Guerra Mundial", 1914, 1918, "historia"],
  ["evento", "Revolución rusa", 1917, null, "historia"],
  ["evento", "Segunda Guerra Mundial", 1939, 1945, "historia"],
  ["evento", "Caída del Muro de Berlín", 1989, null, "historia"],
  ["evento", "Disolución de la Unión Soviética", 1991, null, "historia"],
  ["persona", "Eric Hobsbawm", 1917, 2012, "historia"],
  // Política · anarquismo y sus críticos
  ["persona", "Thomas Hobbes", 1588, 1679, "politica"],
  ["obra", "Leviatán (Hobbes)", 1651, null, "politica"],
  ["persona", "Pierre-Joseph Proudhon", 1809, 1865, "politica"],
  ["obra", "¿Qué es la propiedad? (Proudhon)", 1840, null, "politica"],
  ["persona", "Mijaíl Bakunin", 1814, 1876, "politica"],
  ["persona", "Karl Marx", 1818, 1883, "politica"],
  ["obra", "Manifiesto comunista (Marx y Engels)", 1848, null, "politica"],
  ["periodo", "Primera Internacional", 1864, 1876, "politica"],
  ["evento", "Comuna de París", 1871, null, "politica"],
  ["evento", "Congreso de La Haya: expulsión de Bakunin", 1872, null, "politica"],
  ["obra", "Dios y el Estado (Bakunin)", 1882, null, "politica", "Escrito en 1871, publicado después de su muerte."],
  ["persona", "Piotr Kropotkin", 1842, 1921, "politica"],
  ["obra", "La conquista del pan (Kropotkin)", 1892, null, "politica"],
  ["obra", "El apoyo mutuo (Kropotkin)", 1902, null, "politica"],
  ["persona", "Emma Goldman", 1869, 1940, "politica"],
  ["persona", "Murray Bookchin", 1921, 2006, "politica"],
  ["persona", "Robert Nozick", 1938, 2002, "politica"],
  ["obra", "Anarquía, Estado y utopía (Nozick)", 1974, null, "politica"],
  ["persona", "David Graeber", 1961, 2020, "politica"],
  // Literatura · novela rusa
  ["persona", "Nikolái Gógol", 1809, 1852, "literatura"],
  ["obra", "El capote (Gógol)", 1842, null, "literatura"],
  ["obra", "Almas muertas (Gógol)", 1842, null, "literatura"],
  ["persona", "Fiódor Dostoievski", 1821, 1881, "literatura"],
  ["obra", "Crimen y castigo (Dostoievski)", 1866, null, "literatura"],
  ["obra", "Los hermanos Karamázov (Dostoievski)", 1880, null, "literatura"],
  ["persona", "León Tolstói", 1828, 1910, "literatura"],
  ["obra", "Guerra y paz (Tolstói)", 1869, null, "literatura", "Por entregas desde 1865."],
  ["obra", "Ana Karénina (Tolstói)", 1878, null, "literatura", "Por entregas entre 1875 y 1877."],
  ["persona", "Mijaíl Bajtín", 1895, 1975, "literatura"],
  ["obra", "Problemas de la poética de Dostoievski (Bajtín)", 1963, null, "literatura", "Versión ampliada del libro de 1929."],
  // Idiomas · portugués
  ["persona", "Machado de Assis", 1839, 1908, "idiomas"],
  ["obra", "Memorias póstumas de Blas Cubas (Machado de Assis)", 1881, null, "idiomas"],
  ["obra", "Dom Casmurro (Machado de Assis)", 1899, null, "idiomas"],
  // Artes · dibujo e historia del arte
  ["persona", "Leonardo da Vinci", 1452, 1519, "artes"],
  ["evento", "Primera exposición impresionista", 1874, null, "artes", "París, estudio del fotógrafo Nadar."],
  ["persona", "Josef Albers", 1888, 1976, "artes"],
  ["persona", "Andrew Loomis", 1892, 1959, "artes"],
  ["obra", "Figure Drawing for All It's Worth (Loomis)", 1943, null, "artes"],
  ["persona", "E. H. Gombrich", 1909, 2001, "artes"],
  ["obra", "La historia del arte (Gombrich)", 1950, null, "artes"],
  ["obra", "La interacción del color (Albers)", 1963, null, "artes"],
  ["persona", "Osamu Tezuka", 1928, 1989, "artes", "El «dios del manga»; Astro Boy pasó a anime en 1963."],
  ["persona", "John Berger", 1926, 2017, "artes"],
  ["obra", "Modos de ver (Berger)", 1972, null, "artes"],
  ["obra", "Aprender a dibujar con el lado derecho del cerebro (Edwards)", 1979, null, "artes"],
  // Programación
  ["persona", "Ada Lovelace", 1815, 1852, "programacion"],
  ["persona", "Alan Turing", 1912, 1954, "programacion"],
  ["evento", "Primera versión pública de Python", 1991, null, "programacion"],
  ["evento", "IPython", 2001, null, "programacion"],
  ["evento", "NumPy 1.0", 2006, null, "programacion"],
  ["evento", "Python 3.0", 2008, null, "programacion"],
  ["evento", "Empieza pandas (Wes McKinney)", 2008, null, "programacion"],
  ["evento", "Proyecto Jupyter", 2014, null, "programacion"],
];

export const SEMILLAS_LINEA = S.map(([tipo, titulo, desde, hasta, area, nota], i) => ({
  id: `s${String(i).padStart(3, "0")}-${normalizar(titulo).replace(/[^a-z0-9]+/g, "-").slice(0, 28)}`,
  tipo, titulo, desde, hasta: hasta ?? null, areas: [area], nota: nota || "", semilla: true,
}));

export const anioDe = (t) => { const m = String(t ?? "").match(/-?\d{3,4}/); return m ? Number(m[0]) : null; };

// Todo lo que va en la línea, según filtros: semillas (menos las ocultas), lo tuyo y, si quieres, tu catálogo.
export function elementosLinea(d, { areas = null, catalogo = true, hoy = new Date().getFullYear() } = {}) {
  const ocultas = new Set(d.ajustes?.lineaOcultas || []);
  const propios = (d.linea || []).map((x) => ({ ...x, semilla: false }));
  const editadas = new Set(propios.map((x) => x.semillaDe).filter(Boolean));
  let lista = [...SEMILLAS_LINEA.filter((x) => !ocultas.has(x.id) && !editadas.has(x.id)), ...propios];
  if (catalogo) {
    const ya = new Set(lista.map((x) => normalizar(x.titulo)));
    for (const r of d.recursos || []) {
      const anio = anioDe(r.anio);
      if (!anio || anio > hoy + 1) continue;
      if ([...ya].some((t) => t.startsWith(normalizar(r.titulo)))) continue;
      lista.push({ id: `r-${r.id}`, tipo: "obra", titulo: r.autor ? `${r.titulo} (${r.autor.split(/[,;]/)[0].trim()})` : r.titulo, desde: anio, hasta: null, areas: r.areas || [], nota: "De tu catálogo", recursoId: r.id, catalogo: true });
    }
  }
  if (areas?.length) lista = lista.filter((x) => x.areas.some((a) => areas.includes(a)));
  return lista.sort((a, b) => a.desde - b.desde || (b.hasta ?? b.desde) - (a.hasta ?? a.desde));
}

export function guardarElemento(d, datos) {
  d.linea = d.linea || [];
  let x = datos.id ? d.linea.find((e) => e.id === datos.id) : null;
  if (!x) { x = { id: nuevoId(), creado: Date.now() }; d.linea.push(x); }
  Object.assign(x, datos, { id: x.id, editado: Date.now() });
  x.desde = Number(x.desde);
  x.hasta = x.hasta === "" || x.hasta === null || x.hasta === undefined ? null : Number(x.hasta);
  return x;
}

export function ocultarSemilla(d, id) {
  d.ajustes.lineaOcultas = [...new Set([...(d.ajustes.lineaOcultas || []), id])];
}

export const textoAnio = (a) => (a < 0 ? `${-a} a. C.` : String(a));
export function textoFechas(x, hoy = new Date().getFullYear()) {
  if (x.tipo === "persona") return x.hasta ? `${textoAnio(x.desde)}–${textoAnio(x.hasta)}` : hoy - x.desde < 110 ? `n. ${textoAnio(x.desde)}` : textoAnio(x.desde);
  return x.hasta && x.hasta !== x.desde ? `${textoAnio(x.desde)}–${textoAnio(x.hasta)}` : textoAnio(x.desde);
}

// Reparte los elementos de un carril en filas para que no se monten: [{ ...x, fila }], filas
export function empacar(lista, { escala, inicio, ancho = (x) => x.titulo.length * 6.4 + 22, hoy = new Date().getFullYear() }) {
  const finesFila = [];
  const out = [];
  for (const x of lista.filter((e) => e.tipo !== "periodo")) {
    const x0 = (x.desde - inicio) * escala;
    const finBarra = ((x.tipo === "persona" ? x.hasta ?? hoy : x.hasta ?? x.desde) - inicio) * escala;
    const x1 = Math.max(finBarra, x0 + ancho(x));
    let fila = finesFila.findIndex((f) => f + 8 < x0);
    if (fila < 0) { fila = finesFila.length; finesFila.push(x1); } else finesFila[fila] = x1;
    out.push({ ...x, fila, x0, finBarra });
  }
  return { elementos: out, filas: Math.max(1, finesFila.length) };
}

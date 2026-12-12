// Citas APA 7 y BibTeX: nombres de autores, listas, tipos de recurso, cita en el texto, claves y escape.
import assert from 'node:assert/strict';
const C = await import('../web/js/citas.js');

const nombres = (t) => C.autoresDe(t).map((a) => [a.apellido, a.nombres]);
assert.deepEqual(nombres('Donald W. Winnicott'), [['Winnicott', 'Donald W.']]);
assert.deepEqual(nombres('Winnicott, D. W.'), [['Winnicott', 'D. W.']]);
assert.deepEqual(nombres('Winnicott, Donald'), [['Winnicott', 'Donald']], 'con una coma, «Apellido, Nombre»');
assert.deepEqual(nombres('García Márquez, Gabriel'), [['García Márquez', 'Gabriel']], 'dos apellidos con coma');
assert.deepEqual(nombres('Sigmund Freud y Josef Breuer'), [['Freud', 'Sigmund'], ['Breuer', 'Josef']]);
assert.deepEqual(nombres('Ana Pérez, Luis Gómez'), [['Pérez', 'Ana'], ['Gómez', 'Luis']]);
assert.deepEqual(nombres('Pérez, A., Gómez, L. y Ruiz, M.'), [['Pérez', 'A.'], ['Gómez', 'L.'], ['Ruiz', 'M.']]);
assert.deepEqual(nombres('Kandel, E. R.; Schwartz, J. H.; Jessell, T. M.').map((x) => x[0]), ['Kandel', 'Schwartz', 'Jessell']);
assert.deepEqual(nombres('Kandel, Schwartz & Jessell').map((x) => x[0]), ['Kandel', 'Schwartz', 'Jessell']);
assert.deepEqual(nombres('Ludwig van Beethoven'), [['van Beethoven', 'Ludwig']]);
assert.equal(C.autoresDe('American Psychological Association')[0].grupo, true, 'institución');
assert.equal(C.autoresDe('OMS')[0].grupo, true);
assert.equal(C.iniciales('Jean-Paul'), 'J.-P.');
assert.equal(C.iniciales('Donald Woods'), 'D. W.');

const lista = (n, idioma) => C.listaAutoresAPA(Array.from({ length: n }, (_, i) => ({ apellido: `A${i + 1}`, nombres: 'B' })), idioma);
assert.equal(lista(2), 'A1, B. y A2, B.');
assert.equal(lista(2, 'en'), 'A1, B., & A2, B.');
assert.equal(lista(3), 'A1, B., A2, B. y A3, B.');
assert.match(lista(25), /^A1, B\., .*A19, B\., … A25, B\.$/, 'con 21 o más: los 19 primeros, puntos suspensivos y el último');

const libro = { tipo: 'libro', titulo: 'Playing and Reality', autor: 'Donald W. Winnicott', anio: '1971', editorial: 'Tavistock' };
assert.equal(C.referenciaMarkdown(libro), 'Winnicott, D. W. (1971). *Playing and Reality*. Tavistock.');
assert.equal(C.referenciaHTML(libro), 'Winnicott, D. W. (1971). <i>Playing and Reality</i>. Tavistock.');
assert.equal(C.citaEnTexto(libro), '(Winnicott, 1971)');
assert.equal(C.citaEnTexto(libro, { narrativa: true, pagina: '12' }), 'Winnicott (1971, p. 12)');

const art = { tipo: 'artículo', titulo: 'Transitional objects and transitional phenomena', autor: 'Winnicott, D. W.', anio: '1953', editorial: 'International Journal of Psycho-Analysis', doi: 'https://doi.org/10.1000/XYZ' };
assert.equal(C.referenciaMarkdown(art), 'Winnicott, D. W. (1953). Transitional objects and transitional phenomena. *International Journal of Psycho-Analysis*. https://doi.org/10.1000/XYZ');

const video = { tipo: 'video', titulo: '¿Qué es el apego?', autor: '', anio: '', editorial: 'YouTube', url: 'https://www.youtube.com/watch?v=abc' };
assert.equal(C.referenciaMarkdown(video), '*¿Qué es el apego?* [Video]. (s. f.). YouTube. https://www.youtube.com/watch?v=abc', 'sin autor, el título va primero');
assert.equal(C.referenciaAPA(video, { idioma: 'en' }), '¿Qué es el apego? [Video]. (n.d.). YouTube. https://www.youtube.com/watch?v=abc');
assert.equal(C.citaEnTexto(video), '(¿Qué es el apego?, s. f.)');

const cap = { tipo: 'capítulo', titulo: 'El yo y el ello', autor: 'Sigmund Freud', anio: '1923', editorial: 'Obras completas' };
assert.equal(C.referenciaMarkdown(cap), 'Freud, S. (1923). El yo y el ello. En *Obras completas*.');
const apa = { tipo: 'web', titulo: 'Guía', autor: 'American Psychiatric Association', anio: '2022', editorial: 'American Psychiatric Association', url: 'https://x.org' };
assert.equal(C.referenciaAPA(apa), 'American Psychiatric Association. (2022). Guía. https://x.org', 'la editorial no se repite si es el autor');
const tres = { tipo: 'libro', titulo: 'Principles', autor: 'Kandel, E. R.; Schwartz, J. H.; Jessell, T. M.', anio: '2000' };
assert.equal(C.citaEnTexto(tres), '(Kandel et al., 2000)');
assert.equal(C.citaEnTexto({ ...tres, autor: 'Freud y Breuer' }), '(Freud y Breuer, 2000)');
assert.equal(C.citaEnTexto({ ...tres, autor: 'Freud y Breuer' }, { idioma: 'en' }), '(Freud & Breuer, 2000)');

// BibTeX
assert.equal(C.claveBib(libro), 'winnicott1971playing');
assert.equal(C.claveBib({ titulo: 'El malestar en la cultura', autor: 'Sigmund Freud', anio: '1930' }), 'freud1930malestar', 'salta artículos y preposiciones');
assert.equal(C.claveBib(video), 'anonimoque');
const e = C.entradaBib({ ...art, titulo: 'Costs & 50% of $x_y', idioma: 'en' });
assert.match(e, /^@article\{winnicott1953costs,/);
assert.match(e, /title = \{\{Costs \\& 50\\% of \\\$x\\_y\}\}/, 'escapa los caracteres de LaTeX y protege las mayúsculas');
assert.match(e, /journaltitle = \{International Journal of Psycho-Analysis\}/);
assert.match(e, /doi = \{10\.1000\/XYZ\}/);
assert.ok(!/url = /.test(e), 'con DOI no repite la URL');
assert.match(e, /langid = \{english\}/);
assert.match(C.entradaBib(apa), /author = \{\{American Psychiatric Association\}\}/, 'institución entre llaves dobles');
assert.match(C.entradaBib(tres), /author = \{Kandel, E\. R\. and Schwartz, J\. H\. and Jessell, T\. M\.\}/);
const bib = C.bibtex([libro, art, libro]);
assert.deepEqual([...bib.matchAll(/^@\w+\{([^,]+),/gm)].map((m) => m[1]), ['winnicott1971playinga', 'winnicott1953transitional', 'winnicott1971playingb'], 'claves repetidas con a, b');
assert.ok(C.esCitable(libro) && !C.esCitable({ tipo: 'actividad', titulo: 'x' }) && !C.esCitable({ tipo: 'libro', titulo: ' ' }));
console.log('citas: ok');

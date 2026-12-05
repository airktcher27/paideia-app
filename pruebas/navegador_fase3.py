# Prueba de la fase 3 en Chrome sin pantalla: novedades (OpenAlex simulado), lecciones de Rescorla-Wagner y jsPsych,
# y cuadernos de Python (Pyodide servido desde una copia local en /tmp/pyo/package: `npm pack pyodide@314.0.8`).
# Capturas en /tmp/f3-*.png
import asyncio, json, mimetypes, os, subprocess, sys
from playwright.async_api import async_playwright

PUERTO = 8767
URL = f'http://localhost:{PUERTO}/'
PYODIDE = '/tmp/pyo/package'

def obra(n, titulo):
    return {"id": f"https://openalex.org/W90{n}", "doi": f"https://doi.org/10.5555/p{n}", "display_name": titulo, "publication_date": "2026-11-30", "type": "article",
            "authorships": [{"author": {"display_name": "Quentin Huys"}}, {"author": {"display_name": "Peter Dayan"}}],
            "primary_location": {"source": {"display_name": "Computational Psychiatry"}}, "open_access": {"is_oa": n % 2 == 0, "oa_url": f"https://oa.example/{n}.pdf"},
            "abstract_inverted_index": {"Reinforcement": [0], "learning": [1], "models": [2], "explain": [3], "anhedonia.": [4]}}

async def openalex(route):
    u = route.request.url
    if '/authors' in u:
        cuerpo = {"results": [{"id": "https://openalex.org/A1", "display_name": "Nathaniel D. Daw", "works_count": 312, "last_known_institutions": [{"display_name": "Princeton University"}], "topics": [{"display_name": "Reinforcement learning"}]},
                              {"id": "https://openalex.org/A2", "display_name": "Nathaniel Daw", "works_count": 3, "last_known_institutions": [], "topics": []}]}
    else:
        cuerpo = {"results": [obra(1, "Model-based reinforcement learning in depression"), obra(2, "Pavlovian bias and compulsivity: a computational account"), obra(3, "Prediction errors in psychosis")]}
    await route.fulfill(status=200, content_type='application/json', body=json.dumps(cuerpo), headers={'Access-Control-Allow-Origin': '*'})

async def pyodide(route):
    nombre = route.request.url.split('/full/')[-1].split('?')[0]
    ruta = os.path.join(PYODIDE, nombre)
    if not os.path.isfile(ruta):
        await route.fulfill(status=404, body='')
        return
    tipo = 'text/javascript' if nombre.endswith(('.mjs', '.js')) else 'application/wasm' if nombre.endswith('.wasm') else mimetypes.guess_type(nombre)[0] or 'application/octet-stream'
    with open(ruta, 'rb') as f:
        await route.fulfill(status=200, body=f.read(), headers={'Content-Type': tipo, 'Access-Control-Allow-Origin': '*'})

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PUERTO), '-d', '/home/claude/paideia/web'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    errores = []
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
            await ctx.route('https://api.openalex.org/**', openalex)
            await ctx.route('https://cdn.jsdelivr.net/pyodide/**', pyodide)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errores.append('pageerror: ' + str(e)))
            pg.on('console', lambda m: errores.append('console: ' + m.text) if m.type == 'error' and 'ERR_' not in m.text and '404' not in m.text else None)
            await pg.goto(URL, wait_until='networkidle')
            await pg.click('[data-accion="semillas"]'); await pg.wait_for_selector('.lista-semillas')
            await pg.check('input[name="semilla"][value="cbs-2"]')
            await pg.click('#dialogo .dialogo-pie .primario'); await pg.wait_for_timeout(500)

            # 1. Novedades: sugerencia, búsqueda, a la bandeja, seguir a un autor
            await pg.goto(URL + '#novedades'); await pg.wait_for_timeout(300)
            await pg.screenshot(path='/tmp/f3-01-novedades-vacio.png', full_page=True)
            await pg.click('[data-sugerencia="0"]'); await pg.wait_for_timeout(200)
            await pg.click('#buscar-novedades'); await pg.wait_for_selector('.novedad')
            n = await pg.locator('.novedad').count()
            print('novedades:', n)
            await pg.screenshot(path='/tmp/f3-02-novedades.png', full_page=True)
            await pg.click('.novedad >> nth=0 >> [data-nov-bandeja]'); await pg.wait_for_timeout(300)
            print('quedan:', await pg.locator('.novedad').count(), '· bandeja:', await pg.text_content('#cuenta-bandeja'))
            await pg.click('[data-accion="seguir"]'); await pg.wait_for_selector('#tipos-fuente')
            await pg.click('#tipos-fuente [data-tipo="autor"]')
            await pg.fill('#dialogo input[name="valor"]', 'Nathaniel Daw'); await pg.click('#buscar-autor')
            await pg.wait_for_selector('.candidato'); await pg.select_option('#dialogo select[name="area"]', 'cbs')
            await pg.screenshot(path='/tmp/f3-03-seguir-autor.png')
            await pg.click('#dialogo .dialogo-pie .primario'); await pg.wait_for_timeout(300)
            print('fuentes:', await pg.locator('.fila-fuente').count())
            await pg.goto(URL + '#hoy'); await pg.wait_for_timeout(300)
            await pg.screenshot(path='/tmp/f3-04-hoy.png', full_page=True)

            # 2. Lección de Rescorla-Wagner
            await pg.goto(URL + '#leccion/rescorla-wagner'); await pg.wait_for_selector('.grafica-rw svg')
            await pg.screenshot(path='/tmp/f3-05-rw.png', full_page=True)
            await pg.click('[data-escenario="bloqueo"]'); await pg.wait_for_timeout(200)
            await pg.evaluate("""() => { const i = document.querySelector('input[name="n"]'); i.value = 30; i.dispatchEvent(new Event('input')); }""")
            await pg.wait_for_timeout(200)
            print('tabla bloqueo:', (await pg.text_content('#finales-rw tbody')).strip())
            await pg.screenshot(path='/tmp/f3-06-rw-bloqueo.png', full_page=True)

            # 3. jsPsych: la tarea de Stroop con teclado
            await pg.goto(URL + '#leccion/jspsych'); await pg.wait_for_selector('#empezar-stroop')
            await pg.click('#empezar-stroop'); await pg.wait_for_selector('.jspsych-content')
            await pg.wait_for_timeout(300); await pg.keyboard.press('x')
            teclas = {'rgb(229, 72, 77)': 'r', 'rgb(48, 164, 108)': 'v', 'rgb(62, 99, 221)': 'a'}
            hechos = 0
            while hechos < 12:
                el = pg.locator('.estimulo-stroop')
                await el.wait_for()
                if (await el.text_content()).strip() == '+':
                    await pg.wait_for_timeout(120); continue
                if hechos == 0: await pg.screenshot(path='/tmp/f3-07-stroop.png')
                color = await el.evaluate('e => getComputedStyle(e).color')
                await pg.wait_for_timeout(150)
                await pg.keyboard.press(teclas.get(color, 'r') if hechos != 3 else 'r')
                hechos += 1
                await pg.wait_for_timeout(100)
            await pg.wait_for_selector('#csv-stroop')
            print('stroop:', (await pg.text_content('.tabla-chica tbody')).strip().replace('\n', ' '))
            await pg.screenshot(path='/tmp/f3-08-stroop-resultados.png', full_page=True)

            # 4. Cuaderno del paso de Rescorla-Wagner (plantilla) y cuaderno libre con Python de verdad
            await pg.goto(URL + '#hoy'); await pg.fill('#campo-buscar', 'Implementa Rescorla'); await pg.wait_for_timeout(700)
            await pg.evaluate("[...document.querySelectorAll('#vista [data-paso]')].find(b => b.textContent.includes('Implementa Rescorla')).click()")
            await pg.wait_for_selector('#dialogo .practica-paso')
            await pg.screenshot(path='/tmp/f3-09-paso-cuaderno.png')
            await pg.click('#dialogo .practica-paso a[href^="#cuaderno"]'); await pg.wait_for_selector('.celda-codigo')
            print('celdas plantilla:', await pg.locator('.celda').count())
            await pg.screenshot(path='/tmp/f3-10-cuaderno-rw.png', full_page=True)
            await pg.goto(URL + '#cuaderno'); await pg.wait_for_selector('.celda-codigo')
            await pg.fill('textarea[data-celda="1"]', 'x = 21\nprint("hola desde Python", x * 2)\nimport sys\nsys.version_info[:2]')
            await pg.click('[data-correr="1"]')
            await pg.wait_for_selector('#salida-1 pre', timeout=120000)
            print('salida:', (await pg.text_content('#salida-1')).strip())
            await pg.fill('textarea[data-celda="1"]', 'print(x + undefined_variable)')
            await pg.keyboard.press('Shift+Enter'); await pg.wait_for_selector('#salida-1 .salida-error', timeout=30000)
            print('error:', (await pg.text_content('#salida-1 .salida-error')).strip().splitlines()[-1])
            await pg.screenshot(path='/tmp/f3-11-cuaderno-libre.png', full_page=True)

            # 5. Celular
            pm = await ctx.new_page()
            await pm.set_viewport_size({'width': 390, 'height': 844})
            await pm.goto(URL + '#novedades'); await pm.wait_for_timeout(500)
            await pm.screenshot(path='/tmp/f3-m1-novedades.png', full_page=True)
            await pm.goto(URL + '#leccion/rescorla-wagner'); await pm.wait_for_timeout(400)
            await pm.screenshot(path='/tmp/f3-m2-rw.png', full_page=True)
            await b.close()
    finally:
        srv.terminate()
    print('\n'.join(errores) if errores else 'sin errores')

asyncio.run(main())

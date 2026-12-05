# Prueba de la 0.4 en Chrome sin pantalla: rutas iniciales por series, reemplazo de las rutas de la 0.3,
# navegación entre partes, agregar la parte siguiente al terminar, y traer libros de Biblioteca desde su JSON.
# Capturas en /tmp/s-*.png
import asyncio, json, subprocess, sys
from playwright.async_api import async_playwright
PUERTO = 8770
URL = f'http://localhost:{PUERTO}/'
BIB = '/home/claude/paideia/pruebas/datos/biblioteca-muestra.json'

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PUERTO), '-d', '/home/claude/paideia/web'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    errores = []
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            pg = await b.new_page(viewport={'width': 1280, 'height': 900})
            pg.on('pageerror', lambda e: errores.append('pageerror: ' + str(e)))
            pg.on('console', lambda m: errores.append('console: ' + m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
            await pg.goto(URL, wait_until='networkidle')
            # Una ruta «de la 0.3» sin avance, para probar el reemplazo.
            await pg.evaluate("""async () => {
              const { estado, guardar } = await import('./js/nucleo.js');
              const { crearRutaDesde } = await import('./js/modelo.js');
              crearRutaDesde(estado.datos, { nombre: 'Ruta vieja', areas: ['CBS'], modulos: [{ nombre: 'M', pasos: [{ tipo: 'actividad', titulo: 'x' }] }] }, { semilla: 'cbs' });
              estado.datos.ajustes.semillas.push('cbs'); guardar();
            }""")
            await pg.click('[data-accion="semillas"]'); await pg.wait_for_selector('.serie-semillas')
            print('series:', await pg.locator('.serie-semillas').count(), '· marcadas:', await pg.locator('input[name="semilla"]:checked').count(), '· aviso 0.3:', await pg.locator('input[name="reemplazar"]').count())
            await pg.screenshot(path='/tmp/s-01-semillas.png')
            await pg.click('#dialogo .dialogo-pie .primario'); await pg.wait_for_timeout(600)
            nombres = await pg.evaluate("(async () => (await import('./js/nucleo.js')).estado.datos.rutas.map(r => r.nombre))()")
            print('rutas:', len(nombres), '· vieja sigue:', 'Ruta vieja' in nombres)
            await pg.screenshot(path='/tmp/s-02-rutas.png', full_page=True)

            # Traer libros de Biblioteca desde el JSON.
            await pg.click('[aria-label*="justes"]'); await pg.wait_for_selector('[data-ajuste="biblioteca"]')
            async with pg.expect_file_chooser() as fc:
                await pg.click('[data-ajuste="biblioteca"]')
            await (await fc.value).set_files(BIB)
            await pg.wait_for_timeout(800)
            print('toast:', (await pg.text_content('#toast')).strip())
            await pg.keyboard.press('Escape')

            # Literatura 1: el Bartleby y la hojarasca no están leídos; Fisher sí (Filosofía 4 no está importada).
            idl = await pg.evaluate("(async () => (await import('./js/nucleo.js')).estado.datos.rutas.find(r => r.semilla === 'filosofia-1').id)()")
            await pg.goto(URL + f'#ruta/{idl}'); await pg.wait_for_selector('.serie-ruta')
            await pg.screenshot(path='/tmp/s-03-ruta-serie.png')
            await pg.click('[data-accion="agregar-siguiente"]'); await pg.wait_for_timeout(800)
            print('tras agregar parte 2:', await pg.locator('.serie-ruta .parte:not(.falta)').count(), 'partes presentes')
            # Terminar Filosofía 2 ofrece la 3.
            id2 = await pg.evaluate("(async () => (await import('./js/nucleo.js')).estado.datos.rutas.find(r => r.semilla === 'filosofia-2').id)()")
            await pg.goto(URL + f'#ruta/{id2}'); await pg.wait_for_selector('[data-estado-ruta]')
            hechos = await pg.evaluate("""(async () => { const { estado } = await import('./js/nucleo.js'); const { todosLosPasos, resumenRuta } = await import('./js/modelo.js');
              const r = estado.datos.rutas.find(x => x.semilla === 'filosofia-2'); return resumenRuta(estado.datos, r).hechos; })()""")
            print('Filosofía 2, pasos ya leídos por Biblioteca:', hechos)
            await pg.select_option('[data-estado-ruta]', 'terminada'); await pg.wait_for_timeout(400)
            print('toast terminar:', (await pg.text_content('#toast')).strip())
            await pg.click('#toast button'); await pg.wait_for_timeout(900)
            activas = await pg.evaluate("(async () => (await import('./js/nucleo.js')).estado.datos.rutas.filter(r => r.estado === 'activa').map(r => r.nombre.split(' · ')[0]))()")
            print('activas:', activas)
            await pg.screenshot(path='/tmp/s-04-ruta-2.png')
            lit = await pg.evaluate("(async () => (await import('./js/nucleo.js')).estado.datos.rutas.find(r => r.semilla === 'literatura-1').id)()")
            await pg.goto(URL + f'#ruta/{lit}'); await pg.wait_for_timeout(400)
            await pg.screenshot(path='/tmp/s-05-literatura.png', full_page=True)
            await pg.goto(URL + '#recursos'); await pg.wait_for_timeout(400)
            await pg.screenshot(path='/tmp/s-06-recursos.png')
            pm = await b.new_page(viewport={'width': 390, 'height': 844})
            await pm.goto(URL, wait_until='networkidle'); await pm.click('[data-accion="semillas"]'); await pm.wait_for_selector('.serie-semillas')
            await pm.screenshot(path='/tmp/s-m1-semillas.png')
            await b.close()
    finally:
        srv.terminate()
    print('\n'.join(errores) if errores else 'sin errores')

asyncio.run(main())

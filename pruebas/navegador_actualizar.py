# Prueba en Chrome sin pantalla: una ruta inicial con versión vieja muestra el aviso y se actualiza sin perder avance.
# Captura en /tmp/act-*.png
import asyncio, subprocess, sys
from playwright.async_api import async_playwright

PUERTO = 8768
URL = f'http://localhost:{PUERTO}/'

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PUERTO), '-d', '/home/claude/paideia/web'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    errores = []
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            pg = await (await b.new_context(viewport={'width': 1280, 'height': 900})).new_page()
            pg.on('pageerror', lambda e: errores.append('pageerror: ' + str(e)))
            await pg.goto(URL, wait_until='networkidle')
            await pg.click('[data-accion="semillas"]'); await pg.wait_for_selector('.lista-semillas')
            await pg.click('#dialogo .dialogo-pie .primario'); await pg.wait_for_timeout(500)
            # Simula una ruta importada con la versión anterior: un paso con otro título, uno retirado con avance, sin huella.
            info = await pg.evaluate('''async () => {
              const { estado, guardar } = await import('./js/nucleo.js');
              const M = await import('./js/modelo.js');
              const r = estado.datos.rutas.find((x) => x.semilla === 'cbs-1');
              delete r.semillaFirma;
              const pasos = M.todosLosPasos(r).map((x) => x.paso);
              M.marcarPaso(estado.datos, pasos[0].id, true);
              const viejo = { id: 'paso-viejo', tipo: 'video', titulo: 'Statistical Rethinking 2023', nota: '', minutos: 360, opcional: false };
              r.modulos[2].pasos.splice(0, 1, viejo);
              M.marcarPaso(estado.datos, 'paso-viejo', true);
              guardar();
              return { id: r.id, primero: pasos[0].id };
            }''')
            await pg.goto(URL + '#ruta/' + info['id']); await pg.wait_for_selector('[data-accion="actualizar-ruta"]', timeout=5000)
            await pg.screenshot(path='/tmp/act-01-aviso.png', full_page=False)
            await pg.click('[data-accion="actualizar-ruta"]'); await pg.wait_for_timeout(200)
            await pg.click('#dialogo-2 .dialogo-pie .primario'); await pg.wait_for_timeout(500)
            await pg.screenshot(path='/tmp/act-02-actualizada.png', full_page=True)
            res = await pg.evaluate('''async () => {
              const { estado } = await import('./js/nucleo.js');
              const M = await import('./js/modelo.js');
              const r = estado.datos.rutas.find((x) => x.semilla === 'cbs-1');
              const ps = M.todosLosPasos(r).map((x) => x.paso);
              return { hechoPrimero: M.pasoHecho(estado.datos, ps[0].id), mismoId: ps[0].id, sr2025: ps.some((p) => p.titulo.includes('2025')),
                       anterior: r.modulos.at(-1).nombre, guardado: r.modulos.at(-1).pasos.map((p) => p.id), aviso: !!document.querySelector('[data-accion="actualizar-ruta"]') };
            }''')
            print(res)
            assert res['hechoPrimero'] and res['mismoId'] == info['primero']
            assert res['sr2025'] and res['anterior'] == 'De la versión anterior' and res['guardado'] == ['paso-viejo']
            assert not res['aviso']
            # Las rutas que no cambiaron no muestran aviso.
            otra = await pg.evaluate("async () => (await import('./js/nucleo.js')).estado.datos.rutas.find((x) => x.semilla === 'psicologia-1').id")
            await pg.goto(URL + '#ruta/' + otra); await pg.wait_for_timeout(800)
            assert await pg.locator('[data-accion="actualizar-ruta"]').count() == 0
            await b.close()
    finally:
        srv.terminate()
    if errores: print('\n'.join(errores)); sys.exit(1)
    print('OK · actualizar rutas en el navegador')

asyncio.run(main())

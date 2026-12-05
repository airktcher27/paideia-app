# Prueba de la fase 2 en Chrome sin pantalla: términos → glosario → repaso, subrayados → ficha, video con notas,
# bocetos y progreso. Capturas en /tmp/f2-*.png
import asyncio, subprocess, sys
from playwright.async_api import async_playwright
PUERTO = 8766
URL = f'http://localhost:{PUERTO}/'
RUTA_VIDEO = """# Prueba de video
área: CBS
objetivo: probar las notas por minuto

## Módulo 1 · Ver
- [video] Un video de prueba · 12 min · url: https://www.youtube.com/watch?v=aircAruvnKk
- [dibujo] Cien elipses en una hoja · 20 min
"""
async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PUERTO), '-d', '/home/claude/paideia/web'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    errores = []
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errores.append('pageerror: ' + str(e)))
            pg.on('console', lambda m: errores.append('console: ' + m.text) if m.type == 'error' and 'fonts.g' not in m.text and 'youtube' not in m.text.lower() and 'ERR_' not in m.text else None)
            await pg.goto(URL, wait_until='networkidle')
            await pg.click('[data-accion="semillas"]'); await pg.wait_for_selector('.lista-semillas')
            await pg.click('#dialogo .dialogo-pie .primario'); await pg.wait_for_timeout(500)

            # 1. Paso de repaso: definir dos términos
            await pg.fill('#campo-buscar', 'vectorizar'); await pg.wait_for_timeout(700)
            await pg.evaluate("[...document.querySelectorAll('#vista [data-paso]')].find(b => b.textContent.includes('array, DataFrame')).click()")
            await pg.wait_for_selector('#dialogo [data-termino]')
            await pg.fill('#dialogo [data-termino="array"]', 'Arreglo de NumPy: valores del mismo tipo en una rejilla, con operaciones vectorizadas.')
            await pg.fill('#dialogo [data-termino="DataFrame"]', 'Tabla de pandas: columnas con nombre y un índice de filas.')
            await pg.screenshot(path='/tmp/f2-01-paso-repaso.png')
            await pg.click('#dialogo [data-guardar]'); await pg.wait_for_timeout(300)
            # control → al repaso
            await pg.fill('#campo-buscar', 'vectorizar en NumPy'); await pg.wait_for_timeout(700)
            await pg.evaluate("[...document.querySelectorAll('#vista [data-paso]')].find(b => b.textContent.includes('Por qué conviene vectorizar')).click()")
            await pg.wait_for_selector('#dialogo [name=respuesta]')
            await pg.fill('#dialogo [name=respuesta]', 'Porque NumPy hace el ciclo en C sobre memoria contigua: es mucho más rápido y el código es más corto.')
            await pg.check('#dialogo [name=alRepaso]')
            await pg.click('#dialogo [data-guardar]'); await pg.wait_for_timeout(300)

            # 2. Repaso
            await pg.goto(URL + '#repaso'); await pg.wait_for_timeout(300)
            await pg.screenshot(path='/tmp/f2-02-repaso.png', full_page=True)
            cuenta = await pg.text_content('#cuenta-repaso')
            print('para repasar:', cuenta)
            await pg.click('[data-accion="repasar"]'); await pg.wait_for_selector('#sesion .frente')
            await pg.screenshot(path='/tmp/f2-03-sesion-frente.png')
            await pg.keyboard.press(' '); await pg.wait_for_selector('#sesion .reverso')
            await pg.screenshot(path='/tmp/f2-04-sesion-reverso.png')
            for _ in range(12):
                fin = await pg.query_selector('#sesion .fin-sesion')
                if fin: break
                await pg.keyboard.press(' '); await pg.wait_for_timeout(80)
                await pg.keyboard.press('4'); await pg.wait_for_timeout(120)
            await pg.screenshot(path='/tmp/f2-05-sesion-fin.png')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)

            # 3. Glosario
            await pg.goto(URL + '#glosario'); await pg.wait_for_timeout(300)
            await pg.screenshot(path='/tmp/f2-06-glosario.png', full_page=True)
            await pg.click('.concepto'); await pg.wait_for_timeout(200)
            await pg.screenshot(path='/tmp/f2-07-concepto.png')
            await pg.keyboard.press('Escape')

            # 4. Subrayados → ficha
            await pg.goto(URL + '#recursos'); await pg.wait_for_timeout(300)
            await pg.click('[data-accion="importar-subrayados"]'); await pg.wait_for_selector('#dialogo [name=archivo]', state='attached')
            await pg.set_input_files('#dialogo [name=archivo]', '/tmp/subrayados.json'); await pg.wait_for_selector('#dialogo [data-libro]')
            await pg.screenshot(path='/tmp/f2-08-importar.png')
            await pg.click('#boton-importar'); await pg.wait_for_timeout(500)
            print('tras importar:', pg.url.split('#')[1][:10])
            await pg.fill('.campo-ficha textarea[data-campo-ficha="resumen"]', 'Malan organiza la técnica alrededor de dos triángulos.'); await pg.wait_for_timeout(900)
            await pg.screenshot(path='/tmp/f2-09-ficha.png', full_page=True)
            await pg.click('[data-cita-concepto]'); await pg.wait_for_timeout(200)
            await pg.screenshot(path='/tmp/f2-10-cita-concepto.png')
            await pg.fill('#dialogo [name=definicion]', 'Lo que hago para no sentir lo que temo sentir.')
            await pg.click('#dialogo .dialogo-pie .primario'); await pg.wait_for_timeout(300)

            # 5. Video con notas y boceto
            await pg.goto(URL + '#rutas'); await pg.wait_for_timeout(200)
            await pg.click('[data-accion="importar"]'); await pg.fill('#dialogo [name=md]', RUTA_VIDEO)
            await pg.click('#dialogo .dialogo-pie .primario'); await pg.wait_for_timeout(400)
            await pg.click('.paso .paso-cuerpo'); await pg.wait_for_selector('#dialogo .bloque-video')
            await pg.fill('#dialogo [name=minutoMarca]', '3:25'); await pg.fill('#dialogo [name=textoMarca]', 'Aquí explica las neuronas como funciones')
            await pg.keyboard.press('Enter'); await pg.wait_for_timeout(200)
            await pg.click('#dialogo [data-cargar-video]'); await pg.wait_for_timeout(2500)
            await pg.screenshot(path='/tmp/f2-11-video.png')
            marcas = await pg.evaluate("document.querySelectorAll('#marcas-paso li button').length")
            print('marcas:', marcas, '· sigue abierto:', await pg.evaluate("document.querySelector('#dialogo').open"))
            await pg.click('#dialogo [data-ir]:not([disabled])'); await pg.wait_for_selector('#dialogo [name=fotoBoceto]', state='attached')
            await pg.set_input_files('#dialogo [name=fotoBoceto]', '/tmp/boceto.jpg'); await pg.wait_for_timeout(1200)
            await pg.screenshot(path='/tmp/f2-12-paso-dibujo.png')
            await pg.keyboard.press('Escape')
            await pg.goto(URL + '#bocetos'); await pg.wait_for_timeout(800)
            await pg.screenshot(path='/tmp/f2-13-bocetos.png')

            # 6. Progreso
            await pg.goto(URL + '#progreso'); await pg.wait_for_timeout(400)
            await pg.screenshot(path='/tmp/f2-14-progreso.png', full_page=True)
            await pg.goto(URL + '#hoy'); await pg.wait_for_timeout(300)
            await pg.screenshot(path='/tmp/f2-15-hoy.png', full_page=True)

            # celular
            m = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
            pm = await m.new_page()
            pm.on('pageerror', lambda e: errores.append('movil: ' + str(e)))
            await pm.goto(URL + '#progreso', wait_until='networkidle'); await pm.wait_for_timeout(400)
            await pm.screenshot(path='/tmp/f2-m1-progreso.png', full_page=True)
            await b.close()
    finally:
        srv.terminate()
    print('\n'.join(errores) or 'sin errores')
asyncio.run(main())

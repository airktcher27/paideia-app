# Prueba en Chrome sin pantalla, simulando la app de escritorio: carpeta de lecturas, vínculos automáticos y botón Abrir.
# Captura en /tmp/lec-*.png
import asyncio, json, subprocess, sys
from playwright.async_api import async_playwright

PUERTO = 8769
URL = f'http://localhost:{PUERTO}/'
ARCHIVOS = ["CBS/Parte 1/Wes McKinney - Python for Data Analysis 3.ª ed..pdf",
            "CBS/Parte 1/Simmons, Nelson y Simonsohn (2011), False-positive psychology.pdf",
            "Psicología/Parte 1/José Bleger - La entrevista psicológica.pdf",
            "Psicología/Parte 1/Bruce E. Wampold - The Great Psychotherapy Debate 1a ed.pdf",
            "Psicología/Parte 1/Un archivo cualquiera.pdf"]
SIMULA_ANDROID = """
window.__llamadas = [];
window.__TAURI__ = { core: { invoke: async (cmd, args) => {
  window.__llamadas.push([cmd, args]);
  if (cmd === 'plugin:lecturas|elegir_carpeta') return { raiz: 'content://com.android.externalstorage.documents/tree/primary%%3APaideia', nombre: 'Paideia' };
  if (cmd === 'plugin:lecturas|listar') return { archivos: %s };
  if (cmd === 'plugin:lecturas|abrir') return null;
  throw new Error('comando desconocido ' + cmd);
} } };
""" % json.dumps(ARCHIVOS, ensure_ascii=False)

SIMULA = """
window.__llamadas = [];
window.__TAURI__ = { core: { invoke: async (cmd, args) => {
  window.__llamadas.push([cmd, args]);
  if (cmd === 'listar_lecturas') return %s;
  if (cmd === 'abrir_lectura') return null;
  throw new Error('comando desconocido');
} } };
""" % json.dumps(ARCHIVOS, ensure_ascii=False)

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PUERTO), '-d', '/home/claude/paideia/web'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    errores = []
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130')
            await ctx.add_init_script(SIMULA)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errores.append('pageerror: ' + str(e)))
            await pg.goto(URL, wait_until='networkidle')
            await pg.click('[data-accion="semillas"]'); await pg.wait_for_selector('.lista-semillas')
            await pg.click('#dialogo .dialogo-pie .primario'); await pg.wait_for_timeout(500)
            await pg.click('button[aria-label="Ajustes"], [data-accion="ajustes"], #boton-ajustes')
            await pg.wait_for_selector('[data-ajuste="lecturas"]')
            await pg.click('[data-ajuste="lecturas"]'); await pg.wait_for_selector('input[name="carpeta"]')
            await pg.fill('input[name="carpeta"]', 'C:\\Users\\mateo\\Lecturas\\Paideia\\')
            await pg.click('[data-boton-lecturas]'); await pg.wait_for_selector('[data-resultado] .aviso')
            texto = await pg.inner_text('[data-resultado]')
            print(texto[:300])
            await pg.screenshot(path='/tmp/lec-01-dialogo.png')
            assert '4' in texto and 'vinculados' in texto
            await pg.click('[data-boton-lecturas]'); await pg.wait_for_timeout(300)
            info = await pg.evaluate('''async () => {
              const { estado } = await import('./js/nucleo.js');
              const con = estado.datos.recursos.filter((r) => r.archivos?.length).map((r) => [r.titulo, r.archivos]);
              const r = estado.datos.rutas.find((x) => x.semilla === 'cbs-1');
              return { con, ruta: r.id, carpeta: JSON.parse(localStorage.getItem('paideia:carpetaLecturas')) };
            }''')
            print(info['con'], info['carpeta'])
            assert len(info['con']) == 4 and info['carpeta'] == 'C:\\Users\\mateo\\Lecturas\\Paideia'
            # El paso de McKinney muestra «Abrir PDF» y lo abre con el comando nativo.
            await pg.goto(URL + '#ruta/' + info['ruta']); await pg.wait_for_timeout(400)
            await pg.click('text=Python for Data Analysis, 3.ª ed.'); await pg.wait_for_selector('[data-abrir-archivo]')
            await pg.screenshot(path='/tmp/lec-02-paso.png')
            await pg.click('[data-abrir-archivo]'); await pg.wait_for_timeout(300)
            llamadas = await pg.evaluate('window.__llamadas')
            print(llamadas[-1])
            assert llamadas[-1][0] == 'abrir_lectura' and llamadas[-1][1]['relativa'].startswith('CBS/Parte 1/Wes McKinney')
            # Android: la carpeta se elige con el selector y se abre con el plugin.
            ctx2 = await b.new_context(viewport={'width': 412, 'height': 900}, user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/130 Mobile')
            await ctx2.add_init_script(SIMULA_ANDROID)
            pa = await ctx2.new_page()
            pa.on('pageerror', lambda e: errores.append('pageerror android: ' + str(e)))
            await pa.goto(URL, wait_until='networkidle')
            await pa.click('[data-accion="semillas"]'); await pa.wait_for_selector('.lista-semillas')
            await pa.click('#dialogo .dialogo-pie .primario'); await pa.wait_for_timeout(500)
            await pa.click('#boton-ajustes'); await pa.wait_for_selector('[data-ajuste="lecturas"]')
            await pa.click('[data-ajuste="lecturas"]'); await pa.wait_for_selector('[data-elegir-carpeta]')
            assert await pa.locator('input[name="carpeta"]').count() == 0
            await pa.click('[data-elegir-carpeta]'); await pa.wait_for_timeout(200)
            assert await pa.inner_text('[data-carpeta-elegida]') == 'Paideia'
            await pa.click('[data-boton-lecturas]'); await pa.wait_for_selector('[data-resultado] .aviso')
            await pa.screenshot(path='/tmp/lec-03-android.png')
            await pa.click('[data-boton-lecturas]'); await pa.wait_for_timeout(300)
            rid = await pa.evaluate("async () => (await import('./js/nucleo.js')).estado.datos.rutas.find((x) => x.semilla === 'cbs-1').id")
            await pa.goto(URL + '#ruta/' + rid); await pa.wait_for_timeout(400)
            await pa.click('text=Python for Data Analysis, 3.ª ed.'); await pa.wait_for_selector('[data-abrir-archivo]')
            await pa.click('[data-abrir-archivo]'); await pa.wait_for_timeout(300)
            ult = (await pa.evaluate('window.__llamadas'))[-1]
            print(ult)
            assert ult[0] == 'plugin:lecturas|abrir' and ult[1]['raiz'].startswith('content://') and ult[1]['relativa'].startswith('CBS/Parte 1/')
            await b.close()
    finally:
        srv.terminate()
    if errores: print('\n'.join(errores)); sys.exit(1)
    print('OK · archivos de lectura')

asyncio.run(main())

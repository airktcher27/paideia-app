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
            await b.close()
    finally:
        srv.terminate()
    if errores: print('\n'.join(errores)); sys.exit(1)
    print('OK · archivos de lectura')

asyncio.run(main())

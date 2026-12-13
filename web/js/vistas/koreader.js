// Puente con KOReader: trae el tiempo de lectura al calendario de constancia y los subrayados a las fichas.
// Escritorio y Android (0.9): lee solo la carpeta de KOReader que eliges (o el respaldo que deja la Estación del lector),
// al abrir Paideia y con «Traer ahora». En Android la carpeta se elige con el selector del sistema (queda como permiso).
// En la web se elige el archivo statistics.sqlite3 o un respaldo .zip a mano.
import { estado, escapar, guardar, pintar, preferencia, guardarPreferencia, duracion } from "../nucleo.js";
import { abrirDialogo, toast } from "../ui.js";
import { puedeLeerKoreader, buscarKoreader, leerArchivoKoreader, enAndroid, elegirCarpetaKoreader } from "../plataforma.js";
import { leerZip } from "../zip-leer.js";
import { leerLua, libroDeMetadatos, leerEstadisticas, aplicarTiempo, aplicarSubrayados, elegirArchivosKoreader } from "../koreader.js";

export const carpetaKoreader = () => preferencia("carpetaKoreader", "");
// En Android la carpeta es un permiso content://…; para mostrarla se usa el nombre que dio el selector.
export const nombreCarpetaKoreader = () => (enAndroid() ? preferencia("carpetaKoreaderNombre", "") : "") || carpetaKoreader();

let promesaSQL = null;
export function cargarSQL() {
  if (!promesaSQL) {
    promesaSQL = new Promise((ok, mal) => {
      if (globalThis.initSqlJs) { ok(globalThis.initSqlJs); return; }
      const sc = document.createElement("script");
      sc.src = "js/vendor/sqljs/sql-wasm.js";
      sc.onload = () => ok(globalThis.initSqlJs);
      sc.onerror = () => mal(new Error("No pude cargar el lector de SQLite."));
      document.head.append(sc);
    }).then((iniciar) => iniciar({ locateFile: (f) => `js/vendor/sqljs/${f}` }));
    promesaSQL.catch(() => { promesaSQL = null; });
  }
  return promesaSQL;
}

const texto = (bytes) => new TextDecoder().decode(bytes);

// Lee la carpeta de KOReader de este equipo y aplica lo nuevo. Devuelve el resumen.
export async function traerDeKoreader(raiz = carpetaKoreader()) {
  if (!raiz) throw new Error("Primero elige la carpeta de KOReader.");
  const lista = await buscarKoreader(raiz);
  const sueltos = lista.filter((x) => !/\.zip$/i.test(x.rel));
  const { estadisticas, metadatos } = elegirArchivosKoreader(sueltos);
  // Si la carpeta solo tiene respaldos .zip, se usa el más reciente.
  const zipReciente = lista.filter((x) => /\.zip$/i.test(x.rel)).sort((a, b) => b.mtime - a.mtime)[0];
  if (!estadisticas && !metadatos.length && zipReciente) return traerDeZip(await leerArchivoKoreader(raiz, zipReciente.rel));
  return traerDeFuente(sueltos, (rel) => leerArchivoKoreader(raiz, rel));
}

// 4.4 · Un respaldo .zip de KOReader (el de la Estación o uno hecho a mano), en cualquier equipo, también Android.
export async function traerDeZip(bytes) {
  const z = leerZip(bytes);
  return traerDeFuente(z.entradas, (rel) => z.leer(rel));
}

// lista = [{ rel, mtime }], leerBytes(rel) → Uint8Array.
async function traerDeFuente(lista, leerBytes) {
  const d = estado.datos;
  const { estadisticas, metadatos } = elegirArchivosKoreader(lista);
  if (!estadisticas && !metadatos.length) throw new Error("En esa carpeta no encuentro statistics.sqlite3 ni carpetas .sdr de KOReader.");
  const libros = [];
  let ilegibles = 0;
  for (const m of metadatos) {
    try { const l = libroDeMetadatos(leerLua(texto(await leerBytes(m.rel)))); if (l) libros.push(l); }
    catch { ilegibles++; }
  }
  const sub = aplicarSubrayados(d, libros);
  let tiempo = { minutosNuevos: 0, dias: 0, recursos: 0, sinRecurso: [] };
  if (estadisticas) {
    const SQL = await cargarSQL();
    tiempo = aplicarTiempo(d, leerEstadisticas(SQL, await leerBytes(estadisticas.rel)), sub.porMd5);
  }
  const resumen = { fecha: Date.now(), estadisticas: !!estadisticas, libros: libros.length, ilegibles, subrayados: sub.nuevas, recursosSubrayados: sub.recursos, ...tiempo };
  guardarPreferencia("koreaderUltima", { fecha: resumen.fecha, minutosNuevos: resumen.minutosNuevos, subrayados: resumen.subrayados });
  if (resumen.minutosNuevos || resumen.subrayados) { guardar(); pintar(); }
  return resumen;
}

// Al abrir la app nativa, si ya elegiste la carpeta: en silencio, con un aviso solo si llegó algo.
export async function traerDeKoreaderAlAbrir() {
  if (!puedeLeerKoreader() || !carpetaKoreader()) return;
  try {
    const r = await traerDeKoreader();
    const partes = [];
    if (r.minutosNuevos) partes.push(`${duracion(r.minutosNuevos)} de lectura`);
    if (r.subrayados) partes.push(`${r.subrayados} ${r.subrayados === 1 ? "subrayado nuevo" : "subrayados nuevos"}`);
    if (partes.length) toast(`De KOReader: ${partes.join(" y ")}.`);
  } catch { /* la carpeta puede no estar montada; se intenta de nuevo la próxima vez */ }
}

function resumenHTML(r) {
  const lineas = [];
  if (r.estadisticas) lineas.push(r.minutosNuevos ? `<b>${duracion(r.minutosNuevos)}</b> de lectura nueva en ${r.dias} ${r.dias === 1 ? "día" : "días"}, de ${r.recursos} ${r.recursos === 1 ? "recurso" : "recursos"}.` : "El tiempo de lectura ya estaba al día.");
  else if (r.estadisticas === false) lineas.push("No encontré statistics.sqlite3: revisa que la carpeta sea la de KOReader y que el complemento de estadísticas esté activo.");
  if (r.libros !== undefined) lineas.push(r.subrayados ? `<b>${r.subrayados}</b> ${r.subrayados === 1 ? "subrayado nuevo" : "subrayados nuevos"} en ${r.recursosSubrayados} ${r.recursosSubrayados === 1 ? "ficha" : "fichas"} (de ${r.libros} libros con metadatos).` : `Los subrayados ya estaban al día (${r.libros} libros con metadatos).`);
  if (r.ilegibles) lineas.push(`${r.ilegibles} archivos de metadatos no se pudieron leer.`);
  const fuera = r.sinRecurso?.length || 0;
  return `<div class="aviso" style="margin-top:12px">${lineas.join("<br>")}</div>
    ${fuera ? `<details style="margin-top:10px"><summary class="enlace" style="cursor:pointer">${fuera} ${fuera === 1 ? "libro leído no es" : "libros leídos no son"} recursos de Paideia (no suman tiempo)</summary>
      <p class="ayuda" style="margin:6px 0">Si alguno sí lo es, vincula su archivo en <i>Archivos de lectura</i> o dale al recurso el mismo título.</p>
      <ul class="ayuda" style="margin:0;padding-left:18px">${r.sinRecurso.slice(0, 60).map((t) => `<li>${escapar(t)}</li>`).join("")}</ul></details>` : ""}`;
}

export function abrirDialogoKoreader() {
  const escritorio = puedeLeerKoreader();
  const android = enAndroid();
  const ultima = preferencia("koreaderUltima", null);
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo"><h2>KOReader</h2>
      <p class="ayuda">Paideia suma al calendario de constancia el tiempo que lees en KOReader los libros que son recursos de tus rutas, y pasa sus subrayados a la ficha de cada recurso (los amarillos se proponen para el glosario; los morados y rojos, para tarjetas). Las lecturas que no están en Paideia, como las de la universidad, no cuentan.</p>
      ${android ? `<div class="campo"><span>Carpeta de KOReader en este teléfono</span><div class="botones-fila"><b data-nombre-carpeta>${escapar(nombreCarpetaKoreader() || "sin elegir")}</b><button type="button" class="boton" data-elegir-carpeta>Elegir carpeta</button></div><input type="hidden" name="carpeta" value="${escapar(carpetaKoreader())}"></div>`
        : escritorio ? `<label class="campo"><span>Carpeta de KOReader en este equipo</span><input name="carpeta" value="${escapar(carpetaKoreader())}" placeholder="la copia de KOReader que deja la Estación del lector"></label>` : ""}
      ${escritorio ? `
      <p class="ayuda">Sirve la carpeta <code>koreader</code> del lector o el respaldo que guarda la Estación: Paideia busca dentro <code>settings/statistics.sqlite3</code> y las carpetas <code>.sdr</code> de cada libro, y si hay varias copias por fecha toma la más reciente. Desde ahora lo trae solo cada vez que abres Paideia en este ${android ? "teléfono" : "equipo"}.${android ? " En el teléfono suele estar en <code>koreader</code> de la memoria interna." : ""}</p>
      ${ultima ? `<p class="ayuda">Última vez: ${new Date(ultima.fecha).toLocaleString("es-CO")}.</p>` : ""}` : ""}
      <div class="botones-fila" style="margin-top:8px"><label class="boton">${escritorio ? "O elegir statistics.sqlite3" : "Elegir statistics.sqlite3"}<input type="file" name="estadisticas" accept=".sqlite3,.sqlite,.db,application/x-sqlite3,application/octet-stream" hidden></label>
        <label class="boton">Elegir un respaldo .zip<input type="file" name="respaldo" accept=".zip,application/zip" hidden></label></div>
      ${escritorio ? "" : `<p class="ayuda">Está en <code>koreader/settings/</code> del lector (o en el respaldo de la Estación). También sirve el respaldo .zip completo: trae el tiempo y los subrayados de una vez.</p>`}
      <div data-resultado></div></div>
      <div class="dialogo-pie"><button type="button" class="boton fantasma" onclick="this.closest('dialog').close()">Cerrar</button>
        ${escritorio ? `<button type="submit" class="boton primario" value="ok">Traer ahora</button>` : ""}</div>`,
    alAbrir: (form) => {
      form.querySelector("[data-elegir-carpeta]")?.addEventListener("click", async () => {
        try {
          const r = await elegirCarpetaKoreader();
          if (!r?.raiz) return;
          form.carpeta.value = r.raiz;
          guardarPreferencia("carpetaKoreaderNombre", r.nombre || "");
          form.querySelector("[data-nombre-carpeta]").textContent = r.nombre || "carpeta elegida";
        } catch (err) { form.querySelector("[data-resultado]").innerHTML = `<p class="error-form">${escapar(String(err?.message || err))}</p>`; }
      });
      form.respaldo.addEventListener("change", async () => {
        const archivo = form.respaldo.files[0];
        if (!archivo) return;
        const caja = form.querySelector("[data-resultado]");
        caja.innerHTML = `<p class="ayuda">Leyendo el respaldo…</p>`;
        try { caja.innerHTML = resumenHTML(await traerDeZip(new Uint8Array(await archivo.arrayBuffer()))); }
        catch (err) { caja.innerHTML = `<p class="error-form">No pude leer ese .zip: ${escapar(String(err?.message || err))}</p>`; }
      });
      form.estadisticas.addEventListener("change", async () => {
        const archivo = form.estadisticas.files[0];
        if (!archivo) return;
        const caja = form.querySelector("[data-resultado]");
        caja.innerHTML = `<p class="ayuda">Leyendo…</p>`;
        try {
          const SQL = await cargarSQL();
          const r = aplicarTiempo(estado.datos, leerEstadisticas(SQL, new Uint8Array(await archivo.arrayBuffer())));
          if (r.minutosNuevos) { guardar(); pintar(); }
          caja.innerHTML = resumenHTML({ estadisticas: true, ...r });
        } catch (err) { caja.innerHTML = `<p class="error-form">No pude leer ese archivo: ${escapar(String(err?.message || err))}</p>`; }
      });
    },
    alEnviar: async (form) => {
      const caja = form.querySelector("[data-resultado]");
      const raiz = form.carpeta.value.trim().replace(/[\\/]+$/, "");
      if (!raiz) { caja.innerHTML = `<p class="error-form">${android ? "Elige la carpeta." : "Escribe la carpeta."}</p>`; return false; }
      caja.innerHTML = `<p class="ayuda">Buscando…</p>`;
      try {
        const r = await traerDeKoreader(raiz);
        guardarPreferencia("carpetaKoreader", raiz);
        caja.innerHTML = resumenHTML(r);
      } catch (err) { caja.innerHTML = `<p class="error-form">${escapar(String(err?.message || err))}</p>`; }
      return false;
    },
  });
}

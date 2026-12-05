// Bocetos: fotos de tus dibujos, para ver el avance. Se guardan solo en este dispositivo (son pesadas para la
// sincronización cifrada); se pueden descargar todas en un .zip para respaldarlas.
import { estado, escapar, pintar, fechaCorta, hoyISO, nuevoId, MESES } from "../nucleo.js";
import { buscarPaso, buscarRuta } from "../modelo.js";
import { abrirDialogo, toast, confirmar } from "../ui.js";
import { zip } from "../zip.js";

const BD = "paideia-bocetos";
let bd = null;
function abrir() {
  if (bd) return bd;
  bd = new Promise((resolve, reject) => {
    const req = indexedDB.open(BD, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("bocetos", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { bd = null; reject(req.error); };
  });
  return bd;
}
const pedir = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function tienda(modo = "readonly") { return (await abrir()).transaction("bocetos", modo).objectStore("bocetos"); }

export async function listarBocetos(filtro = {}) {
  const todos = await pedir((await tienda()).getAll());
  return todos.filter((b) => (!filtro.pasoId || b.pasoId === filtro.pasoId) && (!filtro.rutaId || b.rutaId === filtro.rutaId)).sort((a, b) => b.creado - a.creado);
}

// Reduce la foto (lado mayor 1600 px) y hace una miniatura: una foto del celular pasa de ~4 MB a ~300 KB.
async function reducir(archivo, lado, calidad) {
  const img = await createImageBitmap(archivo);
  const k = Math.min(1, lado / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", calidad));
  return { blob, ancho: c.width, alto: c.height };
}

export async function guardarBoceto(archivo, { pasoId = null, rutaId = null, nota = "" } = {}) {
  const grande = await reducir(archivo, 1600, 0.85);
  const mini = await reducir(archivo, 420, 0.75);
  const b = { id: nuevoId(), creado: Date.now(), fecha: hoyISO(), pasoId, rutaId, nota, imagen: grande.blob, miniatura: mini.blob, ancho: grande.ancho, alto: grande.alto };
  await pedir((await tienda("readwrite")).put(b));
  return b;
}
async function actualizar(b) { await pedir((await tienda("readwrite")).put(b)); }
async function borrar(id) { await pedir((await tienda("readwrite")).delete(id)); }

const urls = new Set();
const url = (blob) => { const u = URL.createObjectURL(blob); urls.add(u); return u; };
function soltarURLs() { for (const u of urls) URL.revokeObjectURL(u); urls.clear(); }

const tituloDe = (b) => {
  const x = b.pasoId ? buscarPaso(estado.datos, b.pasoId) : null;
  return x ? x.paso.titulo : "Boceto libre";
};

let filtroRuta = "";
export async function pintarBocetos(raiz) {
  soltarURLs();
  const d = estado.datos;
  const rutasDibujo = d.rutas.filter((r) => r.modulos.some((m) => m.pasos.some((p) => p.tipo === "dibujo")));
  raiz.innerHTML = `<div class="cabeza-vista"><div class="titulos"><h1>Bocetos</h1><p class="bajada" id="bajada-bocetos">Cargando…</p></div>
    <div class="botones-fila"><label class="boton primario">Subir boceto<input type="file" accept="image/*" capture="environment" multiple hidden id="subir-boceto"></label></div></div>
    ${rutasDibujo.length > 1 ? `<div class="filtros"><select class="selector" id="filtro-bocetos"><option value="">Todas las rutas</option>${rutasDibujo.map((r) => `<option value="${r.id}" ${filtroRuta === r.id ? "selected" : ""}>${escapar(r.nombre)}</option>`).join("")}</select></div>` : ""}
    <div id="galeria"></div>
    <p class="ayuda">Las fotos se guardan solo en este dispositivo. <button type="button" class="enlace" id="descargar-bocetos">Descargarlas todas (.zip)</button></p>`;
  raiz.querySelector("#filtro-bocetos")?.addEventListener("change", (e) => { filtroRuta = e.target.value; pintar(); });
  raiz.querySelector("#subir-boceto").addEventListener("change", async (e) => { await subir([...e.target.files], {}); pintar(); });
  raiz.querySelector("#descargar-bocetos").addEventListener("click", descargarTodos);

  let lista = [];
  try { lista = await listarBocetos({ rutaId: filtroRuta || null }); } catch { raiz.querySelector("#bajada-bocetos").textContent = "Este dispositivo no permite guardar fotos aquí."; return; }
  if (!document.body.contains(raiz.querySelector("#galeria"))) return;
  raiz.querySelector("#bajada-bocetos").textContent = lista.length
    ? `${lista.length} ${lista.length === 1 ? "boceto" : "bocetos"}${lista.length > 1 ? ` · desde el ${fechaCorta(lista.at(-1).fecha)}` : ""}`
    : "Sube fotos de tus ejercicios de dibujo para ver cómo avanzas.";
  const porMes = new Map();
  for (const b of lista) { const k = b.fecha.slice(0, 7); if (!porMes.has(k)) porMes.set(k, []); porMes.get(k).push(b); }
  raiz.querySelector("#galeria").innerHTML = lista.length
    ? [...porMes].map(([mes, bs]) => `<p class="subtitulo">${MESES[Number(mes.slice(5)) - 1]} ${mes.slice(0, 4)}</p><div class="galeria">${bs.map((b) => `<button type="button" class="boceto" data-boceto="${b.id}">
        <img src="${url(b.miniatura)}" alt="${escapar(tituloDe(b))}" loading="lazy"><span>${escapar(tituloDe(b))}</span><small>${fechaCorta(b.fecha)}</small></button>`).join("")}</div>`).join("")
    : `<div class="tarjeta"><p class="ayuda" style="margin:0">En los pasos de <b>dibujo</b> de tus rutas también puedes subir la foto al terminar.</p></div>`;
  raiz.querySelectorAll("[data-boceto]").forEach((el) => el.addEventListener("click", () => verBoceto(el.dataset.boceto, lista)));
}

export async function subir(archivos, datos) {
  let n = 0;
  for (const a of archivos) {
    if (!a.type.startsWith("image/")) continue;
    try { await guardarBoceto(a, datos); n++; } catch { toast(`No pude leer ${a.name}`); }
  }
  if (n) toast(n === 1 ? "Boceto guardado" : `${n} bocetos guardados`);
  return n;
}

function verBoceto(id, lista) {
  let i = lista.findIndex((b) => b.id === id);
  if (i < 0) return;
  abrirDialogo({
    ancho: true,
    html: `<div class="dialogo-cuerpo visor-boceto" id="visor"></div>
      <div class="dialogo-pie"><button type="button" class="boton peligro izquierda" data-borrar-boceto>Borrar</button>
        <button type="button" class="boton fantasma" data-mover="1">← Anterior</button><button type="button" class="boton fantasma" data-mover="-1">Siguiente →</button>
        <button type="button" class="boton" data-bajar-boceto>Descargar</button><button class="boton primario" value="ok">Listo</button></div>`,
    alAbrir: (f, dlg) => {
      const mostrar = () => {
        const b = lista[i];
        const x = b.pasoId ? buscarPaso(estado.datos, b.pasoId) : null;
        const ruta = b.rutaId ? buscarRuta(estado.datos, b.rutaId) : null;
        f.querySelector("#visor").innerHTML = `<img src="${url(b.imagen)}" alt="">
          <p class="etiqueta">${fechaCorta(b.fecha)}${ruta ? ` · ${escapar(ruta.nombre)}` : ""}</p><p style="margin:2px 0 8px"><b>${escapar(x ? x.paso.titulo : "Boceto libre")}</b></p>
          <label class="campo"><span>Nota</span><input type="text" name="nota" value="${escapar(b.nota || "")}" placeholder="Qué practicaste, qué corregir la próxima vez"></label>`;
        f.querySelector("[data-mover='1']").disabled = i >= lista.length - 1;
        f.querySelector("[data-mover='-1']").disabled = i <= 0;
      };
      const guardarNota = async () => { const b = lista[i]; const v = f.nota?.value.trim() ?? b.nota; if (v !== (b.nota || "")) { b.nota = v; await actualizar(b); } };
      f.addEventListener("click", async (e) => {
        const m = e.target.closest("[data-mover]");
        if (m) { await guardarNota(); i = Math.min(lista.length - 1, Math.max(0, i + Number(m.dataset.mover))); mostrar(); return; }
        if (e.target.closest("[data-bajar-boceto]")) { const b = lista[i]; const a = document.createElement("a"); a.href = url(b.imagen); a.download = `boceto-${b.fecha}.jpg`; a.click(); return; }
        if (e.target.closest("[data-borrar-boceto]")) {
          if (!(await confirmar("¿Borrar esta foto? No está en ningún otro lado.", { si: "Borrar", peligro: true }))) return;
          await borrar(lista[i].id);
          dlg.close(); pintar();
        }
      });
      f._guardarNota = guardarNota;
      mostrar();
    },
    alEnviar: async (f) => { await f._guardarNota(); pintar(); },
  });
}

async function descargarTodos() {
  const lista = await listarBocetos();
  if (!lista.length) { toast("Todavía no hay bocetos."); return; }
  const archivos = await Promise.all(lista.map(async (b, k) => ({
    nombre: `${b.fecha}-${String(k + 1).padStart(3, "0")}-${tituloDe(b).replace(/[^\p{L}\p{N} _-]+/gu, "").slice(0, 40).trim() || "boceto"}.jpg`,
    contenido: new Uint8Array(await b.imagen.arrayBuffer()),
    fecha: new Date(b.creado),
  })));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(zip(archivos));
  a.download = `paideia-bocetos-${hoyISO()}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// En el diálogo de un paso de dibujo: miniaturas de ese paso.
export async function miniaturasPaso(contenedor, pasoId) {
  try {
    const lista = await listarBocetos({ pasoId });
    contenedor.innerHTML = lista.length
      ? `<div class="galeria chica">${lista.slice(0, 8).map((b) => `<img src="${url(b.miniatura)}" alt="Boceto del ${fechaCorta(b.fecha)}" title="${fechaCorta(b.fecha)}">`).join("")}</div>`
      : "";
  } catch { contenedor.innerHTML = ""; }
}

// 0.8 · Paleta de comandos (Ctrl+K o Cmd+K): ir a cualquier sección, ruta, recurso o concepto escribiendo
// unas letras, sin pasar por el menú. Busca sin tildes ni mayúsculas, por palabras sueltas.
import { estado, escapar } from "../nucleo.js";

const quitarTildes = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const SECCIONES = [
  ["hoy", "Hoy"], ["rutas", "Rutas"], ["recursos", "Recursos"], ["repaso", "Repaso"], ["eco", "Buscar por idea"],
  ["glosario", "Glosario"], ["mapa", "Mapa de conceptos"], ["linea", "Línea de tiempo"], ["novedades", "Novedades"],
  ["progreso", "Progreso"], ["semana", "Semana"], ["areas", "Áreas"], ["bocetos", "Bocetos"],
];

export function elementosPaleta(d) {
  const lista = SECCIONES.map(([id, nombre]) => ({ tipo: "Sección", nombre, destino: `#${id}` }));
  lista.push({ tipo: "Acción", nombre: "Abrir los ajustes", accion: "ajustes" });
  lista.push({ tipo: "Acción", nombre: "Modo enfocado (sin menú)", accion: "enfoque" });
  for (const r of d?.rutas || []) lista.push({ tipo: "Ruta", nombre: r.nombre, destino: `#ruta/${r.id}` });
  for (const r of d?.recursos || []) lista.push({ tipo: "Recurso", nombre: r.titulo + (r.autor ? ` · ${r.autor}` : ""), destino: `#ficha/${r.id}` });
  for (const c of d?.conceptos || []) if (c.termino) lista.push({ tipo: "Concepto", nombre: c.termino, destino: `#glosario/${c.id}` });
  return lista;
}

// Todas las palabras tienen que aparecer; gana lo que empieza igual y las secciones van primero a igual puntaje.
export function filtrarPaleta(lista, consulta, max = 30) {
  const palabras = quitarTildes(consulta).split(/\s+/).filter(Boolean);
  if (!palabras.length) return lista.filter((x) => x.tipo === "Sección" || x.tipo === "Acción").slice(0, max);
  const orden = { Sección: 0, Acción: 1, Ruta: 2, Concepto: 3, Recurso: 4 };
  return lista
    .map((x) => { const n = quitarTildes(x.nombre); if (!palabras.every((p) => n.includes(p))) return null; return { x, puntos: (n.startsWith(palabras[0]) ? 0 : 1) * 10 + orden[x.tipo] }; })
    .filter(Boolean).sort((a, b) => a.puntos - b.puntos).slice(0, max).map((y) => y.x);
}

let dialogo = null;
export function abrirPaleta() {
  if (dialogo?.open) return;
  const todos = elementosPaleta(estado.datos);
  dialogo = document.createElement("dialog");
  dialogo.className = "paleta mv-dialogo";
  dialogo.setAttribute("aria-label", "Ir a");
  dialogo.innerHTML = `<input type="text" placeholder="Ir a una sección, ruta, recurso o concepto…" aria-label="Ir a" autocomplete="off" role="combobox" aria-controls="paleta-lista" aria-expanded="true"><ul id="paleta-lista" role="listbox"></ul>`;
  document.body.append(dialogo);
  const campo = dialogo.querySelector("input");
  const ul = dialogo.querySelector("ul");
  let vistos = [], sel = 0;
  const pintar = () => {
    vistos = filtrarPaleta(todos, campo.value);
    sel = Math.min(sel, Math.max(0, vistos.length - 1));
    ul.innerHTML = vistos.length ? vistos.map((x, i) => `<li role="option" id="paleta-${i}" data-i="${i}" aria-selected="${i === sel}"><span>${escapar(x.nombre)}</span><span class="tipo">${x.tipo}</span></li>`).join("") : `<li aria-disabled="true">Nada con eso</li>`;
    campo.setAttribute("aria-activedescendant", vistos.length ? `paleta-${sel}` : "");
    ul.querySelector(`[aria-selected="true"]`)?.scrollIntoView({ block: "nearest" });
  };
  const elegir = (x) => {
    if (!x) return;
    dialogo.close();
    if (x.destino) location.hash = x.destino;
    else if (x.accion === "ajustes") document.getElementById("boton-ajustes")?.click();
    else if (x.accion === "enfoque") document.body.dataset.enfoque = document.body.dataset.enfoque === "si" ? "" : "si";
  };
  campo.addEventListener("input", () => { sel = 0; pintar(); });
  campo.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, vistos.length - 1); pintar(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); pintar(); }
    else if (e.key === "Enter") { e.preventDefault(); elegir(vistos[sel]); }
  });
  ul.addEventListener("click", (e) => { const li = e.target.closest("[data-i]"); if (li) elegir(vistos[Number(li.dataset.i)]); });
  dialogo.addEventListener("click", (e) => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener("close", () => dialogo.remove());
  pintar();
  dialogo.showModal();
  campo.focus();
}

// 0.9 · Lo que Paideia hace solo en la app nativa: bandeja del sistema (escritorio), avisos propios de repaso,
// «Compartir → Paideia» y el widget (Android). En la web nada de esto corre: todas las funciones de plataforma.js
// devuelven sin hacer nada.
import { estado, preferencia, guardarPreferencia, hoyISO } from "./nucleo.js";
import { colaRepaso } from "./estudio.js";
import { rutasActivas, resumenRuta, buscarPaso } from "./modelo.js";
import { sesionEnCurso } from "./vistas/paso.js";
import { guardarCompartido } from "./vistas/recursos.js";
import {
  enTauri, enAndroid, tieneBandeja, estadoBandeja, cerrarALaBandeja, alMenuBandeja, puedeAvisar, permisoAvisos,
  avisarAhora, programarAviso, cancelarAviso, recogerCompartidos, actualizarWidget,
} from "./plataforma.js";

// Preferencias de este dispositivo (no viajan a los otros).
export const cerrarEnBandeja = () => preferencia("cerrarBandeja", false);
export const avisosPropios = () => preferencia("avisosPropios", false);

const ID_AVISO = 4100; // 4100…4106: un aviso por día, para la semana que viene (Android)
const hora = () => {
  const [h, m] = String(estado.datos.ajustes.horaAviso || "19:00").split(":").map(Number);
  return { h: h || 19, m: m || 0 };
};
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// ---------- textos que comparten la bandeja y el widget ----------
function siguienteTexto(d) {
  for (const ruta of rutasActivas(d)) {
    const s = resumenRuta(d, ruta).siguiente;
    if (s) return s.paso.titulo;
  }
  return "";
}

function textoEstado() {
  const d = estado.datos;
  const s = sesionEnCurso();
  if (s) {
    const x = buscarPaso(d, s.pasoId);
    const min = Math.round((Date.now() - s.inicio) / 60000);
    if (x) return `Sesión: ${x.paso.titulo} · ${min} min`.slice(0, 80);
  }
  const n = colaRepaso(d).total;
  return n ? `${plural(n, "repaso", "repasos")} para hoy` : "Sin repasos pendientes hoy";
}

export function refrescarNativo() {
  if (!enTauri()) return;
  try {
    estadoBandeja(textoEstado());
    if (enAndroid()) {
      const d = estado.datos;
      const n = colaRepaso(d).total;
      actualizarWidget({
        repasos: n ? `${plural(n, "tarjeta", "tarjetas")} para repasar` : "Repaso al día",
        siguiente: siguienteTexto(d) || "Elige una ruta para empezar",
        fecha: `Actualizado ${new Date().toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" })}`,
      });
    }
  } catch { /* nunca debe romper la app */ }
}

// ---------- avisos propios de repaso ----------
// Android: se programan los de los próximos 7 días cada vez que se abre o se cierra la app (así el número del de hoy
// queda al día). Escritorio: Tauri no programa avisos, así que se revisa cada minuto mientras Paideia está abierta.
async function programarAvisosAndroid() {
  for (let i = 0; i < 7; i++) await cancelarAviso(ID_AVISO + i);
  if (!avisosPropios() || !(await permisoAvisos())) return;
  const { h, m } = hora();
  const ahora = new Date();
  for (let i = 0; i < 7; i++) {
    const cuando = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i, h, m, 0, 0);
    if (cuando <= ahora) continue;
    if (i === 0 && preferencia("avisoPropioUltimo", "") === hoyISO()) continue;
    const n = colaRepaso(estado.datos, cuando).total;
    if (!n) continue;
    try {
      await programarAviso(ID_AVISO + i, cuando, "Paideia", i === 0 ? `Tienes ${plural(n, "tarjeta", "tarjetas")} para repasar hoy.` : "Tienes tarjetas para repasar hoy.");
    } catch { return; }
  }
}

function revisarAvisoEscritorio() {
  if (!avisosPropios()) return;
  const { h, m } = hora();
  const ahora = new Date();
  if (ahora.getHours() * 60 + ahora.getMinutes() < h * 60 + m) return;
  if (preferencia("avisoPropioUltimo", "") === hoyISO()) return;
  const n = colaRepaso(estado.datos).total;
  guardarPreferencia("avisoPropioUltimo", hoyISO());
  if (n) avisarAhora("Paideia", `Tienes ${plural(n, "tarjeta", "tarjetas")} para repasar hoy.`, ID_AVISO).catch(() => {});
}

export async function activarAvisosPropios(activo) {
  guardarPreferencia("avisosPropios", !!activo);
  if (activo && !(await permisoAvisos(true))) {
    guardarPreferencia("avisosPropios", false);
    return false;
  }
  if (enAndroid()) await programarAvisosAndroid();
  return true;
}

export function activarCerrarEnBandeja(activo) {
  guardarPreferencia("cerrarBandeja", !!activo);
  cerrarALaBandeja(activo);
}

// ---------- «Compartir → Paideia» en Android ----------
async function traerCompartidos() {
  const lista = await recogerCompartidos();
  for (const c of lista) await guardarCompartido({ titulo: c.titulo || "", texto: c.texto || "" });
}

// ---------- arranque ----------
export function iniciarNativo() {
  if (!enTauri()) return;
  refrescarNativo();
  setInterval(refrescarNativo, 60 * 1000);
  if (tieneBandeja()) {
    cerrarALaBandeja(cerrarEnBandeja());
    alMenuBandeja((id) => { location.hash = id === "repaso" ? "#repaso" : "#hoy"; });
  }
  if (puedeAvisar()) {
    if (enAndroid()) setTimeout(() => programarAvisosAndroid().catch(() => {}), 5000);
    else { revisarAvisoEscritorio(); setInterval(revisarAvisoEscritorio, 60 * 1000); }
  }
  if (enAndroid()) {
    traerCompartidos();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") { traerCompartidos(); refrescarNativo(); }
      else { refrescarNativo(); programarAvisosAndroid().catch(() => {}); }
    });
  }
}

// Sección de Ajustes (solo en la app nativa).
export function ajustesNativosHTML() {
  if (!enTauri()) return "";
  return `<div class="ajustes-seccion"><h3>En este ${enAndroid() ? "teléfono" : "equipo"}</h3>
    ${puedeAvisar() ? `<label class="casilla"><input type="checkbox" name="avisosPropios" ${avisosPropios() ? "checked" : ""}> Avisarme aquí mismo cuando haya tarjetas para repasar (a la hora de «A partir de»)</label>
    <p class="ayuda">${enAndroid() ? "El aviso queda programado en el teléfono y llega aunque Paideia esté cerrada." : "En el computador llega mientras Paideia esté abierta o en la bandeja."} No necesita ntfy.</p>` : ""}
    ${tieneBandeja() ? `<label class="casilla"><input type="checkbox" name="cerrarBandeja" ${cerrarEnBandeja() ? "checked" : ""}> Al cerrar la ventana, dejar Paideia en la bandeja del sistema</label>
    <p class="ayuda">El ícono de la bandeja muestra la sesión en curso o los repasos de hoy; para salir del todo usa «Salir» en su menú.</p>` : ""}
    ${enAndroid() ? `<p class="ayuda">Para guardar en la bandeja de Paideia, usa «Compartir → Paideia» en cualquier app. El widget «Paideia» está en la lista de widgets del teléfono.</p>` : ""}</div>`;
}

export async function guardarAjustesNativos(f) {
  if (!enTauri()) return;
  if (f.cerrarBandeja) activarCerrarEnBandeja(f.cerrarBandeja.checked);
  if (f.avisosPropios && f.avisosPropios.checked !== avisosPropios()) {
    const ok = await activarAvisosPropios(f.avisosPropios.checked);
    if (!ok) return `No tengo permiso para mostrar avisos en este ${enAndroid() ? "teléfono" : "equipo"}.`;
  } else if (f.avisosPropios && enAndroid()) programarAvisosAndroid().catch(() => {});
  return "";
}

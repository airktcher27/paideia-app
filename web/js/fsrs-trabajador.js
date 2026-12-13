// 0.9 · Corre el ajuste de FSRS fuera de la ventana principal (ver fsrs-optimizar.js), para que la app no se trabe.
import { optimizar } from "./fsrs-optimizar.js";

self.onmessage = (e) => {
  try {
    const r = optimizar(e.data.seqs, { inicial: e.data.inicial, alProgreso: (p) => self.postMessage({ progreso: p }) });
    self.postMessage({ resultado: r });
  } catch (err) {
    self.postMessage({ error: String(err?.message || err) });
  }
};

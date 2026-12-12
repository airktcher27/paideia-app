// 0.8 · Lector mínimo de .zip (sin librerías): lista el contenido y saca archivos guardados sin comprimir
// o con deflate, usando DecompressionStream del navegador. Sirve para los respaldos de KOReader.
// No soporta zip con contraseña ni ZIP64 (más de 4 GB). El que escribe .zip está en zip.js.

const u16 = (v, o) => v.getUint16(o, true);
const u32 = (v, o) => v.getUint32(o, true);
const fechaDos = (fecha, hora) => new Date(1980 + (fecha >> 9), ((fecha >> 5) & 15) - 1, fecha & 31, hora >> 11, (hora >> 5) & 63, (hora & 31) * 2).getTime();

export function leerZip(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let fin = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (u32(v, i) === 0x06054b50) { fin = i; break; }
  if (fin < 0) throw new Error("No parece un archivo .zip.");
  const total = u16(v, fin + 10);
  let p = u32(v, fin + 16);
  if (p === 0xffffffff) throw new Error("Ese .zip es demasiado grande (ZIP64).");
  const dec = new TextDecoder();
  const entradas = [];
  for (let i = 0; i < total; i++) {
    if (u32(v, p) !== 0x02014b50) throw new Error("El .zip está dañado.");
    const largoNombre = u16(v, p + 28), largoExtra = u16(v, p + 30), largoComentario = u16(v, p + 32);
    const rel = dec.decode(b.subarray(p + 46, p + 46 + largoNombre)).replace(/\\/g, "/");
    if (!rel.endsWith("/")) entradas.push({ rel, mtime: fechaDos(u16(v, p + 14), u16(v, p + 12)), metodo: u16(v, p + 10), comprimido: u32(v, p + 20), local: u32(v, p + 42), cifrado: u16(v, p + 8) & 1 });
    p += 46 + largoNombre + largoExtra + largoComentario;
  }
  return {
    entradas,
    async leer(rel) {
      const e = entradas.find((x) => x.rel === rel);
      if (!e) throw new Error(`No está en el .zip: ${rel}`);
      if (e.cifrado) throw new Error("El .zip tiene contraseña.");
      const ini = e.local + 30 + u16(v, e.local + 26) + u16(v, e.local + 28);
      const datos = b.subarray(ini, ini + e.comprimido);
      if (e.metodo === 0) return datos.slice();
      if (e.metodo !== 8) throw new Error(`Compresión no soportada (${e.metodo}).`);
      const flujo = new Blob([datos]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Uint8Array(await new Response(flujo).arrayBuffer());
    },
  };
}

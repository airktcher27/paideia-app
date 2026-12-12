import assert from "node:assert/strict";
import { zip } from "../web/js/zip.js";
import { leerZip } from "../web/js/zip-leer.js";
import { deflateRawSync } from "node:zlib";

// Sin comprimir (el que escribe Paideia)
const blob = zip([{ nombre: "koreader/settings/statistics.sqlite3", contenido: new Uint8Array([1, 2, 3]), fecha: new Date(2026, 11, 1, 10, 0) }, { nombre: "koreader/x.sdr/metadata.pdf.lua", contenido: "return {}" }]);
const z = leerZip(new Uint8Array(await blob.arrayBuffer()));
assert.deepEqual(z.entradas.map((e) => e.rel), ["koreader/settings/statistics.sqlite3", "koreader/x.sdr/metadata.pdf.lua"]);
assert.deepEqual([...(await z.leer("koreader/settings/statistics.sqlite3"))], [1, 2, 3]);
assert.equal(new TextDecoder().decode(await z.leer("koreader/x.sdr/metadata.pdf.lua")), "return {}");
assert.equal(new Date(z.entradas[0].mtime).getDate(), 1);

// Con deflate: se cambia el método de una entrada armada a mano
const texto = new TextEncoder().encode("hola ".repeat(200));
const comp = deflateRawSync(texto);
const nombre = new TextEncoder().encode("a.txt");
const local = new Uint8Array(30 + nombre.length + comp.length); const lv = new DataView(local.buffer);
lv.setUint32(0, 0x04034b50, true); lv.setUint16(8, 8, true); lv.setUint32(18, comp.length, true); lv.setUint32(22, texto.length, true); lv.setUint16(26, nombre.length, true);
local.set(nombre, 30); local.set(comp, 30 + nombre.length);
const cen = new Uint8Array(46 + nombre.length); const cv = new DataView(cen.buffer);
cv.setUint32(0, 0x02014b50, true); cv.setUint16(10, 8, true); cv.setUint16(14, (46 << 9) | (1 << 5) | 1, true); cv.setUint32(20, comp.length, true); cv.setUint32(24, texto.length, true); cv.setUint16(28, nombre.length, true); cv.setUint32(42, 0, true);
cen.set(nombre, 46);
const fin = new Uint8Array(22); const fv = new DataView(fin.buffer);
fv.setUint32(0, 0x06054b50, true); fv.setUint16(8, 1, true); fv.setUint16(10, 1, true); fv.setUint32(12, cen.length, true); fv.setUint32(16, local.length, true);
const todo = new Uint8Array([...local, ...cen, ...fin]);
const z2 = leerZip(todo);
assert.equal(new TextDecoder().decode(await z2.leer("a.txt")), "hola ".repeat(200));
assert.throws(() => leerZip(new Uint8Array(10)), /zip/);
console.log("zip: ok");

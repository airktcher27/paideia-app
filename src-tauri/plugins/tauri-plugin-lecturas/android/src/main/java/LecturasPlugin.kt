package io.github.airktcher27.lecturas

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.util.Base64
import android.webkit.MimeTypeMap
import java.text.Normalizer
import androidx.activity.result.ActivityResult
import androidx.documentfile.provider.DocumentFile
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSArray
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

@InvokeArg
class ListarArgs {
    lateinit var raiz: String
}

@InvokeArg
class AbrirArgs {
    lateinit var raiz: String
    lateinit var relativa: String
}

@InvokeArg
class SecretoArgs {
    lateinit var clave: String
    var valor: String? = null
}

@InvokeArg
class WidgetArgs {
    var repasos: String = ""
    var siguiente: String = ""
    var fecha: String = ""
}

@InvokeArg
class KoreaderArgs {
    lateinit var raiz: String
    var relativa: String? = null
}

// Archivos de lectura de Paideia en Android: la persona elige una carpeta con el selector del sistema
// (el permiso queda guardado), Paideia la lista y abre cada archivo con la app que la persona prefiera.
@TauriPlugin
class LecturasPlugin(private val activity: Activity) : Plugin(activity) {
    private val extensiones = setOf("pdf", "epub", "djvu", "mobi", "azw3", "cbz", "cbr", "fb2", "docx", "txt", "md", "html")

    private fun extension(nombre: String) = nombre.substringAfterLast('.', "").lowercase()

    private fun nfc(s: String) = Normalizer.normalize(s, Normalizer.Form.NFC)

    // Busca un hijo por nombre sin importar en qué forma Unicode vienen las tildes.
    private fun hijo(dir: DocumentFile, nombre: String): DocumentFile? =
        dir.findFile(nombre) ?: dir.listFiles().firstOrNull { nfc(it.name ?: "") == nfc(nombre) }

    private fun carpeta(raiz: String): DocumentFile? = DocumentFile.fromTreeUri(activity, Uri.parse(raiz))

    @Command
    fun elegirCarpeta(invoke: Invoke) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        startActivityForResult(invoke, intent, "carpetaElegida")
    }

    @ActivityCallback
    fun carpetaElegida(invoke: Invoke, result: ActivityResult) {
        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) {
            invoke.reject("No elegiste ninguna carpeta")
            return
        }
        try {
            activity.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
        } catch (e: Exception) {
            // Sin permiso persistente igual funciona mientras la app siga abierta.
        }
        val r = JSObject()
        r.put("raiz", uri.toString())
        r.put("nombre", DocumentFile.fromTreeUri(activity, uri)?.name ?: "")
        invoke.resolve(r)
    }

    private fun recorrer(dir: DocumentFile, prefijo: String, profundidad: Int, salida: JSArray) {
        if (profundidad > 6) return
        for (f in dir.listFiles()) {
            val nombre = f.name ?: continue
            if (nombre.startsWith(".")) continue
            if (f.isDirectory) {
                recorrer(f, "$prefijo$nombre/", profundidad + 1, salida)
            } else if (extension(nombre) in extensiones) {
                salida.put("$prefijo$nombre")
            }
        }
    }

    @Command
    fun listar(invoke: Invoke) {
        val args = invoke.parseArgs(ListarArgs::class.java)
        Thread {
            try {
                val dir = carpeta(args.raiz)
                if (dir == null || !dir.canRead()) {
                    invoke.reject("No tengo permiso para esa carpeta; elígela de nuevo")
                } else {
                    val archivos = JSArray()
                    recorrer(dir, "", 0, archivos)
                    val r = JSObject()
                    r.put("archivos", archivos)
                    invoke.resolve(r)
                }
            } catch (e: Exception) {
                invoke.reject(e.message ?: "No pude leer la carpeta")
            }
        }.start()
    }

    @Command
    fun abrir(invoke: Invoke) {
        val args = invoke.parseArgs(AbrirArgs::class.java)
        try {
            var f: DocumentFile = carpeta(args.raiz) ?: throw Exception("No tengo permiso para la carpeta de lecturas; elígela de nuevo")
            for (parte in args.relativa.split("/")) {
                f = hijo(f, parte) ?: throw Exception("No encuentro el archivo; quizá lo moviste o le cambiaste el nombre")
            }
            val nombre = f.name ?: ""
            if (!f.isFile || extension(nombre) !in extensiones) throw Exception("Ese archivo no se puede abrir desde Paideia")
            val tipo = f.type ?: MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension(nombre)) ?: "application/octet-stream"
            val intent = Intent(Intent.ACTION_VIEW)
            intent.setDataAndType(f.uri, tipo)
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
            activity.startActivity(intent)
            invoke.resolve()
        } catch (e: ActivityNotFoundException) {
            invoke.reject("No tienes una app para abrir este tipo de archivo")
        } catch (e: Exception) {
            invoke.reject(e.message ?: "No pude abrir el archivo")
        }
    }

    // ---------- Secretos (0.9): tokens cifrados con el Android Keystore ----------
    @Command
    fun secretoGuardar(invoke: Invoke) {
        val args = invoke.parseArgs(SecretoArgs::class.java)
        try {
            Secretos.guardar(activity, args.clave, args.valor ?: "")
            invoke.resolve()
        } catch (e: Exception) {
            invoke.reject(e.message ?: "No pude guardar el secreto")
        }
    }

    @Command
    fun secretoLeer(invoke: Invoke) {
        val args = invoke.parseArgs(SecretoArgs::class.java)
        try {
            val r = JSObject()
            r.put("valor", Secretos.leer(activity, args.clave))
            invoke.resolve(r)
        } catch (e: Exception) {
            invoke.reject(e.message ?: "No pude leer el secreto")
        }
    }

    @Command
    fun secretoBorrar(invoke: Invoke) {
        val args = invoke.parseArgs(SecretoArgs::class.java)
        Secretos.borrar(activity, args.clave)
        invoke.resolve()
    }

    // ---------- Compartir (0.9): lo que llegó por «Compartir» desde otras apps ----------
    @Command
    fun compartidos(invoke: Invoke) {
        val r = JSObject()
        r.put("lista", JSArray(Compartidos.recoger(activity).toString()))
        invoke.resolve(r)
    }

    // ---------- Widget (0.9) ----------
    @Command
    fun actualizarWidget(invoke: Invoke) {
        val args = invoke.parseArgs(WidgetArgs::class.java)
        try {
            PaideiaWidget.guardar(activity, args.repasos, args.siguiente, args.fecha)
            invoke.resolve()
        } catch (e: Exception) {
            invoke.reject(e.message ?: "No pude actualizar el widget")
        }
    }

    // ---------- KOReader (0.9): la carpeta de KOReader elegida con el selector del sistema ----------
    // Igual que en el escritorio: solo statistics.sqlite3, los respaldos .zip y los metadata.*.lua dentro de *.sdr.
    // Se recorre con consultas directas al proveedor de documentos (una por carpeta), que es mucho más rápido que DocumentFile.
    private val idsKoreader = HashMap<String, String>() // "raiz|relativa" → documentId (de la última búsqueda)

    private fun esArchivoKoreader(nombre: String, carpeta: String): Boolean {
        val n = nombre.lowercase()
        if (n == "statistics.sqlite3" || n.endsWith(".zip")) return true
        return carpeta.lowercase().endsWith(".sdr") && n.startsWith("metadata.") && n.endsWith(".lua")
    }

    private fun recorrerKoreader(arbol: Uri, docId: String, prefijo: String, carpeta: String, profundidad: Int, raiz: String, salida: JSArray) {
        if (profundidad > 8 || salida.length() > 50000) return
        val hijos = DocumentsContract.buildChildDocumentsUriUsingTree(arbol, docId)
        val columnas = arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE,
            DocumentsContract.Document.COLUMN_LAST_MODIFIED
        )
        val c = activity.contentResolver.query(hijos, columnas, null, null, null) ?: return
        val carpetas = ArrayList<Triple<String, String, String>>()
        c.use {
            while (it.moveToNext()) {
                val id = it.getString(0) ?: continue
                val nombre = it.getString(1) ?: continue
                val tipo = it.getString(2) ?: ""
                if (tipo == DocumentsContract.Document.MIME_TYPE_DIR) {
                    if (!nombre.startsWith(".")) carpetas.add(Triple(id, "$prefijo$nombre/", nombre))
                } else if (esArchivoKoreader(nombre, carpeta)) {
                    val rel = "$prefijo$nombre"
                    idsKoreader["$raiz|$rel"] = id
                    val o = JSObject()
                    o.put("rel", rel)
                    o.put("mtime", if (it.isNull(3)) 0L else it.getLong(3))
                    salida.put(o)
                }
            }
        }
        for ((id, pre, nombre) in carpetas) recorrerKoreader(arbol, id, pre, nombre, profundidad + 1, raiz, salida)
    }

    @Command
    fun buscarKoreader(invoke: Invoke) {
        val args = invoke.parseArgs(KoreaderArgs::class.java)
        Thread {
            try {
                val arbol = Uri.parse(args.raiz)
                val salida = JSArray()
                recorrerKoreader(arbol, DocumentsContract.getTreeDocumentId(arbol), "", "", 0, args.raiz, salida)
                val r = JSObject()
                r.put("archivos", salida)
                invoke.resolve(r)
            } catch (e: SecurityException) {
                invoke.reject("No tengo permiso para la carpeta de KOReader; elígela de nuevo")
            } catch (e: Exception) {
                invoke.reject(e.message ?: "No pude leer la carpeta de KOReader")
            }
        }.start()
    }

    @Command
    fun leerKoreader(invoke: Invoke) {
        val args = invoke.parseArgs(KoreaderArgs::class.java)
        Thread {
            try {
                val rel = args.relativa ?: throw Exception("Falta el archivo")
                val partes = rel.split("/")
                if (!esArchivoKoreader(partes.last(), if (partes.size > 1) partes[partes.size - 2] else "")) {
                    throw Exception("Ese archivo no se puede leer desde Paideia")
                }
                val arbol = Uri.parse(args.raiz)
                val id = idsKoreader["${args.raiz}|$rel"] ?: throw Exception("Vuelve a buscar en la carpeta de KOReader")
                val uri = DocumentsContract.buildDocumentUriUsingTree(arbol, id)
                val bytes = activity.contentResolver.openInputStream(uri)?.use { s ->
                    val b = s.readBytes()
                    if (b.size > 64 * 1024 * 1024) throw Exception("El archivo es demasiado grande")
                    b
                } ?: throw Exception("No pude abrir el archivo")
                val r = JSObject()
                r.put("base64", Base64.encodeToString(bytes, Base64.NO_WRAP))
                invoke.resolve(r)
            } catch (e: Exception) {
                invoke.reject(e.message ?: "No pude leer el archivo de KOReader")
            }
        }.start()
    }
}

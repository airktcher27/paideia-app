package io.github.airktcher27.lecturas

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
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
}

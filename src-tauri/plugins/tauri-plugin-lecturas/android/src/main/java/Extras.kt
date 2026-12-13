package io.github.airktcher27.lecturas

import android.app.Activity
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

// ---------- Secretos (0.9) ----------
// Los tokens de Paideia se guardan cifrados con una llave AES que vive en el Android Keystore (no se puede sacar
// del teléfono). En SharedPreferences solo queda el texto cifrado.
object Secretos {
    private const val ALIAS = "paideia-secretos"
    private const val PREFS = "paideia-secretos"

    private fun llave(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getEntry(ALIAS, null) as? KeyStore.SecretKeyEntry)?.let { return it.secretKey }
        val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        gen.init(
            KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        )
        return gen.generateKey()
    }

    fun guardar(ctx: Context, clave: String, valor: String) {
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.ENCRYPT_MODE, llave())
        val cifrado = c.doFinal(valor.toByteArray(Charsets.UTF_8))
        val texto = Base64.encodeToString(c.iv, Base64.NO_WRAP) + ":" + Base64.encodeToString(cifrado, Base64.NO_WRAP)
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(clave, texto).apply()
    }

    fun leer(ctx: Context, clave: String): String? {
        val texto = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(clave, null) ?: return null
        val partes = texto.split(":")
        if (partes.size != 2) return null
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.DECRYPT_MODE, llave(), GCMParameterSpec(128, Base64.decode(partes[0], Base64.NO_WRAP)))
        return String(c.doFinal(Base64.decode(partes[1], Base64.NO_WRAP)), Charsets.UTF_8)
    }

    fun borrar(ctx: Context, clave: String) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(clave).apply()
    }
}

// ---------- Compartir a Paideia (0.9) ----------
// Lo que llega por «Compartir» se guarda aquí hasta que Paideia lo recoge (al abrirse o al volver a primer plano).
object Compartidos {
    private const val PREFS = "paideia-compartidos"
    private const val CLAVE = "pendientes"

    fun agregar(ctx: Context, titulo: String, texto: String) {
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val lista = try { JSONArray(p.getString(CLAVE, "[]")) } catch (e: Exception) { JSONArray() }
        if (lista.length() >= 50) return
        val o = JSONObject()
        o.put("titulo", titulo.take(500))
        o.put("texto", texto.take(4000))
        o.put("t", System.currentTimeMillis())
        lista.put(o)
        p.edit().putString(CLAVE, lista.toString()).apply()
    }

    // Devuelve los pendientes y los borra.
    fun recoger(ctx: Context): JSONArray {
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val lista = try { JSONArray(p.getString(CLAVE, "[]")) } catch (e: Exception) { JSONArray() }
        p.edit().remove(CLAVE).apply()
        return lista
    }
}

class CompartirActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val i = intent
        if (i?.action == Intent.ACTION_SEND) {
            val texto = i.getStringExtra(Intent.EXTRA_TEXT) ?: ""
            val titulo = i.getStringExtra(Intent.EXTRA_SUBJECT) ?: i.getStringExtra(Intent.EXTRA_TITLE) ?: ""
            if (texto.isNotBlank()) Compartidos.agregar(this, titulo, texto)
        }
        packageManager.getLaunchIntentForPackage(packageName)?.let {
            it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
            startActivity(it)
        }
        finish()
    }
}

// ---------- Widget (0.9) ----------
// Muestra lo que Paideia le dejó la última vez que se abrió (repasos de hoy, siguiente paso). Tocarlo abre la app.
class PaideiaWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        for (id in ids) mgr.updateAppWidget(id, vistas(ctx))
    }

    companion object {
        private const val PREFS = "paideia-widget"

        fun guardar(ctx: Context, repasos: String, siguiente: String, fecha: String) {
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                .putString("repasos", repasos.take(120))
                .putString("siguiente", siguiente.take(200))
                .putString("fecha", fecha.take(60))
                .apply()
            val mgr = AppWidgetManager.getInstance(ctx)
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, PaideiaWidget::class.java))
            for (id in ids) mgr.updateAppWidget(id, vistas(ctx))
        }

        fun vistas(ctx: Context): RemoteViews {
            val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val v = RemoteViews(ctx.packageName, R.layout.paideia_widget)
            v.setTextViewText(R.id.paideia_widget_repasos, p.getString("repasos", "Paideia"))
            v.setTextViewText(R.id.paideia_widget_siguiente, p.getString("siguiente", "Abre Paideia para ver tu día"))
            v.setTextViewText(R.id.paideia_widget_fecha, p.getString("fecha", ""))
            ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.let {
                val pi = PendingIntent.getActivity(ctx, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
                v.setOnClickPendingIntent(R.id.paideia_widget_raiz, pi)
            }
            return v
        }
    }
}

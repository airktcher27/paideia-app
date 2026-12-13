//! Archivos de lectura en Android y, desde 0.9, lo demás que Paideia necesita del teléfono: tokens en el
//! Android Keystore, «Compartir» desde otras apps, el widget y la carpeta de KOReader.
//! Archivos de lectura en Android. En el escritorio Paideia usa sus propios comandos (src/lib.rs de la app);
//! en Android una app solo puede leer una carpeta que la persona elige con el selector del sistema,
//! así que este plugin pide ese permiso, lista la carpeta y abre cada archivo con la app que la persona prefiera.

use tauri::{
    plugin::{Builder, TauriPlugin},
    Runtime,
};

#[cfg(target_os = "android")]
mod movil {
    use tauri::{plugin::PluginHandle, AppHandle, Manager, Runtime};

    pub struct Lecturas<R: Runtime>(pub PluginHandle<R>);

    fn llamar<R: Runtime>(app: &AppHandle<R>, cmd: &str, args: serde_json::Value) -> Result<serde_json::Value, String> {
        app.state::<Lecturas<R>>().0.run_mobile_plugin::<serde_json::Value>(cmd, args).map_err(|e| e.to_string())
    }

    #[tauri::command]
    pub async fn elegir_carpeta<R: Runtime>(app: AppHandle<R>) -> Result<serde_json::Value, String> {
        llamar(&app, "elegirCarpeta", serde_json::json!({}))
    }

    #[tauri::command]
    pub async fn listar<R: Runtime>(app: AppHandle<R>, raiz: String) -> Result<serde_json::Value, String> {
        llamar(&app, "listar", serde_json::json!({ "raiz": raiz }))
    }

    #[tauri::command]
    pub async fn secreto_guardar<R: Runtime>(app: AppHandle<R>, clave: String, valor: String) -> Result<serde_json::Value, String> {
        llamar(&app, "secretoGuardar", serde_json::json!({ "clave": clave, "valor": valor }))
    }

    #[tauri::command]
    pub async fn secreto_leer<R: Runtime>(app: AppHandle<R>, clave: String) -> Result<serde_json::Value, String> {
        llamar(&app, "secretoLeer", serde_json::json!({ "clave": clave }))
    }

    #[tauri::command]
    pub async fn secreto_borrar<R: Runtime>(app: AppHandle<R>, clave: String) -> Result<serde_json::Value, String> {
        llamar(&app, "secretoBorrar", serde_json::json!({ "clave": clave }))
    }

    #[tauri::command]
    pub async fn compartidos<R: Runtime>(app: AppHandle<R>) -> Result<serde_json::Value, String> {
        llamar(&app, "compartidos", serde_json::json!({}))
    }

    #[tauri::command]
    pub async fn actualizar_widget<R: Runtime>(app: AppHandle<R>, repasos: String, siguiente: String, fecha: String) -> Result<serde_json::Value, String> {
        llamar(&app, "actualizarWidget", serde_json::json!({ "repasos": repasos, "siguiente": siguiente, "fecha": fecha }))
    }

    #[tauri::command]
    pub async fn buscar_koreader<R: Runtime>(app: AppHandle<R>, raiz: String) -> Result<serde_json::Value, String> {
        llamar(&app, "buscarKoreader", serde_json::json!({ "raiz": raiz }))
    }

    #[tauri::command]
    pub async fn leer_koreader<R: Runtime>(app: AppHandle<R>, raiz: String, relativa: String) -> Result<serde_json::Value, String> {
        llamar(&app, "leerKoreader", serde_json::json!({ "raiz": raiz, "relativa": relativa }))
    }

    #[tauri::command]
    pub async fn abrir<R: Runtime>(app: AppHandle<R>, raiz: String, relativa: String) -> Result<serde_json::Value, String> {
        llamar(&app, "abrir", serde_json::json!({ "raiz": raiz, "relativa": relativa }))
    }
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    #[allow(unused_mut)]
    let mut b = Builder::<R>::new("lecturas");
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        b = b
            .invoke_handler(tauri::generate_handler![
                movil::elegir_carpeta,
                movil::listar,
                movil::abrir,
                movil::secreto_guardar,
                movil::secreto_leer,
                movil::secreto_borrar,
                movil::compartidos,
                movil::actualizar_widget,
                movil::buscar_koreader,
                movil::leer_koreader
            ])
            .setup(|app, api| {
                let h = api.register_android_plugin("io.github.airktcher27.lecturas", "LecturasPlugin")?;
                app.manage(movil::Lecturas(h));
                Ok(())
            });
    }
    b.build()
}

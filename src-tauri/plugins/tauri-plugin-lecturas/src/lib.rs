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
            .invoke_handler(tauri::generate_handler![movil::elegir_carpeta, movil::listar, movil::abrir])
            .setup(|app, api| {
                let h = api.register_android_plugin("io.github.airktcher27.lecturas", "LecturasPlugin")?;
                app.manage(movil::Lecturas(h));
                Ok(())
            });
    }
    b.build()
}

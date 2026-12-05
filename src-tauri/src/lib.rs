// Paideia por dentro es la misma web de web/; Tauri la empaqueta como app nativa.
// Plugins: opener (abrir enlaces en el navegador del sistema), http (traer datos de libros, papers y videos sin las
// restricciones del navegador) y, en el escritorio, updater + process (buscar, instalar y reiniciar con la versión nueva).
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[allow(unused_mut)]
    let mut app = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_http::init());
    #[cfg(desktop)]
    {
        app = app
            .plugin(tauri_plugin_updater::Builder::new().build())
            .plugin(tauri_plugin_process::init());
    }
    app.run(tauri::generate_context!())
        .expect("no se pudo iniciar Paideia");
}

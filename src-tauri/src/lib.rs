// Paideia por dentro es la misma web de web/; Tauri la empaqueta como app nativa.
// Plugins: opener (abrir enlaces en el navegador del sistema) y http (traer datos de libros, papers y videos sin las
// restricciones del navegador).
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_http::init())
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar Paideia");
}

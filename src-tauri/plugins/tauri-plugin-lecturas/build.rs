const COMMANDS: &[&str] = &["elegir_carpeta", "listar", "abrir"];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).android_path("android").build();
}

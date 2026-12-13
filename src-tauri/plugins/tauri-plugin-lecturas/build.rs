const COMMANDS: &[&str] = &[
    "elegir_carpeta",
    "listar",
    "abrir",
    "secreto_guardar",
    "secreto_leer",
    "secreto_borrar",
    "compartidos",
    "actualizar_widget",
    "buscar_koreader",
    "leer_koreader",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).android_path("android").build();
}

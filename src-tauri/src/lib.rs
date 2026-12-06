use std::path::{Path, PathBuf};

// Extensiones que Paideia puede abrir como lecturas. Nada ejecutable.
const EXTENSIONES: [&str; 12] = ["pdf", "epub", "djvu", "mobi", "azw3", "cbz", "cbr", "fb2", "docx", "txt", "md", "html"];

fn es_lectura(p: &Path) -> bool {
    p.extension()
        .and_then(|e| e.to_str())
        .map(|e| EXTENSIONES.contains(&e.to_ascii_lowercase().as_str()))
        .unwrap_or(false)
}

fn recorrer(raiz: &Path, dir: &Path, profundidad: u32, salida: &mut Vec<String>) {
    if profundidad > 6 || salida.len() > 20000 {
        return;
    }
    let Ok(entradas) = std::fs::read_dir(dir) else { return };
    for e in entradas.flatten() {
        let p = e.path();
        let nombre = e.file_name().to_string_lossy().to_string();
        if nombre.starts_with('.') {
            continue;
        }
        if p.is_dir() {
            recorrer(raiz, &p, profundidad + 1, salida);
        } else if es_lectura(&p) {
            if let Ok(rel) = p.strip_prefix(raiz) {
                let partes: Vec<String> = rel.components().map(|c| c.as_os_str().to_string_lossy().to_string()).collect();
                salida.push(partes.join("/"));
            }
        }
    }
}

// Lista los archivos de lectura de una carpeta, con rutas relativas separadas por «/».
#[tauri::command]
fn listar_lecturas(raiz: String) -> Result<Vec<String>, String> {
    let raiz = PathBuf::from(raiz);
    if !raiz.is_dir() {
        return Err("No encuentro esa carpeta".into());
    }
    let mut salida = Vec::new();
    recorrer(&raiz, &raiz, 0, &mut salida);
    salida.sort();
    Ok(salida)
}

// Abre una lectura con el programa predeterminado del sistema, solo si está dentro de la carpeta elegida.
#[tauri::command]
fn abrir_lectura(raiz: String, relativa: String) -> Result<(), String> {
    let base = std::fs::canonicalize(&raiz).map_err(|_| "No encuentro la carpeta de lecturas".to_string())?;
    let mut ruta = base.clone();
    for parte in relativa.split('/') {
        ruta.push(parte);
    }
    let ruta = std::fs::canonicalize(&ruta).map_err(|_| "No encuentro el archivo; quizá lo moviste o le cambiaste el nombre".to_string())?;
    if !ruta.starts_with(&base) || !ruta.is_file() || !es_lectura(&ruta) {
        return Err("Ese archivo no se puede abrir desde Paideia".into());
    }
    tauri_plugin_opener::open_path(&ruta, None::<&str>).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[allow(unused_mut)]
    let mut app = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_http::init())
        .invoke_handler(tauri::generate_handler![listar_lecturas, abrir_lectura]);
    #[cfg(target_os = "android")]
    {
        app = app.plugin(tauri_plugin_lecturas::init());
    }
    #[cfg(desktop)]
    {
        app = app.plugin(tauri_plugin_updater::Builder::new().build()).plugin(tauri_plugin_process::init());
    }
    app.run(tauri::generate_context!()).expect("no se pudo iniciar Paideia");
}

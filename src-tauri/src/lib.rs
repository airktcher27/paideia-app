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

// Devuelve los bytes de un PDF de la carpeta de lecturas, para leerlo dentro de Paideia (pdf.js).
// Mismas reglas que abrir_lectura y además: solo PDF y hasta 300 MB.
#[tauri::command]
fn leer_lectura(raiz: String, relativa: String) -> Result<tauri::ipc::Response, String> {
    let base = std::fs::canonicalize(&raiz).map_err(|_| "No encuentro la carpeta de lecturas".to_string())?;
    let mut ruta = base.clone();
    for parte in relativa.split('/') {
        ruta.push(parte);
    }
    let ruta = std::fs::canonicalize(&ruta).map_err(|_| "No encuentro el archivo; quizá lo moviste o le cambiaste el nombre".to_string())?;
    let es_pdf = ruta.extension().and_then(|e| e.to_str()).map(|e| e.eq_ignore_ascii_case("pdf")).unwrap_or(false);
    if !ruta.starts_with(&base) || !ruta.is_file() || !es_pdf {
        return Err("Solo se pueden leer aquí los PDF de tu carpeta de lecturas".into());
    }
    let tamano = std::fs::metadata(&ruta).map(|m| m.len()).unwrap_or(0);
    if tamano > 300 * 1024 * 1024 {
        return Err("El PDF es demasiado grande para leerlo aquí; ábrelo con tu lector".into());
    }
    std::fs::read(&ruta).map(tauri::ipc::Response::new).map_err(|e| e.to_string())
}

// ---------- KOReader: estadísticas y subrayados ----------
// Solo se leen dos clases de archivo: la base de estadísticas (statistics.sqlite3) y los metadatos de cada
// libro (<algo>.sdr/metadata.<ext>.lua), y desde 0.8 los respaldos .zip de esa carpeta. Nada más sale de aquí.

fn es_archivo_koreader(p: &Path) -> bool {
    let Some(nombre) = p.file_name().and_then(|n| n.to_str()) else { return false };
    let nombre = nombre.to_ascii_lowercase();
    if nombre == "statistics.sqlite3" || nombre.ends_with(".zip") {
        return true;
    }
    let en_sdr = p
        .parent()
        .and_then(|d| d.file_name())
        .and_then(|n| n.to_str())
        .map(|n| n.to_ascii_lowercase().ends_with(".sdr"))
        .unwrap_or(false);
    en_sdr && nombre.starts_with("metadata.") && nombre.ends_with(".lua")
}

#[derive(serde::Serialize)]
struct ArchivoKoreader {
    rel: String,
    mtime: u64,
}

fn recorrer_koreader(raiz: &Path, dir: &Path, profundidad: u32, salida: &mut Vec<ArchivoKoreader>) {
    if profundidad > 8 || salida.len() > 50000 {
        return;
    }
    let Ok(entradas) = std::fs::read_dir(dir) else { return };
    for e in entradas.flatten() {
        let p = e.path();
        let Ok(tipo) = e.file_type() else { continue };
        if tipo.is_symlink() {
            continue;
        }
        if tipo.is_dir() {
            recorrer_koreader(raiz, &p, profundidad + 1, salida);
        } else if es_archivo_koreader(&p) {
            if let Ok(rel) = p.strip_prefix(raiz) {
                let partes: Vec<String> = rel.components().map(|c| c.as_os_str().to_string_lossy().to_string()).collect();
                let mtime = e
                    .metadata()
                    .ok()
                    .and_then(|m| m.modified().ok())
                    .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                    .map(|d| d.as_millis() as u64)
                    .unwrap_or(0);
                salida.push(ArchivoKoreader { rel: partes.join("/"), mtime });
            }
        }
    }
}

// Lista la base de estadísticas y los metadatos de libros que hay en la carpeta de KOReader (o en un respaldo suyo).
#[tauri::command]
fn buscar_koreader(raiz: String) -> Result<Vec<ArchivoKoreader>, String> {
    let raiz = PathBuf::from(raiz);
    if !raiz.is_dir() {
        return Err("No encuentro esa carpeta".into());
    }
    let mut salida = Vec::new();
    recorrer_koreader(&raiz, &raiz, 0, &mut salida);
    Ok(salida)
}

// Devuelve el contenido de uno de esos archivos, solo si está dentro de la carpeta elegida.
#[tauri::command]
fn leer_koreader(raiz: String, relativa: String) -> Result<tauri::ipc::Response, String> {
    let base = std::fs::canonicalize(&raiz).map_err(|_| "No encuentro la carpeta de KOReader".to_string())?;
    let mut ruta = base.clone();
    for parte in relativa.split('/') {
        ruta.push(parte);
    }
    let ruta = std::fs::canonicalize(&ruta).map_err(|_| "No encuentro el archivo de KOReader".to_string())?;
    if !ruta.starts_with(&base) || !ruta.is_file() || !es_archivo_koreader(&ruta) {
        return Err("Ese archivo no se puede leer desde Paideia".into());
    }
    let tam = std::fs::metadata(&ruta).map(|m| m.len()).unwrap_or(0);
    if tam > 256 * 1024 * 1024 {
        return Err("El archivo es demasiado grande".into());
    }
    let bytes = std::fs::read(&ruta).map_err(|e| e.to_string())?;
    Ok(tauri::ipc::Response::new(bytes))
}

// ---------- Secretos en el almacén seguro del sistema (0.9) ----------
// En Windows va al Administrador de credenciales y en Linux al llavero (Secret Service: GNOME Keyring o KWallet).
// En Android lo guarda el plugin «lecturas» cifrado con una llave del Android Keystore. Solo se guardan los tokens de
// GitHub de Paideia (sincronización y Eco); si el sistema no tiene llavero, la app sigue usando su almacenamiento local.
#[cfg(desktop)]
mod secretos {
    const SERVICIO: &str = "io.github.airktcher27.paideia";

    fn clave_valida(clave: &str) -> Result<(), String> {
        if clave.is_empty() || clave.len() > 64 || !clave.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
            return Err("Nombre de secreto no válido".into());
        }
        Ok(())
    }

    fn entrada(clave: &str) -> Result<keyring::Entry, String> {
        clave_valida(clave)?;
        keyring::Entry::new(SERVICIO, clave).map_err(|e| e.to_string())
    }

    #[tauri::command]
    pub fn secreto_guardar(clave: String, valor: String) -> Result<(), String> {
        if valor.len() > 4096 {
            return Err("El secreto es demasiado largo".into());
        }
        entrada(&clave)?.set_password(&valor).map_err(|e| e.to_string())
    }

    #[tauri::command]
    pub fn secreto_leer(clave: String) -> Result<Option<String>, String> {
        match entrada(&clave)?.get_password() {
            Ok(v) => Ok(Some(v)),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(e) => Err(e.to_string()),
        }
    }

    #[tauri::command]
    pub fn secreto_borrar(clave: String) -> Result<(), String> {
        match entrada(&clave)?.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(e) => Err(e.to_string()),
        }
    }
}

// ---------- Bandeja del sistema (0.9, escritorio) ----------
// Icono con un menú: abrir Paideia, ir a Hoy o al repaso, y una línea con la sesión en curso (el cronómetro la
// actualiza con `bandeja_estado`). Si la persona lo activa en Ajustes, cerrar la ventana la esconde en la bandeja,
// así el cronómetro y los avisos de repaso siguen andando; «Salir» del menú cierra de verdad.
#[cfg(desktop)]
mod bandeja {
    use std::sync::atomic::{AtomicBool, Ordering};
    use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
    use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
    use tauri::{AppHandle, Emitter, Manager, Wry};

    pub struct Bandeja {
        pub info: MenuItem<Wry>,
        pub cerrar_oculta: AtomicBool,
    }

    pub fn mostrar(app: &AppHandle) {
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.unminimize();
            let _ = w.show();
            let _ = w.set_focus();
        }
    }

    pub fn crear(app: &tauri::App) -> tauri::Result<()> {
        let info = MenuItem::with_id(app, "info", "Sin sesión en curso", false, None::<&str>)?;
        let abrir = MenuItem::with_id(app, "abrir", "Abrir Paideia", true, None::<&str>)?;
        let hoy = MenuItem::with_id(app, "hoy", "Hoy", true, None::<&str>)?;
        let repaso = MenuItem::with_id(app, "repaso", "Repasar", true, None::<&str>)?;
        let salir = MenuItem::with_id(app, "salir", "Salir", true, None::<&str>)?;
        let sep1 = PredefinedMenuItem::separator(app)?;
        let sep2 = PredefinedMenuItem::separator(app)?;
        let menu = Menu::with_items(app, &[&info, &sep1, &abrir, &hoy, &repaso, &sep2, &salir])?;
        let mut tb = TrayIconBuilder::with_id("paideia")
            .tooltip("Paideia")
            .menu(&menu)
            .show_menu_on_left_click(false)
            .on_menu_event(|app, ev| match ev.id().as_ref() {
                "abrir" => mostrar(app),
                "hoy" | "repaso" => {
                    mostrar(app);
                    let _ = app.emit("bandeja", ev.id().as_ref());
                }
                "salir" => app.exit(0),
                _ => {}
            })
            .on_tray_icon_event(|tray, ev| {
                if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = ev {
                    mostrar(tray.app_handle());
                }
            });
        if let Some(icono) = app.default_window_icon() {
            tb = tb.icon(icono.clone());
        }
        tb.build(app)?;
        app.manage(Bandeja { info, cerrar_oculta: AtomicBool::new(false) });
        Ok(())
    }

    // Texto de la línea de información del menú y del globo del icono (vacío = sin sesión).
    #[tauri::command]
    pub fn bandeja_estado(app: AppHandle, texto: String) -> Result<(), String> {
        let texto: String = texto.chars().take(80).collect();
        if let Some(b) = app.try_state::<Bandeja>() {
            let linea = if texto.is_empty() { "Sin sesión en curso".to_string() } else { texto.clone() };
            b.info.set_text(&linea).map_err(|e| e.to_string())?;
        }
        if let Some(t) = app.tray_by_id("paideia") {
            let globo = if texto.is_empty() { "Paideia".to_string() } else { format!("Paideia · {texto}") };
            t.set_tooltip(Some(globo)).map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    #[tauri::command]
    pub fn bandeja_cerrar_oculta(app: AppHandle, activo: bool) {
        if let Some(b) = app.try_state::<Bandeja>() {
            b.cerrar_oculta.store(activo, Ordering::Relaxed);
        }
    }

    pub fn al_cerrar(window: &tauri::Window, ev: &tauri::WindowEvent) {
        if let tauri::WindowEvent::CloseRequested { api, .. } = ev {
            let oculta = window.app_handle().try_state::<Bandeja>().map(|b| b.cerrar_oculta.load(Ordering::Relaxed)).unwrap_or(false);
            if oculta {
                api.prevent_close();
                let _ = window.hide();
            }
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[allow(unused_mut)]
    let mut app = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_notification::init());
    #[cfg(target_os = "android")]
    {
        app = app
            .plugin(tauri_plugin_lecturas::init())
            .invoke_handler(tauri::generate_handler![listar_lecturas, abrir_lectura, leer_lectura, buscar_koreader, leer_koreader]);
    }
    #[cfg(desktop)]
    {
        app = app
            .plugin(tauri_plugin_updater::Builder::new().build())
            .plugin(tauri_plugin_process::init())
            .invoke_handler(tauri::generate_handler![
                listar_lecturas,
                abrir_lectura,
                leer_lectura,
                buscar_koreader,
                leer_koreader,
                secretos::secreto_guardar,
                secretos::secreto_leer,
                secretos::secreto_borrar,
                bandeja::bandeja_estado,
                bandeja::bandeja_cerrar_oculta
            ])
            .setup(|app| {
                // Sin bandeja (p. ej. un escritorio Linux sin soporte de iconos) la app funciona igual.
                if let Err(e) = bandeja::crear(app) {
                    eprintln!("Paideia: no se pudo crear el icono de la bandeja: {e}");
                }
                Ok(())
            })
            .on_window_event(bandeja::al_cerrar);
    }
    app.run(tauri::generate_context!()).expect("no se pudo iniciar Paideia");
}

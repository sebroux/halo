// Halo - Windows only for now.
// Prevents a console window from opening in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    fs,
    path::Path,
    sync::{
        atomic::{AtomicUsize, Ordering},
        Mutex,
    },
    thread,
    time::Duration,
};

use base64::{engine::general_purpose::STANDARD as B64, Engine};
use device_query::{DeviceQuery, DeviceState};
use image::{
    codecs::png::{CompressionType, FilterType, PngEncoder},
    ExtendedColorType, ImageEncoder, ImageFormat,
};
use serde_json::json;
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, State, WebviewWindow,
};
use tauri_plugin_clipboard_manager::ClipboardExt;
use windows::{
    core::HSTRING,
    ApplicationModel::{Package, StartupTask, StartupTaskState},
};

/// Shared state: display covered by the overlay and window origin (physical px + scale).
struct Shared {
    monitor: AtomicUsize,
    origin: Mutex<(i32, i32, f64)>,
}

/// Places the overlay exactly on display `idx`.
fn place(win: &WebviewWindow, shared: &Shared, idx: usize) -> Result<usize, String> {
    let mons = win.available_monitors().map_err(|e| e.to_string())?;
    if mons.is_empty() {
        return Err("no display detected".into());
    }
    let idx = if idx < mons.len() { idx } else { 0 };
    let m = &mons[idx];
    let pos = *m.position();
    let size = *m.size();
    win.set_position(tauri::PhysicalPosition::new(pos.x, pos.y))
        .map_err(|e| e.to_string())?;
    win.set_size(tauri::PhysicalSize::new(size.width, size.height))
        .map_err(|e| e.to_string())?;
    shared.monitor.store(idx, Ordering::SeqCst);
    *shared.origin.lock().unwrap() = (pos.x, pos.y, m.scale_factor());
    Ok(idx)
}

#[tauri::command]
fn list_monitors(app: AppHandle) -> Result<Vec<(u32, u32)>, String> {
    let win = app.get_webview_window("main").ok_or("window not found")?;
    let mons = win.available_monitors().map_err(|e| e.to_string())?;
    Ok(mons.iter().map(|m| (m.size().width, m.size().height)).collect())
}

#[tauri::command]
fn current_monitor_index(state: State<'_, Shared>) -> usize {
    state.monitor.load(Ordering::SeqCst)
}

#[tauri::command]
fn move_to_monitor(app: AppHandle, state: State<'_, Shared>, index: usize) -> Result<usize, String> {
    let win = app.get_webview_window("main").ok_or("window not found")?;
    place(&win, &state, index)
}

fn grab(ox: i32, oy: i32, idx: usize) -> Result<String, String> {
    let monitors = xcap::Monitor::all().map_err(|e| e.to_string())?;
    let m = monitors
        .iter()
        .find(|m| m.x().ok() == Some(ox) && m.y().ok() == Some(oy))
        .or_else(|| monitors.get(idx))
        .ok_or("display not found")?;
    let img = m.capture_image().map_err(|e| e.to_string())?;
    let (w, h) = (img.width(), img.height());
    let mut buf = Vec::new();
    PngEncoder::new_with_quality(&mut buf, CompressionType::Fast, FilterType::NoFilter)
        .write_image(img.as_raw(), w, h, ExtendedColorType::Rgba8)
        .map_err(|e| e.to_string())?;
    Ok(B64.encode(buf))
}

/// Captures the bare screen: the overlay is hidden while the picture is taken.
#[tauri::command]
async fn capture_screen(app: AppHandle) -> Result<String, String> {
    let win = app.get_webview_window("main").ok_or("window not found")?;
    let shared = app.state::<Shared>();
    let idx = shared.monitor.load(Ordering::SeqCst);
    let (ox, oy, _) = *shared.origin.lock().unwrap();
    let _ = win.hide();
    thread::sleep(Duration::from_millis(220));
    let result = grab(ox, oy, idx);
    let _ = win.show();
    result
}

/// Saves the PNG to Pictures/Halo and copies it to the clipboard.
#[tauri::command]
fn save_and_copy(app: AppHandle, png_base64: String, name: String) -> Result<String, String> {
    let bytes = B64.decode(png_base64).map_err(|e| e.to_string())?;
    let file = Path::new(&name)
        .file_name()
        .ok_or("invalid file name")?
        .to_owned();
    let dir = app
        .path()
        .picture_dir()
        .map_err(|e| e.to_string())?
        .join("Halo");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let path = dir.join(file);
    fs::write(&path, &bytes).map_err(|e| e.to_string())?;

    let rgba = image::load_from_memory_with_format(&bytes, ImageFormat::Png)
        .map_err(|e| e.to_string())?
        .to_rgba8();
    let (w, h) = rgba.dimensions();
    let _ = app
        .clipboard()
        .write_image(&tauri::image::Image::new_owned(rgba.into_raw(), w, h));
    Ok(path.to_string_lossy().into_owned())
}

/// Tray menu entries, per language.
fn tray_label(id: &str, lang: &str) -> &'static str {
    let fr = lang == "fr";
    match id {
        "draw" => if fr { "Dessiner (activer / désactiver)" } else { "Draw (on / off)" },
        "laser" => if fr { "Pointeur laser" } else { "Laser pointer" },
        "spotlight" => "Spotlight",
        "magnifier" => if fr { "Loupe" } else { "Magnifier" },
        "board" => if fr { "Tableau blanc / noir" } else { "White / black board" },
        "capture" => if fr { "Capture annotée" } else { "Annotated screenshot" },
        "next_monitor" => if fr { "Écran suivant" } else { "Next display" },
        "settings" => if fr { "Réglages…" } else { "Settings…" },
        "about" => if fr { "À propos de Halo" } else { "About Halo" },
        "quit" => if fr { "Quitter Halo" } else { "Quit Halo" },
        _ => "",
    }
}

/// Menu items kept so their text can be changed when the language changes.
struct TrayItems(Vec<(&'static str, MenuItem<tauri::Wry>)>);

#[tauri::command]
fn set_tray_language(state: State<'_, TrayItems>, lang: String) {
    for (id, item) in &state.0 {
        let _ = item.set_text(tray_label(id, &lang));
    }
}

/// Information shown in the About dialog.
#[tauri::command]
fn about_info(app: AppHandle) -> serde_json::Value {
    json!({
        "name": "Halo",
        "version": app.package_info().version.to_string(),
        "author": env!("CARGO_PKG_AUTHORS"),
        "build_date": env!("HALO_BUILD_DATE"),
        "license": env!("CARGO_PKG_LICENSE"),
        "identifier": app.config().identifier,
    })
}

// ───────── Start with Windows ─────────
// When installed through MSIX, Halo uses a StartupTask (declared in the manifest).
// Otherwise the front end uses the autostart plugin (registry key).
const STARTUP_TASK_ID: &str = "HaloStartup";

fn is_packaged() -> bool {
    Package::Current().is_ok()
}

fn startup_task() -> Result<StartupTask, String> {
    StartupTask::GetAsync(&HSTRING::from(STARTUP_TASK_ID))
        .map_err(|e| e.to_string())?
        .get()
        .map_err(|e| e.to_string())
}

fn startup_name(s: StartupTaskState) -> &'static str {
    if s == StartupTaskState::Enabled || s == StartupTaskState::EnabledByPolicy {
        "enabled"
    } else if s == StartupTaskState::Disabled {
        "disabled"
    } else {
        "blocked" // disabled by the user or by policy
    }
}

/// "unpackaged" | "enabled" | "disabled" | "blocked"
#[tauri::command]
fn startup_state() -> Result<String, String> {
    if !is_packaged() {
        return Ok("unpackaged".into());
    }
    let state = startup_task()?.State().map_err(|e| e.to_string())?;
    Ok(startup_name(state).into())
}

#[tauri::command]
fn startup_set(enable: bool) -> Result<String, String> {
    if !is_packaged() {
        return Ok("unpackaged".into());
    }
    let task = startup_task()?;
    if enable {
        let state = task
            .RequestEnableAsync()
            .map_err(|e| e.to_string())?
            .get()
            .map_err(|e| e.to_string())?;
        Ok(startup_name(state).into())
    } else {
        task.Disable().map_err(|e| e.to_string())?;
        Ok("disabled".into())
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .invoke_handler(tauri::generate_handler![
            list_monitors,
            current_monitor_index,
            move_to_monitor,
            capture_screen,
            save_and_copy,
            startup_state,
            startup_set,
            about_info,
            set_tray_language
        ])
        .setup(|app| {
            app.manage(Shared {
                monitor: AtomicUsize::new(0),
                origin: Mutex::new((0, 0, 1.0)),
            });
            let win = app.get_webview_window("main").ok_or("window not found")?;

            // Overlay on the primary display at startup.
            let mons = win.available_monitors()?;
            let primary = win.primary_monitor()?;
            let idx = primary
                .and_then(|p| mons.iter().position(|m| m.position() == p.position()))
                .unwrap_or(0);
            {
                let shared = app.state::<Shared>();
                place(&win, &shared, idx)?;
            }
            win.show()?;

            // Tray icon + menu.
            let draw = MenuItem::with_id(app, "draw", "Draw (on / off)", true, None::<&str>)?;
            let laser = MenuItem::with_id(app, "laser", "Laser pointer", true, None::<&str>)?;
            let spot = MenuItem::with_id(app, "spotlight", "Spotlight", true, None::<&str>)?;
            let mag = MenuItem::with_id(app, "magnifier", "Magnifier", true, None::<&str>)?;
            let board = MenuItem::with_id(app, "board", "White / black board", true, None::<&str>)?;
            let cap = MenuItem::with_id(app, "capture", "Annotated screenshot", true, None::<&str>)?;
            let sep1 = PredefinedMenuItem::separator(app)?;
            let next = MenuItem::with_id(app, "next_monitor", "Next display", true, None::<&str>)?;
            let sett = MenuItem::with_id(app, "settings", "Settings…", true, None::<&str>)?;
            let about = MenuItem::with_id(app, "about", "About Halo", true, None::<&str>)?;
            let sep2 = PredefinedMenuItem::separator(app)?;
            let quit = MenuItem::with_id(app, "quit", "Quit Halo", true, None::<&str>)?;
            let menu = Menu::with_items(
                app,
                &[&draw, &laser, &spot, &mag, &board, &cap, &sep1, &next, &sett, &about, &sep2, &quit],
            )?;
            app.manage(TrayItems(vec![
                ("draw", draw.clone()),
                ("laser", laser.clone()),
                ("spotlight", spot.clone()),
                ("magnifier", mag.clone()),
                ("board", board.clone()),
                ("capture", cap.clone()),
                ("next_monitor", next.clone()),
                ("settings", sett.clone()),
                ("about", about.clone()),
                ("quit", quit.clone()),
            ]));
            TrayIconBuilder::new()
                .icon(app.default_window_icon().ok_or("missing icon")?.clone())
                .tooltip("Halo")
                .menu(&menu)
                .on_menu_event(|app, event| {
                    let id = event.id().as_ref().to_string();
                    if id == "quit" {
                        app.exit(0);
                    } else {
                        let _ = app.emit("menu", id);
                    }
                })
                .build(app)?;

            // Global cursor tracking (works even when clicks pass through the overlay).
            let handle = app.handle().clone();
            thread::spawn(move || {
                let ds = DeviceState::new();
                let mut last = (i32::MIN, i32::MIN, false, false);
                loop {
                    let m = ds.get_mouse();
                    let (x, y) = m.coords;
                    let l = m.button_pressed.get(1).copied().unwrap_or(false);
                    let r = m.button_pressed.get(2).copied().unwrap_or(false);
                    if (x, y, l, r) != last {
                        last = (x, y, l, r);
                        let (ox, oy, sf) = *handle.state::<Shared>().origin.lock().unwrap();
                        // Windows: cursor coordinates are in physical pixels.
                        let (cx, cy) = ((x as f64 - ox as f64) / sf, (y as f64 - oy as f64) / sf);
                        let _ = handle.emit("cursor", json!({ "x": cx, "y": cy, "l": l, "r": r }));
                    }
                    thread::sleep(Duration::from_millis(8));
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Halo");
}

//! Gendome Flick — native side: window, tray, cloud polling, local API and commands.

mod api;
mod cloud;
mod station;
mod tray;

use std::sync::Arc;
use std::time::Duration;

use serde_json::{json, Value};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};
use tauri_plugin_opener::OpenerExt;

use station::{Settings, Shared};

type Sh<'a> = State<'a, Arc<Shared>>;

#[tauri::command]
fn get_snapshot(sh: Sh<'_>) -> Value {
    sh.snapshot()
}

#[tauri::command]
fn refresh_now(sh: Sh<'_>) {
    sh.poke(Duration::from_secs(10));
}

#[tauri::command]
async fn login(app: AppHandle, sh: Sh<'_>) -> Result<(), String> {
    let opener = app.clone();
    sh.cloud
        .login(move |url| {
            opener
                .opener()
                .open_url(url, None::<&str>)
                .map_err(|e| format!("Не удалось открыть браузер: {e}"))
        })
        .await?;
    *sh.profile.write().unwrap() = Value::Null;
    sh.wake.notify_one();
    Ok(())
}

#[tauri::command]
fn login_cancel() {
    cloud::Cloud::cancel_login();
}

#[tauri::command]
async fn logout(sh: Sh<'_>) -> Result<(), String> {
    sh.cloud.logout().await;
    *sh.profile.write().unwrap() = Value::Null;
    sh.wake.notify_one();
    Ok(())
}

#[tauri::command]
async fn send_command(sh: Sh<'_>, device_id: String, command: String, payload: Value) -> Result<Value, String> {
    let res = sh.cloud.command(&device_id, &command, payload).await.map_err(|e| e.to_string());
    // re-read the state shortly after, so the UI shows what the station really did
    let shared = sh.inner().clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(Duration::from_secs(3)).await;
        shared.wake.notify_one();
    });
    res
}

#[tauri::command]
async fn get_schedule(sh: Sh<'_>, device_id: String) -> Result<Value, String> {
    sh.cloud.schedule(&device_id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn set_schedule_enabled(sh: Sh<'_>, device_id: String, enabled: bool) -> Result<Value, String> {
    sh.cloud
        .set_schedule_enabled(&device_id, enabled)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn get_settings(sh: Sh<'_>) -> Settings {
    sh.settings()
}

#[tauri::command]
fn set_settings(sh: Sh<'_>, settings: Settings) -> Settings {
    let old = sh.settings();
    let new = sh.save_settings(settings);
    if old.device_id != new.device_id {
        sh.wake.notify_one();
    }
    new
}

#[tauri::command]
fn api_info(sh: Sh<'_>) -> Value {
    let s = sh.settings();
    json!({
        "enabled": s.api_enabled,
        "port": s.api_port,
        "url": format!("http://127.0.0.1:{}/api/summary", s.api_port),
        "error": sh.api_error.read().unwrap().clone(),
    })
}

#[tauri::command]
fn autostart_get(app: AppHandle) -> bool {
    app.autolaunch().is_enabled().unwrap_or(false)
}

#[tauri::command]
fn autostart_set(app: AppHandle, enabled: bool) -> Result<bool, String> {
    let al = app.autolaunch();
    let res = if enabled { al.enable() } else { al.disable() };
    res.map_err(|e| e.to_string())?;
    Ok(al.is_enabled().unwrap_or(enabled))
}

#[tauri::command]
fn open_url(app: AppHandle, url: String) -> Result<(), String> {
    if !url.starts_with("https://") {
        return Err("Разрешены только https-ссылки".into());
    }
    app.opener().open_url(url, None::<&str>).map_err(|e| e.to_string())
}

/// Download the new installer from this project's GitHub releases and run it in update mode
/// (silent, keeps settings and login, restarts the app afterwards).
#[tauri::command]
async fn update_install(app: AppHandle, url: String) -> Result<(), String> {
    const ALLOWED: &str = "https://github.com/sergvo1kov/gendome-flick/releases/download/";
    if !url.starts_with(ALLOWED) || !url.to_ascii_lowercase().ends_with(".exe") {
        return Err("Недопустимый адрес обновления".into());
    }
    let bytes = reqwest::Client::builder()
        .user_agent("Gendome-Flick")
        .timeout(Duration::from_secs(300))
        .build()
        .map_err(|e| e.to_string())?
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("Не удалось скачать обновление: {e}"))?
        .error_for_status()
        .map_err(|e| format!("Не удалось скачать обновление: {e}"))?
        .bytes()
        .await
        .map_err(|e| e.to_string())?;
    if bytes.len() < 200_000 || &bytes[..2] != b"MZ" {
        return Err("Скачанный файл не похож на установщик".into());
    }
    let path = std::env::temp_dir().join("Gendome-Flick-update.exe");
    std::fs::write(&path, &bytes).map_err(|e| e.to_string())?;
    std::process::Command::new(&path)
        .args(["/P", "/UPDATE", "/R"])
        .spawn()
        .map_err(|e| format!("Не удалось запустить установщик: {e}"))?;
    app.exit(0);
    Ok(())
}

#[tauri::command]
fn notify_user(app: AppHandle, title: String, body: String) {
    use tauri_plugin_notification::NotificationExt;
    let _ = app.notification().builder().title(title).body(body).show();
}

#[tauri::command]
fn app_quit(app: AppHandle) {
    app.exit(0);
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
        let _ = w.emit("shown", ());
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main(app)))
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let handle = app.handle().clone();
            let dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("gendome-flick"));
            let shared = Shared::new(dir);
            app.manage(shared.clone());

            let show = MenuItem::with_id(app, "show", "Открыть Gendome Flick", true, None::<&str>)?;
            let refresh = MenuItem::with_id(app, "refresh", "Обновить", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Выход", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &refresh, &quit])?;
            TrayIconBuilder::with_id("main")
                .icon(tray::render("--", [82, 82, 91]))
                .tooltip("Gendome Flick")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => show_main(app),
                    "refresh" => app.state::<Arc<Shared>>().poke(Duration::from_secs(10)),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main(tray.app_handle());
                    }
                })
                .build(app)?;

            api::start(shared);
            tauri::async_runtime::spawn(station::poll_loop(handle.clone()));

            if !std::env::args().any(|a| a == "--minimized") {
                show_main(&handle);
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() != "main" {
                return;
            }
            if let WindowEvent::CloseRequested { api, .. } = event {
                let to_tray = window.app_handle().state::<Arc<Shared>>().settings().close_to_tray;
                if to_tray {
                    api.prevent_close();
                    let _ = window.hide();
                } else {
                    window.app_handle().exit(0);
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_snapshot,
            refresh_now,
            login,
            login_cancel,
            logout,
            send_command,
            get_schedule,
            set_schedule_enabled,
            get_settings,
            set_settings,
            api_info,
            autostart_get,
            autostart_set,
            open_url,
            update_install,
            notify_user,
            app_quit
        ])
        .run(tauri::generate_context!())
        .expect("error while running Gendome Flick");
}

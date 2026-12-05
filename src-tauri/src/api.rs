//! Local read-only HTTP API for widgets (Rainmeter) and plugins (Stream Dock).
//! Listens on 127.0.0.1 only, so nothing outside this PC can reach it.
//!
//!   GET  /api/summary  — flat, widget-friendly station state
//!   GET  /api/state    — everything the app knows (devices, raw data points, errors)
//!   POST /api/command  — {"command": "SET_AC_OUTPUT_ENABLED", "payload": {...}}
//!   POST /api/props    — {"props": {"181": 5, "182": 5}} (screen and lights)
//!
//! POST needs the header `X-Gendome-Flick-Token` with the contents of `api-token.txt`
//! from the app's data folder, so a web page in a browser can't drive the station.

use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::Arc;
use std::time::Duration;

use serde_json::{json, Value};

use crate::i18n::trf;
use crate::station::Shared;

pub fn token_path(dir: &std::path::Path) -> std::path::PathBuf {
    dir.join("api-token.txt")
}

/// Read or create the token that local plugins must send with control requests.
pub fn ensure_token(dir: &std::path::Path) -> String {
    let p = token_path(dir);
    if let Ok(t) = std::fs::read_to_string(&p) {
        let t = t.trim().to_string();
        if t.len() >= 32 {
            return t;
        }
    }
    use rand::RngCore;
    let mut b = [0u8; 24];
    rand::thread_rng().fill_bytes(&mut b);
    let t: String = b.iter().map(|x| format!("{x:02x}")).collect();
    let _ = std::fs::write(&p, &t);
    t
}

pub fn start(sh: Arc<Shared>, token: String) {
    let port = sh.settings().api_port;
    match TcpListener::bind(("127.0.0.1", port)) {
        Ok(listener) => {
            *sh.api_error.write().unwrap() = None;
            std::thread::spawn(move || {
                for conn in listener.incoming().flatten() {
                    let sh = sh.clone();
                    let token = token.clone();
                    std::thread::spawn(move || handle(conn, &sh, &token));
                }
            });
        }
        Err(e) => {
            *sh.api_error.write().unwrap() = Some(trf("Порт {0} занят: {1}", &[&port, &e]));
        }
    }
}

fn reply(stream: &mut TcpStream, status: &str, body: &str) {
    let resp = format!(
        "HTTP/1.1 {status}\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: {}\r\n\
         Access-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: GET, OPTIONS\r\n\
         Cache-Control: no-store\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    let _ = stream.write_all(resp.as_bytes());
}

fn handle(mut stream: TcpStream, sh: &Shared, token: &str) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
    let mut buf = Vec::with_capacity(1024);
    let mut chunk = [0u8; 1024];
    while buf.len() < 8192 {
        match stream.read(&mut chunk) {
            Ok(0) => break,
            Ok(n) => {
                buf.extend_from_slice(&chunk[..n]);
                if buf.windows(4).any(|w| w == b"\r\n\r\n") {
                    break;
                }
            }
            Err(_) => break,
        }
    }
    // read the rest of the body for POST requests
    let head_end = buf.windows(4).position(|w| w == b"\r\n\r\n").map(|i| i + 4).unwrap_or(buf.len());
    let head = String::from_utf8_lossy(&buf[..head_end]).to_string();
    let content_len = head
        .lines()
        .find_map(|l| {
            let (k, v) = l.split_once(':')?;
            k.trim().eq_ignore_ascii_case("content-length").then(|| v.trim().parse::<usize>().ok()).flatten()
        })
        .unwrap_or(0)
        .min(16384);
    while buf.len() < head_end + content_len {
        match stream.read(&mut chunk) {
            Ok(0) | Err(_) => break,
            Ok(n) => buf.extend_from_slice(&chunk[..n]),
        }
    }
    let body = String::from_utf8_lossy(&buf[head_end.min(buf.len())..]).to_string();
    let header = |name: &str| {
        head.lines().find_map(|l| {
            let (k, v) = l.split_once(':')?;
            k.trim().eq_ignore_ascii_case(name).then(|| v.trim().to_string())
        })
    };
    let mut first = head.lines().next().unwrap_or("").split_whitespace();
    let method = first.next().unwrap_or("");
    let path = first.next().unwrap_or("/").split('?').next().unwrap_or("/");

    if method == "OPTIONS" {
        return reply(&mut stream, "204 No Content", "");
    }
    if method == "POST" {
        // no browser origin may control the station; plugins don't send one
        if header("origin").is_some() || header("x-gendome-flick-token").as_deref() != Some(token) {
            return reply(&mut stream, "403 Forbidden", r#"{"error":"token required"}"#);
        }
        if !sh.settings().api_control {
            return reply(&mut stream, "403 Forbidden", r#"{"error":"control is disabled in Gendome Flick settings"}"#);
        }
        let req: Value = serde_json::from_str(&body).unwrap_or(Value::Null);
        let Some(device) = sh.summary().get("deviceId").and_then(Value::as_str).map(str::to_string) else {
            return reply(&mut stream, "409 Conflict", r#"{"error":"no station"}"#);
        };
        let result = match path.trim_end_matches('/') {
            "/api/command" => {
                let cmd = req.get("command").and_then(Value::as_str).unwrap_or("").to_string();
                let payload = req.get("payload").cloned().unwrap_or(json!({}));
                tauri::async_runtime::block_on(sh.cloud.command(&device, &cmd, payload))
            }
            "/api/props" => {
                let props = req.get("props").and_then(Value::as_object).cloned().unwrap_or_default();
                tauri::async_runtime::block_on(sh.cloud.set_properties(&device, &props))
            }
            _ => return reply(&mut stream, "404 Not Found", r#"{"error":"not found"}"#),
        };
        return match result {
            Ok(_) => {
                reply(&mut stream, "200 OK", r#"{"ok":true}"#);
                drop(stream);
                // give the station a moment to report the change, then re-read it
                std::thread::sleep(Duration::from_secs(3));
                sh.refresh_soon();
            }
            Err(e) => reply(&mut stream, "502 Bad Gateway", &json!({ "ok": false, "error": e.to_string() }).to_string()),
        };
    }
    if method != "GET" {
        return reply(&mut stream, "405 Method Not Allowed", r#"{"error":"method not allowed"}"#);
    }
    if !sh.settings().api_enabled {
        return reply(&mut stream, "503 Service Unavailable", r#"{"error":"API is disabled in Gendome Flick settings"}"#);
    }
    let snap = sh.snapshot();
    let body: Value = match path.trim_end_matches('/') {
        "/api/summary" => {
            let mut s = snap.get("summary").cloned().unwrap_or(Value::Null);
            if let Value::Object(m) = &mut s {
                m.insert("loggedIn".into(), snap.get("loggedIn").cloned().unwrap_or(json!(false)));
                m.insert("fetchedAt".into(), snap.get("fetchedAt").cloned().unwrap_or(Value::Null));
                m.insert("error".into(), snap.get("error").cloned().unwrap_or(Value::Null));
                s
            } else {
                json!({
                    "loggedIn": snap.get("loggedIn").cloned().unwrap_or(json!(false)),
                    "error": snap.get("error").cloned().unwrap_or(Value::Null),
                    "soc": null,
                })
            }
        }
        "/api/state" => {
            let mut s = snap.clone();
            if let Value::Object(m) = &mut s {
                m.remove("profile"); // keep the account e-mail out of the local API
            }
            s
        }
        "" | "/api" => json!({
            "app": "Gendome Flick",
            "version": env!("CARGO_PKG_VERSION"),
            "endpoints": ["/api/summary", "/api/state"],
        }),
        _ => return reply(&mut stream, "404 Not Found", r#"{"error":"not found"}"#),
    };
    reply(&mut stream, "200 OK", &body.to_string());
}

//! Local read-only HTTP API for widgets (Rainmeter) and plugins (Stream Dock).
//! Listens on 127.0.0.1 only, so nothing outside this PC can reach it.
//!
//!   GET /api/summary  — flat, widget-friendly station state
//!   GET /api/state    — everything the app knows (devices, raw data points, errors)

use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::Arc;
use std::time::Duration;

use serde_json::{json, Value};

use crate::i18n::trf;
use crate::station::Shared;

pub fn start(sh: Arc<Shared>) {
    let port = sh.settings().api_port;
    match TcpListener::bind(("127.0.0.1", port)) {
        Ok(listener) => {
            *sh.api_error.write().unwrap() = None;
            std::thread::spawn(move || {
                for conn in listener.incoming().flatten() {
                    let sh = sh.clone();
                    std::thread::spawn(move || handle(conn, &sh));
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
         Access-Control-Allow-Headers: *\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    let _ = stream.write_all(resp.as_bytes());
}

fn handle(mut stream: TcpStream, sh: &Shared) {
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
    let text = String::from_utf8_lossy(&buf);
    let mut first = text.lines().next().unwrap_or("").split_whitespace();
    let method = first.next().unwrap_or("");
    let path = first.next().unwrap_or("/").split('?').next().unwrap_or("/");

    if method == "OPTIONS" {
        return reply(&mut stream, "204 No Content", "");
    }
    if method != "GET" {
        return reply(&mut stream, "405 Method Not Allowed", r#"{"error":"read-only API"}"#);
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

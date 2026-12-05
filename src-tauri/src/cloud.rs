//! Gendome cloud: account login, token refresh, state polling and device commands.
//!
//! Gendome has no public developer program. The only OAuth client is the public one used by
//! the official Home Assistant integration (github.com/gendome/home-assistant, MIT); its fixed
//! redirect goes through my.home-assistant.io, which forwards the code to "your Home Assistant"
//! — here that is a tiny local listener on 127.0.0.1:8123.

use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{mpsc, Arc};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use rand::RngCore;
use reqwest::{Method, Url};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use tokio::sync::Mutex;

use crate::i18n::{tr, trf};

const API_BASE: &str = "https://api.gendome.cloud/aiot-devicecenter/openapi/home-assistant";
/// The API the official Gendome app uses. Only used for settings the Home Assistant API lacks
/// (screen and lights); data point numbers are the station's own.
const APP_BASE: &str = "https://api.gendome.cloud/aiot-server-app";
pub const APP_PROPS: &[&str] = &["8", "10", "25", "181", "182"];
const AUTHORIZE_URL: &str = "https://oauth.gendome.cloud/oauth/authorize";
const TOKEN_URL: &str = "https://oauth.gendome.cloud/oauth/token";
const REVOKE_URL: &str = "https://oauth.gendome.cloud/oauth/revokeToken";
const CLIENT_ID: &str = "gendome_home_assistant";
const REDIRECT_URI: &str = "https://my.home-assistant.io/redirect/oauth";
// The server checks the scope set exactly, so ask for the same set as Home Assistant.
const SCOPE: &str = "device:read statistics:read device:control:switch device:control:setting scheduled_charging:read scheduled_charging:write";
pub const LOGIN_PORT: u16 = 8123;
const LOGIN_TIMEOUT: Duration = Duration::from_secs(300);
const COMMAND_TIMEOUT: Duration = Duration::from_secs(30);

pub const ALLOWED_COMMANDS: &[&str] = &[
    "SET_AC_INPUT_ENABLED",
    "SET_AC_OUTPUT_ENABLED",
    "SET_DC_OUTPUT_ENABLED",
    "SET_BUZZER_ENABLED",
    "SET_AC_CHARGE_POWER",
    "SET_BATTERY_PROTECTION_RANGE",
];

pub fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

pub fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

#[derive(Debug, Clone)]
pub enum CloudError {
    /// Not logged in, or the login was revoked / expired.
    Auth(String),
    /// The cloud asked us to slow down.
    RateLimited,
    Other(String),
}

impl std::fmt::Display for CloudError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            CloudError::Auth(m) if m.is_empty() => write!(f, "{}", tr("Нужно войти в аккаунт Gendome")),
            CloudError::Auth(m) => write!(f, "{}", trf("Вход в Gendome недействителен: {0}", &[m])),
            CloudError::RateLimited => write!(f, "{}", tr("Облако Gendome просит запрашивать реже, подождите минуту")),
            CloudError::Other(m) => write!(f, "{m}"),
        }
    }
}

#[derive(Clone, Serialize, Deserialize)]
struct Tokens {
    access_token: String,
    refresh_token: String,
    expires_at: u64,
}

pub struct Cloud {
    http: reqwest::Client,
    tokens: Mutex<Option<Tokens>>,
    path: PathBuf,
}

fn b64(bytes: &[u8]) -> String {
    URL_SAFE_NO_PAD.encode(bytes)
}

fn random_bytes(n: usize) -> Vec<u8> {
    let mut v = vec![0u8; n];
    rand::thread_rng().fill_bytes(&mut v);
    v
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

/// Device ids are long decimal numbers; refuse anything else so it can't alter the URL path.
fn safe_id(id: &str) -> Result<&str, CloudError> {
    if !id.is_empty() && id.len() < 64 && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
        Ok(id)
    } else {
        Err(CloudError::Other(tr("Некорректный идентификатор устройства")))
    }
}

impl Cloud {
    pub fn new(dir: PathBuf) -> Self {
        let _ = std::fs::create_dir_all(&dir);
        let path = dir.join("tokens.json");
        let tokens = std::fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str::<Tokens>(&s).ok());
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(15))
            .user_agent(concat!("GendomeFlick/", env!("CARGO_PKG_VERSION")))
            .build()
            .expect("http client");
        Self { http, tokens: Mutex::new(tokens), path }
    }

    pub async fn logged_in(&self) -> bool {
        self.tokens.lock().await.is_some()
    }

    fn persist(&self, t: &Option<Tokens>) {
        match t {
            Some(t) => {
                if let Ok(s) = serde_json::to_string_pretty(t) {
                    let _ = std::fs::write(&self.path, s);
                }
            }
            None => {
                let _ = std::fs::remove_file(&self.path);
            }
        }
    }

    async fn token_request(&self, form: &[(&str, &str)], old_refresh: Option<&str>) -> Result<Tokens, CloudError> {
        let resp = self
            .http
            .post(TOKEN_URL)
            .header("Accept", "application/json")
            .form(form)
            .send()
            .await
            .map_err(|e| CloudError::Other(trf("Нет связи с сервером входа Gendome: {0}", &[&e])))?;
        let status = resp.status().as_u16();
        let body: Value = resp.json().await.unwrap_or(Value::Null);
        let access = body.get("access_token").and_then(Value::as_str);
        let Some(access) = access else {
            let msg = body
                .get("error_description")
                .or_else(|| body.get("error"))
                .or_else(|| body.get("message"))
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string();
            return if (400..500).contains(&status) {
                Err(CloudError::Auth(msg))
            } else {
                Err(CloudError::Other(trf("Ошибка входа (HTTP {0}) {1}", &[&status, &msg])))
            };
        };
        let refresh = body
            .get("refresh_token")
            .and_then(Value::as_str)
            .or(old_refresh)
            .unwrap_or("")
            .to_string();
        let expires_in = body.get("expires_in").and_then(Value::as_u64).unwrap_or(3600);
        Ok(Tokens {
            access_token: access.to_string(),
            refresh_token: refresh,
            expires_at: now_secs() + expires_in.saturating_sub(60),
        })
    }

    async fn access_token(&self) -> Result<String, CloudError> {
        let mut guard = self.tokens.lock().await;
        let Some(t) = guard.clone() else {
            return Err(CloudError::Auth(String::new()));
        };
        if now_secs() < t.expires_at {
            return Ok(t.access_token);
        }
        if t.refresh_token.is_empty() {
            *guard = None;
            self.persist(&guard);
            return Err(CloudError::Auth(String::new()));
        }
        let form = [
            ("grant_type", "refresh_token"),
            ("refresh_token", t.refresh_token.as_str()),
            ("client_id", CLIENT_ID),
        ];
        match self.token_request(&form, Some(&t.refresh_token)).await {
            Ok(n) => {
                let token = n.access_token.clone();
                *guard = Some(n);
                self.persist(&guard);
                Ok(token)
            }
            Err(CloudError::Auth(m)) => {
                *guard = None;
                self.persist(&guard);
                Err(CloudError::Auth(m))
            }
            Err(e) => Err(e),
        }
    }

    async fn expire_access(&self) {
        if let Some(t) = self.tokens.lock().await.as_mut() {
            t.expires_at = 0;
        }
    }

    async fn drop_tokens(&self) {
        let mut guard = self.tokens.lock().await;
        *guard = None;
        self.persist(&guard);
    }

    /// Authenticated request to the Gendome OpenAPI; unwraps the `{success, data}` envelope.
    pub async fn request(&self, method: Method, path: &str, body: Option<Value>) -> Result<Value, CloudError> {
        for attempt in 0..2 {
            let token = self.access_token().await?;
            let mut rb = self
                .http
                .request(method.clone(), format!("{API_BASE}{path}"))
                .bearer_auth(&token)
                .header("Accept", "application/json");
            if let Some(b) = &body {
                rb = rb.json(b);
            }
            let resp = rb
                .send()
                .await
                .map_err(|e| CloudError::Other(trf("Нет связи с облаком Gendome: {0}", &[&e])))?;
            let status = resp.status().as_u16();
            let payload: Value = resp.json().await.unwrap_or(Value::Null);
            let msg = payload.get("message").and_then(Value::as_str).unwrap_or("").to_string();
            if status == 401 {
                if attempt == 0 {
                    self.expire_access().await;
                    continue;
                }
                self.drop_tokens().await;
                return Err(CloudError::Auth(msg));
            }
            if status == 429 {
                return Err(CloudError::RateLimited);
            }
            if status == 403 {
                return Err(CloudError::Other(trf("Нет прав на это действие: {0}", &[&msg])));
            }
            if status >= 400 {
                return Err(CloudError::Other(trf("Облако Gendome: HTTP {0} {1}", &[&status, &msg])));
            }
            if let Some(ok) = payload.get("success").and_then(Value::as_bool) {
                if !ok {
                    let code = payload.get("code").map(|c| c.to_string()).unwrap_or_default();
                    let low = format!("{code} {msg}").to_lowercase();
                    if low.contains("429") || low.contains("too many") || msg.contains("频繁") {
                        return Err(CloudError::RateLimited);
                    }
                    if low.contains("token") || low.contains("unauthor") || msg.contains("授权失效") {
                        if attempt == 0 {
                            self.expire_access().await;
                            continue;
                        }
                        self.drop_tokens().await;
                        return Err(CloudError::Auth(msg));
                    }
                    return Err(CloudError::Other(if msg.is_empty() { trf("Ошибка облака {0}", &[&code]) } else { msg }));
                }
                return Ok(payload.get("data").cloned().unwrap_or(Value::Null));
            }
            return Ok(payload);
        }
        Err(CloudError::Other(tr("Облако Gendome не отвечает")))
    }

    pub async fn profile(&self) -> Result<Value, CloudError> {
        self.request(Method::GET, "/profile", None).await
    }

    pub async fn states(&self) -> Result<Value, CloudError> {
        self.request(Method::GET, "/devices/states", None).await
    }

    pub async fn schedule(&self, device_id: &str) -> Result<Value, CloudError> {
        let id = safe_id(device_id)?;
        self.request(Method::GET, &format!("/devices/{id}/schedule/charging"), None).await
    }

    pub async fn set_schedule_enabled(&self, device_id: &str, enabled: bool) -> Result<Value, CloudError> {
        let id = safe_id(device_id)?;
        self.request(
            Method::PUT,
            &format!("/devices/{id}/schedule/charging/enabled"),
            Some(json!({ "enabled": enabled })),
        )
        .await
    }

    /// Send an allow-listed command and wait (up to 30 s) until the station confirms it.
    pub async fn command(&self, device_id: &str, command_type: &str, payload: Value) -> Result<Value, CloudError> {
        if !ALLOWED_COMMANDS.contains(&command_type) {
            return Err(CloudError::Other(tr("Неизвестная команда")));
        }
        let id = safe_id(device_id)?;
        let body = json!({
            "commandType": command_type,
            "idempotencyKey": hex(&random_bytes(16)),
            "payload": payload,
        });
        let mut cmd = self.request(Method::POST, &format!("/devices/{id}/commands"), Some(body)).await?;
        let deadline = Instant::now() + COMMAND_TIMEOUT;
        loop {
            let status = cmd
                .get("status")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_uppercase();
            match status.as_str() {
                "SUCCESS" => return Ok(cmd),
                "FAILED" | "TIMEOUT" | "REJECTED" => {
                    let m = cmd
                        .get("message")
                        .and_then(Value::as_str)
                        .map(str::to_string)
                        .unwrap_or_else(|| match status.as_str() {
                            "TIMEOUT" => tr("станция не ответила"),
                            "REJECTED" => tr("команда отклонена"),
                            _ => tr("команда не выполнена"),
                        });
                    return Err(CloudError::Other(trf("Станция: {0}", &[&m])));
                }
                _ => {}
            }
            if Instant::now() >= deadline {
                return Err(CloudError::Other(tr("Станция не подтвердила команду за 30 секунд")));
            }
            let Some(cid) = cmd.get("commandId").map(|v| match v {
                Value::String(s) => s.clone(),
                other => other.to_string(),
            }) else {
                return Err(CloudError::Other(tr("Облако не вернуло номер команды")));
            };
            let cid = safe_id(&cid)?.to_string();
            tokio::time::sleep(Duration::from_secs(2)).await;
            cmd = self.request(Method::GET, &format!("/commands/{cid}"), None).await?;
        }
    }

    /// Write station data points (screen brightness/sleep, lights) the way the official app does.
    /// Never logs the user out on a refusal: this endpoint isn't part of the Home Assistant API.
    pub async fn set_properties(&self, device_id: &str, props: &serde_json::Map<String, Value>) -> Result<Value, CloudError> {
        let id = safe_id(device_id)?;
        if props.is_empty() || props.keys().any(|k| !APP_PROPS.contains(&k.as_str())) {
            return Err(CloudError::Other(tr("Неизвестная команда")));
        }
        let token = self.access_token().await?;
        let body = json!({ "deviceId": id, "data": Value::Object(props.clone()).to_string() });
        let resp = self
            .http
            .post(format!("{APP_BASE}/user/device/shadow/transparentData/update"))
            .header("Authorization", format!("bearer {token}"))
            .header("Accept", "application/json")
            .header("channel", "ios")
            .header("platform", "1")
            .header("merchantid", "100000000000000000")
            .header("appversion", "2.15.2")
            .json(&body)
            .send()
            .await
            .map_err(|e| CloudError::Other(trf("Нет связи с облаком Gendome: {0}", &[&e])))?;
        let status = resp.status().as_u16();
        let payload: Value = resp.json().await.unwrap_or(Value::Null);
        let msg = payload.get("message").and_then(Value::as_str).unwrap_or("").to_string();
        let refused = || CloudError::Other(trf("Облако Gendome не приняло эту команду от Gendome Flick: {0}", &[&if msg.is_empty() { format!("HTTP {status}") } else { msg.clone() }]));
        if status == 401 || status == 403 {
            return Err(refused());
        }
        if status == 429 {
            return Err(CloudError::RateLimited);
        }
        if status >= 400 {
            return Err(CloudError::Other(trf("Облако Gendome: HTTP {0} {1}", &[&status, &msg])));
        }
        if let Some(ok) = payload.get("success").and_then(Value::as_bool) {
            if !ok {
                return Err(refused());
            }
        }
        Ok(payload)
    }

    /// Full browser login. Blocks (in a worker thread) until the code arrives or 5 minutes pass.
    pub async fn login(&self, open: impl FnOnce(String) -> Result<(), String>) -> Result<(), String> {
        let verifier = b64(&random_bytes(96));
        let challenge = b64(&Sha256::digest(verifier.as_bytes()));
        // my.home-assistant.io expects a JWT-shaped state (as Home Assistant makes it),
        // otherwise its "Link account" button does nothing.
        let header = b64(br#"{"alg":"HS256","typ":"JWT"}"#);
        let claims = b64(
            json!({ "flow_id": hex(&random_bytes(16)), "redirect_uri": REDIRECT_URI })
                .to_string()
                .as_bytes(),
        );
        let state = format!("{header}.{claims}.{}", b64(&random_bytes(32)));

        let mut url = Url::parse(AUTHORIZE_URL).map_err(|e| e.to_string())?;
        url.query_pairs_mut()
            .append_pair("response_type", "code")
            .append_pair("client_id", CLIENT_ID)
            .append_pair("redirect_uri", REDIRECT_URI)
            .append_pair("scope", SCOPE)
            .append_pair("state", &state)
            .append_pair("code_challenge", &challenge)
            .append_pair("code_challenge_method", "S256");

        let listener = TcpListener::bind(("127.0.0.1", LOGIN_PORT)).map_err(|_| {
            trf("Порт {0} занят другой программой (может, запущен Home Assistant?). Закройте её и попробуйте снова.", &[&LOGIN_PORT])
        })?;
        open(url.to_string())?;

        let expected = state.clone();
        let code = tauri::async_runtime::spawn_blocking(move || wait_for_code(listener, &expected))
            .await
            .map_err(|e| e.to_string())??;

        let form = [
            ("grant_type", "authorization_code"),
            ("code", code.as_str()),
            ("redirect_uri", REDIRECT_URI),
            ("client_id", CLIENT_ID),
            ("code_verifier", verifier.as_str()),
        ];
        let tokens = self.token_request(&form, None).await.map_err(|e| e.to_string())?;
        let mut guard = self.tokens.lock().await;
        *guard = Some(tokens);
        self.persist(&guard);
        Ok(())
    }

    /// Stop a running login (the listener treats /cancel as "user gave up").
    pub fn cancel_login() {
        if let Ok(mut s) = TcpStream::connect_timeout(&([127, 0, 0, 1], LOGIN_PORT).into(), Duration::from_millis(500)) {
            let _ = s.write_all(b"GET /gendome-flick/cancel HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n");
        }
    }

    pub async fn logout(&self) {
        let refresh = self.tokens.lock().await.as_ref().map(|t| t.refresh_token.clone());
        if let Some(r) = refresh {
            let _ = self
                .http
                .post(REVOKE_URL)
                .form(&[("token", r.as_str()), ("client_id", CLIENT_ID)])
                .send()
                .await;
        }
        self.drop_tokens().await;
    }
}

enum LoginMsg {
    Code(String, String),
    Error(String),
    Cancel,
}

const PAGE_OK: &str = "Готово! Можно закрыть эту вкладку и вернуться в Gendome Flick.";
const PAGE_WAIT: &str = "Gendome Flick ждёт ответ от Gendome…";
const PAGE_ERR: &str = "Вход не выполнен. Вернитесь в Gendome Flick и попробуйте снова.";

fn respond(stream: &mut TcpStream, text: &str) {
    let html = format!(
        "<!doctype html><meta charset=utf-8><title>Gendome Flick</title>\
         <body style=\"margin:0;height:100vh;display:grid;place-items:center;background:#0d1020;color:#fff;\
         font:600 20px Segoe UI,system-ui,sans-serif\"><div style=\"text-align:center;max-width:520px\">{text}</div>"
    );
    let resp = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n{html}",
        html.len()
    );
    let _ = stream.write_all(resp.as_bytes());
}

fn read_request_path(stream: &mut TcpStream) -> Option<String> {
    stream.set_read_timeout(Some(Duration::from_secs(5))).ok()?;
    let mut buf = Vec::with_capacity(2048);
    let mut chunk = [0u8; 1024];
    while buf.len() < 16384 {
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
    let line = text.lines().next()?;
    let mut parts = line.split_whitespace();
    let _method = parts.next()?;
    parts.next().map(str::to_string)
}

fn handle_login_conn(mut stream: TcpStream, tx: mpsc::Sender<LoginMsg>) {
    let Some(path) = read_request_path(&mut stream) else { return };
    if path.starts_with("/gendome-flick/cancel") {
        let _ = tx.send(LoginMsg::Cancel);
        return;
    }
    let Ok(url) = Url::parse(&format!("http://127.0.0.1{path}")) else {
        respond(&mut stream, &tr(PAGE_WAIT));
        return;
    };
    let mut code = None;
    let mut state = String::new();
    let mut error = None;
    for (k, v) in url.query_pairs() {
        match k.as_ref() {
            "code" => code = Some(v.to_string()),
            "state" => state = v.to_string(),
            "error" => error = Some(v.to_string()),
            _ => {}
        }
    }
    if let Some(c) = code {
        respond(&mut stream, &tr(PAGE_OK));
        let _ = tx.send(LoginMsg::Code(c, state));
    } else if let Some(e) = error {
        respond(&mut stream, &tr(PAGE_ERR));
        let _ = tx.send(LoginMsg::Error(e));
    } else {
        respond(&mut stream, &tr(PAGE_WAIT));
    }
}

fn wait_for_code(listener: TcpListener, expected_state: &str) -> Result<String, String> {
    let (tx, rx) = mpsc::channel::<LoginMsg>();
    let stop = Arc::new(AtomicBool::new(false));
    let stop2 = stop.clone();
    let accept = std::thread::spawn(move || {
        for conn in listener.incoming() {
            if stop2.load(Ordering::Relaxed) {
                break;
            }
            if let Ok(s) = conn {
                let tx = tx.clone();
                // one thread per connection: browsers keep idle pre-connections open
                std::thread::spawn(move || handle_login_conn(s, tx));
            }
        }
    });
    let deadline = Instant::now() + LOGIN_TIMEOUT;
    let result = loop {
        let left = deadline.saturating_duration_since(Instant::now());
        if left.is_zero() {
            break Err(tr("Код входа не пришёл за 5 минут. Попробуйте ещё раз."));
        }
        match rx.recv_timeout(left) {
            Ok(LoginMsg::Code(code, state)) => {
                if state == expected_state {
                    break Ok(code);
                }
                // a stale tab from an earlier attempt — keep waiting for the right one
            }
            Ok(LoginMsg::Error(e)) => {
                break Err(if e == "access_denied" {
                    tr("Вход отклонён в Gendome.")
                } else {
                    trf("Gendome вернул ошибку: {0}", &[&e])
                })
            }
            Ok(LoginMsg::Cancel) => break Err("cancelled".to_string()),
            Err(mpsc::RecvTimeoutError::Timeout) => {}
            Err(mpsc::RecvTimeoutError::Disconnected) => break Err(tr("Ошибка ожидания входа")),
        }
    };
    stop.store(true, Ordering::Relaxed);
    // wake the blocking accept() so the thread can exit and the port is freed
    let _ = TcpStream::connect_timeout(&([127, 0, 0, 1], LOGIN_PORT).into(), Duration::from_millis(300));
    let _ = accept.join();
    result
}

//! Shared app state, settings, the polling loop and notifications.

use std::path::PathBuf;
use std::sync::{Arc, Mutex, RwLock};
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_notification::NotificationExt;
use tokio::sync::Notify;

use crate::cloud::{now_ms, Cloud, CloudError};
use crate::history::History;
use crate::i18n::{tr, trf};
use crate::tray;

pub const MIN_POLL_SECS: u64 = 60;

#[derive(Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Settings {
    pub close_to_tray: bool,
    pub poll_secs: u64,
    pub notify_low: bool,
    pub low_threshold: u8,
    pub notify_full: bool,
    pub notify_grid: bool,
    pub notify_offline: bool,
    pub api_enabled: bool,
    pub api_control: bool,
    pub api_port: u16,
    pub device_id: Option<String>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            close_to_tray: true,
            poll_secs: 60,
            notify_low: true,
            low_threshold: 20,
            notify_full: false,
            notify_grid: true,
            notify_offline: true,
            api_enabled: true,
            api_control: true,
            api_port: 47123,
            device_id: None,
        }
    }
}

pub struct Shared {
    pub cloud: Cloud,
    pub history: History,
    pub settings: RwLock<Settings>,
    settings_path: PathBuf,
    pub snapshot: RwLock<Value>,
    pub profile: RwLock<Value>,
    pub wake: Notify,
    last_fetch: Mutex<Option<Instant>>,
    prev: Mutex<Option<Value>>,
    pub api_error: RwLock<Option<String>>,
}

impl Shared {
    pub fn new(dir: PathBuf) -> Arc<Self> {
        let _ = std::fs::create_dir_all(&dir);
        let settings_path = dir.join("settings.json");
        let settings = std::fs::read_to_string(&settings_path)
            .ok()
            .and_then(|s| serde_json::from_str::<Settings>(&s).ok())
            .unwrap_or_default();
        Arc::new(Self {
            history: History::new(dir.clone()),
            cloud: Cloud::new(dir),
            settings: RwLock::new(settings),
            settings_path,
            snapshot: RwLock::new(json!({ "loggedIn": false, "loading": true, "devices": [], "summary": null })),
            profile: RwLock::new(Value::Null),
            wake: Notify::new(),
            last_fetch: Mutex::new(None),
            prev: Mutex::new(None),
            api_error: RwLock::new(None),
        })
    }

    pub fn settings(&self) -> Settings {
        self.settings.read().unwrap().clone()
    }

    pub fn save_settings(&self, mut s: Settings) -> Settings {
        s.poll_secs = s.poll_secs.clamp(MIN_POLL_SECS, 3600);
        s.low_threshold = s.low_threshold.clamp(5, 90);
        if s.api_port < 1024 {
            s.api_port = 47123;
        }
        if let Ok(txt) = serde_json::to_string_pretty(&s) {
            let _ = std::fs::write(&self.settings_path, txt);
        }
        *self.settings.write().unwrap() = s.clone();
        s
    }

    pub fn snapshot(&self) -> Value {
        self.snapshot.read().unwrap().clone()
    }

    pub fn summary(&self) -> Value {
        self.snapshot.read().unwrap().get("summary").cloned().unwrap_or(Value::Null)
    }

    /// Re-read the station a few seconds after a command, so everyone sees the new state.
    pub fn refresh_soon(&self) {
        self.wake.notify_one();
    }

    /// Ask the poller to refresh now, unless the last fetch was very recent.
    pub fn poke(&self, min_gap: Duration) {
        let recent = self
            .last_fetch
            .lock()
            .unwrap()
            .map(|t| t.elapsed() < min_gap)
            .unwrap_or(false);
        if !recent {
            self.wake.notify_one();
        }
    }
}

/* ------------------------------ value helpers ------------------------------ */

fn num(v: Option<&Value>) -> Option<f64> {
    match v? {
        Value::Number(n) => n.as_f64(),
        Value::String(s) => s.trim().parse::<f64>().ok(),
        Value::Bool(b) => Some(if *b { 1.0 } else { 0.0 }),
        _ => None,
    }
}

fn boolean(v: Option<&Value>) -> Option<bool> {
    match v? {
        Value::Bool(b) => Some(*b),
        Value::Number(n) => n.as_f64().map(|x| x != 0.0),
        Value::String(s) => match s.trim().to_lowercase().as_str() {
            "1" | "true" | "on" | "yes" => Some(true),
            "0" | "false" | "off" | "no" => Some(false),
            _ => None,
        },
        _ => None,
    }
}

fn round1(x: f64) -> f64 {
    (x * 10.0).round() / 10.0
}

/// "2026-12-05 12:32:54" (UTC) → unix ms.
fn parse_utc(s: &str) -> Option<u64> {
    let s = s.trim();
    let (d, t) = s.split_once(' ').or_else(|| s.split_once('T'))?;
    let mut dp = d.split('-').map(|x| x.parse::<i64>());
    let (y, m, day) = (dp.next()?.ok()?, dp.next()?.ok()?, dp.next()?.ok()?);
    let mut tp = t.trim_end_matches('Z').split(':').map(|x| x.parse::<f64>());
    let (hh, mm, ss) = (tp.next()?.ok()?, tp.next()?.ok()?, tp.next().and_then(|r| r.ok()).unwrap_or(0.0));
    // days from civil (Howard Hinnant)
    let y2 = if m <= 2 { y - 1 } else { y };
    let era = (if y2 >= 0 { y2 } else { y2 - 399 }) / 400;
    let yoe = y2 - era * 400;
    let mp = (m + 9) % 12;
    let doy = (153 * mp + 2) / 5 + day - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    let days = era * 146097 + doe - 719468;
    let secs = days as f64 * 86400.0 + hh * 3600.0 + mm * 60.0 + ss;
    if secs < 0.0 {
        None
    } else {
        Some((secs * 1000.0) as u64)
    }
}

/// Fault/warning bitmasks: data points 168, 170–176 arrive as "168_1"… flags.
fn faults(raw: &Value) -> Value {
    let groups = [(168, "board"), (169, "board2"), (170, "battery"), (171, "inverter"), (172, "packA"), (174, "packB"), (176, "batteryWarn")];
    let mut out = serde_json::Map::new();
    let Some(obj) = raw.as_object() else { return Value::Object(out) };
    for (key, name) in groups {
        let mut bits: Vec<u32> = Vec::new();
        let mut known = false;
        for (k, v) in obj {
            if let Some(bit) = k.strip_prefix(&format!("{key}_")) {
                known = true;
                if num(Some(v)).unwrap_or(0.0) != 0.0 {
                    if let Ok(b) = bit.parse::<u32>() {
                        bits.push(b);
                    }
                }
            } else if k == &key.to_string() {
                known = true;
                if let Some(n) = num(Some(v)) {
                    if n != 0.0 {
                        bits.push(n as u32);
                    }
                }
            }
        }
        if known {
            bits.sort_unstable();
            out.insert(name.to_string(), json!(bits));
        }
    }
    Value::Object(out)
}

/// Flatten one device's cloud state into the fields the UI, tray, widgets and plugins use.
/// Fields marked `beta` come from undocumented raw data points.
pub fn summarize(dev: &Value) -> Value {
    let st = dev.get("states").cloned().unwrap_or(Value::Null);
    let raw = dev.get("rawProperties").cloned().unwrap_or(Value::Null);
    let s = |k: &str| st.get(k);
    let r = |k: &str| raw.get(k);

    let charging = boolean(s("charging")).unwrap_or(false);
    let discharging = boolean(s("discharging")).unwrap_or(false);
    let mode = if charging {
        "charging"
    } else if discharging {
        "discharging"
    } else {
        "idle"
    };
    let remaining = if charging {
        num(s("chargeRemainingTime"))
    } else {
        num(s("dischargeRemainingTime"))
    }
    .or_else(|| num(s("remainingTime")));

    let cells: Vec<f64> = (64..=79)
        .filter_map(|i| num(r(&i.to_string())))
        .filter(|v| *v > 1.0 && *v < 5.0)
        .collect();
    let (pack, delta) = if cells.len() >= 4 {
        let sum: f64 = cells.iter().sum();
        let max = cells.iter().cloned().fold(f64::MIN, f64::max);
        let min = cells.iter().cloned().fold(f64::MAX, f64::min);
        (Some((sum * 100.0).round() / 100.0), Some(((max - min) * 1000.0).round()))
    } else {
        (None, None)
    };
    let grid_v = num(r("380"));
    let grid_hz = num(r("381"));
    let online = boolean(s("online"))
        .or_else(|| boolean(dev.get("online")))
        .unwrap_or(false);
    let update_time = dev.get("updateTime").and_then(Value::as_str).unwrap_or("");

    json!({
        "deviceId": dev.get("deviceId"),
        "name": dev.get("name"),
        "model": dev.get("model"),
        "online": online,
        "soc": num(s("batterySoc")).map(|v| v.round() as i64),
        "mode": mode,
        "charging": charging,
        "discharging": discharging,
        "remainingMin": remaining.map(|v| v.round() as i64),
        "inputW": num(s("inputTotalPower")),
        "acInputW": num(s("acInputPower")),
        "solarW": num(s("solarInputPower")),
        "windW": num(s("windInputPower")),
        "outputW": num(s("outputTotalPower")),
        "acOutputW": num(s("acOutputPower")),
        "dcOutputW": num(s("dcOutputPower")),
        "acOutput": boolean(s("acOutputEnabled")),
        "dcOutput": boolean(s("dcOutputEnabled")),
        "acInput": boolean(s("acInputEnabled")),
        "buzzer": boolean(s("buzzerEnabled")),
        "acChargePower": num(s("acChargePowerSetting")),
        "socMin": num(s("batteryProtectionLowerSoc")),
        "socMax": num(s("batteryProtectionUpperSoc")),
        "gridVoltage": grid_v.map(round1),
        "gridHz": grid_hz.map(round1),
        "gridPresent": grid_v.map(|v| v >= 100.0),
        "cells": cells,
        "packVoltage": pack,
        "cellDeltaMv": delta,
        "wifiVersion": dev.get("wifiVersion").or_else(|| s("wifiVersion")),
        "mcuVersion": dev.get("mcuVersion").or_else(|| s("mcuVersion")),
        // device settings and sensors (data point numbers match the station's own protocol)
        "screenBrightness": num(r("8")),
        "lightBrightness": num(r("25")),
        "screenSleep": num(r("10")),
        "topLight": num(r("181")),
        "bottomLight": num(r("182")),
        "tempBattery": num(r("81")),
        "tempCellMax": num(r("86")),
        "tempCellMin": num(r("87")),
        "tempMppt": num(r("48")),
        "tempAmbient": num(r("163")),
        "batteryCurrent": num(r("84")),
        "ports": {
            "usbA": [num(r("99")), num(r("100")), num(r("101")), num(r("102"))],
            "usbC": [num(r("103")), num(r("104"))],
            "wireless": num(r("105")),
            "car12v": num(r("59")),
            "dc12v": num(r("164")),
            "dc": num(r("106")),
        },
        "faults": faults(&raw),
        "chargeTier": num(r("24")),
        "updateTime": update_time,
        "updatedAt": parse_utc(update_time),
    })
}

/* ------------------------------ polling ------------------------------ */

fn publish(app: &AppHandle, sh: &Shared, snap: Value) {
    *sh.snapshot.write().unwrap() = snap.clone();
    let _ = app.emit("snapshot", &snap);
    tray::update(app, snap.get("summary").unwrap_or(&Value::Null), snap.get("error").and_then(Value::as_str));
}

async fn fetch_once(app: &AppHandle, sh: &Shared) -> bool {
    *sh.last_fetch.lock().unwrap() = Some(Instant::now());
    let need_profile = sh.profile.read().unwrap().is_null();
    if need_profile {
        if let Ok(p) = sh.cloud.profile().await {
            *sh.profile.write().unwrap() = p;
        }
    }
    let profile = sh.profile.read().unwrap().clone();
    match sh.cloud.states().await {
        Ok(data) => {
            let devices = match data {
                Value::Array(a) => a,
                _ => vec![],
            };
            let wanted = sh.settings().device_id;
            let dev = wanted
                .as_ref()
                .and_then(|id| devices.iter().find(|d| d.get("deviceId").and_then(Value::as_str) == Some(id)))
                .or_else(|| devices.first());
            let summary = dev.map(summarize).unwrap_or(Value::Null);
            notify_changes(app, sh, &summary);
            sh.history.record(&summary);
            publish(
                app,
                sh,
                json!({
                    "loggedIn": true,
                    "fetchedAt": now_ms(),
                    "error": null,
                    "profile": profile,
                    "devices": devices,
                    "summary": summary,
                }),
            );
            true
        }
        Err(e) => {
            let logged_in = !matches!(e, CloudError::Auth(_));
            if !logged_in {
                *sh.profile.write().unwrap() = Value::Null;
                *sh.prev.lock().unwrap() = None;
            }
            // keep the last good data on screen, just flag the error
            let mut snap = sh.snapshot();
            if let Value::Object(m) = &mut snap {
                m.insert("loggedIn".into(), json!(logged_in));
                m.insert("loading".into(), json!(false));
                m.insert("error".into(), json!(e.to_string()));
                m.insert("rateLimited".into(), json!(matches!(e, CloudError::RateLimited)));
                if !logged_in {
                    m.insert("summary".into(), Value::Null);
                    m.insert("devices".into(), json!([]));
                }
            }
            publish(app, sh, snap);
            !matches!(e, CloudError::RateLimited)
        }
    }
}

pub async fn poll_loop(app: AppHandle) {
    let sh = app.state::<Arc<Shared>>().inner().clone();
    loop {
        let mut wait = sh.settings().poll_secs.max(MIN_POLL_SECS);
        if sh.cloud.logged_in().await {
            if !fetch_once(&app, &sh).await {
                wait = wait.max(120);
            }
        } else {
            publish(
                &app,
                &sh,
                json!({ "loggedIn": false, "devices": [], "summary": null, "error": null }),
            );
        }
        tokio::select! {
            _ = tokio::time::sleep(Duration::from_secs(wait)) => {}
            _ = sh.wake.notified() => {}
        }
    }
}

/* ------------------------------ notifications ------------------------------ */

fn notify(app: &AppHandle, title: &str, body: &str) {
    let _ = app.notification().builder().title(tr(title)).body(body).show();
}

fn notify_changes(app: &AppHandle, sh: &Shared, now: &Value) {
    let prev = sh.prev.lock().unwrap().replace(now.clone());
    let Some(prev) = prev else { return };
    if prev.get("deviceId") != now.get("deviceId") {
        return;
    }
    let cfg = sh.settings();
    let soc = |v: &Value| v.get("soc").and_then(Value::as_i64);
    let flag = |v: &Value, k: &str| v.get(k).and_then(Value::as_bool);

    if cfg.notify_offline {
        match (flag(&prev, "online"), flag(now, "online")) {
            (Some(true), Some(false)) => notify(app, "Станция не на связи", &tr("Gendome перестала отвечать облаку: нет Wi-Fi или интернета.")),
            (Some(false), Some(true)) => notify(app, "Станция снова на связи", &tr("Данные Gendome опять обновляются.")),
            _ => {}
        }
    }
    if cfg.notify_grid && flag(now, "online") == Some(true) {
        match (flag(&prev, "gridPresent"), flag(now, "gridPresent")) {
            (Some(true), Some(false)) => {
                let s = soc(now).map(|s| format!(" {}", trf("Заряд {0}%.", &[&s]))).unwrap_or_default();
                notify(app, "Пропала сеть", &format!("{}{s}", tr("Станция больше не получает питание от сети.")))
            }
            (Some(false), Some(true)) => notify(app, "Сеть вернулась", &tr("На вход станции снова пришло напряжение.")),
            _ => {}
        }
    }
    if let (Some(a), Some(b)) = (soc(&prev), soc(now)) {
        let th = cfg.low_threshold as i64;
        if cfg.notify_low && a >= th && b < th {
            notify(app, "Низкий заряд станции", &trf("Осталось {0}%.", &[&b]));
        }
        if cfg.notify_full && a < 100 && b >= 100 {
            notify(app, "Станция заряжена", &trf("Заряд {0}%.", &[&100]));
        }
    }
}

//! Local history of station readings (one sample per poll, kept for 7 days) for the charts.

use std::io::Write;
use std::path::PathBuf;
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::cloud::now_ms;

const KEEP_MS: u64 = 7 * 24 * 3600 * 1000;

#[derive(Clone, Serialize, Deserialize)]
pub struct Sample {
    pub t: u64,
    pub soc: Option<f64>,
    #[serde(rename = "in")]
    pub input: Option<f64>,
    pub out: Option<f64>,
    pub grid: Option<f64>,
    pub solar: Option<f64>,
    pub ac: Option<f64>,
    pub dc: Option<f64>,
}

pub struct History {
    path: PathBuf,
    samples: Mutex<Vec<Sample>>,
}

impl History {
    pub fn new(dir: PathBuf) -> Self {
        let path = dir.join("history.jsonl");
        let cutoff = now_ms().saturating_sub(KEEP_MS);
        let samples: Vec<Sample> = std::fs::read_to_string(&path)
            .unwrap_or_default()
            .lines()
            .filter_map(|l| serde_json::from_str::<Sample>(l).ok())
            .filter(|s| s.t >= cutoff)
            .collect();
        let h = Self { path, samples: Mutex::new(samples) };
        h.rewrite();
        h
    }

    fn rewrite(&self) {
        let samples = self.samples.lock().unwrap();
        let mut out = String::with_capacity(samples.len() * 90);
        for s in samples.iter() {
            if let Ok(line) = serde_json::to_string(s) {
                out.push_str(&line);
                out.push('\n');
            }
        }
        let _ = std::fs::write(&self.path, out);
    }

    /// Record a reading from the summary; skips readings the station hasn't refreshed.
    pub fn record(&self, summary: &Value) {
        if summary.get("online").and_then(Value::as_bool) != Some(true) {
            return;
        }
        let f = |k: &str| summary.get(k).and_then(Value::as_f64);
        let t = summary.get("updatedAt").and_then(Value::as_u64).unwrap_or_else(now_ms);
        let s = Sample {
            t,
            soc: f("soc"),
            input: f("inputW"),
            out: f("outputW"),
            grid: f("acInputW"),
            solar: f("solarW"),
            ac: f("acOutputW"),
            dc: f("dcOutputW"),
        };
        let mut samples = self.samples.lock().unwrap();
        if samples.last().map(|l| l.t >= t).unwrap_or(false) {
            return;
        }
        samples.push(s.clone());
        let cutoff = now_ms().saturating_sub(KEEP_MS);
        let prune = samples.first().map(|f| f.t < cutoff).unwrap_or(false) && samples.len() % 500 == 0;
        if prune {
            samples.retain(|x| x.t >= cutoff);
        }
        drop(samples);
        if prune {
            self.rewrite();
        } else if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(&self.path) {
            if let Ok(line) = serde_json::to_string(&s) {
                let _ = writeln!(f, "{line}");
            }
        }
    }

    pub fn since(&self, from_ms: u64) -> Vec<Sample> {
        self.samples.lock().unwrap().iter().filter(|s| s.t >= from_ms).cloned().collect()
    }
}

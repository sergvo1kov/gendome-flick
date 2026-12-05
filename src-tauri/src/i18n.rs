//! Translations for the native side. The UI owns all dictionaries (Russian strings are the keys)
//! and sends the ones the native side needs whenever the language changes.

use std::collections::HashMap;
use std::sync::{OnceLock, RwLock};

static TR: OnceLock<RwLock<HashMap<String, String>>> = OnceLock::new();

fn map() -> &'static RwLock<HashMap<String, String>> {
    TR.get_or_init(|| RwLock::new(HashMap::new()))
}

pub fn set(m: HashMap<String, String>) {
    *map().write().unwrap() = m;
}

/// Translate a Russian source string.
pub fn tr(s: &str) -> String {
    map().read().unwrap().get(s).cloned().unwrap_or_else(|| s.to_string())
}

/// Translate and fill {0}, {1}… placeholders.
pub fn trf(s: &str, args: &[&dyn std::fmt::Display]) -> String {
    let mut r = tr(s);
    for (i, a) in args.iter().enumerate() {
        r = r.replace(&format!("{{{i}}}"), &a.to_string());
    }
    r
}

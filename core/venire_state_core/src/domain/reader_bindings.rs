//! Venire Reader bindings layered on top of the shared Neo presets.
use serde_json::{Value, json};

pub const BACK: &str = "reader.back";

pub fn reader_defaults(rows: &mut Value) {
    let Some(rows) = rows.as_array_mut() else {
        return;
    };
    // Migrate only the unchanged factory gesture. Deleted, disabled, remapped
    // or extended rows (including explicit radial menus) stay user-owned.
    for row in rows {
        if row["id"] == "legacy-radial-open-default-reader-0"
            && row["action"] == "radial.open-default"
            && row["context"] == "reader"
            && row["enabled"] == true
            && row["input"]["device"] == "mouse"
            && row["input"]["button"] == 2
            && row["input"]["action"] == "press"
            && row["input"]["area"].is_null()
            && row["followUpActions"].as_array().is_none_or(Vec::is_empty)
        {
            row["id"] = json!("venire-reader-back-secondary");
            row["action"] = json!(BACK);
        }
    }
}

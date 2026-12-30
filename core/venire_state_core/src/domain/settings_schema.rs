//! Framework-agnostic setting definitions, constraints, clamping, and sensitive-key filtering.
//!
//! Hard architectural boundary (NSH-51 / ADR-0029):
//! - ZERO references to TSX, Flutter `Widget`, `IconData`, `Color`, FRB, or NSH types.
//! - Unknown fields are preserved losslessly via `#[serde(flatten)] pub extra`.

use crate::StateError;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SettingDomain {
    Cards,
    Appearance,
    Network,
    Download,
    Navigation,
    Sync,
    QuickReview,
    LocalRanking,
    Danmaku,
    Other,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
pub enum StorageTarget {
    #[default]
    #[serde(rename = "ptilo_settings_kv")]
    PtiloSettingsKv,
    #[serde(rename = "__sync_config__")]
    SyncConfig,
    #[serde(rename = "__sync_secrets__")]
    SyncSecrets,
    #[serde(rename = "rawJson.collectionConfig")]
    CollectionConfig,
    #[serde(rename = "quickReview.preferences")]
    QuickReviewPreferences,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SecretPolicy {
    #[default]
    None,
    VaultOnlyRedactFlag,
    InternalSkipSync,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum NumericType {
    Int,
    Long,
    Float,
    Double,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WidgetSpanDef {
    pub cols: u8,
    pub rows: u8,
}

impl Default for WidgetSpanDef {
    fn default() -> Self {
        Self { cols: 2, rows: 1 }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChoiceOptionDef {
    pub value: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label_key: Option<String>,
    #[serde(default)]
    pub label_fallback: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon_token: Option<String>,
}

fn default_true() -> bool {
    true
}

fn default_importance() -> i32 {
    1
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum SettingValueConstraints {
    Bool,
    Choice {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        enum_type: Option<String>,
        options: Vec<ChoiceOptionDef>,
    },
    Number {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        numeric_type: Option<NumericType>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        min: Option<f64>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        max: Option<f64>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        step: Option<f64>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        divisions: Option<u32>,
        #[serde(default)]
        unit: String,
        #[serde(default = "default_true")]
        clamp_on_write: bool,
    },
    Text {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        max_len: Option<usize>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        pattern: Option<String>,
    },
    Collection {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        item_type: Option<String>,
    },
    JsonObject {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        value_type: Option<String>,
    },
}

/// Framework-agnostic setting definition shared across desktop, mobile, CLI, and plugins.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SettingDefinition {
    pub id: String,
    pub domain: SettingDomain,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub section_id: Option<String>,
    #[serde(default)]
    pub storage_target: StorageTarget,
    pub keys: Vec<String>,
    #[serde(default)]
    pub legacy_aliases: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mirror_kv_key: Option<String>,
    #[serde(default)]
    pub default_value: Value,
    pub constraints: SettingValueConstraints,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label_key: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label_fallback: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub subtitle_key: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon_token: Option<String>,
    #[serde(default)]
    pub keywords: Vec<String>,
    #[serde(default)]
    pub default_span: WidgetSpanDef,
    #[serde(default = "default_importance")]
    pub importance: i32,
    #[serde(default = "default_true")]
    pub track_activity: bool,
    #[serde(default)]
    pub read_only: bool,
    #[serde(default)]
    pub secret_policy: SecretPolicy,
    /// Lossless forward-compatibility bag for unknown fields from newer clients.
    #[serde(flatten)]
    pub extra: Map<String, Value>,
}

/// Returns true for internal or credential keys that must never enter activity stats or exports.
pub fn is_sensitive_key(key: &str) -> bool {
    let trimmed = key.trim();
    if trimmed.starts_with("__") {
        return true;
    }
    let lower = trimmed.to_ascii_lowercase();
    ["token", "password", "secret", "cookie", "authorization"]
        .iter()
        .any(|needle| lower.contains(needle))
}

impl SettingDefinition {
    /// Returns true when edits to this setting may be recorded in `ptilo_settings_activity`.
    pub fn allows_activity_tracking(&self) -> bool {
        if !self.track_activity || self.read_only || self.secret_policy != SecretPolicy::None {
            return false;
        }
        if self.storage_target == StorageTarget::SyncSecrets {
            return false;
        }
        !self.keys.iter().any(|k| is_sensitive_key(k))
    }

    /// Validates a candidate value against `constraints`, clamping numeric ranges when enabled.
    pub fn validate_and_clamp(&self, value: &Value) -> Result<Value, StateError> {
        let invalid = |msg: String| StateError::InvalidBoard(msg);
        match &self.constraints {
            SettingValueConstraints::Bool => value
                .as_bool()
                .map(|b| json!(b))
                .ok_or_else(|| invalid(format!("{}: expected boolean", self.id))),
            SettingValueConstraints::Choice { options, .. } => {
                let s = value
                    .as_str()
                    .ok_or_else(|| invalid(format!("{}: expected string choice", self.id)))?;
                if !options.is_empty() && !options.iter().any(|opt| opt.value == s) {
                    return Err(invalid(format!("{}: unsupported choice '{s}'", self.id)));
                }
                Ok(json!(s))
            }
            SettingValueConstraints::Number {
                numeric_type,
                min,
                max,
                clamp_on_write,
                ..
            } => {
                let raw = value
                    .as_f64()
                    .ok_or_else(|| invalid(format!("{}: expected finite number", self.id)))?;
                if !raw.is_finite() {
                    return Err(invalid(format!("{}: number must be finite", self.id)));
                }
                let mut n = raw;
                if *clamp_on_write {
                    if let Some(lo) = min {
                        n = n.max(*lo);
                    }
                    if let Some(hi) = max {
                        n = n.min(*hi);
                    }
                } else {
                    if let Some(lo) = min
                        && n < *lo
                    {
                        return Err(invalid(format!("{}: value {n} below min {lo}", self.id)));
                    }
                    if let Some(hi) = max
                        && n > *hi
                    {
                        return Err(invalid(format!("{}: value {n} above max {hi}", self.id)));
                    }
                }
                match numeric_type {
                    Some(NumericType::Int) | Some(NumericType::Long) => Ok(json!(n.round() as i64)),
                    _ => Ok(json!(n)),
                }
            }
            SettingValueConstraints::Text { max_len, .. } => {
                let s = value
                    .as_str()
                    .ok_or_else(|| invalid(format!("{}: expected string", self.id)))?;
                if let Some(limit) = max_len
                    && s.chars().count() > *limit
                {
                    return Err(invalid(format!(
                        "{}: text length exceeds max_len {limit}",
                        self.id
                    )));
                }
                Ok(json!(s))
            }
            SettingValueConstraints::Collection { .. } => {
                if value.is_array() || value.is_object() {
                    Ok(value.clone())
                } else {
                    Err(invalid(format!("{}: expected array or map", self.id)))
                }
            }
            SettingValueConstraints::JsonObject { .. } => {
                if value.is_object() || value.is_null() {
                    Ok(value.clone())
                } else {
                    Err(invalid(format!("{}: expected object or null", self.id)))
                }
            }
        }
    }
}

/// Pure-Rust registry of setting definitions keyed by canonical `id` and KV/legacy keys.
#[derive(Debug, Clone, Default)]
pub struct SettingCatalog {
    definitions: BTreeMap<String, SettingDefinition>,
    key_index: BTreeMap<String, String>,
}

impl SettingCatalog {
    pub fn new(defs: Vec<SettingDefinition>) -> Result<Self, StateError> {
        let mut catalog = Self::default();
        for def in defs {
            catalog.insert(def)?;
        }
        Ok(catalog)
    }

    pub fn insert(&mut self, def: SettingDefinition) -> Result<(), StateError> {
        let id = def.id.trim().to_owned();
        if id.is_empty() || def.keys.is_empty() {
            return Err(StateError::InvalidBoard(
                "setting definition requires non-empty id and keys".into(),
            ));
        }
        if self.definitions.contains_key(&id) {
            return Err(StateError::InvalidBoard(format!(
                "duplicate setting id: {id}"
            )));
        }
        for key in def.keys.iter().chain(def.legacy_aliases.iter()) {
            self.key_index.entry(key.clone()).or_insert_with(|| id.clone());
        }
        self.definitions.insert(id, def);
        Ok(())
    }

    pub fn get(&self, id: &str) -> Option<&SettingDefinition> {
        self.definitions.get(id)
    }

    /// Resolves either a canonical `id`, a primary KV key, or a legacy read-only alias.
    pub fn resolve(&self, id_or_key: &str) -> Option<&SettingDefinition> {
        self.definitions
            .get(id_or_key)
            .or_else(|| self.key_index.get(id_or_key).and_then(|id| self.definitions.get(id)))
    }

    pub fn all(&self) -> impl Iterator<Item = &SettingDefinition> {
        self.definitions.values()
    }

    pub fn len(&self) -> usize {
        self.definitions.len()
    }

    pub fn is_empty(&self) -> bool {
        self.definitions.is_empty()
    }

    /// Builds the default catalog seeded from `widget_settings::catalog()` (15 shared entries).
    pub fn from_widget_defaults() -> Self {
        let mut defs = Vec::new();
        let mut seen = BTreeSet::new();
        if let Some(items) = super::widget_settings::catalog().as_array() {
            for item in items {
                let Some(id) = item["id"].as_str() else {
                    continue;
                };
                if !seen.insert(id.to_owned()) {
                    continue;
                }
                let keys: Vec<String> = item["keys"]
                    .as_array()
                    .map(|arr| {
                        arr.iter()
                            .filter_map(|v| v.as_str().map(str::to_owned))
                            .collect()
                    })
                    .unwrap_or_default();
                let domain = match id.split('.').next().unwrap_or("") {
                    "cards" => SettingDomain::Cards,
                    "appearance" => SettingDomain::Appearance,
                    "network" => SettingDomain::Network,
                    "download" => SettingDomain::Download,
                    "navigation" => SettingDomain::Navigation,
                    "sync" => SettingDomain::Sync,
                    "quickReview" => SettingDomain::QuickReview,
                    "localRanking" => SettingDomain::LocalRanking,
                    "danmaku" => SettingDomain::Danmaku,
                    _ => SettingDomain::Other,
                };
                let (constraints, default_value) = if let Some(choices) = item["choices"].as_array()
                {
                    let opts: Vec<ChoiceOptionDef> = choices
                        .iter()
                        .filter_map(|v| v.as_str())
                        .map(|s| ChoiceOptionDef {
                            value: s.to_owned(),
                            label_key: None,
                            label_fallback: s.to_owned(),
                            icon_token: None,
                        })
                        .collect();
                    let default = opts
                        .first()
                        .map(|o| json!(o.value))
                        .unwrap_or(Value::Null);
                    (
                        SettingValueConstraints::Choice {
                            enum_type: None,
                            options: opts,
                        },
                        default,
                    )
                } else if let Some(range) = item["range"].as_array()
                    && range.len() == 4
                {
                    let min = range[0].as_f64();
                    let max = range[1].as_f64();
                    let step = range[2].as_f64();
                    let default = range[3].clone();
                    (
                        SettingValueConstraints::Number {
                            numeric_type: Some(NumericType::Int),
                            min,
                            max,
                            step,
                            divisions: None,
                            unit: String::new(),
                            clamp_on_write: true,
                        },
                        default,
                    )
                } else {
                    let default = item.get("fallback").cloned().unwrap_or_else(|| json!(false));
                    (SettingValueConstraints::Bool, default)
                };
                defs.push(SettingDefinition {
                    id: id.to_owned(),
                    domain,
                    section_id: Some(
                        id.split('.')
                            .next()
                            .unwrap_or("general")
                            .to_owned(),
                    ),
                    storage_target: StorageTarget::PtiloSettingsKv,
                    keys,
                    legacy_aliases: Vec::new(),
                    mirror_kv_key: None,
                    default_value,
                    constraints,
                    label_key: Some(format!("settings.{id}")),
                    label_fallback: Some(id.to_owned()),
                    subtitle_key: None,
                    icon_token: None,
                    keywords: Vec::new(),
                    default_span: WidgetSpanDef::default(),
                    importance: 1,
                    track_activity: true,
                    read_only: false,
                    secret_policy: SecretPolicy::None,
                    extra: Map::new(),
                });
            }
        }
        Self::new(defs).expect("widget_settings::catalog() must produce unique valid definitions")
    }
}

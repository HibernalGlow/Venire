use serde_json::{Value, json};

/// Only configured providers can receive work text. Never add a cloud
/// fallback when the user selected a local engine only.
pub(super) fn plan(
    s: &Value,
    target: String,
    texts: Vec<String>,
    automatic: bool,
) -> Option<Value> {
    if (automatic && s["automatic"] != true)
        || texts.iter().all(|s| s.trim().is_empty())
        || texts.len() > 256
        || texts.iter().map(String::len).sum::<usize>() > 128 * 1024
    {
        return None;
    }
    let primary = s["engine"].as_str().unwrap_or("google");
    let names = |key: &str| {
        s[key]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(Value::as_str)
    };
    let mut providers = Vec::new();
    let mut parallel = Vec::new();
    for name in std::iter::once(primary)
        .chain(names("fallbacks"))
        .chain(names("parallel"))
    {
        if providers.len() >= 8 || providers.iter().any(|p: &Value| p["provider"] == name) {
            continue;
        }
        let item = match name {
            "google" => json!({"provider":"google"}),
            "index_translate" => {
                json!({"provider":name,"model":s["model"].as_str().unwrap_or("Index-Translate-9B"),"enableThinking":s["enableThinking"]==true})
            }
            "local_model" if s["localUrl"].is_string() && s["localModel"].is_string() => {
                json!({"provider":name,"model":s["localModel"],"baseUrl":s["localUrl"]})
            }
            _ => continue,
        };
        if names("parallel").any(|v| v == name) {
            parallel.push(providers.len())
        }
        providers.push(item);
    }
    if providers.is_empty() {
        return None;
    }
    let chars = s["segmentChars"].as_u64().unwrap_or(320);
    Some(
        json!({"providers":providers,"parallelProviders":parallel,"target":target,
        "texts":texts,"segmentChars":if chars==0{0}else{chars.clamp(64,2000)},
        "concurrency":s["concurrency"].as_u64().unwrap_or(3).clamp(1,8)}),
    )
}

#[derive(Debug, serde::Deserialize)]
pub struct Field {
    kind: String,
    pub(super) text: String,
    official: Option<String>,
}
#[derive(Debug, Default)]
pub(super) struct Batch {
    fields: Vec<Field>,
    sources: Vec<(Option<String>, Option<(usize, usize)>)>,
}
impl Batch {
    pub fn prepare(
        s: &Value,
        target: String,
        fields: Vec<Field>,
        dictionary: Value,
    ) -> (Self, Vec<Value>) {
        let mut sources = vec![];
        let mut plans = Vec::new();
        let mut groups = std::collections::BTreeMap::<String, Vec<(usize, String)>>::new();
        for (i, f) in fields.iter().enumerate() {
            let routes = s["routes"][&f.kind]
                .as_array()
                .map(|v| v.iter().filter_map(Value::as_str).collect::<Vec<_>>())
                .unwrap_or_else(|| {
                    if f.kind == "tag" {
                        vec!["dictionary", "official", "engine"]
                    } else {
                        vec!["engine", "official"]
                    }
                });
            let mut fallback = None;
            let mut engine = false;
            for source in routes {
                let found = match source {
                    "dictionary" => dictionary[&f.text].as_str(),
                    "official" => f.official.as_deref(),
                    "engine" => {
                        engine = true;
                        continue;
                    }
                    _ => continue,
                };
                if let Some(text) = found.filter(|t| !t.trim().is_empty() && *t != f.text) {
                    fallback = Some(text.to_string());
                    break;
                }
            }
            if engine && !f.text.trim().is_empty() {
                let provider = s["preferredEngines"][&f.kind]
                    .as_str()
                    .or(s["engine"].as_str())
                    .unwrap_or("google");
                groups
                    .entry(provider.to_string())
                    .or_default()
                    .push((i, f.text.clone()));
            }
            sources.push((fallback, None));
        }
        for (engine, entries) in groups {
            let mut settings = s.clone();
            settings["engine"] = json!(engine);
            let mut texts = vec![];
            for (i, text) in entries {
                let slot = texts.iter().position(|t| t == &text).unwrap_or_else(|| {
                    texts.push(text);
                    texts.len() - 1
                });
                sources[i].1 = Some((plans.len(), slot));
            }
            plans.push(plan(&settings, target.clone(), texts, false).unwrap_or(Value::Null));
        }
        (Self { fields, sources }, plans)
    }
    pub fn resolve(self, replies: Value, display: &str) -> Value {
        let mut missing = 0;
        let mut complete = 0;
        let mut texts = Vec::new();
        for (field, (fallback, request)) in self.fields.into_iter().zip(self.sources) {
            let translated = request
                .and_then(|(g, i)| replies[g][i].as_str())
                .filter(|s| !s.trim().is_empty())
                .or(fallback.as_deref());
            let original = field.text;
            let Some(value) = translated else {
                if request.is_some() {
                    missing += 1
                }
                texts.push(original);
                continue;
            };
            complete += 1;
            texts.push(match display {
                _ if value == original => original,
                "translatedAbove" => format!("{value}\n{original}"),
                "translatedBelow" => format!("{original}\n{value}"),
                "originalOnly" => original,
                _ => value.to_owned(),
            });
        }
        json!({"texts":texts,"missing":missing,"complete":complete})
    }
}

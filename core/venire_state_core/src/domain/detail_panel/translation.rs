//! Detail text is projected separately from the original work and its action IDs.
//! The existing Translate/Translated ticket owns each batch, including the
//! offline dictionary pass. A second Translate atomically supersedes that pass.
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::{BTreeMap, HashMap, HashSet};

mod session;
use session::{Session, Step};

#[derive(Debug, Deserialize)]
pub struct Field {
    kind: String,
    pub(super) text: String,
    official: Option<String>,
    // Older bridge clients format all fields with newlines.
    #[serde(default)]
    inline: bool,
}

fn routes<'a>(settings: &'a Value, kind: &str) -> Vec<&'a str> {
    if let Some(saved) = settings["routes"][kind].as_array() {
        let mut valid = Vec::new();
        for id in saved.iter().filter_map(Value::as_str) {
            if matches!(id, "dictionary" | "official" | "engine") && !valid.contains(&id) {
                valid.push(id);
            }
        }
        // An explicit [] disables a field. An unknown future ID does not.
        if saved.is_empty() || !valid.is_empty() {
            return valid;
        }
    }
    match kind {
        "tag" => vec!["dictionary", "official", "engine"],
        "title" | "author" | "body" => vec!["engine", "official"],
        _ => vec![],
    }
}

fn names<'a>(s: &'a Value, key: &str) -> impl Iterator<Item = &'a str> {
    s[key]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
}

fn provider(s: &Value, name: &str) -> Option<Value> {
    match name {
        "google" => Some(json!({"provider":name})),
        "index_translate" => {
            let model = match s["model"].as_str() {
                Some(id @ ("Index-Translate-9B" | "Index-Translate-35B-A3B")) => id,
                _ => "Index-Translate-2B",
            };
            let mut config = json!({"provider":name,"model":model});
            if s["enableThinking"] == true {
                config["enableThinking"] = true.into();
            }
            Some(config)
        }
        "local_model" => {
            let url = s["localUrl"].as_str()?.trim();
            let model = s["localModel"].as_str()?.trim();
            // venire_translation_core validates loopback URLs before any I/O.
            (!url.is_empty() && !model.is_empty() && model.len() <= 256)
                .then(|| json!({"provider":name,"baseUrl":url,"model":model}))
        }
        // No Apple platform channel or secure-store credential binding in this
        // host. Never accept a cloud secret in the ordinary preferences JSON.
        _ => None,
    }
}

fn plan(s: &Value, preferred: Option<&str>, target: &str, texts: Vec<String>) -> Value {
    let default = s["engine"].as_str().unwrap_or("google");
    let mut providers = Vec::new();
    let mut parallel = Vec::new();
    let mut spread = preferred.is_none();
    // A parallel selection is a subset of the configured fallback chain.
    // It must never introduce an additional endpoint (e.g. a deleted fallback).
    for name in preferred
        .into_iter()
        .chain([default])
        .chain(names(s, "fallbacks"))
    {
        if name == "apple" {
            spread = false;
        }
        if providers.iter().any(|p: &Value| p["provider"] == name) {
            continue;
        }
        let Some(config) = provider(s, name) else {
            continue;
        };
        if spread && (name == default || names(s, "parallel").any(|p| p == name)) {
            parallel.push(providers.len());
        }
        providers.push(config);
    }
    if providers.is_empty() {
        return Value::Null;
    }
    if parallel.len() < 2 {
        parallel.clear();
    }
    let chars = s["segmentChars"].as_u64().unwrap_or(320);
    json!({"providers":providers,"parallelProviders":parallel,"target":target,
        "texts":texts,"segmentChars":if chars==0{0}else{chars.clamp(64,2000)},
        "concurrency":s["concurrency"].as_u64().unwrap_or(3).clamp(1,8)})
}

fn dictionary_query(source: &str, target: &str, terms: Vec<&str>) -> Value {
    let source = source.trim().to_lowercase();
    let (site, service) = source.split_once(':').unwrap_or((&source, ""));
    let site = site
        .trim()
        .strip_prefix("booru.")
        .or_else(|| site.trim().strip_prefix("prisma."))
        .unwrap_or(site.trim());
    let site = match site {
        "" | "pixiv novel" | "ptilo" => "pixiv",
        "aibooru" => "danbooru",
        "yandere" | "konachan" | "konachan_com" => "moebooru",
        "safebooru" | "rule34" | "realbooru" | "tbib" => "gelbooru",
        "e926" => "e621",
        "anime-pictures" => "anime_pictures",
        "pawarchive" => "pawchive",
        "kemono" | "coomer" => "creator_archive",
        "derpibooru" | "furbooru" => "philomena",
        "shimmie" => "shimmie2",
        "e-shuushuu" | "e_shuushuu" => "eshuushuu",
        "rule34_us" => "rule34us",
        "rule34_paheal" => "paheal",
        "are.na" | "are_na" => "arena",
        other => other,
    };
    let mut query = json!({"site":site,"locale":target.replace('-', "_"),"tags":terms,
        "allowOnlineLookup":false,"allowLlmFallback":false});
    if !service.trim().is_empty() {
        query["service"] = service.trim().into();
    }
    query
}

#[derive(Debug, Default, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Candidate {
    text: String,
    source: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    provider: Option<String>,
}

impl Candidate {
    fn new(
        text: Option<&str>,
        original: &str,
        source: &str,
        provider: Option<&str>,
    ) -> Option<Self> {
        let text = text?.trim();
        (!text.is_empty() && text != original.trim()).then(|| Self {
            text: text.to_owned(),
            source: source.to_owned(),
            provider: provider.map(str::to_owned),
        })
    }
}

#[derive(Debug, Default)]
struct Slot {
    fallback: Option<Candidate>,
    cached: Option<Candidate>,
    request: Option<(usize, usize)>,
    attempted: bool,
    unchanged: bool,
}

#[derive(Debug, Default)]
pub(super) struct Batch {
    fields: Vec<Field>,
    slots: Vec<Slot>,
    providers: Vec<Vec<String>>,
    sizes: Vec<usize>,
    session: Option<Session>,
}

impl Batch {
    pub fn prepare(
        s: &Value,
        target: String,
        fields: Vec<Field>,
        dictionary: Value,
    ) -> (Self, Vec<Value>) {
        let target = target.trim().replace('_', "-");
        let mut step = Step::new(s, &target);
        if let Some(session) = &step.session {
            if session.original() {
                return (
                    Self {
                        session: step.session,
                        ..Self::default()
                    },
                    vec![],
                );
            }
            if dictionary.is_null() {
                let mut seen = HashSet::new();
                let terms: Vec<_> = fields
                    .iter()
                    .filter(|f| routes(s, &f.kind).contains(&"dictionary"))
                    .map(|f| f.text.trim())
                    .filter(|t| !t.is_empty() && seen.insert(*t))
                    .collect();
                if !terms.is_empty() {
                    let query = dictionary_query(&session.source, &target, terms);
                    return (Self::default(), vec![json!({"dictionary":query})]);
                }
            }
        }
        // A choice in the split menu applies only to this work. The default
        // engine and per-kind priorities remain untouched in shared settings.
        let selected = step
            .session
            .as_ref()
            .and_then(|state| state.choice.as_ref())
            .map(|choice| {
                let mut local = s.clone();
                local["engine"] = json!(choice.engine);
                if let Some(model) = &choice.model {
                    local["model"] = json!(model);
                }
                local["preferredEngines"] = Value::Null;
                local["parallel"] = Value::Null;
                local
            });
        let s = selected.as_ref().unwrap_or(s);
        let items: HashMap<_, _> = dictionary
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|item| Some((item["tag"].as_str()?.trim(), item)))
            .collect();
        let mut slots = Vec::with_capacity(fields.len());
        let mut groups = BTreeMap::<Option<&str>, Vec<usize>>::new();
        for (i, field) in fields.iter().enumerate() {
            let mut slot = Slot::default();
            let text = field.text.trim();
            if !text.is_empty() {
                for source in routes(s, &field.kind) {
                    let found = match source {
                        "dictionary" => {
                            let item = items.get(text);
                            let value = item
                                .and_then(|v| v["displayName"].as_str())
                                .or_else(|| dictionary[text].as_str());
                            Candidate::new(
                                value,
                                text,
                                source,
                                item.and_then(|v| v["source"].as_str()),
                            )
                        }
                        "official" => Candidate::new(field.official.as_deref(), text, source, None),
                        "engine" if step.run => {
                            let cached = step.cached(field);
                            if let Some(Some(hit)) = cached {
                                if hit.source == "unchanged" {
                                    slot.unchanged = true;
                                    continue;
                                }
                                slot.cached = Some(hit.clone());
                                break;
                            }
                            slot.attempted = true;
                            if cached.is_none() || step.retry {
                                let preferred = s["preferredEngines"][&field.kind].as_str();
                                groups.entry(preferred).or_default().push(i);
                            }
                            None
                        }
                        _ => None,
                    };
                    if found.is_some() {
                        slot.fallback = found;
                        break;
                    }
                }
            }
            slots.push(slot);
        }
        let mut plans = Vec::new();
        let mut providers = Vec::new();
        let mut sizes = Vec::new();
        for (preferred, entries) in groups {
            let mut texts = vec![];
            let mut indices = HashMap::new();
            for i in entries {
                let text = fields[i].text.as_str();
                let slot = *indices.entry(text).or_insert_with(|| {
                    texts.push(text.to_owned());
                    texts.len() - 1
                });
                slots[i].request = Some((plans.len(), slot));
            }
            sizes.push(texts.len());
            let request = plan(s, preferred, &target, texts);
            providers.push(
                request["providers"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter_map(|p| p["provider"].as_str().map(str::to_string))
                    .collect(),
            );
            plans.push(request);
        }
        (
            Self {
                fields,
                slots,
                providers,
                sizes,
                session: step.session.take(),
            },
            plans,
        )
    }

    pub fn resolve(self, replies: Value, display: &str) -> Value {
        let mut missing = 0;
        let mut complete = 0;
        let mut texts = Vec::new();
        let mut origins = Vec::new();
        let mut session = self.session;
        let display = session
            .as_ref()
            .map(|s| s.display.clone())
            .unwrap_or_else(|| display.to_owned());
        for (field, slot) in self.fields.iter().zip(self.slots) {
            let original = &field.text;
            let mut identical = slot.unchanged;
            let engine = slot.cached.or_else(|| {
                let (group, index) = slot.request?;
                let response = &replies[group];
                let values = response
                    .as_array()
                    .or_else(|| response["texts"].as_array())?;
                if values.len() != self.sizes[group] || self.providers[group].is_empty() {
                    return None;
                }
                let text = values[index].as_str()?.trim();
                identical = text == original.trim();
                let provider = response["providers"][index].as_u64().unwrap_or(0) as usize;
                Candidate::new(
                    Some(text),
                    original,
                    "engine",
                    self.providers[group].get(provider).map(String::as_str),
                )
            });
            let value = engine.as_ref().or(slot.fallback.as_ref());
            if let Some(value) = value {
                complete += 1;
                let separator = if field.inline { " / " } else { "\n" };
                let text = &value.text;
                texts.push(match display.as_str() {
                    "translatedAbove" => format!("{text}{separator}{original}"),
                    "translatedBelow" => format!("{original}{separator}{text}"),
                    "originalOnly" => original.clone(),
                    _ => text.clone(),
                });
                origins.push(json!({"source":value.source,"provider":value.provider}));
            } else {
                if slot.attempted && !identical {
                    missing += 1;
                }
                texts.push(original.clone());
                origins.push(Value::Null);
            }
            if let Some(state) = &mut session {
                if slot.attempted || identical || engine.is_some() {
                    state.remember(field, engine, identical);
                }
            }
        }
        let mut out =
            json!({"texts":texts,"origins":origins,"missing":missing,"complete":complete});
        if let Some(mut state) = session {
            state.failed = missing > 0;
            state.active = state.requested && complete > 0;
            out["active"] = state.active.into();
            out["failed"] = state.failed.into();
            out["choice"] = json!(state.choice);
            out["session"] = json!(state);
        }
        out
    }
}

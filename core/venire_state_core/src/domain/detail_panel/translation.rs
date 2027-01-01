//! Detail text is projected separately from the original work and its action IDs.
//! The existing Translate/Translated ticket owns each batch, including the
//! offline dictionary pass. A second Translate atomically supersedes that pass.
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::{BTreeMap, HashMap, HashSet};

pub(super) const MAX_PLAN_FIELDS: usize = 256;

mod phases;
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

fn provider(s: &Value, name: &str, selected_model: Option<&str>) -> Option<Value> {
    match name {
        "google" => Some(json!({"provider":name})),
        "index_translate" => {
            let model = match selected_model.or_else(|| s["model"].as_str()) {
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
        "baidu" | "microsoft" => {
            let capabilities = &s["detailSession"]["capabilities"];
            (capabilities["cloud"] == true && capabilities[name] == true)
                .then(|| json!({"provider":name,"useStoredCredentials":true}))
        }
        _ => None,
    }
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
    more: Vec<bool>,
    round: usize,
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
        let round = step.round;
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
                    let plans = terms
                        .chunks(MAX_PLAN_FIELDS)
                        .map(|chunk| {
                            let query = dictionary_query(&session.source, &target, chunk.to_vec());
                            json!({"dictionary":query})
                        })
                        .collect();
                    return (Self::default(), plans);
                }
            }
        }
        // A choice in the split menu applies only to this work. The default
        // engine and per-kind priorities remain untouched in shared settings.
        let selected = step
            .session
            .as_ref()
            .and_then(|state| state.choice.as_ref());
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
                                let preferred = if selected.is_some() {
                                    None
                                } else {
                                    s["preferredEngines"][&field.kind].as_str()
                                };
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
        let mut more = Vec::new();
        for (preferred, entries) in groups {
            let mut texts = vec![];
            let mut indices = HashMap::new();
            for i in entries {
                let text = fields[i].text.as_str();
                let slot = *indices.entry(text).or_insert_with(|| {
                    texts.push(text.to_owned());
                    texts.len() - 1
                });
                // Deduplicate across the whole group before splitting for the native API.
                slots[i].request =
                    Some((plans.len() + slot / MAX_PLAN_FIELDS, slot % MAX_PLAN_FIELDS));
            }
            let mut texts = texts.into_iter();
            while texts.len() > 0 {
                let chunk: Vec<_> = texts.by_ref().take(MAX_PLAN_FIELDS).collect();
                sizes.push(chunk.len());
                let phase = phases::Phase::build(s, selected, preferred, &target, chunk, round);
                providers.push(phase.providers);
                more.push(phase.more);
                plans.push(phase.request);
            }
        }
        (
            Self {
                fields,
                slots,
                providers,
                sizes,
                more,
                round,
                session: step.session.take(),
            },
            plans,
        )
    }

    pub fn resolve(self, replies: Value, display: &str) -> Value {
        let mut advance = false;
        let mut missing = 0;
        let mut complete = 0;
        let mut texts = Vec::new();
        let mut origins = Vec::new();
        let mut session = self.session;
        let display = session
            .as_ref()
            .map(|s| s.mode().to_owned())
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
                    self.providers[group]
                        .get(provider)
                        .or_else(|| self.providers[group].first())
                        .map(String::as_str),
                )
            });
            if engine.is_none()
                && !identical
                && slot.request.is_some_and(|(group, _)| self.more[group])
            {
                advance = true;
            }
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
        if advance && let Some(state) = &session {
            return json!({"next":state.phase(self.round+1)});
        }
        let mut out =
            json!({"texts":texts,"origins":origins,"missing":missing,"complete":complete});
        if let Some(mut state) = session {
            state.has_tag_text = self
                .fields
                .iter()
                .zip(&origins)
                .any(|(field, origin)| field.kind == "tag" && !origin.is_null());
            out["tagsTranslated"] = (state.has_tag_text && !state.hide_tags).into();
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

//! A continuation for the current mounted work. It is carried by the shell
//! unchanged between Crux tickets, never written to settings or the view model.
use super::{Candidate, Field};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::BTreeMap;

#[derive(Debug, Serialize, Deserialize, Default, Clone, PartialEq)]
pub(super) struct Choice {
    pub engine: String,
    pub model: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Default)]
pub(super) struct Session {
    work: String,
    pub source: String,
    target: String,
    plan: Value,
    pub choice: Option<Choice>,
    auto: bool,
    paused: bool,
    pub requested: bool,
    pub active: bool,
    pub failed: bool,
    pub display: String,
    // Only retain entries in the latest work projection, bounded by the
    // 256-field request limit. A null result records a failed engine attempt.
    cache: BTreeMap<String, Option<Candidate>>,
    #[serde(skip)]
    bytes: usize,
}

fn cache_key(field: &Field) -> String {
    format!("{}:{}", field.kind, field.text)
}

impl Session {
    pub fn original(&self) -> bool {
        self.paused || self.display == "originalOnly"
    }

    pub fn remember(&mut self, field: &Field, hit: Option<Candidate>, identical: bool) {
        let key = cache_key(field);
        if self.cache.contains_key(&key) {
            return;
        }
        let size = key.len() + hit.as_ref().map_or(0, |h| h.text.len());
        if self.bytes + size > 384 * 1024 {
            return;
        }
        self.bytes += size;
        self.cache.insert(
            key,
            if identical {
                Some(Candidate {
                    source: "unchanged".into(),
                    ..Default::default()
                })
            } else {
                hit
            },
        );
    }
}

pub(super) struct Step {
    pub session: Option<Session>,
    pub run: bool,
    pub retry: bool,
    cache: BTreeMap<String, Option<Candidate>>,
}

impl Step {
    pub fn new(settings: &Value, target: &str) -> Self {
        let context = &settings["detailSession"];
        let Some(work) = context["work"].as_str() else {
            return Self {
                session: None,
                run: true,
                retry: false,
                cache: Default::default(),
            };
        };
        let source = context["source"].as_str().unwrap_or("pixiv");
        let intent = context["intent"].as_str().unwrap_or("sync");
        let auto = settings["automatic"] == true && settings["display"] != "originalOnly";
        let display = match settings["display"].as_str() {
            Some(
                mode @ ("originalOnly" | "translatedOnly" | "translatedAbove" | "translatedBelow"),
            ) => mode,
            _ if context["bilingual"] == true => "translatedBelow",
            _ => "translatedOnly",
        };
        let plan = json!([
            settings["engine"],
            settings["model"],
            settings["enableThinking"],
            settings["fallbacks"],
            settings["parallel"],
            settings["segmentChars"],
            settings["concurrency"],
            settings["localModel"],
            settings["localUrl"],
            settings["preferredEngines"],
            settings["routes"]
        ]);
        let mut session = Session::deserialize(&context["previous"])
            .ok()
            .filter(|v| v.work == work && v.source == source && v.target == target)
            .unwrap_or_default();
        if session.plan != plan {
            session.cache.clear();
            session.failed = false;
            session.choice = None;
        }
        if let Ok(choice) = Choice::deserialize(&context["choice"])
            && matches!(
                choice.engine.as_str(),
                "google" | "index_translate" | "local_model"
            )
            && session.choice.as_ref() != Some(&choice)
        {
            session.cache.clear();
            session.choice = Some(choice);
        }
        if session.auto != auto || session.display != display {
            session.paused = false;
            session.requested = auto || session.requested && session.auto == auto;
        }
        let retry = matches!(intent, "retry" | "manual" | "toggle") || auto && !session.auto;
        match intent {
            _ if display == "originalOnly" => {
                session.paused = true;
                session.requested = false;
            }
            "original" => {
                session.paused = true;
                session.requested = false;
            }
            "toggle" if session.active && !session.failed => {
                session.paused = true;
                session.requested = false;
            }
            "toggle" | "retry" | "manual" => {
                session.paused = false;
                session.requested = true;
            }
            _ if auto && !session.paused => session.requested = true,
            _ => {}
        }
        session.source = source.to_owned();
        session.work = work.to_owned();
        session.target = target.to_owned();
        session.plan = plan;
        session.auto = auto;
        session.display = display.to_owned();
        session.active = false;
        session.failed = false;
        let run = session.requested && !session.original();
        let cache = if run {
            std::mem::take(&mut session.cache)
        } else {
            Default::default()
        };
        Self {
            session: Some(session),
            run,
            retry,
            cache,
        }
    }

    pub fn cached(&self, field: &Field) -> Option<&Option<Candidate>> {
        self.cache.get(&cache_key(field))
    }
}

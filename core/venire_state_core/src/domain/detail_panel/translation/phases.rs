//! Apple is an ordering boundary even on a machine without system translation.
//! Only unresolved fields may cross it. The shell relays the next cursor without
//! selecting engines or merging any replies.
use super::{names, provider, session::Choice};
use serde_json::{Value, json};

pub(super) struct Phase {
    pub request: Value,
    pub providers: Vec<String>,
    pub more: bool,
}

impl Phase {
    pub fn build(
        s: &Value,
        selected: Option<&Choice>,
        preferred: Option<&str>,
        target: &str,
        texts: Vec<String>,
        round: usize,
    ) -> Self {
        let default = selected
            .map(|c| c.engine.as_str())
            .or_else(|| s["engine"].as_str())
            .unwrap_or("google");
        let selected_model = selected.and_then(|c| c.model.as_deref());
        let mut chain = Vec::new();
        for name in preferred
            .into_iter()
            .chain([default])
            .chain(names(s, "fallbacks"))
        {
            if matches!(
                name,
                "google" | "index_translate" | "baidu" | "microsoft" | "apple" | "local_model"
            ) && !chain.contains(&name)
            {
                chain.push(name);
            }
        }
        let mut phases = vec![];
        let rust = |engines: &[&str], spread: bool| {
            let mut providers = vec![];
            let mut codes = vec![];
            let mut parallel = vec![];
            for &name in engines {
                let Some(config) = provider(s, name, selected_model) else {
                    continue;
                };
                if spread && (name == default || names(s, "parallel").any(|p| p == name)) {
                    parallel.push(providers.len());
                }
                providers.push(config);
                codes.push(name.to_owned());
            }
            if providers.is_empty() {
                return None;
            }
            if parallel.len() < 2 {
                parallel.clear();
            }
            let chars = s["segmentChars"].as_u64().unwrap_or(320);
            Some(Self {
                request: json!({"providers":providers,"parallelProviders":parallel,"target":target,
                    "segmentChars":if chars==0{0}else{chars.clamp(64,2000)},
                    "concurrency":s["concurrency"].as_u64().unwrap_or(3).clamp(1,8)}),
                providers: codes,
                more: false,
            })
        };
        let split = chain
            .iter()
            .position(|&id| id == "apple")
            .unwrap_or(chain.len());
        phases.extend(rust(&chain[..split], preferred.is_none()));
        if split < chain.len() {
            if s["detailSession"]["capabilities"]["apple"] == true {
                phases.push(Self {
                    request: json!({"apple":{"source":"ja","target":target}}),
                    providers: vec!["apple".into()],
                    more: false,
                });
            }
            phases.extend(rust(&chain[split + 1..], false));
        }
        let more = phases.len() > round + 1;
        let Some(mut phase) = phases.into_iter().nth(round) else {
            return Self {
                request: Value::Null,
                providers: vec![],
                more: false,
            };
        };
        let payload = if phase.request.get("apple").is_some() {
            &mut phase.request["apple"]
        } else {
            &mut phase.request
        };
        payload["texts"] = Value::Array(texts.into_iter().map(Value::String).collect());
        phase.more = more;
        phase
    }
}

//! Allowlisted operations for the translation editor. No file access, network,
//! dictionary paths or lookup history are retained in the detail ViewModel.
use serde_json::{Value, json};

fn text<'a>(input: &'a Value, key: &str) -> Option<&'a str> {
    input[key]
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty() && s.len() <= 4096 && !s.contains('\0'))
}

pub(super) fn plan(input: Value) -> Option<Value> {
    let op = text(&input, "kind")?;
    let site = text(&input, "site").unwrap_or("pixiv");
    let locale = text(&input, "locale").unwrap_or("zh_CN").replace('-', "_");
    let mut scope = json!({"site":site,"locale":locale});
    if let Some(service) = text(&input, "service") {
        scope["service"] = service.into();
    }
    let (method, params, refresh) = match op {
        "presets" => ("dictionary.presets", json!({}), false),
        "status" => ("dictionary.status", json!({}), false),
        "check" => ("dictionary.check_updates", json!({}), false),
        "sync" | "progress" => (
            if op == "sync" {
                "dictionary.sync"
            } else {
                "dictionary.sync_progress"
            },
            json!({"preset":text(&input,"preset")?}),
            op == "sync",
        ),
        "import" => (
            "dictionary.import",
            json!({"site":site,"path":text(&input,"path")?,
            "inputFormat":text(&input,"format")?}),
            true,
        ),
        "rollback" => (
            "dictionary.rollback",
            json!({"site":site,"revision":text(&input,"revision")?}),
            true,
        ),
        "link" => (
            "dictionary.crosslink.build",
            json!({"source":site,"target":text(&input,"value")?}),
            true,
        ),
        "observed" => (
            "tags.archive.observed_list",
            json!({"service":text(&input,"service").unwrap_or("fanbox"),"limit":30}),
            false,
        ),
        "overrides" => ("dictionary.override.list", scope, false),
        "aliases" => ("dictionary.alias.list", scope, false),
        "lookup" => {
            scope["tags"] = json!([text(&input, "tag")?]);
            scope["allowOnlineLookup"] = false.into();
            scope["allowLlmFallback"] = false.into();
            ("tags.translate_batch", scope, false)
        }
        "override" | "removeOverride" => {
            scope["rawTag"] = text(&input, "tag")?.into();
            if op == "override" {
                scope["displayName"] = text(&input, "value")?.into();
                ("dictionary.override.set", scope, true)
            } else {
                ("dictionary.override.delete", scope, true)
            }
        }
        "alias" | "removeAlias" => {
            scope["alias"] = text(&input, "tag")?.into();
            if op == "alias" {
                scope["targetCanonical"] = text(&input, "value")?.into();
                ("dictionary.alias.add", scope, true)
            } else {
                ("dictionary.alias.delete", scope, true)
            }
        }
        _ => return None,
    };
    Some(json!({"method":method,"params":params,"refresh":refresh}))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn dictionary_routes_only_explicit_edits_and_offline_lookups() {
        let req = plan(
            json!({"kind":"lookup","site":"pixiv","tag":" 猫 ","locale":"zh-CN",
            "allowOnlineLookup":true,"path":"ignored"}),
        )
        .unwrap();
        assert_eq!(
            req["params"],
            json!({"site":"pixiv","locale":"zh_CN","tags":["猫"],
            "allowOnlineLookup":false,"allowLlmFallback":false})
        );
        assert!(plan(json!({"kind":"override","tag":"cat","value":" "})).is_none());
        assert!(plan(json!({"kind":"rollback"})).is_none());
        assert!(plan(json!({"kind":"other"})).is_none());
        let add = plan(json!({"kind":"alias","tag":"a","value":"b","service":"fanbox"})).unwrap();
        assert_eq!(add["params"]["targetCanonical"], "b");
        assert_eq!(add["params"]["service"], "fanbox");
        assert_eq!(add["refresh"], true);
        let sync = plan(json!({"kind":"sync","preset":"fox","url":"ignored"})).unwrap();
        assert_eq!(sync["params"], json!({"preset":"fox"}));
    }
}

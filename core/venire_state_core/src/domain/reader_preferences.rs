//! Sparse reader settings shared with Rossi. Translate only supported fields,
//! never serialize a whole settings document from a reader snapshot.
use serde_json::{Map, Value, json};

const SWITCHES: &[&str] = &[
    "doublePageMode",
    "topBarPinned",
    "bottomBarPinned",
    "showThumbnailStrip",
    "showBottomProgressBar",
    "pageInfoShowPage",
    "hoverRevealEnabled",
    "magnifierEnabled",
];
const FIT: &[(&str, &str)] = &[
    ("original", "original"),
    ("contain", "fit"),
    ("fit_width", "fitWidth"),
    ("fit_height", "fitHeight"),
];
const ORDER: &[(&str, &str)] = &[
    ("original", "source"),
    ("name", "natural"),
    ("reverse", "reverse"),
];

/// A book with independent reading settings owns layout changes. Presentation
/// controls and page ordering always follow the global reader.
pub fn is_layout(key: &str) -> bool {
    matches!(key, "readMode" | "doublePageMode")
}

pub fn project(global: &Value, book: &Value) -> Value {
    let mut out = json!({});
    let mode = |v: &Value| v["readMode"].as_u64().filter(|n| *n <= 2);
    if let Some(n) = mode(book).or_else(|| mode(global)) {
        out["readMode"] = json!(n);
    }
    for &key in SWITCHES {
        let local = if is_layout(key) {
            book[key].as_bool()
        } else {
            None
        };
        if let Some(value) = local.or_else(|| global[key].as_bool()) {
            out[key] = json!(value);
        }
    }
    if out["showThumbnailStrip"].is_null() {
        out["showThumbnailStrip"] = json!(true);
    }
    if let Some(&(fit, _)) = FIT
        .iter()
        .find(|(_, stored)| global["readerFitMode"] == *stored)
    {
        out["readerFitMode"] = json!(fit);
    }
    if let Some(&(order, _)) = ORDER
        .iter()
        .find(|(_, stored)| global["readerPageOrderMode"] == *stored)
    {
        out["readerPageOrderMode"] = json!(if order == "name"
            && global["venireNameDescending"] == true
        {
            "name_desc"
        } else {
            order
        });
    }
    if let Some(ms) = global["slideshowIntervalMs"]
        .as_u64()
        .filter(|v| (1000..=60000).contains(v))
    {
        out["slideshowIntervalMs"] = json!(ms);
    }
    out
}

pub fn patch(input: &Value) -> Result<Map<String, Value>, &'static str> {
    let fields = input
        .as_object()
        .filter(|v| !v.is_empty())
        .ok_or("missing reader settings")?;
    let mut out = Map::new();
    for (key, value) in fields {
        let stored = match key.as_str() {
            "readMode" if value.as_u64().is_some_and(|v| v <= 2) => value.clone(),
            "slideshowIntervalMs"
                if value.as_u64().is_some_and(|v| (1000..=60000).contains(&v)) =>
            {
                value.clone()
            }
            k if SWITCHES.contains(&k) && value.is_boolean() => value.clone(),
            "readerFitMode" => json!(
                FIT.iter()
                    .find(|(mode, _)| value == *mode)
                    .ok_or("invalid reader fit")?
                    .1
            ),
            "readerPageOrderMode" => {
                // Rossi has natural ascending only. Keep its enum readable by other clients.
                let descending = value == "name_desc";
                out.insert("venireNameDescending".into(), json!(descending));
                if descending {
                    json!("natural")
                } else {
                    json!(
                        ORDER
                            .iter()
                            .find(|(mode, _)| value == *mode)
                            .ok_or("invalid reader sort")?
                            .1
                    )
                }
            }
            _ => return Err("invalid reader setting"),
        };
        out.insert(key.clone(), stored);
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn supported_fit_and_order_roundtrip() {
        for fit in ["original", "contain", "fit_width", "fit_height"] {
            for order in ["original", "reverse", "name", "name_desc"] {
                let input = json!({"readerFitMode":fit,"readerPageOrderMode":order,"showThumbnailStrip":false});
                assert_eq!(
                    project(&Value::Object(patch(&input).unwrap()), &Value::Null),
                    input
                );
            }
        }
        assert_eq!(
            project(
                &json!({"readerFitMode":"fill","readerPageOrderMode":"custom","readMode":7}),
                &Value::Null
            ),
            json!({"showThumbnailStrip":true})
        );
    }
}

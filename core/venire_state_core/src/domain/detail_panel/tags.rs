//! Sort once per detail/tag change. Only indexes and display roles cross the bridge.
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Deserialize)]
pub struct Input {
    names: Vec<String>,
    favorites: Vec<String>,
    muted: Vec<String>,
    #[serde(default)]
    cards: Vec<Card>,
}
#[derive(Debug, Deserialize)]
struct Card {
    tag: String,
    categories: Vec<String>,
}
fn key(name: &str) -> String {
    name.trim().trim_start_matches('#').trim().to_lowercase()
}
// Keep the legacy coarse role for chip accessibility and older renderers.
// The section identity is the first dictionary token in Flutter display order.
const ORDER: [&str; 18] = [
    "character",
    "person",
    "copyright",
    "anime",
    "manga",
    "novel",
    "game",
    "doujin",
    "figure",
    "original",
    "artist",
    "design",
    "art",
    "music",
    "event",
    "quote",
    "meta",
    "general",
];
fn rank(token: &str) -> usize {
    ORDER
        .iter()
        .position(|&t| t == token)
        .unwrap_or(ORDER.len())
}
fn category(token: &str) -> usize {
    match token {
        "character" | "person" => 0,
        "copyright" | "work" | "anime" | "manga" | "game" | "novel" | "series" | "doujin"
        | "figure" | "original" => 1,
        "artist" | "style" | "design" | "art" | "music" => 2,
        "meta" | "attribute" | "event" | "quote" => 3,
        _ => 4,
    }
}
pub fn project(input: Input) -> Option<Value> {
    if input.names.len() > 1024 || input.cards.len() > 1024 {
        return None;
    }
    let categories = ["character", "work", "style", "attribute", "other"];
    let flags = ["favorite", "blocked", "normal"];
    let kinds = input
        .muted
        .iter()
        .map(|s| (key(s), 1))
        .chain(input.favorites.iter().map(|s| (key(s), 0)))
        .collect::<BTreeMap<_, _>>();
    let dictionary = input
        .cards
        .into_iter()
        .map(|card| {
            let token = card
                .categories
                .iter()
                .map(|t| t.trim().to_lowercase())
                .filter(|t| !t.is_empty())
                .min_by_key(|t| rank(t))
                .unwrap_or_default();
            (key(&card.tag), token)
        })
        .collect::<BTreeMap<_, _>>();
    let mut seen = BTreeSet::new();
    let mut flat = Vec::new();
    let mut groups: Vec<(&str, Vec<usize>)> = Vec::new();
    let mut positions = BTreeMap::new();
    let mut entries = Vec::new();
    for (index, name) in input.names.iter().enumerate() {
        let id = key(name);
        if id.is_empty() || !seen.insert(id.clone()) {
            continue;
        }
        let kind = kinds.get(&id).copied().unwrap_or(2);
        let group = dictionary.get(&id).map(String::as_str).unwrap_or_default();
        entries.push((kind, index, id, group));
    }
    entries.sort_by_key(|e| e.0);
    for (kind, index, key, token) in entries {
        let group = category(token);
        let pos = positions.entry(token).or_insert_with(|| {
            groups.push((token, Vec::new()));
            groups.len() - 1
        });
        groups[*pos].1.push(flat.len());
        flat.push(json!({"index":index,"key":key,"token":token,"category":categories[group],"kind":flags[kind]}));
    }
    groups.sort_by_key(|(token, _)| rank(token));
    let sections = groups
        .into_iter()
        .map(|(token, ids)| json!({"token":token,"category":categories[category(token)],"indices":ids}))
        .collect::<Vec<_>>();
    Some(json!({"flat":flat,"sections":sections}))
}

#[test]
fn flat_tags_preserve_source_order_and_groups_use_dictionary_tokens() {
    let result=project(serde_json::from_value(json!({
        "names":["a"," #Sky ","art","sky","b"],"favorites":["ART"],"muted":["sky","art"],
        "cards":[{"tag":"sky","categories":["unmapped","character"]},{"tag":"a","categories":["game"]}]
    })).unwrap()).unwrap();
    assert_eq!(result["flat"][0]["index"], 2);
    assert_eq!(result["flat"][1]["kind"], "blocked");
    assert_eq!(result["flat"][2]["key"], "a");
    assert_eq!(result["flat"].as_array().unwrap().len(), 4);
    assert_eq!(result["sections"][0]["indices"], json!([1]));
    assert_eq!(result["sections"][1]["category"], "work");
}

#[test]
fn flutter_tokens_do_not_merge_and_unknowns_keep_input_order() {
    let out = project(
        serde_json::from_value(json!({
            "names":["a","b","c","d","e","f","g"],"favorites":[],"muted":[],
            "cards":[{"tag":"a","categories":["anime","Person","character"]},
                     {"tag":"b","categories":[" anime "]},{"tag":"c","categories":["custom"]},
                     {"tag":"d","categories":["person"]},{"tag":"e","categories":["game"]},
                     {"tag":"g","categories":["ANIME"]}]
        }))
        .unwrap(),
    )
    .unwrap();
    let tokens: Vec<_> = out["sections"]
        .as_array()
        .unwrap()
        .iter()
        .map(|s| s["token"].as_str().unwrap())
        .collect();
    assert_eq!(
        tokens,
        ["character", "person", "anime", "game", "custom", ""]
    );
    assert_eq!(out["sections"][2]["indices"], json!([1, 6]));
}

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
fn category(tokens: &[String]) -> usize {
    for token in tokens {
        match token.trim().to_lowercase().as_str() {
            "character" | "person" => return 0,
            "copyright" | "work" | "anime" | "manga" | "game" | "novel" | "series" => return 1,
            "artist" | "style" | "design" | "art" | "music" => return 2,
            "meta" | "attribute" | "event" | "quote" => return 3,
            _ => (),
        }
    }
    4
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
        .map(|card| (key(&card.tag), category(&card.categories)))
        .collect::<BTreeMap<_, _>>();
    let mut seen = BTreeSet::new();
    let mut flat = Vec::new();
    let mut groups = vec![Vec::new(); categories.len()];
    let mut entries = Vec::new();
    for (index, name) in input.names.iter().enumerate() {
        let id = key(name);
        if id.is_empty() || !seen.insert(id.clone()) {
            continue;
        }
        let kind = kinds.get(&id).copied().unwrap_or(2);
        let group = dictionary.get(&id).copied().unwrap_or(4);
        entries.push((kind, index, id, group));
    }
    entries.sort_by_key(|e| e.0);
    for (kind, index, key, group) in entries {
        groups[group].push(flat.len());
        flat.push(json!({"index":index,"key":key,"category":categories[group],"kind":flags[kind]}));
    }
    let sections = groups
        .into_iter()
        .enumerate()
        .filter(|(_, ids)| !ids.is_empty())
        .map(|(i, ids)| json!({"category":categories[i],"indices":ids}))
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

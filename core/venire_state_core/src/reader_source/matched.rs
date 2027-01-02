//! Map the matched page names from Skwir to the reader's original indices.
//! None means a full book. An empty subset means the selection is stale.
use std::collections::{HashMap, HashSet};

fn canonical(name: &str) -> String {
    name.replace('\\', "/").trim_start_matches("./").to_owned()
}

pub fn filter_matched_indices<'a>(
    names: impl IntoIterator<Item = &'a str>,
    matched: Option<&[String]>,
) -> Option<Vec<usize>> {
    let wanted: HashSet<_> = matched?
        .iter()
        .filter(|s| !s.trim().is_empty())
        .map(|s| canonical(s))
        .collect();
    let mut indices = Vec::new();
    // A bare name from an older producer can identify only a unique page.
    // Prefer a literal root member over nested namesakes.
    let mut bare = HashMap::<String, Option<usize>>::new();
    let mut exact = HashSet::new();
    for (index, name) in names.into_iter().enumerate() {
        let path = canonical(name);
        if wanted.contains(&path) {
            if !path.contains('/') {
                exact.insert(path);
            }
            indices.push(index);
        } else if let Some((_, base)) = path.rsplit_once('/')
            && wanted.contains(base)
        {
            bare.entry(base.to_owned())
                .and_modify(|value| *value = None)
                .or_insert(Some(index));
        }
    }
    if !bare.is_empty() {
        indices.extend(
            bare.into_iter()
                .filter(|(name, _)| !exact.contains(name))
                .filter_map(|(_, index)| index),
        );
        indices.sort_unstable();
    }
    Some(indices)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mixed_paths_use_original_indices_and_unique_basenames() {
        let names = ["a/01.png", "b/01.png", "b/02.png", "b/03.png"];
        let hits = ["./b\\01.png".into(), "02.png".into(), "02.png".into()];
        assert_eq!(filter_matched_indices(names, Some(&hits)), Some(vec![1, 2]));
        assert_eq!(filter_matched_indices(names, None), None);
    }

    #[test]
    fn stale_or_ambiguous_hits_do_not_expand_to_a_book() {
        let names = ["a/01.png", "b/01.png"];
        for hit in ["01.png", "missing.png", "c/01.png", ""] {
            assert_eq!(
                filter_matched_indices(names, Some(&[hit.into()])),
                Some(vec![])
            );
        }
        assert_eq!(
            filter_matched_indices(["a/01.png", "01.png"], Some(&["01.png".into()])),
            Some(vec![1])
        );
    }
}

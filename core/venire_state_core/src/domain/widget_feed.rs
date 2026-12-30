//! Discover projection. Keep images, callbacks and host objects on the host.
//! Only compact metadata crosses this boundary. Output indices preserve rank.
use serde::Deserialize;
use std::collections::HashSet;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Work {
    id: String,
    #[serde(default)]
    source_label: String,
    #[serde(default)]
    tags: Vec<String>,
    #[serde(default)]
    author_followed: bool,
    #[serde(default)]
    artist_relation: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "snake_case")]
enum Lens {
    All,
    Illust,
    Novel,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Feed {
    items: Vec<Work>,
    lens: Lens,
    #[serde(default)]
    followed_only: bool,
}

impl Feed {
    pub fn indices(&self) -> Vec<usize> {
        let mut seen = HashSet::new();
        self.items
            .iter()
            .enumerate()
            .filter_map(|(i, item)| {
                if self.followed_only
                    && !item.author_followed
                    && item.artist_relation.as_deref() != Some("followed")
                {
                    return None;
                }
                let source = item.source_label.to_ascii_lowercase();
                let novel = source.contains("novel")
                    || source.contains("小说")
                    || source.contains("小説")
                    || item.tags.iter().any(|tag| {
                        matches!(
                            tag.trim().to_ascii_lowercase().as_str(),
                            "novel" | "小说" | "小説"
                        )
                    });
                let show = match self.lens {
                    Lens::All => true,
                    Lens::Illust => !novel,
                    Lens::Novel => novel,
                };
                (show && seen.insert(&item.id)).then_some(i)
            })
            .collect()
    }
}

#[test]
fn filters_by_medium_before_deduplicating_in_source_order() {
    let project = |lens, followed| {
        serde_json::from_value::<Feed>(serde_json::json!({
            "lens":lens, "followedOnly":followed,
            "items":[{"id":"2"},{"id":"1","tags":["Novel"],"authorFollowed":true},
              {"id":"2","sourceLabel":"pixiv:novel"},{"id":"3","artistRelation":"followed"},
              {"id":"3"},{"id":"4","tags":["小説"]}]
        }))
        .unwrap()
        .indices()
    };
    assert_eq!(project("all", false), [0, 1, 3, 5]);
    assert_eq!(project("illust", false), [0, 3]);
    assert_eq!(project("novel", false), [1, 2, 5]);
    assert_eq!(project("all", true), [1, 3]);
}

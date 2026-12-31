//! Projection of Rossi `FavoriteTagMatcher` and `FavoriteArtistMatcher` for shared feed cards,
//! detail chips, and generic EhTagTranslation bidirectional lookup.
//!
//! Ported from:
//! - `vendor/rossi/lib/util/comic/favorite_tag_matcher.dart`
//! - `vendor/rossi/lib/util/comic/favorite_artist_matcher.dart`
//! - `vendor/rossi/lib/util/comic/favorite_artist_matching.dart`
//! - `vendor/rossi/lib/util/text/tag_text.dart`
//! - `vendor/rossi/lib/util/text/tag_translation.dart`

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::HashMap;
use std::sync::LazyLock;

const NOISE_CJK: &[&str] = &[
    "汉化",
    "漢化",
    "扫图",
    "掃圖",
    "清洗",
    "嵌字",
    "校对",
    "校對",
    "翻译",
    "翻譯",
    "中翻",
    "中国語",
    "中国翻訳",
    "中文",
    "压制",
    "样本",
    "樣本",
    "样章",
    "预览",
    "預覽",
    "特典",
    "附录",
    "附録",
    "合集",
    "合刊",
    "无码",
    "無碼",
    "禁漫",
    "封面",
    "彩页",
    "彩頁",
    "完结",
    "完結",
    "無修正",
    "修正",
    "脱色",
    "去码",
    "重嵌",
    "別スキャン",
    "新刊",
    "既刊",
    "単行本",
    "単行本未収録",
    "同人セレクション",
    "dl版",
    "よろず",
    "オリジナル",
    "二次創作",
    "二次创作",
    "合同",
    "合同誌",
    "合同志",
    "アンソロジー",
    "総集編",
    "総集",
    "总集篇",
    "再録",
    "再录",
    "まとめ",
    "コミティア",
    "comitia",
    "サンクリ",
    "例大祭",
    "红楼梦",
    "同人",
    "同人誌",
    "同人志",
    "成年コミック",
    "个人汉化",
    "個人漢化",
    "个人翻译",
    "個人翻譯",
    "个人",
    "個人",
    "汉化组",
    "漢化組",
    "翻译组",
    "翻譯組",
    "烤肉组",
    "烤肉組",
    "补汉",
    "補漢",
    "汉化社",
    "漢化社",
    "ai翻译",
    "ai翻訳",
    "ai generated",
    "ai生成",
    "生肉",
];

const NOISE_WORDS: &[&str] = &[
    "sample",
    "samples",
    "preview",
    "digital",
    "webdl",
    "web-dl",
    "complete",
    "english",
    "chinese",
    "japanese",
    "ocr",
    "original",
    "anthology",
    "fanbox",
    "pixiv",
    "fantia",
    "patreon",
    "twitter",
    "dl版",
    "dl",
    "dlsite",
];

const NOISE_LANG_CODES: &[&str] = &[
    "zh", "zh-cn", "zh-tw", "zh-hans", "zh-hant", "chs", "cht", "cn", "en", "ja", "jp", "ko", "es",
    "raw", "tl",
];

const ARTIST_NAMESPACES: &[&str] = &[
    "artist",
    "artists",
    "author",
    "authors",
    "creator",
    "creators",
    "illustrator",
    "painter",
    "drawer",
    "作者",
    "画师",
    "畫師",
    "绘者",
    "繪者",
    "漫画家",
];

const CIRCLE_NAMESPACES: &[&str] = &[
    "group",
    "groups",
    "circle",
    "circles",
    "社团",
    "社團",
    "团体",
    "團體",
    "同人社团",
];

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ArtistNamespaceRelevance {
    Artist,
    Circle,
    Irrelevant,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum FavoriteArtistCircleMode {
    Off,
    #[default]
    FallbackOnly,
    Independent,
}

impl FavoriteArtistCircleMode {
    pub fn from_str_lossy(raw: &str) -> Self {
        match raw.trim() {
            "off" => Self::Off,
            "independent" => Self::Independent,
            _ => Self::FallbackOnly,
        }
    }
}

/// Normalizes a tag or artist key: folds fullwidth ASCII/space, trims outer brackets,
/// collapses underscores/whitespace, and lowercases.
pub fn normalize_key(value: &str) -> String {
    let folded: String = value
        .chars()
        .map(|c| match c {
            '！'..='～' => char::from_u32(c as u32 - 0xfee0).unwrap_or(c),
            '　' => ' ',
            other => other,
        })
        .collect();
    let mut text = folded.trim();
    while let Some(inner) = [('[', ']'), ('(', ')'), ('【', '】'), ('（', '）')]
        .iter()
        .find_map(|(l, r)| text.strip_prefix(*l)?.strip_suffix(*r))
    {
        text = inner.trim();
    }
    text.replace('_', " ")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}

pub fn normalize_artist(value: &str) -> String {
    let mut text = value.trim();
    while let Some(inner) = [('[', ']'), ('(', ')'), ('【', '】'), ('（', '）')]
        .iter()
        .find_map(|(l, r)| text.strip_prefix(*l)?.strip_suffix(*r))
    {
        text = inner.trim();
    }
    text.to_lowercase()
}

pub fn classify_namespace(ns_type: &str, ns_name: &str) -> ArtistNamespaceRelevance {
    let t = normalize_artist(ns_type);
    let t_stripped = t
        .strip_prefix("tag:")
        .or_else(|| t.strip_prefix("tag："))
        .unwrap_or(&t);
    let n = normalize_artist(ns_name);
    for key in [t_stripped, n.as_str()] {
        if !key.is_empty() && CIRCLE_NAMESPACES.contains(&key) {
            return ArtistNamespaceRelevance::Circle;
        }
    }
    for key in [t_stripped, n.as_str()] {
        if !key.is_empty() && ARTIST_NAMESPACES.contains(&key) {
            return ArtistNamespaceRelevance::Artist;
        }
    }
    ArtistNamespaceRelevance::Irrelevant
}

fn is_structural_noise(s: &str) -> bool {
    let bytes = s.as_bytes();
    if bytes.is_empty() {
        return true;
    }
    // Event codes like c100 / c99a / m12 / comic1
    if (s.starts_with('c') && s.len() >= 3 && s[1..].chars().take(2).all(|c| c.is_ascii_digit()))
        || (s.starts_with('m') && s.len() >= 2 && s[1..].chars().all(|c| c.is_ascii_digit()))
        || (s.starts_with("comic") && s.len() > 5 && s[5..].chars().all(|c| c.is_ascii_digit()))
    {
        return true;
    }
    // Volume / page / size markers like vol.1, v2, 128p, 24mb
    if let Some(rest) = s
        .strip_prefix("vol.")
        .or_else(|| s.strip_prefix("vol"))
        .or_else(|| s.strip_prefix('v'))
    {
        if !rest.is_empty() && rest.chars().all(|c| c.is_ascii_digit()) {
            return true;
        }
    }
    for suffix in ["kb", "mb", "gb", "p", "页"] {
        if let Some(head) = s.strip_suffix(suffix) {
            if !head.is_empty() && head.chars().all(|c| c.is_ascii_digit() || c == '.') {
                return true;
            }
        }
    }
    false
}

fn is_ascii_word_boundary_match(haystack: &str, needle: &str) -> bool {
    if needle.is_empty() {
        return false;
    }
    let mut start = 0;
    while let Some(rel) = haystack[start..].find(needle) {
        let idx = start + rel;
        let before_ok = haystack[..idx]
            .chars()
            .next_back()
            .is_none_or(|c| !c.is_ascii_alphanumeric());
        let after_ok = haystack[idx + needle.len()..]
            .chars()
            .next()
            .is_none_or(|c| !c.is_ascii_alphanumeric());
        if before_ok && after_ok {
            return true;
        }
        start = idx + needle.len();
    }
    false
}

pub fn is_noise(content: &str) -> bool {
    let normalized = normalize_artist(content);
    if normalized.is_empty() {
        return true;
    }
    if NOISE_LANG_CODES.contains(&normalized.as_str()) {
        return true;
    }
    if is_structural_noise(&normalized) {
        return true;
    }
    if NOISE_CJK.iter().any(|w| normalized.contains(w)) {
        return true;
    }
    NOISE_WORDS
        .iter()
        .any(|w| is_ascii_word_boundary_match(&normalized, w))
}

fn is_word_char(c: char) -> bool {
    let code = c as u32;
    c.is_ascii_alphanumeric()
        || (0x2e80..=0x9fff).contains(&code)
        || (0xac00..=0xd7af).contains(&code)
        || (0xf900..=0xfaff).contains(&code)
        || (0xff00..=0xff60).contains(&code)
        || (0xffe0..=0xffe6).contains(&code)
}

/// Returns `true` if `token` appears in `haystack` as a standalone token
/// (not adjacent to ASCII alphanumeric or CJK word characters).
pub fn contains_standalone_token(haystack: &str, token: &str) -> bool {
    if token.chars().count() < 3 {
        return false;
    }
    let mut start = 0;
    while let Some(rel) = haystack[start..].find(token) {
        let idx = start + rel;
        let before_ok = haystack[..idx]
            .chars()
            .next_back()
            .is_none_or(|c| !is_word_char(c));
        let after_ok = haystack[idx + token.len()..]
            .chars()
            .next()
            .is_none_or(|c| !is_word_char(c));
        if before_ok && after_ok {
            return true;
        }
        start = idx + token.len();
    }
    false
}

fn brackets(title: &str) -> Vec<&str> {
    let mut values = Vec::new();
    for (left, right) in [('[', ']'), ('【', '】'), ('(', ')'), ('（', '）')] {
        for part in title.split(left).skip(1) {
            if let Some((text, _)) = part.split_once(right) {
                values.push(text.trim());
            }
        }
    }
    values
}

fn pair(text: &str) -> Option<(&str, &str)> {
    let open = text.rfind(['(', '（'])?;
    let rest = &text[open + text[open..].chars().next()?.len_utf8()..];
    let artist = rest.strip_suffix([')', '）'])?.trim();
    let circle = text[..open].trim();
    if circle.is_empty() || artist.is_empty() {
        return None;
    }
    Some((circle, artist))
}

fn names(text: &str) -> impl Iterator<Item = &str> {
    std::iter::once(text)
        .chain(text.split(|c: char| c.is_whitespace() || ",、&＆+/／".contains(c)))
        .map(str::trim)
        .filter(|s| !s.is_empty())
}

static TRANSLATIONS: LazyLock<HashMap<String, Vec<String>>> = LazyLock::new(|| {
    let mut index = HashMap::<String, Vec<String>>::new();
    let raw: Value = serde_json::from_str(include_str!(
        "../../../../flutter/packages/venire_assets/asset/tag_translation/etht.json"
    ))
    .unwrap_or_default();
    for group in raw.as_object().into_iter().flat_map(|v| v.values()) {
        for (en, zh) in group.as_object().into_iter().flatten() {
            let (a, b) = (
                normalize_key(en),
                normalize_key(zh.as_str().unwrap_or_default()),
            );
            if a.is_empty() || b.is_empty() {
                continue;
            }
            index.entry(a.clone()).or_default().push(b.clone());
            index.entry(b).or_default().push(a);
        }
    }
    index
});

/// Bidirectional EhTagTranslation lookup (English <-> Chinese) shared across Rossi & NSH.
pub fn lookup_tag_translations(tag: &str) -> Vec<String> {
    let key = normalize_key(tag);
    if key.is_empty() {
        return Vec::new();
    }
    TRANSLATIONS.get(&key).cloned().unwrap_or_default()
}

#[derive(Debug, Clone, Default)]
pub struct Highlights {
    tags: HashMap<String, String>,
    artists: HashMap<String, usize>,
    circles: HashMap<String, usize>,
    tokens: Vec<String>,
    mode: FavoriteArtistCircleMode,
    tag_badge: bool,
}
impl Highlights {
    pub fn new(settings: &Value) -> Self {
        let tags = &settings["favoriteTagSetting"];
        let artists = &settings["favoriteArtistSetting"];
        let mut out = Self {
            tags: HashMap::new(),
            artists: HashMap::new(),
            circles: HashMap::new(),
            tokens: vec![],
            mode: FavoriteArtistCircleMode::from_str_lossy(
                artists["circleMode"].as_str().unwrap_or_default(),
            ),
            tag_badge: settings["comicCardSetting"]["favoriteTagBadgeEnabled"] != false,
        };
        if tags["highlightEnabled"] != false {
            let mut expansions = Vec::new();
            for tag in tags["tags"].as_array().into_iter().flatten() {
                let label = tag["name"].as_str().unwrap_or_default().trim();
                for text in std::iter::once(&tag["name"])
                    .chain(tag["aliases"].as_array().into_iter().flatten())
                    .filter_map(Value::as_str)
                {
                    let key = normalize_key(text);
                    if key.is_empty() {
                        continue;
                    }
                    out.tags
                        .entry(key.clone())
                        .or_insert_with(|| label.to_owned());
                    if let Some(others) = TRANSLATIONS.get(&key) {
                        expansions.extend(others.iter().map(|k| (k, label)));
                    }
                }
            }
            // An explicit name or alias always wins over a translated expansion.
            for (key, label) in expansions {
                out.tags
                    .entry(key.clone())
                    .or_insert_with(|| label.to_owned());
            }
        }
        if artists["highlightEnabled"] != false {
            for (rank, raw) in artists["artists"]
                .as_array()
                .into_iter()
                .flatten()
                .filter_map(Value::as_str)
                .enumerate()
            {
                let key = normalize_key(raw);
                let (circle, artist) = pair(&key).unwrap_or((&key, &key));
                for (value, index) in [(artist, &mut out.artists), (circle, &mut out.circles)] {
                    if is_noise(value) {
                        continue;
                    }
                    for part in names(value).filter(|s| !is_noise(s)) {
                        index.entry(part.to_owned()).or_insert(rank);
                    }
                }
            }
        }
        out.tokens.extend(out.artists.keys().cloned());
        if out.mode == FavoriteArtistCircleMode::Independent {
            out.tokens.extend(out.circles.keys().cloned());
        }
        out.tokens
            .retain(|s| s.chars().count() >= 3 && !s.contains('('));
        out.tokens.sort_by_cached_key(|s| {
            (
                std::cmp::Reverse(s.chars().count()),
                out.artists.get(s).or(out.circles.get(s)).copied(),
            )
        });
        out
    }
    pub fn tag_hit(&self, text: &str) -> bool {
        self.tag_label(text).is_some()
    }

    /// Detail-page tag chip favorite check (mirrors `FavoriteArtistMatcher.chipIsFavorite`).
    pub fn chip_is_favorite_artist(&self, label: &str, ns_type: &str, ns_name: &str) -> bool {
        let key = normalize_key(label);
        if key.is_empty() || is_noise(&key) || key.contains('(') || key.contains('（') {
            return false;
        }
        match classify_namespace(ns_type, ns_name) {
            ArtistNamespaceRelevance::Artist => self.artists.contains_key(&key),
            ArtistNamespaceRelevance::Circle => {
                self.mode != FavoriteArtistCircleMode::Off && self.circles.contains_key(&key)
            }
            ArtistNamespaceRelevance::Irrelevant => {
                key.encode_utf16().count() >= 2 && self.artists.contains_key(&key)
            }
        }
    }

    fn tag_label(&self, text: &str) -> Option<&str> {
        let key = normalize_key(text);
        self.tags
            .get(&key)
            .or_else(|| {
                let (ns, rest) = key.split_once(':')?;
                if ns.len() > 16
                    || !ns.starts_with(|c: char| c.is_ascii_lowercase())
                    || !ns.chars().all(|c| c.is_ascii_alphanumeric())
                    || rest.starts_with(' ')
                {
                    return None;
                }
                self.tags.get(rest)
            })
            .map(String::as_str)
    }
    fn artist(&self, item: &Value, title: &str) -> Option<String> {
        if self.artists.is_empty() && self.circles.is_empty() {
            return None;
        }
        let mut artists = Vec::new();
        let mut circles = Vec::new();
        for (field, target) in [("artists", &mut artists), ("circles", &mut circles)] {
            for raw in item[field]
                .as_array()
                .into_iter()
                .flatten()
                .filter_map(Value::as_str)
            {
                let name = if let Some((ns, value)) = raw.split_once([':', '：']) {
                    let role = classify_namespace(ns, "");
                    if !matches!(
                        (role, field),
                        (ArtistNamespaceRelevance::Artist, "artists")
                            | (ArtistNamespaceRelevance::Circle, "circles")
                    ) {
                        continue;
                    }
                    value.trim()
                } else {
                    raw.trim()
                };
                if is_noise(&normalize_key(name)) {
                    continue;
                }
                target
                    .push(pair(name).map_or(name, |(c, a)| if field == "artists" { a } else { c }));
            }
        }
        let creator = item["author"]
            .as_str()
            .filter(|s| !is_noise(&normalize_key(s)));
        let mut bare = None;
        let mut signed = None;
        let mut body = title.to_lowercase();
        for block in brackets(title) {
            if is_noise(&normalize_key(block)) {
                body = body.replace(&block.to_lowercase(), " ");
            }
        }
        for block in title
            .split(['[', '【'])
            .skip(1)
            .filter_map(|s| s.split_once([']', '】']).map(|p| p.0.trim()))
        {
            if is_noise(&normalize_key(block)) {
                continue;
            }
            if let Some((c, a)) = pair(block).filter(|(_, a)| !is_noise(&normalize_key(a))) {
                signed = Some((c, a));
                bare = None;
                body = body.replacen(&block.to_lowercase(), " ", 1);
                break;
            }
            bare.get_or_insert(block);
        }
        if let Some(b) = bare {
            body = body.replacen(&b.to_lowercase(), " ", 1);
        }
        let first = |index: &HashMap<String, usize>, values: &[&str]| {
            values
                .iter()
                .flat_map(|s| names(s))
                .filter_map(|name| index.get(&normalize_key(name)).map(|r| (*r, name)))
                .min_by_key(|(r, _)| *r)
                .map(|(_, name)| name.to_owned())
        };
        let title_artist = signed.map(|p| p.1);
        for group in [
            artists.as_slice(),
            creator.as_slice(),
            title_artist.as_slice(),
            bare.as_slice(),
        ] {
            if let Some(hit) = first(&self.artists, group) {
                return Some(hit);
            }
        }
        if self.mode == FavoriteArtistCircleMode::Independent
            || (self.mode != FavoriteArtistCircleMode::Off
                && artists.is_empty()
                && creator.is_none()
                && signed.is_none())
        {
            let circle = signed.map(|p| p.0);
            for group in [circles.as_slice(), circle.as_slice(), bare.as_slice()] {
                if let Some(hit) = first(&self.circles, group) {
                    return Some(hit);
                }
            }
        }
        self.tokens
            .iter()
            .find_map(|key| contains_standalone_token(&body, key).then(|| key.clone()))
    }
    pub fn project(&self, item: &Value) -> Value {
        let title = item["title"].as_str().unwrap_or_default();
        let mut hits: Vec<_> = item["tags"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(Value::as_str)
            .filter_map(|raw| self.tag_label(raw).map(|label| (raw, label)))
            .collect();
        if item["detail"] == true {
            for field in ["tags", "artists", "circles"] {
                for raw in item[field]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter_map(Value::as_str)
                {
                    if self.chip_is_favorite_artist(raw, field, "")
                        && !hits.iter().any(|(name, _)| *name == raw)
                    {
                        hits.push((raw, raw));
                    }
                }
            }
        } else {
            if !self.tag_badge {
                hits.clear();
            } else if hits.is_empty()
                && let Some(hit) = brackets(title)
                    .into_iter()
                    .find_map(|s| self.tag_label(s).map(|label| (s, label)))
            {
                hits.push(hit);
            }
        }
        let mut result = json!({"tags":hits.iter().map(|p|p.0).collect::<Vec<_>>(),"artist":self.artist(item,title)});
        let labels: HashMap<_, _> = hits
            .into_iter()
            .filter(|(raw, label)| !label.is_empty() && raw != label)
            .collect();
        if !labels.is_empty() {
            result["labels"] = json!(labels);
        }
        result
    }
}
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn aliases_namespace_title_and_circle_policy() {
        let mut settings = json!({
            "favoriteTagSetting": { "tags": [{ "name": "Moon Star", "aliases": ["Sky"] }] },
            "favoriteArtistSetting": { "artists": ["group (Alice)"] }
        });
        let card = json!({
            "tags": ["moon_starlight", "tag:moon_star", "ＳＫＹ"],
            "author": "Alice",
            "title": "[Title]"
        });
        let index = Highlights::new(&settings);
        let result = index.project(&card);
        assert_eq!(result["tags"], json!(["tag:moon_star", "ＳＫＹ"]));
        assert_eq!(result["artist"], "Alice");
        assert_eq!(
            index.project(&json!({ "title": "[Sky] [group (Bob)]" })),
            json!({ "tags": ["Sky"], "labels":{"Sky":"Moon Star"}, "artist": null })
        );
        assert_eq!(
            index.project(&json!({ "circles": ["group"] }))["artist"],
            "group"
        );
        settings["favoriteTagSetting"]["highlightEnabled"] = json!(false);
        settings["favoriteArtistSetting"]["highlightEnabled"] = json!(false);
        assert_eq!(
            Highlights::new(&settings).project(&card),
            json!({ "tags": [], "artist": null })
        );
    }

    #[test]
    fn noise_filtering_namespace_and_standalone_token() {
        assert!(is_noise("C100"));
        assert!(is_noise("某某汉化组"));
        assert!(is_noise("English"));
        assert!(!is_noise("水龙敬"));

        assert_eq!(
            classify_namespace("tag:artist", "作者"),
            ArtistNamespaceRelevance::Artist
        );
        assert_eq!(
            classify_namespace("group", "社团"),
            ArtistNamespaceRelevance::Circle
        );
        assert_eq!(
            classify_namespace("parody", "原作"),
            ArtistNamespaceRelevance::Irrelevant
        );

        // Standalone token blocks substring false positives like "水龙敬乐园".
        let settings = json!({
            "favoriteArtistSetting": { "artists": ["水龙敬"] }
        });
        let index = Highlights::new(&settings);
        assert_eq!(
            index.project(&json!({ "title": "水龙敬乐园特别篇" }))["artist"],
            Value::Null
        );
        assert_eq!(
            index.project(&json!({ "title": "新作 - 水龙敬 精选" }))["artist"],
            json!("水龙敬")
        );
        assert!(index.chip_is_favorite_artist("水龙敬", "tag:artist", "作者"));
        assert!(!index.chip_is_favorite_artist("汉化组", "tag:artist", "作者"));
    }
    #[test]
    fn artist_evidence_ignores_noise_and_partial_tokens() {
        let index = Highlights::new(
            &json!({"favoriteArtistSetting":{"artists":["Alice","李白","North (Robin)","C100"]}}),
        );
        for title in [
            "[Alice 汉化组] [C100] Other",
            "AliceBlue",
            "李白 著",
            "[North (Someone)]",
            "[Somebody] Alice作品",
        ] {
            assert_eq!(
                index.project(&json!({"title":title}))["artist"],
                Value::Null,
                "{title}"
            );
        }
        assert_eq!(
            index.project(&json!({"title":"by Alice!"}))["artist"],
            "alice"
        );
        assert_eq!(
            index.project(&json!({"artists":["artist:Robin","Alice"],"author":"Robin"}))["artist"],
            "Alice"
        );
        assert_eq!(
            index.project(&json!({"title":"[C100] [North (Robin)]"}))["artist"],
            "Robin"
        );
    }
    #[test]
    fn hidden_badge_preserves_detail_favorites() {
        let index = Highlights::new(
            &json!({"favoriteTagSetting":{"tags":[{"name":"Sky"}]},"comicCardSetting":{"favoriteTagBadgeEnabled":false}}),
        );
        assert_eq!(index.project(&json!({"tags":["Sky"]}))["tags"], json!([]));
        assert_eq!(
            index.project(&json!({"tags":["Sky"],"detail":true}))["tags"],
            json!(["Sky"])
        );
    }
    #[test]
    fn translation_precedence_and_detail_roles() {
        let mut settings = json!({"favoriteTagSetting":{"tags":[{"name":"English"}]},
            "favoriteArtistSetting":{"artists":["Studio (Robin)","A"]}});
        let item = json!({"tags":["language:英语","english edition"]});
        let hit = Highlights::new(&settings).project(&item);
        assert_eq!(hit["tags"], json!(["language:英语"]));
        assert_eq!(hit["labels"]["language:英语"], "English");
        settings["favoriteTagSetting"]["tags"]
            .as_array_mut()
            .unwrap()
            .push(json!({"name":"英语"}));
        let index = Highlights::new(&settings);
        assert_eq!(index.project(&item)["labels"]["language:英语"], "英语");
        let other = Highlights::new(&json!({"favoriteTagSetting":{"tags":[{"name":"英语"}]}}));
        assert_eq!(
            other.project(&json!({"tags":["English"]}))["labels"]["English"],
            "英语"
        );
        let detail = json!({"detail":true,"tags":["Robin","A","Studio","Studio (Robin)"],"artists":["A"],"circles":["Studio"]});
        assert_eq!(
            index.project(&detail)["tags"],
            json!(["Robin", "A", "Studio"])
        );
        settings["favoriteArtistSetting"]["circleMode"] = json!("off");
        assert_eq!(
            Highlights::new(&settings).project(&detail)["tags"],
            json!(["Robin", "A"])
        );
        assert!(
            index.project(
                &json!({"artists":["uploader:Robin","group:Robin"],"circles":["artist:Robin"]})
            )["artist"]
                .is_null()
        );
    }
}

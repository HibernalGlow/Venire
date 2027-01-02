//! Crux domain for Rossi P0 pure rules (`NSH-109`):
//! - `ChineseTranslationMatcher` (translated / chinese / raw language badge detection)
//! - `ComicCardBadgePolicy` (3-gate badge visibility policy)
//! - `SourceVisibilityPolicy` (3-way restricted source classification)
//! - `CommentMaskFilter` & `SearchHistoryFilter` (traditional/simplified folded filtering)

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{BTreeMap, BTreeSet};

use crate::domain::rossi_highlights::Highlights;
use crate::revision::StateError;

// ── Traditional -> Simplified lightweight fold table ──────────────────────────

fn fold_zh_char(c: char) -> char {
    match c {
        '漢' => '汉',
        '組' => '组',
        '譯' => '译',
        '語' => '语',
        '體' => '体',
        '簡' => '简',
        '無' => '无',
        '畫' => '画',
        '標' => '标',
        '籤' => '签',
        '類' => '类',
        '傳' => '传',
        '圖' => '图',
        '書' => '书',
        '話' => '话',
        '頁' => '页',
        '個' => '个',
        '對' => '对',
        '這' => '这',
        '來' => '来',
        '時' => '时',
        '國' => '国',
        '學' => '学',
        '長' => '长',
        '門' => '门',
        '開' => '开',
        '關' => '关',
        '點' => '点',
        '機' => '机',
        '車' => '车',
        '風' => '风',
        '電' => '电',
        '愛' => '爱',
        '與' => '与',
        '為' => '为',
        '後' => '后',
        '裡' => '里',
        '發' => '发',
        '見' => '见',
        '過' => '过',
        '進' => '进',
        '還' => '还',
        '連' => '连',
        '動' => '动',
        '雙' => '双',
        '雜' => '杂',
        '誌' => '志',
        '總' => '总',
        '錄' => '录',
        '掃' => '扫',
        '碼' => '码',
        '結' => '结',
        '樣' => '样',
        '預' => '预',
        '覽' => '览',
        '廣' => '广',
        '紳' => '绅',
        '劇' => '剧',
        '評' => '评',
        '論' => '论',
        '號' => '号',
        '網' => '网',
        '載' => '载',
        '資' => '资',
        '訊' => '讯',
        '權' => '权',
        '限' => '限',
        other => other,
    }
}

pub fn fold_zh_lower(input: &str) -> String {
    input
        .trim()
        .chars()
        .map(fold_zh_char)
        .collect::<String>()
        .to_lowercase()
}

// ── Local comic source check (mirrors util/storage/path_util.dart) ──────────

pub fn is_local_comic_source(plugin_id: &str, comic_id: &str) -> bool {
    let p = plugin_id.trim().to_ascii_lowercase();
    if matches!(p.as_str(), "local" | "local_comic" | "file" | "filesystem") {
        return true;
    }
    let c = comic_id.trim();
    c.starts_with('/') || c.starts_with("file://") || (c.len() >= 3 && c.as_bytes()[1] == b':')
}

// ── ChineseTranslationMatcher ───────────────────────────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum ChineseTranslationKind {
    #[default]
    None,
    Translated,
    Chinese,
    Raw,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct ChineseTranslationMatch {
    pub kind: ChineseTranslationKind,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub matched_text: Option<String>,
    pub matched_in_title: bool,
}

impl ChineseTranslationMatch {
    pub fn has_badge(&self) -> bool {
        self.kind != ChineseTranslationKind::None
    }
}

const TRANSLATED_KEYWORDS: &[&str] = &["汉化", "汉化组", "汉化版", "翻译", "中文化"];
const CHINESE_KEYWORDS: &[&str] = &["中文", "中文版", "简体", "繁体", "简中", "繁中", "chinese"];
const RAW_KEYWORDS: &[&str] = &["日语", "日文", "日本语", "生肉", "原版", "japanese", "raw"];

const TAG_PREFIXES: &[&str] = &[
    "标签:", "标签：", "標籤:", "標籤：", "分类:", "分类：", "分類:", "分類：", "tag:", "tag：",
    "tags:", "tags：", "category:", "category：", "categories:", "categories：",
];

fn strip_tag_prefix(value: &str) -> &str {
    let trimmed = value.trim();
    let lower = trimmed.to_lowercase();
    for prefix in TAG_PREFIXES {
        if lower.starts_with(prefix) {
            return trimmed[prefix.len()..].trim();
        }
    }
    trimmed
}

fn strip_wrapping_brackets(mut current: &str) -> &str {
    loop {
        let next = [('[', ']'), ('【', '】'), ('(', ')'), ('（', '）')]
            .iter()
            .find_map(|(l, r)| current.strip_prefix(*l)?.strip_suffix(*r));
        match next {
            Some(inner) => current = inner.trim(),
            None => return current,
        }
    }
}

pub fn fold_translation_text(value: &str) -> String {
    let stripped = strip_wrapping_brackets(strip_tag_prefix(value));
    fold_zh_lower(stripped)
}

fn contains_keyword(haystack: &str, needle: &str) -> bool {
    let folded_needle = fold_translation_text(needle);
    if folded_needle.is_empty() {
        return false;
    }
    if !folded_needle.is_ascii() {
        return haystack.contains(&folded_needle);
    }
    let mut start = 0;
    while let Some(rel) = haystack[start..].find(&folded_needle) {
        let idx = start + rel;
        let before_ok = haystack[..idx]
            .chars()
            .next_back()
            .is_none_or(|c| !c.is_ascii_alphanumeric());
        let after_ok = haystack[idx + folded_needle.len()..]
            .chars()
            .next()
            .is_none_or(|c| !c.is_ascii_alphanumeric());
        if before_ok && after_ok {
            return true;
        }
        start = idx + folded_needle.len();
    }
    false
}

pub fn match_chinese_translation(
    title: &str,
    tags: &[String],
    extra_translated_keywords: &[String],
) -> ChineseTranslationMatch {
    let mut translated: Vec<&str> = TRANSLATED_KEYWORDS.to_vec();
    for kw in extra_translated_keywords {
        if !kw.trim().is_empty() {
            translated.push(kw.as_str());
        }
    }
    let raw_tags: Vec<&str> = tags
        .iter()
        .map(String::as_str)
        .map(str::trim)
        .filter(|t| !t.is_empty())
        .collect();

    let kinds: &[(ChineseTranslationKind, &[&str], bool)] = &[
        (ChineseTranslationKind::Translated, &translated, true),
        (ChineseTranslationKind::Chinese, CHINESE_KEYWORDS, true),
        (ChineseTranslationKind::Raw, RAW_KEYWORDS, false),
    ];

    for &(kind, needles, scan_title) in kinds {
        for &tag in &raw_tags {
            let folded = fold_translation_text(tag);
            if needles.iter().any(|n| contains_keyword(&folded, n)) {
                return ChineseTranslationMatch {
                    kind,
                    matched_text: Some(tag.to_string()),
                    matched_in_title: false,
                };
            }
        }
        if scan_title {
            let folded_title = fold_translation_text(title);
            if let Some(&hit) = needles.iter().find(|n| contains_keyword(&folded_title, n)) {
                return ChineseTranslationMatch {
                    kind,
                    matched_text: Some(hit.to_string()),
                    matched_in_title: true,
                };
            }
        }
    }

    ChineseTranslationMatch::default()
}

// ── ComicCardBadgePolicy ────────────────────────────────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
pub struct ComicCardBadgePolicy {
    pub download_badge_enabled: bool,
    pub translation_badge_enabled: bool,
    pub read_button_enabled: bool,
    pub favorite_tag_badge_enabled: bool,
    pub unread_indicator_enabled: bool,
}

impl Default for ComicCardBadgePolicy {
    fn default() -> Self {
        Self {
            download_badge_enabled: true,
            translation_badge_enabled: true,
            read_button_enabled: true,
            favorite_tag_badge_enabled: true,
            unread_indicator_enabled: true,
        }
    }
}

impl ComicCardBadgePolicy {
    pub fn show_download_badge(
        &self,
        plugin_id: &str,
        comic_id: &str,
        card_enabled: bool,
        selection_mode: bool,
    ) -> bool {
        if !self.download_badge_enabled || !card_enabled || selection_mode {
            return false;
        }
        let id = plugin_id.trim();
        !id.is_empty() && !is_local_comic_source(id, comic_id)
    }

    pub fn show_translation_badge(&self, card_enabled: bool) -> bool {
        self.translation_badge_enabled && card_enabled
    }

    pub fn show_favorite_tag_badge(&self, highlight_enabled: bool, card_enabled: bool) -> bool {
        self.favorite_tag_badge_enabled && highlight_enabled && card_enabled
    }

    pub fn show_read_button(
        &self,
        plugin_id: &str,
        comic_id: &str,
        card_enabled: bool,
        selection_mode: bool,
    ) -> bool {
        if !self.read_button_enabled || !card_enabled || selection_mode {
            return false;
        }
        !plugin_id.trim().is_empty() && !comic_id.trim().is_empty()
    }

    pub fn show_unread_indicator(&self, unread: bool, selection_mode: bool) -> bool {
        unread && self.unread_indicator_enabled && !selection_mode
    }
}

// ── SourceVisibilityPolicy ──────────────────────────────────────────────────

pub const RESTRICTED_SOURCE_UUIDS: &[&str] = &[
    "0a0e5858-a467-4702-994a-79e608a4589d", // Bika
    "bf99008d-010b-4f17-ac7c-61a9b57dc3d9", // JM
    "6886291b-f524-441c-844b-c2efae9899a9", // JM third-party
    "dba2a6cf-c495-4416-accf-c29263ab4016", // e-hentai
    "c8f3a1e2-7b4d-4e9a-8f2c-1d5a7b9e3f6a8", // hitomi
    "416598d0-84d0-4de9-8ec5-e74816e768f2", // nhentai
    "7166a5fc-b66c-4146-8c40-0f999b592a0a", // 绅士漫画
    "babe7021-2df8-4abc-bba8-00bbfd7a0f75", // NoyAcg
];

pub const BUILTIN_SOURCE_UUIDS: &[&str] = &[
    "0a0e5858-a467-4702-994a-79e608a4589d",
    "bf99008d-010b-4f17-ac7c-61a9b57dc3d9",
];

const RESTRICTED_SOURCE_KEYWORDS: &[&str] = &[
    "禁漫", "哔咔", "绅士", "jmcomic", "bikacomic", "nhentai", "e-hentai", "ehentai", "hitomi",
    "noyacg", "18comic", "r18",
];

pub fn is_restricted_source(
    uuid: &str,
    name: &str,
    describe: &str,
    repo: &str,
    declared_restricted: bool,
) -> bool {
    if declared_restricted {
        return true;
    }
    let normalized_uuid = uuid.trim().to_ascii_lowercase();
    if RESTRICTED_SOURCE_UUIDS.contains(&normalized_uuid.as_str()) {
        return true;
    }
    let haystack = format!(
        "{}\n{}\n{}",
        name.to_lowercase(),
        describe.to_lowercase(),
        repo.to_lowercase()
    );
    RESTRICTED_SOURCE_KEYWORDS
        .iter()
        .any(|kw| haystack.contains(kw))
}

// ── Comment mask & search history filters ───────────────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RossiCommentNode {
    pub id: String,
    pub content: String,
    #[serde(default)]
    pub replies: Vec<RossiCommentNode>,
}

pub fn normalize_masked_keywords(keywords: &[String]) -> Vec<String> {
    let mut seen = BTreeSet::new();
    let mut out = Vec::new();
    for kw in keywords {
        let norm = fold_zh_lower(kw);
        if !norm.is_empty() && seen.insert(norm.clone()) {
            out.push(norm);
        }
    }
    out
}

pub fn filter_masked_comments(
    comments: &[RossiCommentNode],
    normalized_keywords: &[String],
) -> Vec<RossiCommentNode> {
    if comments.is_empty() || normalized_keywords.is_empty() {
        return comments.to_vec();
    }
    comments
        .iter()
        .filter_map(|comment| {
            let norm = fold_zh_lower(&comment.content);
            if normalized_keywords.iter().any(|kw| norm.contains(kw.as_str())) {
                return None;
            }
            Some(RossiCommentNode {
                id: comment.id.clone(),
                content: comment.content.clone(),
                replies: filter_masked_comments(&comment.replies, normalized_keywords),
            })
        })
        .collect()
}

pub fn filter_search_history(history: &[String], query: &str) -> Vec<String> {
    let needle = fold_zh_lower(query);
    if needle.is_empty() {
        return history.to_vec();
    }
    history
        .iter()
        .filter(|entry| fold_zh_lower(entry).contains(&needle))
        .cloned()
        .collect()
}

// ── Card badge projection ───────────────────────────────────────────────────

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CardBadgeProjection {
    pub show_download: bool,
    pub show_read: bool,
    pub show_unread: bool,
    pub translation: ChineseTranslationMatch,
    pub favorite_tags: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub favorite_artist: Option<String>,
}

// ── Crux Domain State / Events / ViewModel ──────────────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RossiPolicyEvent {
    HydrateFromSettings {
        settings_json: Value,
    },
    SetBadgePolicy {
        policy: ComicCardBadgePolicy,
    },
    SetShowRestrictedSources {
        show: bool,
    },
    SetMaskedKeywords {
        keywords: Vec<String>,
    },
    SetExtraTranslatedKeywords {
        keywords: Vec<String>,
    },
    RecordSearchHistory {
        plugin_id: String,
        keyword: String,
    },
    ClearSearchHistory {
        plugin_id: String,
    },
}

#[derive(Debug, Clone)]
pub struct RossiPolicyState {
    pub badge_policy: ComicCardBadgePolicy,
    pub show_restricted_sources: bool,
    pub favorite_tag_highlight_enabled: bool,
    pub favorite_artist_highlight_enabled: bool,
    pub masked_keywords: Vec<String>,
    pub extra_translated_keywords: Vec<String>,
    pub search_history_by_plugin: BTreeMap<String, Vec<String>>,
    pub highlights: Highlights,
}

impl Default for RossiPolicyState {
    fn default() -> Self {
        Self {
            badge_policy: ComicCardBadgePolicy::default(),
            show_restricted_sources: false,
            favorite_tag_highlight_enabled: true,
            favorite_artist_highlight_enabled: true,
            masked_keywords: Vec::new(),
            extra_translated_keywords: Vec::new(),
            search_history_by_plugin: BTreeMap::new(),
            highlights: Highlights::default(),
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct RossiPolicyView {
    pub badge_policy: ComicCardBadgePolicy,
    pub show_restricted_sources: bool,
    pub favorite_tag_highlight_enabled: bool,
    pub favorite_artist_highlight_enabled: bool,
    pub masked_keyword_count: usize,
    pub search_history_counts: BTreeMap<String, usize>,
}

impl RossiPolicyState {
    pub fn validate(&self, event: &RossiPolicyEvent) -> Result<(), StateError> {
        match event {
            RossiPolicyEvent::RecordSearchHistory { plugin_id, keyword } => {
                if plugin_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "plugin_id".into(),
                    });
                }
                if keyword.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "keyword".into(),
                    });
                }
                Ok(())
            }
            RossiPolicyEvent::ClearSearchHistory { plugin_id } => {
                if plugin_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "plugin_id".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    pub fn apply(&mut self, event: RossiPolicyEvent) -> bool {
        match event {
            RossiPolicyEvent::HydrateFromSettings { settings_json } => {
                let card = &settings_json["comicCardSetting"];
                self.badge_policy = ComicCardBadgePolicy {
                    download_badge_enabled: card["downloadBadgeEnabled"].as_bool().unwrap_or(true),
                    translation_badge_enabled: card["translationBadgeEnabled"].as_bool().unwrap_or(true),
                    read_button_enabled: card["readButtonEnabled"].as_bool().unwrap_or(true),
                    favorite_tag_badge_enabled: card["favoriteTagBadgeEnabled"].as_bool().unwrap_or(true),
                    unread_indicator_enabled: card["unreadIndicatorEnabled"].as_bool().unwrap_or(true),
                };
                self.show_restricted_sources = settings_json["showRestrictedSources"]
                    .as_bool()
                    .unwrap_or(self.show_restricted_sources);
                self.favorite_tag_highlight_enabled =
                    settings_json["favoriteTagSetting"]["highlightEnabled"]
                        .as_bool()
                        .unwrap_or(true);
                self.favorite_artist_highlight_enabled =
                    settings_json["favoriteArtistSetting"]["highlightEnabled"]
                        .as_bool()
                        .unwrap_or(true);
                if let Some(arr) = settings_json["maskedKeywords"].as_array() {
                    let raw: Vec<String> = arr
                        .iter()
                        .filter_map(Value::as_str)
                        .map(ToOwned::to_owned)
                        .collect();
                    self.masked_keywords = normalize_masked_keywords(&raw);
                }
                if let Some(arr) = settings_json["extraTranslatedKeywords"].as_array() {
                    self.extra_translated_keywords = arr
                        .iter()
                        .filter_map(Value::as_str)
                        .map(|s| s.trim().to_string())
                        .filter(|s| !s.is_empty())
                        .collect();
                }
                self.highlights = Highlights::new(&settings_json);
                true
            }
            RossiPolicyEvent::SetBadgePolicy { policy } => {
                if self.badge_policy == policy {
                    return false;
                }
                self.badge_policy = policy;
                true
            }
            RossiPolicyEvent::SetShowRestrictedSources { show } => {
                if self.show_restricted_sources == show {
                    return false;
                }
                self.show_restricted_sources = show;
                true
            }
            RossiPolicyEvent::SetMaskedKeywords { keywords } => {
                let norm = normalize_masked_keywords(&keywords);
                if self.masked_keywords == norm {
                    return false;
                }
                self.masked_keywords = norm;
                true
            }
            RossiPolicyEvent::SetExtraTranslatedKeywords { keywords } => {
                let cleaned: Vec<String> = keywords
                    .into_iter()
                    .map(|k| k.trim().to_string())
                    .filter(|k| !k.is_empty())
                    .collect();
                if self.extra_translated_keywords == cleaned {
                    return false;
                }
                self.extra_translated_keywords = cleaned;
                true
            }
            RossiPolicyEvent::RecordSearchHistory { plugin_id, keyword } => {
                let pid = plugin_id.trim().to_string();
                let kw = keyword.trim().to_string();
                let list = self.search_history_by_plugin.entry(pid).or_default();
                list.retain(|item| item != &kw);
                list.insert(0, kw);
                if list.len() > 50 {
                    list.truncate(50);
                }
                true
            }
            RossiPolicyEvent::ClearSearchHistory { plugin_id } => {
                self.search_history_by_plugin
                    .remove(plugin_id.trim())
                    .is_some()
            }
        }
    }

    pub fn project_card_badges(
        &self,
        plugin_id: &str,
        comic_id: &str,
        title: &str,
        tags: &[String],
        highlight_input: &Value,
        card_enabled: bool,
        selection_mode: bool,
        unread: bool,
    ) -> CardBadgeProjection {
        let translation = if self.badge_policy.show_translation_badge(card_enabled) {
            match_chinese_translation(title, tags, &self.extra_translated_keywords)
        } else {
            ChineseTranslationMatch::default()
        };
        let hl = if self
            .badge_policy
            .show_favorite_tag_badge(self.favorite_tag_highlight_enabled, card_enabled)
            || self.favorite_artist_highlight_enabled
        {
            self.highlights.project(highlight_input)
        } else {
            Value::Null
        };
        let favorite_tags = if self
            .badge_policy
            .show_favorite_tag_badge(self.favorite_tag_highlight_enabled, card_enabled)
        {
            hl["tags"]
                .as_array()
                .into_iter()
                .flatten()
                .filter_map(Value::as_str)
                .map(ToOwned::to_owned)
                .collect()
        } else {
            Vec::new()
        };
        let favorite_artist = if self.favorite_artist_highlight_enabled {
            hl["artist"].as_str().map(ToOwned::to_owned)
        } else {
            None
        };
        CardBadgeProjection {
            show_download: self.badge_policy.show_download_badge(
                plugin_id,
                comic_id,
                card_enabled,
                selection_mode,
            ),
            show_read: self.badge_policy.show_read_button(
                plugin_id,
                comic_id,
                card_enabled,
                selection_mode,
            ),
            show_unread: self
                .badge_policy
                .show_unread_indicator(unread, selection_mode),
            translation,
            favorite_tags,
            favorite_artist,
        }
    }

    pub fn view(&self) -> RossiPolicyView {
        RossiPolicyView {
            badge_policy: self.badge_policy.clone(),
            show_restricted_sources: self.show_restricted_sources,
            favorite_tag_highlight_enabled: self.favorite_tag_highlight_enabled,
            favorite_artist_highlight_enabled: self.favorite_artist_highlight_enabled,
            masked_keyword_count: self.masked_keywords.len(),
            search_history_counts: self
                .search_history_by_plugin
                .iter()
                .map(|(k, v)| (k.clone(), v.len()))
                .collect(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn chinese_translation_matcher_priority_and_word_boundaries() {
        let m = match_chinese_translation(
            "[XX漢化組] 作品",
            &["日本語".into(), "漢化".into()],
            &[],
        );
        assert_eq!(m.kind, ChineseTranslationKind::Translated);
        assert_eq!(m.matched_text.as_deref(), Some("漢化"));
        assert!(!m.matched_in_title);

        // "raw" must not match "draw" or "straw"
        let no_raw = match_chinese_translation("Straw Hat Draw", &["draw".into()], &[]);
        assert_eq!(no_raw.kind, ChineseTranslationKind::None);

        // Title is never scanned for raw ("原版封面" must not trigger Raw)
        let no_title_raw = match_chinese_translation("原版封面特典", &[], &[]);
        assert_eq!(no_title_raw.kind, ChineseTranslationKind::None);

        // Tag "日本語" triggers Raw
        let raw_tag = match_chinese_translation("Test", &["tag: 日本語".into()], &[]);
        assert_eq!(raw_tag.kind, ChineseTranslationKind::Raw);
    }

    #[test]
    fn badge_policy_and_restricted_source_and_comment_filter() {
        let policy = ComicCardBadgePolicy::default();
        assert!(!policy.show_download_badge("local", "/books/a.cbz", true, false));
        assert!(policy.show_read_button("local", "/books/a.cbz", true, false));
        assert!(!policy.show_read_button("bika", "123", true, true));

        assert!(is_restricted_source(
            "0a0e5858-a467-4702-994a-79e608a4589d",
            "",
            "",
            "",
            false
        ));
        assert!(is_restricted_source("custom", "My 紳士源", "绅士站", "", false));
        assert!(!is_restricted_source("safe-uuid", "Safe Comic", "SFW", "org/safe", false));

        let kws = normalize_masked_keywords(&["廣告".into(), "spam".into()]);
        let comments = vec![
            RossiCommentNode {
                id: "1".into(),
                content: "正常评论".into(),
                replies: vec![RossiCommentNode {
                    id: "1a".into(),
                    content: "这里是SPAM链接".into(),
                    replies: vec![],
                }],
            },
            RossiCommentNode {
                id: "2".into(),
                content: "看这个广告".into(),
                replies: vec![],
            },
        ];
        let filtered = filter_masked_comments(&comments, &kws);
        assert_eq!(filtered.len(), 1);
        assert_eq!(filtered[0].id, "1");
        assert!(filtered[0].replies.is_empty());
    }

    #[test]
    fn policy_state_hydrates_and_projects_card_badges() {
        let mut st = RossiPolicyState::default();
        st.apply(RossiPolicyEvent::HydrateFromSettings {
            settings_json: json!({
                "showRestrictedSources": true,
                "favoriteTagSetting": { "highlightEnabled": true, "tags": [{ "name": "witch" }] },
                "favoriteArtistSetting": { "highlightEnabled": true, "artists": ["Alice"] },
                "maskedKeywords": ["劇透"]
            }),
        });
        let proj = st.project_card_badges(
            "bika",
            "42",
            "[汉化] Witch Story",
            &["witch".into()],
            &json!({ "title": "[汉化] Witch Story", "tags": ["witch"], "author": "Alice" }),
            true,
            false,
            true,
        );
        assert!(proj.show_download);
        assert!(proj.show_unread);
        assert_eq!(proj.translation.kind, ChineseTranslationKind::Translated);
        assert_eq!(proj.favorite_tags, vec!["witch".to_string()]);
        assert_eq!(proj.favorite_artist.as_deref(), Some("Alice"));
    }
}

//! Pure, framework-agnostic Crux domain slice for Skwir direct archive entry
//! parsing/caching and Reader input-isolation state machine (`NSH-106`).
//!
//! Covers:
//! - Archive page extraction, unsafe/metadata filtering (`__MACOSX/`, `._*`,
//!   `.DS_Store`, `Thumbs.db`, traversal `..`, null bytes), and deterministic
//!   natural sorting (`page2.png` < `page10.png`).
//! - Bounded LRU-style archive index cache (`SkwirArchiveEntryCache`) with
//!   explicit invalidation on corrupt archive errors.
//! - Input-isolation state machine (`SkwirInputIsolationState`) blocking
//!   context menu (right-click), long-press, file drag-out, browser press,
//!   search edit, scroll wheel, and keyboard nav while Reader is opening or
//!   active, and restoring browser scroll/selection cleanly on exit.
//! - AC #3 sidebar affordance invariant: `show_sidebar_expand_fab` is always
//!   `false`; `show_topbar_expand_action` is `true` only when not in Reader
//!   and the sidebar is collapsed.
//!
//! Zero GUI / NSH / Flutter / native runtime dependencies.

use std::cmp::Ordering;
use std::collections::{HashMap, VecDeque};

use serde::{Deserialize, Serialize};

pub const DEFAULT_ARCHIVE_CACHE_CAPACITY: usize = 16;

const SUPPORTED_IMAGE_EXTS: &[&str] = &[
    "avif", "webp", "jpg", "jpeg", "png", "gif", "jxl", "bmp", "heic", "heif", "tif", "tiff",
];

// ── Archive Entry Parsing & Natural Sort ────────────────────────────────────

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ArchiveRawEntry {
    pub entry_path: String,
    #[serde(default)]
    pub size_bytes: u64,
    #[serde(default)]
    pub is_dir: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ArchiveParsedPage {
    pub index: usize,
    pub entry_path: String,
    pub file_name: String,
    pub ext: String,
    pub size_bytes: u64,
}

fn normalize_slashes(path: &str) -> String {
    path.replace('\\', "/")
}

fn basename(normalized: &str) -> &str {
    normalized.rsplit('/').next().unwrap_or(normalized)
}

fn file_extension_lower(name: &str) -> Option<String> {
    let (_, ext) = name.rsplit_once('.')?;
    if ext.is_empty() {
        return None;
    }
    Some(ext.to_ascii_lowercase())
}

pub fn is_supported_archive_image_ext(path: &str) -> bool {
    let norm = normalize_slashes(path);
    let name = basename(&norm);
    let Some(ext) = file_extension_lower(name) else {
        return false;
    };
    SUPPORTED_IMAGE_EXTS.contains(&ext.as_str())
}

pub fn is_ignored_archive_entry(entry: &ArchiveRawEntry) -> bool {
    if entry.is_dir || entry.entry_path.is_empty() || entry.entry_path.contains('\0') {
        return true;
    }
    let norm = normalize_slashes(&entry.entry_path);
    for seg in norm.split('/') {
        if seg == ".." || seg == "__MACOSX" {
            return true;
        }
    }
    let name = basename(&norm);
    if name.is_empty() || name.starts_with("._") {
        return true;
    }
    let lower_name = name.to_ascii_lowercase();
    matches!(lower_name.as_str(), ".ds_store" | "thumbs.db" | "desktop.ini")
}

/// Deterministic natural ordering for comic archive pages (e.g. `p2.png` < `p10.png`).
pub fn natural_cmp(a: &str, b: &str) -> Ordering {
    let ab = a.as_bytes();
    let bb = b.as_bytes();
    let (mut i, mut j) = (0usize, 0usize);
    while i < ab.len() && j < bb.len() {
        if ab[i].is_ascii_digit() && bb[j].is_ascii_digit() {
            let i0 = i;
            while i < ab.len() && ab[i].is_ascii_digit() {
                i += 1;
            }
            let j0 = j;
            while j < bb.len() && bb[j].is_ascii_digit() {
                j += 1;
            }
            let a_digits = &a[i0..i];
            let b_digits = &b[j0..j];
            let a_trim = a_digits.trim_start_matches('0');
            let b_trim = b_digits.trim_start_matches('0');
            let ord = a_trim
                .len()
                .cmp(&b_trim.len())
                .then_with(|| a_trim.cmp(b_trim))
                .then_with(|| a_digits.len().cmp(&b_digits.len()));
            if ord != Ordering::Equal {
                return ord;
            }
        } else {
            let ac = ab[i].to_ascii_lowercase();
            let bc = bb[j].to_ascii_lowercase();
            if ac != bc {
                return ac.cmp(&bc);
            }
            i += 1;
            j += 1;
        }
    }
    ab.len().cmp(&bb.len()).then_with(|| a.cmp(b))
}

pub fn parse_archive_pages(raw_entries: &[ArchiveRawEntry]) -> Vec<ArchiveParsedPage> {
    let mut filtered: Vec<(String, String, String, u64)> = raw_entries
        .iter()
        .filter(|e| !is_ignored_archive_entry(e))
        .filter_map(|e| {
            let norm = normalize_slashes(&e.entry_path);
            let name = basename(&norm).to_string();
            let ext = file_extension_lower(&name)?;
            if !SUPPORTED_IMAGE_EXTS.contains(&ext.as_str()) {
                return None;
            }
            Some((norm, name, ext, e.size_bytes))
        })
        .collect();

    filtered.sort_by(|a, b| natural_cmp(&a.0, &b.0));

    filtered
        .into_iter()
        .enumerate()
        .map(|(index, (entry_path, file_name, ext, size_bytes))| ArchiveParsedPage {
            index,
            entry_path,
            file_name,
            ext,
            size_bytes,
        })
        .collect()
}

// ── Bounded Archive Entry Cache ─────────────────────────────────────────────

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ArchiveCacheStats {
    pub cached_count: usize,
    pub capacity: usize,
    pub hits: u64,
    pub misses: u64,
    pub evictions: u64,
}

#[derive(Debug, Clone)]
pub struct SkwirArchiveEntryCache {
    capacity: usize,
    entries: HashMap<String, Vec<ArchiveParsedPage>>,
    lru_order: VecDeque<String>,
    hits: u64,
    misses: u64,
    evictions: u64,
}

impl Default for SkwirArchiveEntryCache {
    fn default() -> Self {
        Self::new(DEFAULT_ARCHIVE_CACHE_CAPACITY)
    }
}

impl SkwirArchiveEntryCache {
    pub fn new(capacity: usize) -> Self {
        Self {
            capacity: capacity.max(1),
            entries: HashMap::new(),
            lru_order: VecDeque::new(),
            hits: 0,
            misses: 0,
            evictions: 0,
        }
    }

    fn touch(&mut self, key: &str) {
        if let Some(pos) = self.lru_order.iter().position(|k| k == key) {
            self.lru_order.remove(pos);
        }
        self.lru_order.push_back(key.to_string());
    }

    pub fn get(&mut self, source_path: &str) -> Option<&[ArchiveParsedPage]> {
        if self.entries.contains_key(source_path) {
            self.hits = self.hits.saturating_add(1);
            self.touch(source_path);
            return self.entries.get(source_path).map(Vec::as_slice);
        }
        self.misses = self.misses.saturating_add(1);
        None
    }

    pub fn insert_raw(
        &mut self,
        source_path: &str,
        raw_entries: &[ArchiveRawEntry],
    ) -> Vec<ArchiveParsedPage> {
        let parsed = parse_archive_pages(raw_entries);
        self.insert_parsed(source_path, parsed.clone());
        parsed
    }

    pub fn insert_parsed(&mut self, source_path: &str, pages: Vec<ArchiveParsedPage>) {
        if !self.entries.contains_key(source_path) && self.entries.len() >= self.capacity
            && let Some(oldest) = self.lru_order.pop_front()
        {
            self.entries.remove(&oldest);
            self.evictions = self.evictions.saturating_add(1);
        }
        self.entries.insert(source_path.to_string(), pages);
        self.touch(source_path);
    }

    pub fn invalidate(&mut self, source_path: &str) -> bool {
        if let Some(pos) = self.lru_order.iter().position(|k| k == source_path) {
            self.lru_order.remove(pos);
        }
        self.entries.remove(source_path).is_some()
    }

    pub fn clear(&mut self) {
        self.entries.clear();
        self.lru_order.clear();
    }

    pub fn stats(&self) -> ArchiveCacheStats {
        ArchiveCacheStats {
            cached_count: self.entries.len(),
            capacity: self.capacity,
            hits: self.hits,
            misses: self.misses,
            evictions: self.evictions,
        }
    }
}

// ── Input Isolation State Machine ───────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SkwirIsolationPhase {
    #[default]
    ActiveBrowser,
    OpeningReader,
    Reading,
    Suspended,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SkwirBlockedInputKind {
    ContextMenu,
    LongPress,
    FileDrag,
    BrowserPress,
    SearchEdit,
    ScrollWheel,
    KeyNav,
}

#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
pub struct SkwirBlockedInputCounts {
    pub context_menu: u64,
    pub long_press: u64,
    pub file_drag: u64,
    pub browser_press: u64,
    pub search_edit: u64,
    pub scroll_wheel: u64,
    pub key_nav: u64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum SkwirInputIsolationEvent {
    EnterReaderOpening {
        epoch: u64,
        source_path: String,
        #[serde(default)]
        scroll_y: f64,
        #[serde(default)]
        selected_path: Option<String>,
    },
    ReaderFirstFrame {
        epoch: u64,
    },
    ReaderFailed {
        epoch: u64,
        #[serde(default)]
        reason: Option<String>,
    },
    ExitReader {
        epoch: u64,
    },
    SetSidebarSuspended {
        suspended: bool,
    },
    SetSidebarCollapsed {
        collapsed: bool,
    },
    AttemptInput {
        kind: SkwirBlockedInputKind,
    },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "effect", rename_all = "snake_case")]
pub enum SkwirInputIsolationEffect {
    SetNativeSuspended {
        suspended: bool,
    },
    RestoreBrowserContext {
        scroll_y: f64,
        selected_path: Option<String>,
    },
    InvalidateArchiveCache {
        source_path: String,
    },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SkwirInputIsolationView {
    pub revision: u64,
    pub phase: SkwirIsolationPhase,
    pub epoch: u64,
    pub suspended: bool,
    pub active_source_path: Option<String>,
    pub allow_browser_press: bool,
    pub allow_context_menu: bool,
    pub allow_long_press: bool,
    pub allow_file_drag: bool,
    pub allow_scroll: bool,
    pub allow_search_edit: bool,
    pub allow_key_nav: bool,
    /// AC #3 invariant: floating expand FAB is permanently disabled.
    pub show_sidebar_expand_fab: bool,
    /// AC #3 invariant: top-bar expand action only in normal workspace when collapsed.
    pub show_topbar_expand_action: bool,
    pub blocked_counts: SkwirBlockedInputCounts,
    pub restore_scroll_y: f64,
    pub restore_selected_path: Option<String>,
    pub last_error: Option<String>,
}

#[derive(Debug, Clone, Default)]
pub struct SkwirInputIsolationState {
    revision: u64,
    phase: SkwirIsolationPhase,
    epoch: u64,
    sidebar_suspended: bool,
    sidebar_collapsed: bool,
    active_source_path: Option<String>,
    saved_scroll_y: f64,
    saved_selected_path: Option<String>,
    blocked_counts: SkwirBlockedInputCounts,
    last_error: Option<String>,
}

impl SkwirInputIsolationState {
    pub fn revision(&self) -> u64 {
        self.revision
    }

    fn is_isolated(&self) -> bool {
        self.sidebar_suspended
            || matches!(
                self.phase,
                SkwirIsolationPhase::OpeningReader
                    | SkwirIsolationPhase::Reading
                    | SkwirIsolationPhase::Suspended
            )
    }

    fn is_reader_active(&self) -> bool {
        matches!(
            self.phase,
            SkwirIsolationPhase::OpeningReader | SkwirIsolationPhase::Reading
        )
    }

    pub fn can_accept_input(&self, _kind: SkwirBlockedInputKind) -> bool {
        !self.is_isolated()
    }

    fn bump(&mut self) {
        self.revision = self.revision.saturating_add(1);
    }

    pub fn update(&mut self, event: SkwirInputIsolationEvent) -> Vec<SkwirInputIsolationEffect> {
        match event {
            SkwirInputIsolationEvent::EnterReaderOpening {
                epoch,
                source_path,
                scroll_y,
                selected_path,
            } => {
                if source_path.is_empty() || epoch < self.epoch {
                    return Vec::new();
                }
                if !self.is_reader_active() {
                    self.saved_scroll_y = if scroll_y.is_finite() && scroll_y >= 0.0 {
                        scroll_y
                    } else {
                        0.0
                    };
                    self.saved_selected_path = selected_path;
                }
                self.epoch = epoch;
                self.phase = SkwirIsolationPhase::OpeningReader;
                self.active_source_path = Some(source_path);
                self.last_error = None;
                self.bump();
                vec![SkwirInputIsolationEffect::SetNativeSuspended { suspended: true }]
            }
            SkwirInputIsolationEvent::ReaderFirstFrame { epoch } => {
                if epoch != self.epoch || self.phase != SkwirIsolationPhase::OpeningReader {
                    return Vec::new();
                }
                self.phase = SkwirIsolationPhase::Reading;
                self.last_error = None;
                self.bump();
                Vec::new()
            }
            SkwirInputIsolationEvent::ReaderFailed { epoch, reason } => {
                if epoch != self.epoch || !self.is_reader_active() {
                    return Vec::new();
                }
                let failed_source = self.active_source_path.take();
                self.phase = if self.sidebar_suspended {
                    SkwirIsolationPhase::Suspended
                } else {
                    SkwirIsolationPhase::ActiveBrowser
                };
                self.last_error = reason;
                self.bump();
                let mut effects = Vec::new();
                if let Some(source_path) = failed_source {
                    effects.push(SkwirInputIsolationEffect::InvalidateArchiveCache { source_path });
                }
                effects.push(SkwirInputIsolationEffect::SetNativeSuspended {
                    suspended: self.sidebar_suspended,
                });
                effects.push(SkwirInputIsolationEffect::RestoreBrowserContext {
                    scroll_y: self.saved_scroll_y,
                    selected_path: self.saved_selected_path.clone(),
                });
                effects
            }
            SkwirInputIsolationEvent::ExitReader { epoch } => {
                if epoch < self.epoch || !self.is_reader_active() {
                    return Vec::new();
                }
                self.epoch = epoch.saturating_add(1);
                self.active_source_path = None;
                self.phase = if self.sidebar_suspended {
                    SkwirIsolationPhase::Suspended
                } else {
                    SkwirIsolationPhase::ActiveBrowser
                };
                self.last_error = None;
                self.bump();
                vec![
                    SkwirInputIsolationEffect::SetNativeSuspended {
                        suspended: self.sidebar_suspended,
                    },
                    SkwirInputIsolationEffect::RestoreBrowserContext {
                        scroll_y: self.saved_scroll_y,
                        selected_path: self.saved_selected_path.clone(),
                    },
                ]
            }
            SkwirInputIsolationEvent::SetSidebarSuspended { suspended } => {
                if self.sidebar_suspended == suspended {
                    return Vec::new();
                }
                self.sidebar_suspended = suspended;
                if !self.is_reader_active() {
                    self.phase = if suspended {
                        SkwirIsolationPhase::Suspended
                    } else {
                        SkwirIsolationPhase::ActiveBrowser
                    };
                }
                self.bump();
                vec![SkwirInputIsolationEffect::SetNativeSuspended {
                    suspended: self.is_isolated(),
                }]
            }
            SkwirInputIsolationEvent::SetSidebarCollapsed { collapsed } => {
                if self.sidebar_collapsed == collapsed {
                    return Vec::new();
                }
                self.sidebar_collapsed = collapsed;
                self.bump();
                Vec::new()
            }
            SkwirInputIsolationEvent::AttemptInput { kind } => {
                if !self.is_isolated() {
                    return Vec::new();
                }
                match kind {
                    SkwirBlockedInputKind::ContextMenu => {
                        self.blocked_counts.context_menu =
                            self.blocked_counts.context_menu.saturating_add(1);
                    }
                    SkwirBlockedInputKind::LongPress => {
                        self.blocked_counts.long_press =
                            self.blocked_counts.long_press.saturating_add(1);
                    }
                    SkwirBlockedInputKind::FileDrag => {
                        self.blocked_counts.file_drag =
                            self.blocked_counts.file_drag.saturating_add(1);
                    }
                    SkwirBlockedInputKind::BrowserPress => {
                        self.blocked_counts.browser_press =
                            self.blocked_counts.browser_press.saturating_add(1);
                    }
                    SkwirBlockedInputKind::SearchEdit => {
                        self.blocked_counts.search_edit =
                            self.blocked_counts.search_edit.saturating_add(1);
                    }
                    SkwirBlockedInputKind::ScrollWheel => {
                        self.blocked_counts.scroll_wheel =
                            self.blocked_counts.scroll_wheel.saturating_add(1);
                    }
                    SkwirBlockedInputKind::KeyNav => {
                        self.blocked_counts.key_nav =
                            self.blocked_counts.key_nav.saturating_add(1);
                    }
                }
                self.bump();
                Vec::new()
            }
        }
    }

    pub fn view(&self) -> SkwirInputIsolationView {
        let allow = !self.is_isolated();
        let reader_active = self.is_reader_active();
        SkwirInputIsolationView {
            revision: self.revision,
            phase: self.phase,
            epoch: self.epoch,
            suspended: !allow,
            active_source_path: self.active_source_path.clone(),
            allow_browser_press: allow,
            allow_context_menu: allow,
            allow_long_press: allow,
            allow_file_drag: allow,
            allow_scroll: allow,
            allow_search_edit: allow,
            allow_key_nav: allow,
            show_sidebar_expand_fab: false,
            show_topbar_expand_action: !reader_active && self.sidebar_collapsed,
            blocked_counts: self.blocked_counts.clone(),
            restore_scroll_y: self.saved_scroll_y,
            restore_selected_path: self.saved_selected_path.clone(),
            last_error: self.last_error.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn raw(entry_path: &str, size_bytes: u64, is_dir: bool) -> ArchiveRawEntry {
        ArchiveRawEntry {
            entry_path: entry_path.into(),
            size_bytes,
            is_dir,
        }
    }

    #[test]
    fn parse_archive_pages_filters_junk_and_sorts_naturally() {
        let entries = vec![
            raw("chapter/page10.WEBP", 500, false),
            raw("chapter/page2.png", 300, false),
            raw("chapter/page01.avif", 200, false),
            raw("__MACOSX/chapter/._page01.avif", 10, false),
            raw("chapter/._page2.png", 10, false),
            raw("chapter/.DS_Store", 64, false),
            raw("chapter/Thumbs.db", 64, false),
            raw("chapter/notes.txt", 32, false),
            raw("chapter/", 0, true),
            raw("../escape.png", 99, false),
            raw("bad\0name.png", 99, false),
        ];

        let parsed = parse_archive_pages(&entries);
        let names: Vec<&str> = parsed.iter().map(|p| p.file_name.as_str()).collect();
        assert_eq!(names, vec!["page01.avif", "page2.png", "page10.WEBP"]);
        assert_eq!(parsed[0].index, 0);
        assert_eq!(parsed[0].ext, "avif");
        assert_eq!(parsed[2].index, 2);
        assert_eq!(parsed[2].ext, "webp");
    }

    #[test]
    fn archive_cache_hits_lru_evicts_and_invalidates_on_error() {
        let mut cache = SkwirArchiveEntryCache::new(2);
        let p1 = cache.insert_raw("/books/a.cbz", &[raw("002.jpg", 20, false), raw("001.jpg", 10, false)]);
        assert_eq!(p1.len(), 2);
        assert_eq!(p1[0].file_name, "001.jpg");

        let _ = cache.insert_raw("/books/b.zip", &[raw("01.png", 10, false)]);
        // Touch a.cbz so b.zip becomes LRU
        assert!(cache.get("/books/a.cbz").is_some());
        assert_eq!(cache.stats().hits, 1);

        let _ = cache.insert_raw("/books/c.cbz", &[raw("01.webp", 10, false)]);
        assert_eq!(cache.stats().evictions, 1);
        assert!(cache.get("/books/b.zip").is_none());
        assert_eq!(cache.stats().misses, 1);
        assert!(cache.get("/books/a.cbz").is_some());

        assert!(cache.invalidate("/books/a.cbz"));
        assert!(cache.get("/books/a.cbz").is_none());
    }

    #[test]
    fn input_isolation_blocks_all_browser_events_and_restores_context() {
        let mut st = SkwirInputIsolationState::default();
        assert!(!st.view().suspended);
        assert!(st.view().allow_context_menu);
        assert!(st.view().allow_long_press);
        assert!(st.view().allow_file_drag);
        assert!(!st.view().show_sidebar_expand_fab);
        assert!(!st.view().show_topbar_expand_action);

        // Collapse sidebar in normal workspace -> topbar expand visible, FAB still false
        st.update(SkwirInputIsolationEvent::SetSidebarCollapsed { collapsed: true });
        assert!(st.view().show_topbar_expand_action);
        assert!(!st.view().show_sidebar_expand_fab);

        // Enter reader opening -> isolates immediately & hides topbar expand
        let eff_open = st.update(SkwirInputIsolationEvent::EnterReaderOpening {
            epoch: 1,
            source_path: "/books/vol1.cbz".into(),
            scroll_y: 420.5,
            selected_path: Some("/books/vol1.cbz".into()),
        });
        assert_eq!(
            eff_open,
            vec![SkwirInputIsolationEffect::SetNativeSuspended { suspended: true }]
        );
        assert!(st.view().suspended);
        assert!(!st.view().allow_context_menu);
        assert!(!st.view().allow_long_press);
        assert!(!st.view().allow_file_drag);
        assert!(!st.view().allow_browser_press);
        assert!(!st.view().show_sidebar_expand_fab);
        assert!(!st.view().show_topbar_expand_action);

        // Stale epoch first frame ignored
        st.update(SkwirInputIsolationEvent::ReaderFirstFrame { epoch: 0 });
        assert_eq!(st.view().phase, SkwirIsolationPhase::OpeningReader);

        // Current epoch first frame moves to Reading
        st.update(SkwirInputIsolationEvent::ReaderFirstFrame { epoch: 1 });
        assert_eq!(st.view().phase, SkwirIsolationPhase::Reading);

        // All blocked input attempts are counted while isolated
        st.update(SkwirInputIsolationEvent::AttemptInput {
            kind: SkwirBlockedInputKind::ContextMenu,
        });
        st.update(SkwirInputIsolationEvent::AttemptInput {
            kind: SkwirBlockedInputKind::LongPress,
        });
        st.update(SkwirInputIsolationEvent::AttemptInput {
            kind: SkwirBlockedInputKind::FileDrag,
        });
        st.update(SkwirInputIsolationEvent::AttemptInput {
            kind: SkwirBlockedInputKind::BrowserPress,
        });
        let v = st.view();
        assert_eq!(v.blocked_counts.context_menu, 1);
        assert_eq!(v.blocked_counts.long_press, 1);
        assert_eq!(v.blocked_counts.file_drag, 1);
        assert_eq!(v.blocked_counts.browser_press, 1);

        // Corrupt archive failure invalidates archive cache and restores context
        let eff_fail = st.update(SkwirInputIsolationEvent::ReaderFailed {
            epoch: 1,
            reason: Some("bad zip".into()),
        });
        assert!(eff_fail.contains(&SkwirInputIsolationEffect::InvalidateArchiveCache {
            source_path: "/books/vol1.cbz".into(),
        }));
        assert!(eff_fail.contains(&SkwirInputIsolationEffect::SetNativeSuspended {
            suspended: false,
        }));
        assert!(eff_fail.contains(&SkwirInputIsolationEffect::RestoreBrowserContext {
            scroll_y: 420.5,
            selected_path: Some("/books/vol1.cbz".into()),
        }));
        assert!(!st.view().suspended);
        assert!(st.view().show_topbar_expand_action);
        assert!(!st.view().show_sidebar_expand_fab);

        // Retry with epoch 2 and clean exit restores context
        st.update(SkwirInputIsolationEvent::EnterReaderOpening {
            epoch: 2,
            source_path: "/books/vol2.cbz".into(),
            scroll_y: 640.0,
            selected_path: Some("/books/vol2.cbz".into()),
        });
        let stale_exit = st.update(SkwirInputIsolationEvent::ExitReader { epoch: 1 });
        assert!(stale_exit.is_empty());
        assert!(st.view().suspended);

        let clean_exit = st.update(SkwirInputIsolationEvent::ExitReader { epoch: 2 });
        assert_eq!(
            clean_exit,
            vec![
                SkwirInputIsolationEffect::SetNativeSuspended { suspended: false },
                SkwirInputIsolationEffect::RestoreBrowserContext {
                    scroll_y: 640.0,
                    selected_path: Some("/books/vol2.cbz".into()),
                },
            ]
        );
        assert!(!st.view().suspended);
        assert!(st.view().allow_context_menu);
        assert!(st.view().allow_long_press);
        assert!(st.view().allow_file_drag);
    }
}

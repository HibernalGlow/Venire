//! Pure, framework-agnostic Crux domain slice for Skwir file click-to-open
//! routing, Rossi-compatible Reader launch contracts, book navigation, and
//! return-context restoration (`NSH-63`).
//!
//! Mirrors:
//! - `flutter/modules/module_rossi/lib/src/skwir_file_view.dart`
//! - `vendor/rossi/lib/workspace/widgets/cards/parts/file_manager_card_open_part.dart`
//! - `nsh/workbench/src/skwirOpenContract.ts`
//! - `nsh/workbench/src/skwirReaderBridge.ts`
//!
//! Zero GUI / NSH / Flutter / native runtime dependencies.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SkwirOpenTargetKind {
    Video,
    Archive,
    Image,
    Folder,
    Unsupported,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SkwirReaderOrigin {
    Native,
    #[default]
    Browser,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SkwirViewMode {
    #[default]
    Grid,
    List,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SkwirOpenPhase {
    #[default]
    Idle,
    Opening,
    Reading,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SkwirEntryRef {
    pub path: String,
    pub name: String,
    pub is_dir: bool,
    pub is_archive: bool,
    pub is_image: bool,
    #[serde(default)]
    pub is_video: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct SkwirEntryClickOptions {
    #[serde(default)]
    pub penetration_enabled: bool,
    #[serde(default)]
    pub force_enter: bool,
    #[serde(default)]
    pub open_folder_as_comic: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SkwirBookNavigation {
    pub items: Vec<String>,
    pub current_index: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "action", rename_all = "snake_case")]
pub enum SkwirEntryClickAction {
    BrowseDirectory {
        path: String,
    },
    OpenReader {
        source: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        initial_page_name: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        book_navigation: Option<SkwirBookNavigation>,
    },
    Unsupported {
        path: String,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SkwirReaderReturnContext {
    pub origin: SkwirReaderOrigin,
    pub location: String,
    pub selected_tag: Option<String>,
    pub search_query: String,
    pub view_mode: SkwirViewMode,
    pub source_path: String,
    pub initial_page_name: Option<String>,
    pub last_page_index: usize,
    pub book_navigation: Option<SkwirBookNavigation>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SkwirReturnRestorePlan {
    pub native_mode: bool,
    pub current_dir: Option<String>,
    pub selected_tag: Option<String>,
    pub search_query: String,
    pub view_mode: SkwirViewMode,
    pub sync_native_location: Option<String>,
    pub return_context: SkwirReaderReturnContext,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "effect", rename_all = "snake_case")]
pub enum SkwirOpenEffect {
    LaunchReader {
        epoch: u64,
        source: String,
        initial_page_name: Option<String>,
        book_navigation: Option<SkwirBookNavigation>,
    },
    RestoreNative {
        location: Option<String>,
    },
    RestoreBrowser {
        current_dir: Option<String>,
        selected_tag: Option<String>,
        search_query: String,
        view_mode: SkwirViewMode,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum SkwirOpenEvent {
    BeginOpen {
        source: String,
        initial_page_name: Option<String>,
        book_navigation: Option<SkwirBookNavigation>,
        book_navigation_json: Option<String>,
        origin: SkwirReaderOrigin,
        location: String,
        selected_tag: Option<String>,
        search_query: String,
        view_mode: SkwirViewMode,
        #[serde(default)]
        preserve_return_context: bool,
    },
    AcceptNativePage {
        epoch: u64,
        page_index: usize,
    },
    CompleteOpen {
        epoch: u64,
        source_path: String,
        source_kind: String,
        page_names: Vec<String>,
        initial_page_name: Option<String>,
    },
    FailOpen {
        epoch: u64,
        reason: Option<String>,
    },
    SetPageIndex {
        page_index: usize,
    },
    StepBook {
        delta: i8,
    },
    Close {
        native_available: bool,
    },
}

#[derive(Debug, Clone, Default)]
pub struct SkwirOpenState {
    revision: u64,
    epoch: u64,
    phase: SkwirOpenPhase,
    source_path: Option<String>,
    source_kind: Option<String>,
    page_count: usize,
    current_page_index: usize,
    book_navigation: Option<SkwirBookNavigation>,
    return_context: Option<SkwirReaderReturnContext>,
    last_error: Option<String>,
    last_restore_plan: Option<SkwirReturnRestorePlan>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SkwirOpenView {
    pub revision: u64,
    pub epoch: u64,
    pub phase: SkwirOpenPhase,
    pub source_path: Option<String>,
    pub source_kind: Option<String>,
    pub page_count: usize,
    pub current_page_index: usize,
    pub book_navigation: Option<SkwirBookNavigation>,
    pub return_context: Option<SkwirReaderReturnContext>,
    pub can_prev_book: bool,
    pub can_next_book: bool,
    pub subtitle: Option<String>,
    pub last_error: Option<String>,
    pub last_restore_plan: Option<SkwirReturnRestorePlan>,
}

// ── Path & Classification Helpers ───────────────────────────────────────────

pub fn is_skwir_video_path(path: &str) -> bool {
    let lower = path.to_ascii_lowercase();
    [
        ".mp4", ".m4v", ".mov", ".webm", ".mkv", ".avi", ".mpeg", ".mpg", ".flv", ".ogv", ".m3u8",
        ".ts", ".3gp",
    ]
    .iter()
    .any(|ext| lower.ends_with(ext))
}

pub fn is_skwir_archive_path(path: &str) -> bool {
    let lower = path.to_ascii_lowercase();
    [".cbz", ".zip", ".cbr", ".rar"]
        .iter()
        .any(|ext| lower.ends_with(ext))
}

pub fn is_navigable_skwir_path(location: &str) -> bool {
    !location.is_empty() && !location.starts_with("query:")
}

fn path_basename(path: &str) -> &str {
    let normalized_sep = path.rfind(['/', '\\']);
    match normalized_sep {
        Some(idx) => &path[idx + 1..],
        None => path,
    }
}

pub fn classify_skwir_open_target(entry: &SkwirEntryRef) -> SkwirOpenTargetKind {
    if !entry.is_dir && (entry.is_video || is_skwir_video_path(&entry.path)) {
        return SkwirOpenTargetKind::Video;
    }
    if !entry.is_dir && (entry.is_archive || is_skwir_archive_path(&entry.path)) {
        return SkwirOpenTargetKind::Archive;
    }
    if entry.is_image {
        return SkwirOpenTargetKind::Image;
    }
    if entry.is_dir {
        return SkwirOpenTargetKind::Folder;
    }
    SkwirOpenTargetKind::Unsupported
}

pub fn build_sibling_book_navigation(
    entries: &[SkwirEntryRef],
    current_path: &str,
    want_archive: bool,
) -> Option<SkwirBookNavigation> {
    if current_path.is_empty() {
        return None;
    }
    let items: Vec<String> = entries
        .iter()
        .filter(|entry| {
            if want_archive {
                !entry.is_dir && (entry.is_archive || is_skwir_archive_path(&entry.path))
            } else {
                entry.is_dir
            }
        })
        .map(|entry| entry.path.clone())
        .filter(|p| !p.is_empty())
        .collect();
    if items.len() <= 1 {
        return None;
    }
    let current_index = items.iter().position(|p| p == current_path)?;
    Some(SkwirBookNavigation {
        items,
        current_index,
    })
}

pub fn resolve_skwir_entry_click_action(
    entry: &SkwirEntryRef,
    current_dir: &str,
    sibling_entries: &[SkwirEntryRef],
    options: &SkwirEntryClickOptions,
) -> SkwirEntryClickAction {
    match classify_skwir_open_target(entry) {
        SkwirOpenTargetKind::Video => SkwirEntryClickAction::OpenReader {
            source: entry.path.clone(),
            initial_page_name: None,
            book_navigation: None,
        },
        SkwirOpenTargetKind::Archive => SkwirEntryClickAction::OpenReader {
            source: entry.path.clone(),
            initial_page_name: None,
            book_navigation: build_sibling_book_navigation(sibling_entries, &entry.path, true),
        },
        SkwirOpenTargetKind::Image => SkwirEntryClickAction::OpenReader {
            source: if current_dir.is_empty() {
                entry.path.clone()
            } else {
                current_dir.to_string()
            },
            initial_page_name: Some(entry.name.clone()),
            book_navigation: None,
        },
        SkwirOpenTargetKind::Folder => {
            if options.open_folder_as_comic || (options.penetration_enabled && !options.force_enter)
            {
                SkwirEntryClickAction::OpenReader {
                    source: entry.path.clone(),
                    initial_page_name: None,
                    book_navigation: build_sibling_book_navigation(
                        sibling_entries,
                        &entry.path,
                        false,
                    ),
                }
            } else {
                SkwirEntryClickAction::BrowseDirectory {
                    path: entry.path.clone(),
                }
            }
        }
        SkwirOpenTargetKind::Unsupported => SkwirEntryClickAction::Unsupported {
            path: entry.path.clone(),
        },
    }
}

pub fn step_book_navigation(
    nav: Option<&SkwirBookNavigation>,
    delta: i8,
) -> Option<(String, SkwirBookNavigation)> {
    let nav = nav?;
    if nav.items.len() <= 1 || (delta != -1 && delta != 1) {
        return None;
    }
    let next_index = if delta < 0 {
        nav.current_index.checked_sub(1)?
    } else {
        let idx = nav.current_index.checked_add(1)?;
        if idx >= nav.items.len() {
            return None;
        }
        idx
    };
    let next_path = nav.items.get(next_index)?.clone();
    if next_path.is_empty() {
        return None;
    }
    Some((
        next_path,
        SkwirBookNavigation {
            items: nav.items.clone(),
            current_index: next_index,
        },
    ))
}

pub fn parse_book_navigation(raw: Option<&str>) -> Option<SkwirBookNavigation> {
    let raw = raw?;
    let parsed: serde_json::Value = serde_json::from_str(raw).ok()?;
    let obj = parsed.as_object()?;
    let items_val = obj.get("items")?.as_array()?;
    let items: Vec<String> = items_val
        .iter()
        .filter_map(|v| v.as_str())
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned)
        .collect();
    if items.is_empty() {
        return None;
    }
    let raw_idx = obj
        .get("current_index")
        .or_else(|| obj.get("currentIndex"))
        .and_then(|v| v.as_f64())
        .unwrap_or(0.0);
    let truncated = if raw_idx.is_finite() && raw_idx > 0.0 {
        raw_idx.trunc() as usize
    } else {
        0
    };
    let current_index = truncated.min(items.len() - 1);
    Some(SkwirBookNavigation {
        items,
        current_index,
    })
}

pub fn resolve_initial_page_index(pages: &[String], initial_page_name: Option<&str>) -> usize {
    let Some(target) = initial_page_name.filter(|s| !s.is_empty()) else {
        return 0;
    };
    if pages.is_empty() {
        return 0;
    }
    if let Some(exact) = pages.iter().position(|p| p == target) {
        return exact;
    }
    let target_base = path_basename(target);
    if let Some(base_idx) = pages.iter().position(|p| path_basename(p) == target_base) {
        return base_idx;
    }
    let lower_base = target_base.to_ascii_lowercase();
    pages
        .iter()
        .position(|p| path_basename(p).to_ascii_lowercase() == lower_base)
        .unwrap_or(0)
}

fn clamp_page_index(page_index: usize, page_count: Option<usize>) -> usize {
    match page_count {
        None => page_index,
        Some(0) => 0,
        Some(count) => page_index.min(count - 1),
    }
}

fn normalize_initial_page_name(name: Option<String>) -> Option<String> {
    name.filter(|s| !s.trim().is_empty())
}

fn normalize_book_navigation(nav: Option<SkwirBookNavigation>) -> Option<SkwirBookNavigation> {
    let nav = nav?;
    let items: Vec<String> = nav.items.into_iter().filter(|s| !s.is_empty()).collect();
    if items.is_empty() {
        return None;
    }
    let current_index = nav.current_index.min(items.len() - 1);
    Some(SkwirBookNavigation {
        items,
        current_index,
    })
}

pub fn resolve_return_restore_plan(
    ctx: &SkwirReaderReturnContext,
    native_available: bool,
    page_count: Option<usize>,
) -> SkwirReturnRestorePlan {
    let restore_native = ctx.origin == SkwirReaderOrigin::Native && native_available;
    let trimmed_location = ctx.location.trim();
    let navigable_location = is_navigable_skwir_path(trimmed_location)
        .then(|| trimmed_location.to_string());
    let normalized_ctx = SkwirReaderReturnContext {
        origin: ctx.origin,
        location: ctx.location.clone(),
        selected_tag: ctx.selected_tag.clone(),
        search_query: ctx.search_query.clone(),
        view_mode: ctx.view_mode,
        source_path: ctx.source_path.clone(),
        initial_page_name: normalize_initial_page_name(ctx.initial_page_name.clone()),
        last_page_index: clamp_page_index(ctx.last_page_index, page_count),
        book_navigation: normalize_book_navigation(ctx.book_navigation.clone()),
    };
    SkwirReturnRestorePlan {
        native_mode: restore_native,
        current_dir: navigable_location.clone(),
        selected_tag: normalized_ctx.selected_tag.clone(),
        search_query: normalized_ctx.search_query.clone(),
        view_mode: normalized_ctx.view_mode,
        sync_native_location: if restore_native {
            navigable_location
        } else {
            None
        },
        return_context: normalized_ctx,
    }
}

pub fn format_skwir_reader_subtitle(
    source_kind: &str,
    page_count: usize,
    current_page_index: usize,
    book_navigation: Option<&SkwirBookNavigation>,
    rendered_dims: Option<(u32, u32)>,
) -> String {
    let safe_total = page_count.max(1);
    let safe_page = current_page_index.min(safe_total - 1) + 1;
    let mut parts = vec![
        format!("Wulfperl {}", source_kind.to_ascii_uppercase()),
        format!("第 {safe_page} / {safe_total} 页"),
    ];
    if let Some(nav) = book_navigation
        && nav.items.len() > 1
    {
        parts.push(format!("第 {}/{} 本", nav.current_index + 1, nav.items.len()));
    }
    if let Some((w, h)) = rendered_dims
        && w > 0
        && h > 0
    {
        parts.push(format!("{w}×{h}"));
    }
    parts.join(" · ")
}

// ── State Machine ───────────────────────────────────────────────────────────

impl SkwirOpenState {
    pub fn revision(&self) -> u64 {
        self.revision
    }

    pub fn update(&mut self, event: SkwirOpenEvent) -> Vec<SkwirOpenEffect> {
        match event {
            SkwirOpenEvent::BeginOpen {
                source,
                initial_page_name,
                book_navigation,
                book_navigation_json,
                origin,
                location,
                selected_tag,
                search_query,
                view_mode,
                preserve_return_context,
            } => {
                if source.is_empty() {
                    return Vec::new();
                }
                if self.phase == SkwirOpenPhase::Opening
                    && !preserve_return_context
                    && self
                        .return_context
                        .as_ref()
                        .is_some_and(|ctx| ctx.source_path == source)
                {
                    return Vec::new();
                }
                let parsed_nav = normalize_book_navigation(
                    book_navigation
                        .or_else(|| parse_book_navigation(book_navigation_json.as_deref())),
                );
                let norm_page = normalize_initial_page_name(initial_page_name);
                let next_epoch = self.epoch.saturating_add(1);
                let return_ctx = if preserve_return_context
                    && let Some(prev) = &self.return_context
                {
                    SkwirReaderReturnContext {
                        source_path: source.clone(),
                        last_page_index: 0,
                        book_navigation: parsed_nav.clone(),
                        ..prev.clone()
                    }
                } else {
                    SkwirReaderReturnContext {
                        origin,
                        location,
                        selected_tag,
                        search_query,
                        view_mode,
                        source_path: source.clone(),
                        initial_page_name: norm_page.clone(),
                        last_page_index: 0,
                        book_navigation: parsed_nav.clone(),
                    }
                };
                self.epoch = next_epoch;
                self.phase = SkwirOpenPhase::Opening;
                self.book_navigation = parsed_nav.clone();
                self.return_context = Some(return_ctx);
                self.last_error = None;
                self.last_restore_plan = None;
                self.revision = self.revision.saturating_add(1);
                vec![SkwirOpenEffect::LaunchReader {
                    epoch: next_epoch,
                    source,
                    initial_page_name: norm_page,
                    book_navigation: parsed_nav,
                }]
            }
            SkwirOpenEvent::AcceptNativePage { epoch, page_index } => {
                if epoch != self.epoch || self.return_context.is_none() {
                    return Vec::new();
                }
                self.phase = SkwirOpenPhase::Reading;
                self.current_page_index = page_index;
                if let Some(ctx) = self.return_context.as_mut() {
                    ctx.last_page_index = page_index;
                }
                self.revision = self.revision.saturating_add(1);
                Vec::new()
            }
            SkwirOpenEvent::CompleteOpen {
                epoch,
                source_path,
                source_kind,
                page_names,
                initial_page_name,
            } => {
                if epoch != self.epoch {
                    return Vec::new();
                }
                let page_count = page_names.len();
                let init_idx = clamp_page_index(
                    resolve_initial_page_index(&page_names, initial_page_name.as_deref()),
                    Some(page_count),
                );
                self.phase = SkwirOpenPhase::Reading;
                self.source_path = Some(source_path.clone());
                self.source_kind = Some(source_kind);
                self.page_count = page_count;
                self.current_page_index = init_idx;
                self.last_error = None;
                if let Some(ctx) = self.return_context.as_mut() {
                    if !source_path.is_empty() {
                        ctx.source_path = source_path;
                    }
                    ctx.last_page_index = init_idx;
                    ctx.book_navigation = self.book_navigation.clone();
                }
                self.revision = self.revision.saturating_add(1);
                Vec::new()
            }
            SkwirOpenEvent::FailOpen { epoch, reason } => {
                if epoch != self.epoch {
                    return Vec::new();
                }
                self.phase = if self.source_path.is_some() {
                    SkwirOpenPhase::Reading
                } else {
                    SkwirOpenPhase::Idle
                };
                self.last_error = reason;
                self.revision = self.revision.saturating_add(1);
                Vec::new()
            }
            SkwirOpenEvent::SetPageIndex { page_index } => {
                let clamped = clamp_page_index(page_index, Some(self.page_count));
                if clamped == self.current_page_index
                    && self
                        .return_context
                        .as_ref()
                        .is_none_or(|c| c.last_page_index == clamped)
                {
                    return Vec::new();
                }
                self.current_page_index = clamped;
                if let Some(ctx) = self.return_context.as_mut() {
                    ctx.last_page_index = clamped;
                }
                self.revision = self.revision.saturating_add(1);
                Vec::new()
            }
            SkwirOpenEvent::StepBook { delta } => {
                let Some((next_path, next_nav)) =
                    step_book_navigation(self.book_navigation.as_ref(), delta)
                else {
                    return Vec::new();
                };
                let Some(ctx) = self.return_context.clone() else {
                    return Vec::new();
                };
                self.update(SkwirOpenEvent::BeginOpen {
                    source: next_path,
                    initial_page_name: None,
                    book_navigation: Some(next_nav),
                    book_navigation_json: None,
                    origin: ctx.origin,
                    location: ctx.location,
                    selected_tag: ctx.selected_tag,
                    search_query: ctx.search_query,
                    view_mode: ctx.view_mode,
                    preserve_return_context: true,
                })
            }
            SkwirOpenEvent::Close { native_available } => {
                let ctx = self.return_context.take();
                let page_count = self.source_path.as_ref().map(|_| self.page_count);
                self.epoch = self.epoch.saturating_add(1);
                self.phase = SkwirOpenPhase::Idle;
                self.source_path = None;
                self.source_kind = None;
                self.page_count = 0;
                self.current_page_index = 0;
                self.book_navigation = None;
                self.last_error = None;
                self.revision = self.revision.saturating_add(1);
                let Some(ctx) = ctx else {
                    self.last_restore_plan = None;
                    return Vec::new();
                };
                let plan = resolve_return_restore_plan(&ctx, native_available, page_count);
                self.last_restore_plan = Some(plan.clone());
                if plan.native_mode {
                    vec![SkwirOpenEffect::RestoreNative {
                        location: plan.sync_native_location,
                    }]
                } else {
                    vec![SkwirOpenEffect::RestoreBrowser {
                        current_dir: plan.current_dir,
                        selected_tag: plan.selected_tag,
                        search_query: plan.search_query,
                        view_mode: plan.view_mode,
                    }]
                }
            }
        }
    }

    pub fn view(&self) -> SkwirOpenView {
        let can_prev_book = self
            .book_navigation
            .as_ref()
            .is_some_and(|n| n.items.len() > 1 && n.current_index > 0);
        let can_next_book = self
            .book_navigation
            .as_ref()
            .is_some_and(|n| n.items.len() > 1 && n.current_index + 1 < n.items.len());
        let subtitle = self.source_kind.as_deref().map(|kind| {
            format_skwir_reader_subtitle(
                kind,
                self.page_count,
                self.current_page_index,
                self.book_navigation.as_ref(),
                None,
            )
        });
        SkwirOpenView {
            revision: self.revision,
            epoch: self.epoch,
            phase: self.phase,
            source_path: self.source_path.clone(),
            source_kind: self.source_kind.clone(),
            page_count: self.page_count,
            current_page_index: self.current_page_index,
            book_navigation: self.book_navigation.clone(),
            return_context: self.return_context.clone(),
            can_prev_book,
            can_next_book,
            subtitle,
            last_error: self.last_error.clone(),
            last_restore_plan: self.last_restore_plan.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn entry(path: &str, name: &str, is_dir: bool, is_archive: bool, is_image: bool, is_video: bool) -> SkwirEntryRef {
        SkwirEntryRef {
            path: path.into(),
            name: name.into(),
            is_dir,
            is_archive,
            is_image,
            is_video,
        }
    }

    #[test]
    fn classifies_and_routes_archive_image_folder_and_video() {
        let siblings = vec![
            entry("/books/ch01", "ch01", true, false, false, false),
            entry("/books/ch02", "ch02", true, false, false, false),
            entry("/books/vol01.cbz", "vol01.cbz", false, true, false, false),
            entry("/books/vol02.zip", "vol02.zip", false, true, false, false),
            entry("/books/vol03.cbr", "vol03.cbr", false, true, false, false),
            entry("/books/002.webp", "002.webp", false, false, true, false),
            entry("/books/clip.mp4", "clip.mp4", false, false, false, true),
        ];

        assert_eq!(
            resolve_skwir_entry_click_action(&siblings[3], "/books", &siblings, &SkwirEntryClickOptions::default()),
            SkwirEntryClickAction::OpenReader {
                source: "/books/vol02.zip".into(),
                initial_page_name: None,
                book_navigation: Some(SkwirBookNavigation {
                    items: vec![
                        "/books/vol01.cbz".into(),
                        "/books/vol02.zip".into(),
                        "/books/vol03.cbr".into(),
                    ],
                    current_index: 1,
                }),
            }
        );

        assert_eq!(
            resolve_skwir_entry_click_action(&siblings[5], "/books", &siblings, &SkwirEntryClickOptions::default()),
            SkwirEntryClickAction::OpenReader {
                source: "/books".into(),
                initial_page_name: Some("002.webp".into()),
                book_navigation: None,
            }
        );

        assert_eq!(
            resolve_skwir_entry_click_action(&siblings[0], "/books", &siblings, &SkwirEntryClickOptions::default()),
            SkwirEntryClickAction::BrowseDirectory {
                path: "/books/ch01".into(),
            }
        );

        assert_eq!(
            resolve_skwir_entry_click_action(
                &siblings[1],
                "/books",
                &siblings,
                &SkwirEntryClickOptions {
                    penetration_enabled: true,
                    force_enter: false,
                    open_folder_as_comic: false,
                },
            ),
            SkwirEntryClickAction::OpenReader {
                source: "/books/ch02".into(),
                initial_page_name: None,
                book_navigation: Some(SkwirBookNavigation {
                    items: vec!["/books/ch01".into(), "/books/ch02".into()],
                    current_index: 1,
                }),
            }
        );

        assert_eq!(
            resolve_skwir_entry_click_action(&siblings[6], "/books", &siblings, &SkwirEntryClickOptions::default()),
            SkwirEntryClickAction::OpenReader {
                source: "/books/clip.mp4".into(),
                initial_page_name: None,
                book_navigation: None,
            }
        );
    }

    #[test]
    fn state_machine_guards_reentrancy_epochs_and_restores_context() {
        let mut st = SkwirOpenState::default();
        assert_eq!(st.view().revision, 0);

        let eff1 = st.update(SkwirOpenEvent::BeginOpen {
            source: "/books/vol02.cbz".into(),
            initial_page_name: Some("002.JPG".into()),
            book_navigation: None,
            book_navigation_json: Some(
                r#"{"items":["/books/vol01.cbz","/books/vol02.cbz","/books/vol03.cbz"],"current_index":1}"#.into(),
            ),
            origin: SkwirReaderOrigin::Native,
            location: "/books".into(),
            selected_tag: None,
            search_query: String::new(),
            view_mode: SkwirViewMode::Grid,
            preserve_return_context: false,
        });
        assert_eq!(eff1.len(), 1);
        assert_eq!(st.view().epoch, 1);
        assert_eq!(st.view().revision, 1);

        // Duplicate double-click while opening same source is ignored
        let dup = st.update(SkwirOpenEvent::BeginOpen {
            source: "/books/vol02.cbz".into(),
            initial_page_name: None,
            book_navigation: None,
            book_navigation_json: None,
            origin: SkwirReaderOrigin::Native,
            location: "/books".into(),
            selected_tag: None,
            search_query: String::new(),
            view_mode: SkwirViewMode::Grid,
            preserve_return_context: false,
        });
        assert!(dup.is_empty());
        assert_eq!(st.view().revision, 1);

        // Complete open resolves initialPageName case-insensitively with backslash handling
        st.update(SkwirOpenEvent::CompleteOpen {
            epoch: 1,
            source_path: "/books/vol02.cbz".into(),
            source_kind: "archive".into(),
            page_names: vec!["p\\001.png".into(), "p/002.jpg".into(), "p/003.webp".into()],
            initial_page_name: Some("002.JPG".into()),
        });
        assert_eq!(st.view().phase, SkwirOpenPhase::Reading);
        assert_eq!(st.view().current_page_index, 1);
        assert_eq!(
            st.view().subtitle.as_deref(),
            Some("Wulfperl ARCHIVE · 第 2 / 3 页 · 第 2/3 本")
        );

        // Step to next book preserves native return context & bumps epoch
        let step_eff = st.update(SkwirOpenEvent::StepBook { delta: 1 });
        assert_eq!(step_eff.len(), 1);
        assert_eq!(st.view().epoch, 2);
        assert_eq!(st.view().phase, SkwirOpenPhase::Opening);

        // Stale epoch complete/fail are discarded
        st.update(SkwirOpenEvent::FailOpen {
            epoch: 1,
            reason: Some("stale".into()),
        });
        assert_eq!(st.view().phase, SkwirOpenPhase::Opening);

        // Matching fail restores Reading phase since previous book was open
        st.update(SkwirOpenEvent::FailOpen {
            epoch: 2,
            reason: Some("corrupt archive".into()),
        });
        assert_eq!(st.view().phase, SkwirOpenPhase::Reading);
        assert_eq!(st.view().last_error.as_deref(), Some("corrupt archive"));

        // Close restores native Skwir view with original location
        let close_eff = st.update(SkwirOpenEvent::Close {
            native_available: true,
        });
        assert_eq!(
            close_eff,
            vec![SkwirOpenEffect::RestoreNative {
                location: Some("/books".into()),
            }]
        );
        assert_eq!(st.view().phase, SkwirOpenPhase::Idle);
        assert!(st.view().revision >= 5);
    }

    #[test]
    fn restore_plan_filters_virtual_query_and_falls_back_when_native_unavailable() {
        let ctx = SkwirReaderReturnContext {
            origin: SkwirReaderOrigin::Native,
            location: "query:tag:wlop in:/books".into(),
            selected_tag: Some("artist:wlop".into()),
            search_query: "wlop".into(),
            view_mode: SkwirViewMode::List,
            source_path: "/books/a.cbz".into(),
            initial_page_name: Some("   ".into()),
            last_page_index: 99,
            book_navigation: None,
        };
        let plan = resolve_return_restore_plan(&ctx, true, Some(3));
        assert!(plan.native_mode);
        assert_eq!(plan.current_dir, None);
        assert_eq!(plan.sync_native_location, None);
        assert_eq!(plan.return_context.initial_page_name, None);
        assert_eq!(plan.return_context.last_page_index, 2);

        let fallback = resolve_return_restore_plan(&ctx, false, Some(0));
        assert!(!fallback.native_mode);
        assert_eq!(fallback.return_context.last_page_index, 0);
        assert_eq!(fallback.view_mode, SkwirViewMode::List);
    }

    #[test]
    fn parse_book_navigation_and_initial_page_matching_edge_cases() {
        let nav = parse_book_navigation(Some(r#"{"items":["",42,"/a.cbz","/b.cbz"],"currentIndex":9.8}"#))
            .expect("valid nav");
        assert_eq!(nav.items, vec!["/a.cbz", "/b.cbz"]);
        assert_eq!(nav.current_index, 1);
        assert!(parse_book_navigation(Some("not-json")).is_none());
        assert_eq!(
            resolve_initial_page_index(&["dir\\01.png".into(), "dir/02.WEBP".into()], Some("other/02.webp")),
            1
        );
    }
}

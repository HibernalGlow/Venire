//! Inspector navigation. Images and URLs stay out of Crux snapshots.
use serde::{Deserialize, Serialize};
use std::collections::HashSet;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReaderDetailSidebarMode {
    DockedLeft,
    #[default]
    DockedRight,
    FloatingCenter,
    FullFloating,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReaderDetailBackAction {
    CloseMobileFullscreen,
    CollapseSidebar,
    CloseDetail,
    #[default]
    YieldToReader,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ReaderViewportSnapshot {
    pub page_index: usize,
    pub total_pages: usize,
    pub zoom: f64,
    pub pan_x: f64,
    pub pan_y: f64,
    pub rotation_deg: i32,
}

impl Default for ReaderViewportSnapshot {
    fn default() -> Self {
        Self {
            page_index: 0,
            total_pages: 1,
            zoom: 1.0,
            pan_x: 0.0,
            pan_y: 0.0,
            rotation_deg: 0,
        }
    }
}

impl ReaderViewportSnapshot {
    pub fn clamped(mut self) -> Self {
        self.total_pages = self.total_pages.max(1);
        self.page_index = self.page_index.min(self.total_pages.saturating_sub(1));
        self.zoom = clamp_reader_detail_zoom(self.zoom);
        if !self.pan_x.is_finite() {
            self.pan_x = 0.0;
        }
        if !self.pan_y.is_finite() {
            self.pan_y = 0.0;
        }
        self.rotation_deg = normalize_rotation_deg(self.rotation_deg);
        self
    }
}

pub fn clamp_reader_detail_zoom(zoom: f64) -> f64 {
    if !zoom.is_finite() {
        return 1.0;
    }
    ((zoom.clamp(0.5, 8.0)) * 100.0).round() / 100.0
}

pub fn normalize_rotation_deg(deg: i32) -> i32 {
    let m = deg % 360;
    if m < 0 { m + 360 } else { m }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ReaderDetailSession {
    pub open: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub saved_viewport: Option<ReaderViewportSnapshot>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub restored_viewport: Option<ReaderViewportSnapshot>,
    pub sidebar_mode: ReaderDetailSidebarMode,
    pub sidebar_expanded: bool,
    pub detail_zoom: f64,
    pub detail_rotation_deg: i32,
    pub bookmarked_ids: Vec<String>,
    pub last_back_action: ReaderDetailBackAction,
}

impl Default for ReaderDetailSession {
    fn default() -> Self {
        Self {
            open: false,
            saved_viewport: None,
            restored_viewport: None,
            sidebar_mode: ReaderDetailSidebarMode::DockedRight,
            sidebar_expanded: false,
            detail_zoom: 1.0,
            detail_rotation_deg: 0,
            bookmarked_ids: Vec::new(),
            last_back_action: ReaderDetailBackAction::YieldToReader,
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum ImageDetailEvent {
    Open {
        id: String,
        count: usize,
    },
    Resize {
        count: usize,
    },
    Select {
        index: i64,
    },
    ToggleTag {
        tag: String,
    },
    /// Start after installing the cover, only for a preview-capable online comic.
    PreviewStart {
        limit: usize,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        initial_page: Option<usize>,
    },
    PreviewBatch {
        request: u32,
        page: u32,
        pages: u32,
        ended: bool,
        keys: Vec<String>,
    },
    ReaderOpen {
        id: String,
        viewport: ReaderViewportSnapshot,
        #[serde(default)]
        bookmarked: bool,
    },
    ReaderTransform {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        zoom: Option<f64>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        rotation_deg: Option<i32>,
    },
    ReaderSidebar {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        mode: Option<ReaderDetailSidebarMode>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        expanded: Option<bool>,
    },
    ReaderToggleBookmark {
        image_id: String,
    },
    ReaderJumpToPage {
        page_index: usize,
    },
    ReaderBack {
        is_mobile: bool,
        #[serde(default)]
        collapse_before_close: bool,
    },
    ReaderClose,
    Close,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct ImageDetailView {
    pub id: String,
    pub count: usize,
    pub page: usize,
    pub preload: Vec<usize>,
    pub tags: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub preview: Option<PreviewWindow>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reader_session: Option<ReaderDetailSession>,
}

/// Only indices into the current plugin response cross back to the image cache.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct PreviewWindow {
    pub request: Option<u32>,
    pub added: Vec<usize>,
    /// A transferred detail can reopen before its selected slot has loaded.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pending_slot: Option<usize>,
}

#[derive(Debug, Clone, Default)]
pub struct ImageDetailState {
    view: ImageDetailView,
    seen: HashSet<String>,
    limit: usize,
    next: Option<u32>,
}

impl ImageDetailState {
    pub fn view(&self) -> &ImageDetailView {
        &self.view
    }

    fn append(&mut self, requested: u32, page: u32, pages: u32, ended: bool, keys: Vec<String>) {
        let view = &mut self.view;
        let preview = view.preview.get_or_insert_default();
        preview.request = None;
        preview.added.clear();
        for (index, key) in keys.into_iter().enumerate() {
            if view.count >= self.limit {
                break;
            }
            if !key.is_empty() && self.seen.insert(key) {
                preview.added.push(index);
                view.count += 1;
            }
        }
        // An empty, repeated or non-advancing batch must never cause a request loop.
        self.next = if ended
            || preview.added.is_empty()
            || page < requested
            || (pages > 0 && page >= pages)
            || view.count >= self.limit
        {
            None
        } else {
            page.checked_add(1)
        };
        if let Some(slot) = preview.pending_slot {
            if slot < view.count {
                view.page = slot;
                preview.pending_slot = None;
            } else if self.next.is_none() {
                preview.pending_slot = None;
            }
        }
    }

    pub fn apply(&mut self, event: ImageDetailEvent) -> bool {
        let is_batch = matches!(event, ImageDetailEvent::PreviewBatch { .. });
        let old = self.view.clone();
        match event {
            ImageDetailEvent::Open { id, count } => {
                *self = Self::default();
                self.view.id = id;
                self.view.count = count;
            }
            ImageDetailEvent::Close => *self = Self::default(),
            ImageDetailEvent::ReaderOpen {
                id,
                viewport,
                bookmarked,
            } => {
                let session = self.view.reader_session.get_or_insert_default();
                let preserved = if session.open {
                    session.saved_viewport.clone()
                } else {
                    None
                };
                session.open = true;
                session.sidebar_expanded = true;
                session.saved_viewport = Some(preserved.unwrap_or_else(|| viewport.clamped()));
                session.restored_viewport = None;
                session.detail_zoom = 1.0;
                session.detail_rotation_deg = 0;
                if bookmarked && !session.bookmarked_ids.contains(&id) {
                    session.bookmarked_ids.push(id.clone());
                }
                if self.view.id.is_empty() {
                    self.view.id = id;
                }
                return *self.view() != old;
            }
            ImageDetailEvent::ReaderTransform { zoom, rotation_deg } => {
                let Some(session) = self.view.reader_session.as_mut() else {
                    return false;
                };
                if let Some(z) = zoom {
                    session.detail_zoom = clamp_reader_detail_zoom(z);
                }
                if let Some(r) = rotation_deg {
                    session.detail_rotation_deg = normalize_rotation_deg(r);
                }
                return *self.view() != old;
            }
            ImageDetailEvent::ReaderSidebar { mode, expanded } => {
                let session = self.view.reader_session.get_or_insert_default();
                if let Some(m) = mode {
                    session.sidebar_mode = m;
                }
                if let Some(e) = expanded {
                    session.sidebar_expanded = e;
                }
                return *self.view() != old;
            }
            ImageDetailEvent::ReaderToggleBookmark { image_id } => {
                if image_id.trim().is_empty() {
                    return false;
                }
                let session = self.view.reader_session.get_or_insert_default();
                if let Some(pos) = session.bookmarked_ids.iter().position(|x| x == &image_id) {
                    session.bookmarked_ids.remove(pos);
                } else {
                    session.bookmarked_ids.push(image_id);
                }
                return *self.view() != old;
            }
            ImageDetailEvent::ReaderJumpToPage { page_index } => {
                let Some(session) = self.view.reader_session.as_mut() else {
                    return false;
                };
                if let Some(vp) = session.saved_viewport.as_mut() {
                    vp.page_index = page_index.min(vp.total_pages.saturating_sub(1));
                }
                return *self.view() != old;
            }
            ImageDetailEvent::ReaderBack {
                is_mobile,
                collapse_before_close,
            } => {
                let session = self.view.reader_session.get_or_insert_default();
                if !session.open {
                    session.last_back_action = ReaderDetailBackAction::YieldToReader;
                    session.restored_viewport = None;
                    return *self.view() != old;
                }
                if is_mobile {
                    session.restored_viewport = session.saved_viewport.take();
                    session.open = false;
                    session.sidebar_expanded = false;
                    session.detail_zoom = 1.0;
                    session.detail_rotation_deg = 0;
                    session.last_back_action = ReaderDetailBackAction::CloseMobileFullscreen;
                } else if collapse_before_close && session.sidebar_expanded {
                    session.sidebar_expanded = false;
                    session.restored_viewport = None;
                    session.last_back_action = ReaderDetailBackAction::CollapseSidebar;
                } else {
                    session.restored_viewport = session.saved_viewport.take();
                    session.open = false;
                    session.sidebar_expanded = false;
                    session.detail_zoom = 1.0;
                    session.detail_rotation_deg = 0;
                    session.last_back_action = ReaderDetailBackAction::CloseDetail;
                }
                return *self.view() != old;
            }
            ImageDetailEvent::ReaderClose => {
                let Some(session) = self.view.reader_session.as_mut() else {
                    return false;
                };
                if !session.open {
                    session.last_back_action = ReaderDetailBackAction::YieldToReader;
                    return *self.view() != old;
                }
                session.restored_viewport = session.saved_viewport.take();
                session.open = false;
                session.sidebar_expanded = false;
                session.detail_zoom = 1.0;
                session.detail_rotation_deg = 0;
                session.last_back_action = ReaderDetailBackAction::CloseDetail;
                return *self.view() != old;
            }
            _ if self.view.id.is_empty() => return false,
            ImageDetailEvent::Resize { count } => self.view.count = count,
            ImageDetailEvent::Select { index } => {
                self.view.page = index.max(0) as usize;
                if let Some(preview) = &mut self.view.preview {
                    preview.pending_slot = None;
                }
            }
            ImageDetailEvent::PreviewStart {
                limit,
                initial_page,
            } => {
                if self.view.preview.is_some() || limit <= self.view.count {
                    return false;
                }
                self.limit = limit;
                self.view.preview = Some(PreviewWindow {
                    pending_slot: initial_page.filter(|&i| i >= self.view.count && i < limit),
                    ..Default::default()
                });
                self.next = Some(1);
            }
            ImageDetailEvent::PreviewBatch {
                request,
                page,
                pages,
                ended,
                keys,
            } => {
                if self.view.preview.as_ref().and_then(|p| p.request) != Some(request) {
                    return false;
                }
                self.append(request, page, pages, ended, keys);
            }
            ImageDetailEvent::ToggleTag { tag } => {
                let tags = &mut self.view.tags;
                if let Some(i) = tags.iter().position(|t| t == &tag) {
                    tags.remove(i);
                } else if !tag.trim().is_empty() {
                    tags.push(tag);
                }
            }
        }
        let view = &mut self.view;
        if let Some(preview) = &mut view.preview {
            if !is_batch && view.page != old.page {
                preview.added.clear();
            }
            if preview.request.is_none()
                && (preview.pending_slot.is_some() || view.page >= view.count.saturating_sub(1))
            {
                preview.request = self.next.take();
            }
        }
        view.page = view.page.min(view.count.saturating_sub(1));
        view.preload = [0, 1, -1, 2, -2, 3, -3]
            .into_iter()
            .filter_map(|offset| view.page.checked_add_signed(offset))
            .filter(|&i| i < view.count)
            .collect();
        *view != old
    }
}

#[cfg(test)]
mod tests {
    use super::ImageDetailEvent::*;
    use crate::{VenireEvent, VenireStateRuntime};

    #[test]
    fn image_detail_preserves_slots_and_resets_on_reopen() {
        let rt = VenireStateRuntime::buffered();
        let send = |event| {
            rt.dispatch(VenireEvent::ImageDetail(event)).unwrap();
            rt.view().data.image_detail
        };
        let open = Open {
            id: "pixiv:12".into(),
            count: 9,
        };
        assert_eq!(send(open.clone()).preload, [0, 1, 2, 3]);
        assert_eq!(send(Select { index: 4 }).preload, [4, 5, 3, 6, 2, 7, 1]);
        assert_eq!(send(Select { index: 99 }).page, 8);
        assert_eq!(send(Resize { count: 2 }).page, 1);
        assert_eq!(send(ToggleTag { tag: "sky".into() }).tags, ["sky"]);
        assert_eq!(
            send(open),
            super::ImageDetailView {
                id: "pixiv:12".into(),
                count: 9,
                preload: vec![0, 1, 2, 3],
                ..Default::default()
            }
        );
        assert!(send(Resize { count: 0 }).preload.is_empty());
        send(Close);
        assert!(send(Select { index: 1 }).id.is_empty());
    }
}

#[cfg(test)]
mod preview_tests {
    use super::ImageDetailEvent::*;
    use crate::{VenireEvent, VenireStateRuntime};

    #[test]
    fn image_detail_preview_preserves_cover_deduplicates_and_stops_on_stalls() {
        let rt = VenireStateRuntime::buffered();
        let send = |event| {
            rt.dispatch(VenireEvent::ImageDetail(event)).unwrap();
            rt.view().data.image_detail
        };
        let open = Open {
            id: "breeze:a:1".into(),
            count: 1,
        };
        let batch = |request, page, keys: &[&str]| PreviewBatch {
            request,
            page,
            pages: 4,
            ended: false,
            keys: keys.iter().map(|s| s.to_string()).collect(),
        };
        send(open.clone());
        assert_eq!(
            send(PreviewStart {
                limit: 200,
                initial_page: None
            })
            .preview
            .unwrap()
            .request,
            Some(1)
        );
        let first = send(batch(1, 1, &["a", "b", "a", "", "c", "d"]));
        assert_eq!(first.count, 5);
        assert_eq!(first.preload, [0, 1, 2, 3]);
        assert_eq!(first.preview.unwrap().added, [0, 1, 4, 5]);
        assert_eq!(send(Select { index: 3 }).preview.unwrap().request, None);
        assert_eq!(send(Select { index: 4 }).preview.unwrap().request, Some(2));
        let revision = rt.view().revision;
        send(batch(1, 1, &["stale"]));
        assert_eq!(rt.view().revision, revision);
        send(Select { index: 1 });
        let more = send(batch(2, 2, &["d", "e"]));
        assert_eq!((more.page, more.count), (1, 6));
        assert_eq!(more.preview.unwrap().added, [1]);
        assert_eq!(send(Select { index: 5 }).preview.unwrap().request, Some(3));
        assert_eq!(
            send(batch(3, 3, &["d", "e"])).preview.unwrap().request,
            None
        );
        assert!(send(Close).preview.is_none());
        send(open);
        send(PreviewStart {
            limit: 3,
            initial_page: None,
        });
        let capped = send(batch(1, 1, &["a", "b", "c"]));
        assert_eq!(capped.count, 3);
        assert_eq!(send(Select { index: 2 }).preview.unwrap().request, None);
    }

    #[test]
    fn image_detail_transferred_slot_waits_for_its_batch_unless_the_user_moves() {
        for moved in [false, true] {
            let mut state = super::ImageDetailState::default();
            state.apply(Open {
                id: "comic".into(),
                count: 1,
            });
            state.apply(PreviewStart {
                limit: 20,
                initial_page: Some(3),
            });
            let batch = |n| PreviewBatch {
                request: n,
                page: n,
                pages: 3,
                ended: false,
                keys: vec![format!("{n}a"), format!("{n}b")],
            };
            state.apply(batch(1));
            assert_eq!(state.view().page, 0);
            assert_eq!(state.view().preview.as_ref().unwrap().request, Some(2));
            if moved {
                state.apply(Select { index: 1 });
            }
            state.apply(batch(2));
            assert_eq!(state.view().page, if moved { 1 } else { 3 });
            let preview = state.view().preview.as_ref().unwrap();
            assert_eq!(preview.pending_slot, None);
            assert_eq!(preview.request, None);
        }
    }
}


#[cfg(test)]
mod reader_session_tests {
    use super::ImageDetailEvent::*;
    use super::{
        ReaderDetailBackAction, ReaderDetailSidebarMode, ReaderViewportSnapshot,
    };
    use crate::{VenireEvent, VenireStateRuntime};

    #[test]
    fn reader_detail_session_handles_desktop_modes_transforms_and_mobile_predictive_back() {
        let rt = VenireStateRuntime::buffered();
        let send = |event| {
            rt.dispatch(VenireEvent::ImageDetail(event)).unwrap();
            rt.view().data.image_detail
        };

        // 1. Open from Reader page 3/12 at zoom 2.25, pan (12, -8), rotation -90 -> 270
        let opened = send(ReaderOpen {
            id: "p-03".into(),
            viewport: ReaderViewportSnapshot {
                page_index: 2,
                total_pages: 12,
                zoom: 2.25,
                pan_x: 12.0,
                pan_y: -8.0,
                rotation_deg: -90,
            },
            bookmarked: true,
        });
        let session = opened.reader_session.unwrap();
        assert!(session.open);
        assert!(session.sidebar_expanded);
        assert_eq!(session.sidebar_mode, ReaderDetailSidebarMode::DockedRight);
        assert_eq!(session.bookmarked_ids, vec!["p-03"]);
        let vp = session.saved_viewport.unwrap();
        assert_eq!(vp.page_index, 2);
        assert_eq!(vp.zoom, 2.25);
        assert_eq!(vp.rotation_deg, 270);

        // 2. Transform clamps zoom and normalizes rotation
        let tx = send(ReaderTransform {
            zoom: Some(99.0),
            rotation_deg: Some(450),
        })
        .reader_session
        .unwrap();
        assert_eq!(tx.detail_zoom, 8.0);
        assert_eq!(tx.detail_rotation_deg, 90);

        // 3. Desktop sidebar modes + collapse-before-close back chain
        let mode_swapped = send(ReaderSidebar {
            mode: Some(ReaderDetailSidebarMode::FloatingCenter),
            expanded: None,
        })
        .reader_session
        .unwrap();
        assert_eq!(
            mode_swapped.sidebar_mode,
            ReaderDetailSidebarMode::FloatingCenter
        );
        let collapsed = send(ReaderBack {
            is_mobile: false,
            collapse_before_close: true,
        })
        .reader_session
        .unwrap();
        assert!(collapsed.open);
        assert!(!collapsed.sidebar_expanded);
        assert_eq!(
            collapsed.last_back_action,
            ReaderDetailBackAction::CollapseSidebar
        );
        assert!(collapsed.restored_viewport.is_none());

        // 4. Jump to page clamps to total_pages - 1, then close restores updated viewport
        let jumped = send(ReaderJumpToPage { page_index: 99 })
            .reader_session
            .unwrap();
        assert_eq!(jumped.saved_viewport.unwrap().page_index, 11);
        let closed = send(ReaderBack {
            is_mobile: false,
            collapse_before_close: true,
        })
        .reader_session
        .unwrap();
        assert!(!closed.open);
        assert_eq!(closed.last_back_action, ReaderDetailBackAction::CloseDetail);
        assert_eq!(closed.restored_viewport.unwrap().page_index, 11);

        // 5. Back when already closed yields to reader
        let yielded = send(ReaderBack {
            is_mobile: true,
            collapse_before_close: false,
        })
        .reader_session
        .unwrap();
        assert_eq!(yielded.last_back_action, ReaderDetailBackAction::YieldToReader);

        // 6. Mobile fullscreen Predictive Back closes immediately & restores exact viewport
        send(ReaderOpen {
            id: "p-05".into(),
            viewport: ReaderViewportSnapshot {
                page_index: 4,
                total_pages: 10,
                zoom: 1.75,
                pan_x: -4.0,
                pan_y: 6.0,
                rotation_deg: 0,
            },
            bookmarked: false,
        });
        let toggled = send(ReaderToggleBookmark {
            image_id: "p-05".into(),
        })
        .reader_session
        .unwrap();
        assert!(toggled.bookmarked_ids.contains(&"p-05".into()));

        let mob_back = send(ReaderBack {
            is_mobile: true,
            collapse_before_close: true,
        })
        .reader_session
        .unwrap();
        assert!(!mob_back.open);
        assert_eq!(
            mob_back.last_back_action,
            ReaderDetailBackAction::CloseMobileFullscreen
        );
        let restored = mob_back.restored_viewport.unwrap();
        assert_eq!((restored.page_index, restored.zoom, restored.pan_x), (4, 1.75, -4.0));
    }
}

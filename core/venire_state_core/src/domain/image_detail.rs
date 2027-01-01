//! Inspector navigation. Images and URLs stay out of Crux snapshots.
use serde::{Deserialize, Serialize};
use std::collections::HashSet;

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

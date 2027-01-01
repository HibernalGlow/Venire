//! Synchronous projection for GPUI. Those hosts do not mount GpuRenderer.
//! Keep one ReaderCore and the same source-index semantics as the GPU viewport.
use super::*;
use crate::{Command, Page, controls::Sort};
use rossi_reader_engine::{
    layout,
    sorting::{PageOrder, SortMode},
};

impl ReaderCore {
    pub(crate) fn open_images(&mut self, id: u32, pages: &[Page], requested: usize) {
        self.on_session_opened(id);
        self.standalone_pages = pages.iter().map(|p| p.standalone).collect();
        self.image_names = pages.iter().map(|p| p.display_name().to_owned()).collect();
        let page = requested.min(pages.len() - 1);
        self.on_viewport_load_state(id, ReaderLoadState::Ready, page, page, pages.len());
    }

    pub(crate) fn image_order(names: &[String], sort: ReaderSort) -> Vec<usize> {
        match sort {
            ReaderSort::Original => Vec::new(),
            ReaderSort::Reverse => (0..names.len()).rev().collect(),
            ReaderSort::Name | ReaderSort::NameDesc => {
                let mut indices = PageOrder::new(names, SortMode::Natural).indices().to_vec();
                if sort == ReaderSort::NameDesc {
                    indices.reverse();
                }
                if indices.iter().copied().eq(0..names.len()) {
                    indices.clear();
                }
                indices
            }
        }
    }

    pub(crate) fn image_order_for(
        names: &[String],
        subset: Option<&[usize]>,
        sort: ReaderSort,
    ) -> Vec<usize> {
        let Some(subset) = subset else {
            return Self::image_order(names, sort);
        };
        match sort {
            ReaderSort::Original => subset.to_vec(),
            ReaderSort::Reverse => subset.iter().rev().copied().collect(),
            ReaderSort::Name | ReaderSort::NameDesc => {
                let subset_names: Vec<String> = subset
                    .iter()
                    .filter_map(|&i| names.get(i).cloned())
                    .collect();
                let mut indices: Vec<usize> = PageOrder::new(&subset_names, SortMode::Natural)
                    .indices()
                    .iter()
                    .map(|&pos| subset[pos])
                    .collect();
                if sort == ReaderSort::NameDesc {
                    indices.reverse();
                }
                indices
            }
        }
    }

    #[cfg(feature = "image-viewport")]
    pub(crate) fn local_pages(
        &mut self,
        id: u32,
        names: Vec<String>,
        requested: usize,
        order: Vec<usize>,
        matched: Option<Vec<usize>>,
    ) -> bool {
        if self.session() != id || names.is_empty() {
            return false;
        }
        let count = matched.as_ref().map_or(names.len(), Vec::len);
        if count == 0 {
            return false;
        }
        self.image_names = names;
        let source_page = if let Some(sub) = matched.as_deref() {
            if sub.contains(&requested) {
                requested
            } else {
                sub[0]
            }
        } else {
            requested.min(count - 1)
        };
        self.matched_indices = matched;
        let mut next = self.model.clone();
        next.load_state = ReaderLoadState::Ready;
        next.page_count = count;
        next.source_page = source_page;
        next.page = order
            .iter()
            .position(|&p| p == next.source_page)
            .unwrap_or_else(|| next.source_page.min(count - 1));
        next.order = order;
        next.last_error = None;
        self.commit(next)
    }

    pub(super) fn project_spread(&self, mut next: ReaderViewModel) -> ReaderViewModel {
        if !self.image_names.is_empty() && next.page_count > 0 {
            next.image_pages = self
                .spread(&next)
                .into_iter()
                .map(|i| next.order.get(i).copied().unwrap_or(i))
                .collect();
        }
        next
    }

    fn spread(&self, view: &ReaderViewModel) -> Vec<usize> {
        if view.mode != ReaderMode::Double {
            return vec![view.page];
        }
        let mut spec = layout::Layout::default();
        spec.spread = view.mode == ReaderMode::Double;
        spec.rtl = view.direction == ReaderDirection::Rtl;
        layout::spread(spec, view.page, view.page_count, |i| {
            let original = view.order.get(i).copied().unwrap_or(i);
            self.standalone_pages
                .get(original)
                .copied()
                .unwrap_or(false)
        })
    }

    pub(crate) fn image_command(&mut self, cmd: Command) -> bool {
        if self.model.image_pages.is_empty() {
            return false;
        }
        let mut view = self.model.clone();
        let last = view.page_count - 1;
        view.page = match cmd {
            Command::Go(index) => index.min(last),
            Command::Next => self
                .spread(&view)
                .into_iter()
                .max()
                .and_then(|n| (n < last).then_some(n + 1))
                .unwrap_or(view.page),
            Command::Prev => self
                .spread(&view)
                .into_iter()
                .min()
                .unwrap_or(view.page)
                .saturating_sub(1),
            Command::Sort(sort) => {
                view.order = Self::image_order_for(
                    &self.image_names,
                    self.matched_indices.as_deref(),
                    match sort {
                        Sort::Original => ReaderSort::Original,
                        Sort::Name => ReaderSort::Name,
                        Sort::Descending => ReaderSort::NameDesc,
                        Sort::Reverse => ReaderSort::Reverse,
                    },
                );
                view.order
                    .iter()
                    .position(|&n| n == view.source_page)
                    .unwrap_or(0)
            }
            // The public facade already applies settings to ReaderCore.
            _ => return true,
        };
        view.source_page = view.order.get(view.page).copied().unwrap_or(view.page);
        self.commit(view);
        true
    }
}

#[test]
fn image_projection_preserves_source_across_sort_spread_and_reopen() {
    let mut core = ReaderCore::new();
    let pages: Vec<_> = (0..5)
        .map(|i| Page {
            src: format!("/{i}.png"),
            thumbnail_url: None,
            original_name: None,
            headers: Default::default(),
            standalone: false,
        })
        .collect();
    core.open_images(1, &pages, 0);
    assert_eq!(core.model.image_pages, [0]);
    core.image_command(Command::Next);
    assert_eq!(core.model.source_page, 1);
    core.image_command(Command::Sort(Sort::Reverse));
    assert_eq!(core.model.page, 3);
    assert_eq!(core.model.image_pages, [1]);
    core.set_mode(ReaderMode::Double);
    let mut spread = core.model.image_pages.clone();
    assert_eq!(spread.len(), 2);
    core.set_direction(ReaderDirection::Rtl);
    spread.reverse();
    assert_eq!(core.model.image_pages, spread);
    core.on_closed();
    assert!(!core.image_command(Command::Next));
    core.open_images(2, &pages, 100);
    assert_eq!(core.model.image_pages, [4]);
    core.image_command(Command::Prev);
    assert_eq!(core.model.image_pages, [3]);
}

#[test]
fn mixed_spread_never_skips_video() {
    let mut core = ReaderCore::new();
    let pages: Vec<_> = (0..5)
        .map(|i| Page {
            src: format!("/{i}"),
            thumbnail_url: None,
            original_name: None,
            headers: Default::default(),
            standalone: i == 2,
        })
        .collect();
    core.open_images(1, &pages, 1);
    core.set_mode(ReaderMode::Double);
    assert_eq!(core.model.image_pages, [1]);
    core.image_command(Command::Next);
    assert_eq!(core.model.image_pages, [2]);
    core.image_command(Command::Next);
    assert_eq!(core.model.image_pages, [3, 4]);
    core.image_command(Command::Prev);
    assert_eq!(core.model.image_pages, [2]);
}

#[cfg(feature = "image-viewport")]
#[test]
fn matched_subset_preserves_source_indices_across_navigation_and_sort() {
    let names = vec![
        "a/010.png".to_string(),
        "a/002.png".to_string(),
        "a/001.png".to_string(),
        "a/020.png".to_string(),
    ];
    let matched = crate::session::filter_matched_indices(
        names.iter().map(String::as_str),
        Some(&["001.png".to_string(), "020.png".to_string()]),
    )
    .expect("basename fallback should match");
    assert_eq!(matched, vec![2, 3]);

    let mut core = ReaderCore::new();
    core.on_session_opened(1);
    let order = ReaderCore::image_order_for(&names, Some(&matched), ReaderSort::Original);
    assert!(core.local_pages(1, names, 3, order, Some(matched)));
    assert_eq!(core.model.page_count, 2);
    assert_eq!(core.model.page, 1);
    assert_eq!(core.model.source_page, 3);
    assert_eq!(core.model.image_pages, [3]);

    core.image_command(Command::Sort(Sort::Reverse));
    assert_eq!(core.model.order, vec![3, 2]);
    assert_eq!(core.model.page, 0);
    assert_eq!(core.model.source_page, 3);
    core.image_command(Command::Next);
    assert_eq!(core.model.source_page, 2);
    assert_eq!(core.model.image_pages, [2]);
}

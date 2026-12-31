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
        self.image_names = pages
            .iter()
            .map(|p| {
                p.src
                    .split(['?', '#'])
                    .next()
                    .unwrap_or_default()
                    .rsplit('/')
                    .next()
                    .unwrap_or_default()
                    .to_owned()
            })
            .collect();
        let page = requested.min(pages.len() - 1);
        self.on_viewport_load_state(id, ReaderLoadState::Ready, page, page, pages.len());
    }

    #[cfg(feature = "image-viewport")]
    pub(crate) fn local_pages(&mut self, id: u32, names: Vec<String>, requested: usize) -> bool {
        if self.session() != id || names.is_empty() {
            return false;
        }
        let count = names.len();
        self.image_names = names;
        let page = requested.min(count - 1);
        self.on_viewport_load_state(id, ReaderLoadState::Ready, page, page, count)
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
                let order = PageOrder::new(
                    &self.image_names,
                    match sort {
                        Sort::Original => SortMode::Source,
                        Sort::Reverse => SortMode::Reverse,
                        Sort::Name | Sort::Descending => SortMode::Natural,
                    },
                );
                view.order = order.indices().to_vec();
                if sort == Sort::Descending {
                    view.order.reverse();
                }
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

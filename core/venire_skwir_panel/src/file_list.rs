// Venire Task 3.5: Virtualized file list view-model with natural numeric sort,
// visible-range clipping window, and keyboard navigation.
// GPL-3.0-or-later.
use std::cmp::Ordering;
use std::ops::Range;

use venire_skwir_core::{EntryId, EntryKind, PickerSession};

/// Display sort direction for the virtualized file list.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SortOrder {
    NaturalAsc,
    NaturalDesc,
}

/// One projected row in the virtualized list.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ListRow {
    pub id: EntryId,
    pub snapshot_index: usize,
    pub display_name: String,
    pub kind: EntryKind,
    pub selected: bool,
}

/// Virtualization and clipping parameters for a panel list viewport.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ViewportClip {
    pub width_px: u32,
    pub height_px: u32,
    pub row_height_px: u32,
    pub scroll_offset_px: u32,
    pub overscan_rows: usize,
}

impl ViewportClip {
    pub fn new(width_px: u32, height_px: u32, row_height_px: u32) -> Self {
        Self {
            width_px,
            height_px,
            row_height_px: row_height_px.max(1),
            scroll_offset_px: 0,
            overscan_rows: 2,
        }
    }

    pub fn visible_capacity(&self) -> usize {
        if self.height_px == 0 {
            return 0;
        }
        (self.height_px.div_ceil(self.row_height_px)) as usize
    }

    /// Exact row index range `[start..end)` that must be rendered / hydrated inside the clip bounds.
    pub fn visible_range(&self, total_rows: usize) -> Range<usize> {
        if total_rows == 0 || self.height_px == 0 || self.width_px == 0 {
            return 0..0;
        }
        let first = (self.scroll_offset_px / self.row_height_px) as usize;
        let visible_count = self.visible_capacity().max(1);
        let start = first.saturating_sub(self.overscan_rows).min(total_rows);
        let end = first
            .saturating_add(visible_count)
            .saturating_add(self.overscan_rows)
            .min(total_rows);
        start..end
    }
}

/// Keyboard navigation primitives for the virtualized list.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ListNavKey {
    Up,
    Down,
    PageUp,
    PageDown,
    Home,
    End,
}

/// Virtualized list state bound to [`PickerSession`] without duplicating file-system truth.
#[derive(Debug, Clone)]
pub struct FileListViewModel {
    sort_order: SortOrder,
    viewport: ViewportClip,
    rows: Vec<ListRow>,
    cursor_id: Option<EntryId>,
}

impl FileListViewModel {
    pub fn new(viewport: ViewportClip) -> Self {
        Self {
            sort_order: SortOrder::NaturalAsc,
            viewport,
            rows: Vec::new(),
            cursor_id: None,
        }
    }

    pub fn sort_order(&self) -> SortOrder {
        self.sort_order
    }

    pub fn viewport(&self) -> ViewportClip {
        self.viewport
    }

    pub fn set_viewport(&mut self, viewport: ViewportClip) {
        self.viewport = viewport;
        self.clamp_scroll();
    }

    pub fn set_scroll_offset(&mut self, offset_px: u32) {
        self.viewport.scroll_offset_px = offset_px;
        self.clamp_scroll();
    }

    pub fn set_sort_order(&mut self, order: SortOrder, session: &PickerSession) {
        self.sort_order = order;
        self.sync_from_session(session);
    }

    pub fn rows(&self) -> &[ListRow] {
        &self.rows
    }

    pub fn visible_range(&self) -> Range<usize> {
        self.viewport.visible_range(self.rows.len())
    }

    pub fn visible_rows(&self) -> &[ListRow] {
        let range = self.visible_range();
        &self.rows[range]
    }

    pub fn cursor_id(&self) -> Option<EntryId> {
        self.cursor_id
    }

    pub fn cursor_index(&self) -> Option<usize> {
        let id = self.cursor_id?;
        self.rows.iter().position(|r| r.id == id)
    }

    pub fn active_row(&self) -> Option<&ListRow> {
        let idx = self.cursor_index()?;
        self.rows.get(idx)
    }

    /// Rebuild projected rows from `session`, preserving the cursor anchor whenever still present.
    pub fn sync_from_session(&mut self, session: &PickerSession) {
        let selected_ids = session.selected_ids();
        let mut projected: Vec<ListRow> = session
            .visible_entries()
            .into_iter()
            .map(|(snapshot_index, entry)| ListRow {
                id: entry.id(),
                snapshot_index,
                display_name: entry.name().to_string_lossy().into_owned(),
                kind: entry.kind(),
                selected: selected_ids.contains(&entry.id()),
            })
            .collect();

        let order = self.sort_order;
        projected.sort_by(|a, b| compare_rows(a, b, order));
        self.rows = projected;

        let anchor_alive = self
            .cursor_id
            .is_some_and(|id| self.rows.iter().any(|r| r.id == id));
        if !anchor_alive {
            self.cursor_id = self.rows.first().map(|r| r.id);
        }
        self.clamp_scroll();
    }

    /// Move keyboard cursor and auto-scroll viewport so the active row remains inside clip bounds.
    pub fn move_cursor(&mut self, key: ListNavKey) -> Option<EntryId> {
        if self.rows.is_empty() {
            self.cursor_id = None;
            return None;
        }
        let last = self.rows.len() - 1;
        let current = self.cursor_index().unwrap_or(0);
        let page = self.viewport.visible_capacity().max(1);
        let next = match key {
            ListNavKey::Up => current.saturating_sub(1),
            ListNavKey::Down => (current + 1).min(last),
            ListNavKey::PageUp => current.saturating_sub(page),
            ListNavKey::PageDown => (current + page).min(last),
            ListNavKey::Home => 0,
            ListNavKey::End => last,
        };
        self.cursor_id = Some(self.rows[next].id);
        self.reveal_index(next);
        self.cursor_id
    }

    fn reveal_index(&mut self, idx: usize) {
        if self.viewport.height_px == 0 {
            return;
        }
        let row_h = self.viewport.row_height_px;
        let row_top = (idx as u32).saturating_mul(row_h);
        let row_bottom = row_top.saturating_add(row_h);
        let view_top = self.viewport.scroll_offset_px;
        let view_bottom = view_top.saturating_add(self.viewport.height_px);
        if row_top < view_top {
            self.viewport.scroll_offset_px = row_top;
        } else if row_bottom > view_bottom {
            self.viewport.scroll_offset_px = row_bottom.saturating_sub(self.viewport.height_px);
        }
        self.clamp_scroll();
    }

    fn clamp_scroll(&mut self) {
        let total_height = (self.rows.len() as u32).saturating_mul(self.viewport.row_height_px);
        let max_scroll = total_height.saturating_sub(self.viewport.height_px);
        if self.viewport.scroll_offset_px > max_scroll {
            self.viewport.scroll_offset_px = max_scroll;
        }
    }
}

fn compare_rows(a: &ListRow, b: &ListRow, order: SortOrder) -> Ordering {
    let dir_a = a.kind == EntryKind::Directory;
    let dir_b = b.kind == EntryKind::Directory;
    if dir_a != dir_b {
        return if dir_a { Ordering::Less } else { Ordering::Greater };
    }
    let cmp = natural_cmp(&a.display_name, &b.display_name);
    match order {
        SortOrder::NaturalAsc => cmp,
        SortOrder::NaturalDesc => cmp.reverse(),
    }
}

/// Natural numeric + case-insensitive ASCII comparator (`page2.png` < `page10.png`).
pub fn natural_cmp(a: &str, b: &str) -> Ordering {
    let mut ia = a.as_bytes().iter().copied().peekable();
    let mut ib = b.as_bytes().iter().copied().peekable();

    loop {
        match (ia.peek().copied(), ib.peek().copied()) {
            (None, None) => return a.cmp(b),
            (None, Some(_)) => return Ordering::Less,
            (Some(_), None) => return Ordering::Greater,
            (Some(ca), Some(cb)) if ca.is_ascii_digit() && cb.is_ascii_digit() => {
                let na = take_digits(&mut ia);
                let nb = take_digits(&mut ib);
                let ord = na.cmp(&nb);
                if ord != Ordering::Equal {
                    return ord;
                }
            }
            (Some(ca), Some(cb)) => {
                ia.next();
                ib.next();
                let ord = ca.to_ascii_lowercase().cmp(&cb.to_ascii_lowercase());
                if ord != Ordering::Equal {
                    return ord;
                }
            }
        }
    }
}

fn take_digits(iter: &mut std::iter::Peekable<std::iter::Copied<std::slice::Iter<'_, u8>>>) -> u128 {
    let mut acc: u128 = 0;
    while let Some(&b) = iter.peek() {
        if !b.is_ascii_digit() {
            break;
        }
        iter.next();
        acc = acc.saturating_mul(10).saturating_add((b - b'0') as u128);
    }
    acc
}

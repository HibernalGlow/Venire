// Venire Task 3.5: Co-window GPUI panel host controller managing focus ownership,
// preview overlay, clipping, back/Escape stack, generation guards, and clean release.
// GPL-3.0-or-later.
use std::path::PathBuf;

use venire_skwir_core::{Entry, EntryId, PickerError, PickerReply, PickerRequest, PickerSession};

use crate::address_bar::{AddressBarError, AddressBarState};
use crate::file_list::{FileListViewModel, ListNavKey, SortOrder, ViewportClip};

/// Opaque focus handle owned by the host window (GPUI FocusHandle or AppKit NSResponder token).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct FocusToken(pub u64);

/// Host-level side effect emitted by [`SkwirPanelController`] — never closes the host window.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PanelAction {
    None,
    PreviewChanged(Option<EntryId>),
    AddressEditCancelled,
    Navigated(PathBuf),
    Settled {
        generation: u64,
        reply: PickerReply,
        restore_focus: FocusToken,
    },
}

/// Errors emitted by [`SkwirPanelController`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PanelError {
    Released,
    Unfocused,
    StaleGeneration { expected: u64, actual: u64 },
    AddressBar(AddressBarError),
    Picker(PickerError),
}

impl From<AddressBarError> for PanelError {
    fn from(value: AddressBarError) -> Self {
        Self::AddressBar(value)
    }
}

impl From<PickerError> for PanelError {
    fn from(value: PickerError) -> Self {
        Self::Picker(value)
    }
}

/// Co-window panel controller pairing [`AddressBarState`], [`FileListViewModel`],
/// and [`PickerSession`] under a single host event loop and focus lifecycle.
pub struct SkwirPanelController {
    generation: u64,
    host_focus: FocusToken,
    panel_focused: bool,
    released: bool,
    preview_entry: Option<EntryId>,
    address_bar: AddressBarState,
    list: FileListViewModel,
    picker: PickerSession,
}

impl SkwirPanelController {
    pub fn mount(
        generation: u64,
        host_focus: FocusToken,
        authorized_root: impl Into<PathBuf>,
        current_path: impl Into<PathBuf>,
        viewport: ViewportClip,
        request: PickerRequest,
        entries: Vec<Entry>,
    ) -> Self {
        let picker = PickerSession::new(request, entries);
        let mut list = FileListViewModel::new(viewport);
        list.sync_from_session(&picker);
        Self {
            generation,
            host_focus,
            panel_focused: true,
            released: false,
            preview_entry: None,
            address_bar: AddressBarState::new(authorized_root, current_path),
            list,
            picker,
        }
    }

    pub fn generation(&self) -> u64 {
        self.generation
    }

    pub fn is_focused(&self) -> bool {
        self.panel_focused && !self.released
    }

    pub fn is_released(&self) -> bool {
        self.released
    }

    pub fn preview_entry(&self) -> Option<EntryId> {
        self.preview_entry
    }

    pub fn address_bar(&self) -> &AddressBarState {
        &self.address_bar
    }

    pub fn list(&self) -> &FileListViewModel {
        &self.list
    }

    pub fn picker(&self) -> &PickerSession {
        &self.picker
    }

    pub fn set_focus(&mut self, focused: bool) {
        if !self.released {
            self.panel_focused = focused;
        }
    }

    pub fn set_viewport(&mut self, generation: u64, viewport: ViewportClip) -> Result<(), PanelError> {
        self.guard_generation(generation)?;
        self.list.set_viewport(viewport);
        Ok(())
    }

    pub fn set_sort_order(&mut self, generation: u64, order: SortOrder) -> Result<(), PanelError> {
        self.guard_generation(generation)?;
        self.list.set_sort_order(order, &self.picker);
        Ok(())
    }

    pub fn set_filter(&mut self, generation: u64, query: &str) -> Result<(), PanelError> {
        self.guard_generation(generation)?;
        self.picker.set_filter(query)?;
        self.list.sync_from_session(&self.picker);
        if let Some(preview) = self.preview_entry
            && !self.list.rows().iter().any(|r| r.id == preview)
        {
            self.preview_entry = None;
        }
        Ok(())
    }

    pub fn navigate_key(&mut self, generation: u64, key: ListNavKey) -> Result<Option<EntryId>, PanelError> {
        self.guard_interactive(generation)?;
        let active = self.list.move_cursor(key);
        if self.preview_entry.is_some() {
            self.preview_entry = active;
        }
        Ok(active)
    }

    pub fn toggle_preview(&mut self, generation: u64) -> Result<PanelAction, PanelError> {
        self.guard_interactive(generation)?;
        if self.preview_entry.is_some() {
            self.preview_entry = None;
        } else {
            self.preview_entry = self.list.cursor_id();
        }
        Ok(PanelAction::PreviewChanged(self.preview_entry))
    }

    pub fn begin_address_edit(&mut self, generation: u64) -> Result<(), PanelError> {
        self.guard_interactive(generation)?;
        self.address_bar.begin_edit();
        Ok(())
    }

    pub fn update_address_draft(&mut self, generation: u64, text: &str) -> Result<(), PanelError> {
        self.guard_interactive(generation)?;
        self.address_bar.update_draft(text);
        Ok(())
    }

    pub fn commit_address_edit(&mut self, generation: u64) -> Result<PanelAction, PanelError> {
        self.guard_interactive(generation)?;
        let target = self.address_bar.commit_edit()?;
        self.preview_entry = None;
        Ok(PanelAction::Navigated(target))
    }

    pub fn select_active(&mut self, generation: u64) -> Result<(), PanelError> {
        self.guard_interactive(generation)?;
        if let Some(id) = self.list.cursor_id() {
            self.picker.select(id)?;
            self.list.sync_from_session(&self.picker);
        }
        Ok(())
    }

    pub fn confirm(&mut self, generation: u64) -> Result<PanelAction, PanelError> {
        self.guard_interactive(generation)?;
        if self.picker.selected_ids().is_empty()
            && let Some(id) = self.list.cursor_id()
        {
            self.picker.select(id)?;
            self.list.sync_from_session(&self.picker);
        }
        let reply = self.picker.confirm()?;
        let restore_focus = self.release();
        Ok(PanelAction::Settled {
            generation,
            reply,
            restore_focus,
        })
    }

    /// Back/Escape priority stack (`design.md` 6.2):
    /// 1. Close preview if open
    /// 2. Cancel address-bar inline edit if active
    /// 3. Cancel picker session (once-only) and restore host focus
    pub fn handle_escape(&mut self, generation: u64) -> Result<PanelAction, PanelError> {
        self.guard_interactive(generation)?;
        if self.preview_entry.take().is_some() {
            return Ok(PanelAction::PreviewChanged(None));
        }
        if self.address_bar.cancel_edit() {
            return Ok(PanelAction::AddressEditCancelled);
        }
        let reply = self.picker.cancel()?;
        let restore_focus = self.release();
        Ok(PanelAction::Settled {
            generation,
            reply,
            restore_focus,
        })
    }

    /// Dispatch a keyboard shortcut through the same admission gate as `PickerSession`.
    pub fn dispatch_shortcut(&mut self, generation: u64, shortcut: &str) -> Result<PanelAction, PanelError> {
        self.guard_interactive(generation)?;
        let normalized = shortcut.trim().to_ascii_lowercase();
        if normalized == "escape" || normalized == "esc" {
            return self.handle_escape(generation);
        }
        if normalized == "enter" || normalized == "return" {
            return self.confirm(generation);
        }
        match self.picker.dispatch_shortcut(shortcut)? {
            Some(reply) => {
                let restore_focus = self.release();
                Ok(PanelAction::Settled {
                    generation,
                    reply,
                    restore_focus,
                })
            }
            None => {
                self.list.sync_from_session(&self.picker);
                Ok(PanelAction::None)
            }
        }
    }

    /// Release panel UI state and return the saved [`FocusToken`] to restore to the host window.
    pub fn release(&mut self) -> FocusToken {
        self.released = true;
        self.panel_focused = false;
        self.preview_entry = None;
        self.address_bar.cancel_edit();
        self.host_focus
    }

    fn guard_generation(&self, generation: u64) -> Result<(), PanelError> {
        if self.released {
            return Err(PanelError::Released);
        }
        if generation != self.generation {
            return Err(PanelError::StaleGeneration {
                expected: self.generation,
                actual: generation,
            });
        }
        Ok(())
    }

    fn guard_interactive(&self, generation: u64) -> Result<(), PanelError> {
        self.guard_generation(generation)?;
        if !self.panel_focused {
            return Err(PanelError::Unfocused);
        }
        Ok(())
    }
}

// Venire Task 3.4: Windowless Skwir-aligned picker session with request validation,
// filtering, multi-image selection ordering, command admission, shortcut gating,
// and once-only reply semantics.
// GPL-3.0-or-later.
use std::collections::HashSet;

use crate::{Entry, EntryId, EntryKind};

/// Selection mode requested by the caller.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PickerMode {
    SingleFile,
    SingleDirectory,
    MultiImage,
}

/// Logical commands supported by a picker view.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum PickerCommand {
    Select,
    ToggleSelection,
    Confirm,
    Cancel,
    NavigateUp,
    EnterDirectory,
    SetFilter,
    ToggleHidden,
    Delete,
    Rename,
    NewFolder,
}

/// Request parameters configuring a windowless [`PickerSession`].
#[derive(Debug, Clone)]
pub struct PickerRequest {
    pub mode: PickerMode,
    /// Lowercase file extensions (without leading dot), e.g. `["png", "jpg", "webp"]`.
    /// Empty means any regular file is allowed (when mode accepts files).
    pub allowed_extensions: Vec<String>,
    /// Commands explicitly hidden/disabled in this session (shortcuts cannot bypass this set).
    pub hidden_commands: HashSet<PickerCommand>,
}

impl PickerRequest {
    pub fn single_file(allowed_extensions: impl IntoIterator<Item = impl Into<String>>) -> Self {
        Self {
            mode: PickerMode::SingleFile,
            allowed_extensions: allowed_extensions
                .into_iter()
                .map(|e| e.into().trim_start_matches('.').to_ascii_lowercase())
                .collect(),
            hidden_commands: Self::default_readonly_hidden_commands(),
        }
    }

    pub fn single_directory() -> Self {
        Self {
            mode: PickerMode::SingleDirectory,
            allowed_extensions: Vec::new(),
            hidden_commands: Self::default_readonly_hidden_commands(),
        }
    }

    pub fn multi_image(allowed_extensions: impl IntoIterator<Item = impl Into<String>>) -> Self {
        Self {
            mode: PickerMode::MultiImage,
            allowed_extensions: allowed_extensions
                .into_iter()
                .map(|e| e.into().trim_start_matches('.').to_ascii_lowercase())
                .collect(),
            hidden_commands: Self::default_readonly_hidden_commands(),
        }
    }

    pub fn default_readonly_hidden_commands() -> HashSet<PickerCommand> {
        [
            PickerCommand::Delete,
            PickerCommand::Rename,
            PickerCommand::NewFolder,
        ]
        .into_iter()
        .collect()
    }
}

/// One validated item returned inside [`PickerReply::Confirmed`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PickerSelection {
    pub id: EntryId,
    pub snapshot_index: usize,
    pub display_name: String,
    pub kind: EntryKind,
}

/// Once-only terminal outcome of a [`PickerSession`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PickerReply {
    Confirmed(Vec<PickerSelection>),
    Cancelled,
}

/// Structured errors for invalid selection, disallowed commands, or post-settlement races.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PickerError {
    AlreadySettled,
    EntryNotFound(EntryId),
    UnsupportedKind { id: EntryId, kind: EntryKind },
    UnsupportedExtension { id: EntryId, extension: Option<String> },
    EmptySelection,
    CommandNotAllowed(PickerCommand),
    UnknownShortcut(String),
}

/// Windowless picker session holding snapshot entries, filter state, ordered selection,
/// command admission rules, and a once-only settlement slot.
pub struct PickerSession {
    request: PickerRequest,
    entries: Vec<Entry>,
    filter_query: String,
    show_hidden: bool,
    selected: Vec<EntryId>,
    settled: Option<PickerReply>,
}

impl PickerSession {
    pub fn new(request: PickerRequest, entries: Vec<Entry>) -> Self {
        Self {
            request,
            entries,
            filter_query: String::new(),
            show_hidden: false,
            selected: Vec::new(),
            settled: None,
        }
    }

    pub fn is_settled(&self) -> bool {
        self.settled.is_some()
    }

    pub fn settled_reply(&self) -> Option<&PickerReply> {
        self.settled.as_ref()
    }

    pub fn is_command_allowed(&self, cmd: PickerCommand) -> bool {
        !self.request.hidden_commands.contains(&cmd)
    }

    fn ensure_open(&self) -> Result<(), PickerError> {
        if self.settled.is_some() {
            return Err(PickerError::AlreadySettled);
        }
        Ok(())
    }

    fn ensure_command(&self, cmd: PickerCommand) -> Result<(), PickerError> {
        self.ensure_open()?;
        if !self.is_command_allowed(cmd) {
            return Err(PickerError::CommandNotAllowed(cmd));
        }
        Ok(())
    }

    pub fn set_filter(&mut self, query: impl Into<String>) -> Result<(), PickerError> {
        self.ensure_command(PickerCommand::SetFilter)?;
        self.filter_query = query.into();
        Ok(())
    }

    pub fn set_show_hidden(&mut self, show: bool) -> Result<(), PickerError> {
        self.ensure_command(PickerCommand::ToggleHidden)?;
        self.show_hidden = show;
        Ok(())
    }

    /// Visible entries matching current filter & hidden-file toggle, preserving snapshot indices.
    pub fn visible_entries(&self) -> Vec<(usize, &Entry)> {
        let needle = self.filter_query.trim().to_ascii_lowercase();
        self.entries
            .iter()
            .enumerate()
            .filter(|(_, entry)| {
                let name = entry.name().to_string_lossy();
                if !self.show_hidden && name.starts_with('.') {
                    return false;
                }
                if needle.is_empty() {
                    return true;
                }
                name.to_ascii_lowercase().contains(&needle)
            })
            .collect()
    }

    /// Ordered list of currently selected [`EntryId`]s (selection order preserved for `MultiImage`).
    pub fn selected_ids(&self) -> &[EntryId] {
        &self.selected
    }

    fn validate_selectable(&self, entry: &Entry) -> Result<(), PickerError> {
        let id = entry.id();
        let kind = entry.kind();
        match self.request.mode {
            PickerMode::SingleDirectory => {
                if kind != EntryKind::Directory {
                    return Err(PickerError::UnsupportedKind { id, kind });
                }
                Ok(())
            }
            PickerMode::SingleFile | PickerMode::MultiImage => {
                if kind != EntryKind::File {
                    return Err(PickerError::UnsupportedKind { id, kind });
                }
                if !self.request.allowed_extensions.is_empty() {
                    let ext = entry
                        .name()
                        .to_string_lossy()
                        .rsplit_once('.')
                        .map(|(_, e)| e.to_ascii_lowercase());
                    let allowed = ext
                        .as_deref()
                        .is_some_and(|e| self.request.allowed_extensions.iter().any(|a| a == e));
                    if !allowed {
                        return Err(PickerError::UnsupportedExtension { id, extension: ext });
                    }
                }
                Ok(())
            }
        }
    }

    /// Select an entry according to the request's mode and extension allowlist.
    pub fn select(&mut self, id: EntryId) -> Result<(), PickerError> {
        self.ensure_command(PickerCommand::Select)?;
        let entry = self
            .entries
            .iter()
            .find(|e| e.id() == id)
            .ok_or(PickerError::EntryNotFound(id))?;
        self.validate_selectable(entry)?;

        match self.request.mode {
            PickerMode::SingleFile | PickerMode::SingleDirectory => {
                self.selected.clear();
                self.selected.push(id);
            }
            PickerMode::MultiImage => {
                if !self.selected.contains(&id) {
                    self.selected.push(id);
                }
            }
        }
        Ok(())
    }

    /// Toggle an entry in the selection without disturbing the order of remaining items.
    pub fn toggle_select(&mut self, id: EntryId) -> Result<bool, PickerError> {
        self.ensure_command(PickerCommand::ToggleSelection)?;
        if let Some(pos) = self.selected.iter().position(|&x| x == id) {
            self.selected.remove(pos);
            return Ok(false);
        }
        self.select(id)?;
        Ok(true)
    }

    /// Resolve and execute a keyboard shortcut through the exact same command admission gate.
    /// Hidden/disabled commands are rejected even if invoked by shortcut.
    pub fn dispatch_shortcut(&mut self, shortcut: &str) -> Result<Option<PickerReply>, PickerError> {
        let cmd = match shortcut.trim().to_ascii_lowercase().as_str() {
            "enter" | "return" => PickerCommand::Confirm,
            "escape" | "esc" => PickerCommand::Cancel,
            "cmd+backspace" | "delete" | "ctrl+d" => PickerCommand::Delete,
            "f2" | "cmd+r" => PickerCommand::Rename,
            "cmd+shift+n" | "ctrl+shift+n" => PickerCommand::NewFolder,
            "cmd+shift+." | "ctrl+h" => PickerCommand::ToggleHidden,
            other => return Err(PickerError::UnknownShortcut(other.to_owned())),
        };
        self.ensure_command(cmd)?;
        match cmd {
            PickerCommand::Confirm => self.confirm().map(Some),
            PickerCommand::Cancel => self.cancel().map(Some),
            PickerCommand::ToggleHidden => {
                self.show_hidden = !self.show_hidden;
                Ok(None)
            }
            PickerCommand::Delete | PickerCommand::Rename | PickerCommand::NewFolder => {
                // Only reachable if caller explicitly un-hid the command; still never mutates FS here.
                Ok(None)
            }
            _ => Ok(None),
        }
    }

    /// Confirm the current selection and settle the session (once-only).
    pub fn confirm(&mut self) -> Result<PickerReply, PickerError> {
        self.ensure_command(PickerCommand::Confirm)?;
        if self.selected.is_empty() {
            return Err(PickerError::EmptySelection);
        }
        let mut out = Vec::with_capacity(self.selected.len());
        for &id in &self.selected {
            let (idx, entry) = self
                .entries
                .iter()
                .enumerate()
                .find(|(_, e)| e.id() == id)
                .ok_or(PickerError::EntryNotFound(id))?;
            out.push(PickerSelection {
                id,
                snapshot_index: idx,
                display_name: entry.name().to_string_lossy().into_owned(),
                kind: entry.kind(),
            });
        }
        let reply = PickerReply::Confirmed(out);
        self.settled = Some(reply.clone());
        Ok(reply)
    }

    /// Cancel and settle the session (once-only). A late cancel after confirm fails with `AlreadySettled`.
    pub fn cancel(&mut self) -> Result<PickerReply, PickerError> {
        self.ensure_command(PickerCommand::Cancel)?;
        let reply = PickerReply::Cancelled;
        self.settled = Some(reply.clone());
        Ok(reply)
    }
}

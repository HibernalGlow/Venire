//! Workspace-isolated lightweight undo/redo command history (NSH-51 / `venire_undo`).
//!
//! Architectural rules:
//! - Stores only persistable inverse metadata and before/after JSON snapshots (no Widgets or transient UI).
//! - Default capacity is 50 commands per workspace.
//! - Undo/Redo/Import/SyncReplay carry explicit `UndoActionKind` so callers never pollute
//!   `ptilo_settings_activity`.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{BTreeMap, VecDeque};

pub const DEFAULT_UNDO_CAPACITY: usize = 50;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum UndoActionKind {
    UserEdit,
    Import,
    Undo,
    Redo,
    SyncReplay,
}

impl UndoActionKind {
    /// Only genuine user edits may increment `ptilo_settings_activity`.
    pub fn should_track_activity(self) -> bool {
        matches!(self, Self::UserEdit)
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UndoCommand {
    pub id: String,
    pub domain: String,
    pub key: String,
    pub label: String,
    pub kind: UndoActionKind,
    pub before: Value,
    pub after: Value,
    pub timestamp_ms: u64,
}

#[derive(Debug, Clone, PartialEq)]
struct WorkspaceStack {
    undo: VecDeque<UndoCommand>,
    redo: Vec<UndoCommand>,
}

impl Default for WorkspaceStack {
    fn default() -> Self {
        Self {
            undo: VecDeque::new(),
            redo: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct UndoHistoryState {
    capacity: usize,
    workspaces: BTreeMap<String, WorkspaceStack>,
}

impl Default for UndoHistoryState {
    fn default() -> Self {
        Self::new(DEFAULT_UNDO_CAPACITY)
    }
}

impl UndoHistoryState {
    pub fn new(capacity: usize) -> Self {
        Self {
            capacity: capacity.max(1),
            workspaces: BTreeMap::new(),
        }
    }

    pub fn capacity(&self) -> usize {
        self.capacity
    }

    /// Pushes a persistable command for `workspace_id`, clearing that workspace's redo stack.
    /// No-op commands (`before == after`) are ignored.
    pub fn push(&mut self, workspace_id: &str, cmd: UndoCommand) -> bool {
        if cmd.before == cmd.after {
            return false;
        }
        let ws = workspace_id.trim();
        if ws.is_empty() {
            return false;
        }
        let stack = self.workspaces.entry(ws.to_owned()).or_default();
        if stack.undo.len() >= self.capacity {
            stack.undo.pop_front();
        }
        stack.undo.push_back(cmd);
        stack.redo.clear();
        true
    }

    /// Pops the latest command from `workspace_id` and returns an inverted command tagged `Undo`.
    pub fn undo(&mut self, workspace_id: &str) -> Option<UndoCommand> {
        let stack = self.workspaces.get_mut(workspace_id.trim())?;
        let original = stack.undo.pop_back()?;
        let inverted = UndoCommand {
            id: original.id.clone(),
            domain: original.domain.clone(),
            key: original.key.clone(),
            label: original.label.clone(),
            kind: UndoActionKind::Undo,
            before: original.after.clone(),
            after: original.before.clone(),
            timestamp_ms: original.timestamp_ms,
        };
        stack.redo.push(original);
        Some(inverted)
    }

    /// Re-applies the latest undone command for `workspace_id`, tagged `Redo`.
    pub fn redo(&mut self, workspace_id: &str) -> Option<UndoCommand> {
        let stack = self.workspaces.get_mut(workspace_id.trim())?;
        let original = stack.redo.pop()?;
        let replayed = UndoCommand {
            id: original.id.clone(),
            domain: original.domain.clone(),
            key: original.key.clone(),
            label: original.label.clone(),
            kind: UndoActionKind::Redo,
            before: original.before.clone(),
            after: original.after.clone(),
            timestamp_ms: original.timestamp_ms,
        };
        if stack.undo.len() >= self.capacity {
            stack.undo.pop_front();
        }
        stack.undo.push_back(original);
        Some(replayed)
    }

    pub fn undo_len(&self, workspace_id: &str) -> usize {
        self.workspaces
            .get(workspace_id.trim())
            .map_or(0, |s| s.undo.len())
    }

    pub fn redo_len(&self, workspace_id: &str) -> usize {
        self.workspaces
            .get(workspace_id.trim())
            .map_or(0, |s| s.redo.len())
    }

    pub fn clear_workspace(&mut self, workspace_id: &str) {
        self.workspaces.remove(workspace_id.trim());
    }
}

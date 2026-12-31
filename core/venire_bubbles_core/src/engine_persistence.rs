use std::collections::HashSet;
use std::fs;
use std::path::Path;

use crate::engine::BubbleEngine;
use crate::model::{
    BubbleBarVisualState, PersistedBubbleState, PersistedWorkspaceItem, WorkspaceBubbleItem,
    WorkspaceWindowMode,
};
use crate::retention::{
    DEFAULT_WORKSPACE_BASE_BYTES, WorkspaceMemorySnapshot, WorkspaceResourceUsage,
};

impl BubbleEngine {
    // After a removal, restored IDs can be sparse. len + 1 may already exist.
    pub(crate) fn next_workspace_id(&mut self) -> String {
        loop {
            let id = format!("ws-{}", self.seq);
            self.seq += 1;
            if !self.workspaces.iter().any(|item| item.workspace_id == id) {
                return id;
            }
        }
    }

    pub fn update_workspace_meta(
        &mut self,
        workspace_id: &str,
        display_title: Option<String>,
        avatar_url: Option<String>,
        progress: Option<f64>,
        item_count: Option<i64>,
        chapter_count: Option<i64>,
    ) -> bool {
        let Some(ws) = self
            .workspaces
            .iter_mut()
            .find(|w| w.workspace_id == workspace_id)
        else {
            return false;
        };
        if let Some(title) = display_title {
            if !title.is_empty() {
                ws.display_title = title;
            }
        }
        if let Some(url) = avatar_url {
            if !url.is_empty() {
                ws.avatar_url = Some(url);
            }
        }
        if let Some(p) = progress {
            ws.progress = p.clamp(0.0, 1.0);
        }
        if let Some(count) = item_count {
            ws.item_count = count.max(0);
        }
        if let Some(ch) = chapter_count {
            ws.chapter_count = ch.max(0);
        }
        true
    }

    pub fn report_workspace_usage(
        &mut self,
        workspace_id: &str,
        estimated_bytes: i64,
        item_count: i64,
        is_loading: bool,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> usize {
        let Some(idx) = self
            .workspaces
            .iter()
            .position(|w| w.workspace_id == workspace_id)
        else {
            return 0;
        };
        if self.workspaces[idx].dormant {
            return 0;
        }
        let normalized = WorkspaceResourceUsage {
            estimated_bytes: estimated_bytes.max(DEFAULT_WORKSPACE_BASE_BYTES),
            item_count: item_count.max(0),
            is_loading,
        };
        let prev_bytes = self
            .usage_by_id
            .get(workspace_id)
            .map(|u| u.estimated_bytes);
        self.usage_by_id
            .insert(workspace_id.to_string(), normalized);
        self.workspaces[idx].background_loading = is_loading;
        if prev_bytes.is_none() || normalized.estimated_bytes > prev_bytes.unwrap_or(0) {
            let protected = self.selected_workspace_id.clone();
            return self.recompute_lru_dormancy(protected.as_deref(), memory_snapshot);
        }
        0
    }

    pub fn trim_under_memory_pressure(
        &mut self,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> usize {
        let protected = self.selected_workspace_id.clone();
        self.recompute_lru_dormancy(protected.as_deref(), memory_snapshot)
    }
    pub fn to_persisted_state(&self) -> PersistedBubbleState {
        PersistedBubbleState {
            workspaces: self
                .workspaces
                .iter()
                .map(|ws| PersistedWorkspaceItem {
                    workspace_id: ws.workspace_id.clone(),
                    display_title: ws.display_title.clone(),
                    kind: ws.kind,
                    custom_kind: ws.custom_kind.clone(),
                    artist_id: ws.artist_id.clone(),
                    avatar_url: ws.avatar_url.clone(),
                    item_count: ws.item_count,
                    progress: ws.progress,
                    chapter_count: ws.chapter_count,
                    special_panel_kind: ws.special_panel_kind,
                    last_used_at: ws.last_used_at,
                    pinned_as_bubble: ws.pinned_as_bubble,
                    preferred_window_mode: ws.preferred_window_mode,
                    local_detail_stack: ws.local_detail_stack.clone(),
                    metadata: ws.metadata.clone(),
                })
                .collect(),
            selected_workspace_id: self.selected_workspace_id.clone(),
            focus_stack: self.focus_stack.clone(),
            window_mode: self.window_mode,
            bar_state: self.bar_state,
        }
    }

    pub fn restore_from_persisted(
        &mut self,
        state: Option<PersistedBubbleState>,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) {
        let Some(state) = state else {
            self.workspaces.clear();
            self.focus_stack.clear();
            self.usage_by_id.clear();
            self.selected_workspace_id = None;
            self.window_mode = WorkspaceWindowMode::Collapsed;
            self.bar_state = BubbleBarVisualState::Collapsed;
            self.overflow_open = false;
            self.last_wakeup_message = None;
            self.seq = 1;
            self.tick = 1;
            return;
        };

        let mut seen = HashSet::new();
        let mut items = Vec::new();
        for raw in state.workspaces {
            let trimmed = raw.workspace_id.trim();
            if trimmed.is_empty() || !seen.insert(trimmed.to_string()) {
                continue;
            }
            items.push(WorkspaceBubbleItem {
                workspace_id: trimmed.to_string(),
                display_title: if raw.display_title.is_empty() {
                    trimmed.to_string()
                } else {
                    raw.display_title
                },
                kind: raw.kind,
                custom_kind: raw.custom_kind,
                artist_id: raw.artist_id,
                avatar_url: raw.avatar_url,
                item_count: raw.item_count.max(0),
                progress: raw.progress.clamp(0.0, 1.0),
                chapter_count: raw.chapter_count.max(0),
                special_panel_kind: raw.special_panel_kind,
                last_used_at: raw.last_used_at,
                dormant: false,
                background_loading: false,
                pinned_as_bubble: raw.pinned_as_bubble,
                preferred_window_mode: raw.preferred_window_mode,
                local_detail_stack: raw.local_detail_stack,
                metadata: raw.metadata,
            });
        }

        let selected = state.selected_workspace_id.filter(|id| seen.contains(id));
        let focus: Vec<String> = state
            .focus_stack
            .into_iter()
            .filter(|id| seen.contains(id))
            .collect();
        let window_mode = if selected.is_none() {
            WorkspaceWindowMode::Collapsed
        } else {
            state.window_mode
        };

        self.workspaces = items;
        self.focus_stack = focus;
        self.usage_by_id.clear();
        self.selected_workspace_id = selected.clone();
        self.window_mode = window_mode;
        self.bar_state = state.bar_state;
        self.overflow_open = false;
        self.last_wakeup_message = None;
        self.seq = (self.workspaces.len() as i64) + 1;
        let max_used = self
            .workspaces
            .iter()
            .map(|w| w.last_used_at)
            .max()
            .unwrap_or(0);
        self.tick = max_used + 1;
        self.recompute_lru_dormancy(selected.as_deref(), memory_snapshot);
    }

    /// 原子写入气泡状态到 JSON 文件（先写 `.tmp` 再 `rename`，防止崩溃写坏快照）。
    pub fn save_to_file(&self, path: &Path) -> Result<(), String> {
        if let Some(parent) = path.parent() {
            if !parent.as_os_str().is_empty() {
                fs::create_dir_all(parent)
                    .map_err(|e| format!("create_dir_all failed: {e}"))?;
            }
        }
        let persisted = self.to_persisted_state();
        let json = serde_json::to_string_pretty(&persisted)
            .map_err(|e| format!("serialize failed: {e}"))?;
        let mut tmp_os = path.as_os_str().to_os_string();
        tmp_os.push(".tmp");
        let tmp_path = std::path::PathBuf::from(tmp_os);
        fs::write(&tmp_path, json).map_err(|e| format!("write tmp failed: {e}"))?;
        fs::rename(&tmp_path, path).map_err(|e| format!("rename failed: {e}"))?;
        Ok(())
    }

    /// 启动时从文件恢复气泡；`restore_enabled == false` 时跳过恢复并保持当前态不变。
    /// `collapse_window_on_restore == true` 时将窗口态复位为 `Collapsed`，避免冷启动覆盖首页。
    pub fn load_from_file(
        &mut self,
        path: &Path,
        restore_enabled: bool,
        collapse_window_on_restore: bool,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> Result<bool, String> {
        if !restore_enabled || !path.exists() {
            return Ok(false);
        }
        let raw = fs::read_to_string(path).map_err(|e| format!("read failed: {e}"))?;
        let mut state: PersistedBubbleState =
            serde_json::from_str(&raw).map_err(|e| format!("parse failed: {e}"))?;
        if collapse_window_on_restore {
            state.window_mode = WorkspaceWindowMode::Collapsed;
            state.bar_state = BubbleBarVisualState::Collapsed;
        }
        self.restore_from_persisted(Some(state), memory_snapshot);
        Ok(!self.workspaces.is_empty())
    }

    /// 关闭恢复开关或切换账号时清理本地快照文件。
    pub fn clear_persisted_file(path: &Path) -> Result<(), String> {
        if path.exists() {
            fs::remove_file(path).map_err(|e| format!("remove failed: {e}"))?;
        }
        Ok(())
    }
}

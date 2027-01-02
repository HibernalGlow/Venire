use std::collections::{BTreeMap, HashMap, HashSet};

use crate::model::{
    BubbleBarVisualState, BubbleEngineSnapshot, SpecialPanelKind, WorkspaceBubbleItem,
    WorkspaceBubbleKind, WorkspaceWindowMode,
};
use crate::retention::{
    DEFAULT_WORKSPACE_BASE_BYTES, WorkspaceMemorySnapshot, WorkspaceResourceUsage,
    WorkspaceRetentionConfig, compute_dormant_workspace_ids,
};

pub const MAX_VISIBLE_EXPANDED: usize = 5;
pub const MAX_VISIBLE_COLLAPSED: usize = 2;

/// 领域无关的工作区气泡核心状态机（1:1 复刻 Ptilo CMP `WorkspaceManager`，并支持 Rossi/任意第三方扩展）。
#[derive(Debug, Clone, PartialEq)]
pub struct BubbleEngine {
    pub(crate) workspaces: Vec<WorkspaceBubbleItem>,
    pub(crate) focus_stack: Vec<String>,
    pub(crate) usage_by_id: HashMap<String, WorkspaceResourceUsage>,
    pub(crate) retention_config: WorkspaceRetentionConfig,
    pub(crate) seq: i64,
    pub(crate) tick: i64,
    pub(crate) selected_workspace_id: Option<String>,
    pub(crate) window_mode: WorkspaceWindowMode,
    pub(crate) single_bubble_window_mode: WorkspaceWindowMode,
    pub(crate) bar_state: BubbleBarVisualState,
    pub(crate) overflow_open: bool,
    pub(crate) last_wakeup_message: Option<String>,
}

impl BubbleEngine {
    pub fn new(
        initial_workspaces: Vec<WorkspaceBubbleItem>,
        initial_selected_id: Option<String>,
        retention_config: WorkspaceRetentionConfig,
    ) -> Self {
        let seq = (initial_workspaces.len() as i64) + 1;
        let max_used = initial_workspaces
            .iter()
            .map(|w| w.last_used_at)
            .max()
            .unwrap_or(0);
        let tick = max_used + 1;

        let mut focus_stack = Vec::new();
        let mut selected = None;
        let mut window_mode = WorkspaceWindowMode::Collapsed;

        if let Some(ref sel_id) = initial_selected_id {
            if let Some(target) = initial_workspaces.iter().find(|w| &w.workspace_id == sel_id) {
                selected = Some(sel_id.clone());
                focus_stack.push(sel_id.clone());
                window_mode = if target.preferred_window_mode == WorkspaceWindowMode::Collapsed {
                    WorkspaceWindowMode::Fullscreen
                } else {
                    target.preferred_window_mode
                };
            }
        }

        Self {
            workspaces: initial_workspaces,
            focus_stack,
            usage_by_id: HashMap::new(),
            retention_config,
            seq,
            tick,
            selected_workspace_id: selected,
            window_mode,
            single_bubble_window_mode: WorkspaceWindowMode::Fullscreen,
            bar_state: BubbleBarVisualState::Collapsed,
            overflow_open: false,
            last_wakeup_message: None,
        }
    }

    pub fn is_workspace_focused(&self) -> bool {
        self.window_mode != WorkspaceWindowMode::Collapsed && self.effective_selected_id().is_some()
    }

    pub fn effective_selected_id(&self) -> Option<&str> {
        if self.window_mode == WorkspaceWindowMode::Collapsed {
            self.focus_stack.last().map(|s| s.as_str())
        } else {
            self.selected_workspace_id
                .as_deref()
                .or_else(|| self.focus_stack.last().map(|s| s.as_str()))
        }
    }

    pub fn active_workspace(&self) -> Option<&WorkspaceBubbleItem> {
        let id = self.effective_selected_id()?;
        self.workspaces.iter().find(|w| w.workspace_id == id)
    }

    pub fn workspaces(&self) -> &[WorkspaceBubbleItem] {
        &self.workspaces
    }

    pub fn visible_collapsed_bubbles(&self) -> &[WorkspaceBubbleItem] {
        let end = self.workspaces.len().min(MAX_VISIBLE_COLLAPSED);
        &self.workspaces[..end]
    }

    pub fn visible_expanded_bubbles(&self) -> &[WorkspaceBubbleItem] {
        let end = self.workspaces.len().min(MAX_VISIBLE_EXPANDED);
        &self.workspaces[..end]
    }

    pub fn overflow_workspaces(&self) -> &[WorkspaceBubbleItem] {
        if self.workspaces.len() > MAX_VISIBLE_EXPANDED {
            &self.workspaces[MAX_VISIBLE_EXPANDED..]
        } else {
            &[]
        }
    }

    pub fn live_workspace_count(&self) -> usize {
        self.workspaces.iter().filter(|w| !w.dormant).count()
    }

    pub fn estimated_retained_cache_bytes(&self) -> i64 {
        self.workspaces
            .iter()
            .filter(|w| !w.dormant)
            .map(|w| {
                self.usage_by_id
                    .get(&w.workspace_id)
                    .map(|u| u.estimated_bytes)
                    .unwrap_or(DEFAULT_WORKSPACE_BASE_BYTES)
            })
            .sum()
    }

    pub fn snapshot(&self) -> BubbleEngineSnapshot {
        BubbleEngineSnapshot {
            workspaces: self.workspaces.clone(),
            selected_workspace_id: self.effective_selected_id().map(|s| s.to_string()),
            focus_stack: self.focus_stack.clone(),
            window_mode: self.window_mode,
            bar_state: self.bar_state,
            overflow_open: self.overflow_open,
            last_wakeup_message: self.last_wakeup_message.clone(),
            last_tick: self.tick,
            live_workspace_count: self.live_workspace_count(),
            estimated_retained_cache_bytes: self.estimated_retained_cache_bytes(),
        }
    }

    pub fn open_artist(
        &mut self,
        artist_id: String,
        artist_name: String,
        avatar_url: String,
        force_new: bool,
        focus: bool,
        initial_window_mode: Option<WorkspaceWindowMode>,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> WorkspaceBubbleItem {
        let target_mode = self.active_focus_window_mode(initial_window_mode);
        if !force_new {
            if let Some(idx) = self
                .workspaces
                .iter()
                .position(|w| w.kind == WorkspaceBubbleKind::Artist && w.artist_id == artist_id)
            {
                if let Some(mode) = initial_window_mode.filter(|m| *m != WorkspaceWindowMode::Collapsed) {
                    self.workspaces[idx].preferred_window_mode = mode;
                }
                let existing_id = self.workspaces[idx].workspace_id.clone();
                if focus {
                    self.select_in_mode(&existing_id, true, true, target_mode, memory_snapshot);
                    return self
                        .active_workspace()
                        .cloned()
                        .unwrap_or_else(|| self.workspaces[idx].clone());
                }
                self.wake_in_background(&existing_id, memory_snapshot);
                return self
                    .workspaces
                    .iter()
                    .find(|w| w.workspace_id == existing_id)
                    .cloned()
                    .unwrap();
            }
        }

        let id = self.next_workspace_id();
        self.tick += 1;
        let now = self.tick;
        let display_title = if artist_name.is_empty() {
            format!("画师 #{artist_id}")
        } else {
            artist_name
        };
        let created = WorkspaceBubbleItem {
            workspace_id: id.clone(),
            display_title,
            kind: WorkspaceBubbleKind::Artist,
            custom_kind: None,
            artist_id,
            avatar_url: if avatar_url.is_empty() {
                None
            } else {
                Some(avatar_url)
            },
            item_count: 0,
            progress: 0.0,
            chapter_count: 0,
            special_panel_kind: None,
            last_used_at: now,
            dormant: false,
            background_loading: false,
            pinned_as_bubble: true,
            preferred_window_mode: target_mode,
            local_detail_stack: Vec::new(),
            metadata: BTreeMap::new(),
        };
        self.workspaces.insert(0, created);
        if focus {
            self.record_workspace_selection(&id);
            self.selected_workspace_id = Some(id.clone());
            self.window_mode = target_mode;
            self.bar_state = BubbleBarVisualState::Collapsed;
            self.overflow_open = false;
        }
        let protected = if focus {
            Some(id.clone())
        } else {
            self.selected_workspace_id.clone()
        };
        self.recompute_lru_dormancy(protected.as_deref(), memory_snapshot);
        self.workspaces
            .iter()
            .find(|w| w.workspace_id == id)
            .cloned()
            .unwrap()
    }

    #[allow(clippy::too_many_arguments)]
    pub fn open_novel(
        &mut self,
        workspace_id: String,
        novel_title: String,
        cover_url: String,
        progress: f64,
        focus: bool,
        initial_window_mode: Option<WorkspaceWindowMode>,
        pinned_as_bubble: bool,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> WorkspaceBubbleItem {
        let target_mode = self.active_focus_window_mode(initial_window_mode);
        if let Some(idx) = self
            .workspaces
            .iter()
            .position(|w| w.kind == WorkspaceBubbleKind::Novel && w.workspace_id == workspace_id)
        {
            if let Some(mode) = initial_window_mode.filter(|m| *m != WorkspaceWindowMode::Collapsed) {
                self.workspaces[idx].preferred_window_mode = mode;
            }
            if pinned_as_bubble && !self.workspaces[idx].pinned_as_bubble {
                self.workspaces[idx].pinned_as_bubble = true;
            }
            if focus {
                self.select_in_mode(&workspace_id, true, true, target_mode, memory_snapshot);
                return self
                    .active_workspace()
                    .cloned()
                    .unwrap_or_else(|| self.workspaces[idx].clone());
            }
            self.wake_in_background(&workspace_id, memory_snapshot);
            return self
                .workspaces
                .iter()
                .find(|w| w.workspace_id == workspace_id)
                .cloned()
                .unwrap();
        }

        self.tick += 1;
        let now = self.tick;
        let created = WorkspaceBubbleItem {
            workspace_id: workspace_id.clone(),
            display_title: if novel_title.is_empty() {
                "本地小说".to_string()
            } else {
                novel_title
            },
            kind: WorkspaceBubbleKind::Novel,
            custom_kind: None,
            artist_id: String::new(),
            avatar_url: if cover_url.is_empty() {
                None
            } else {
                Some(cover_url)
            },
            item_count: 0,
            progress: progress.clamp(0.0, 1.0),
            chapter_count: 0,
            special_panel_kind: None,
            last_used_at: now,
            dormant: false,
            background_loading: false,
            pinned_as_bubble: pinned_as_bubble || !focus,
            preferred_window_mode: target_mode,
            local_detail_stack: Vec::new(),
            metadata: BTreeMap::new(),
        };
        self.workspaces.insert(0, created);
        if focus {
            self.record_workspace_selection(&workspace_id);
            self.selected_workspace_id = Some(workspace_id.clone());
            self.window_mode = target_mode;
            self.bar_state = BubbleBarVisualState::Collapsed;
            self.overflow_open = false;
        }
        let protected = if focus {
            Some(workspace_id.clone())
        } else {
            self.selected_workspace_id.clone()
        };
        self.recompute_lru_dormancy(protected.as_deref(), memory_snapshot);
        self.workspaces
            .iter()
            .find(|w| w.workspace_id == workspace_id)
            .cloned()
            .unwrap()
    }

    #[allow(clippy::too_many_arguments)]
    pub fn open_novel_series(
        &mut self,
        series_id: String,
        series_title: String,
        cover_url: String,
        chapter_count: i64,
        focus: bool,
        initial_window_mode: WorkspaceWindowMode,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> WorkspaceBubbleItem {
        let target_mode = if initial_window_mode == WorkspaceWindowMode::Collapsed {
            WorkspaceWindowMode::Fullscreen
        } else {
            initial_window_mode
        };
        let ws_id = format!("series:{series_id}");
        if let Some(idx) = self.workspaces.iter().position(|w| w.workspace_id == ws_id) {
            if !series_title.is_empty() {
                self.workspaces[idx].display_title = series_title;
            }
            if !cover_url.is_empty() {
                self.workspaces[idx].avatar_url = Some(cover_url);
            }
            if chapter_count > 0 {
                self.workspaces[idx].chapter_count = chapter_count;
            }
            self.workspaces[idx].preferred_window_mode = target_mode;
            if focus {
                self.select_in_mode(&ws_id, true, true, target_mode, memory_snapshot);
                return self
                    .active_workspace()
                    .cloned()
                    .unwrap_or_else(|| self.workspaces[idx].clone());
            }
            self.wake_in_background(&ws_id, memory_snapshot);
            return self
                .workspaces
                .iter()
                .find(|w| w.workspace_id == ws_id)
                .cloned()
                .unwrap();
        }

        self.tick += 1;
        let now = self.tick;
        let created = WorkspaceBubbleItem {
            workspace_id: ws_id.clone(),
            display_title: if series_title.is_empty() {
                format!("小说系列 #{series_id}")
            } else {
                series_title
            },
            kind: WorkspaceBubbleKind::NovelSeries,
            custom_kind: None,
            artist_id: String::new(),
            avatar_url: if cover_url.is_empty() {
                None
            } else {
                Some(cover_url)
            },
            item_count: 0,
            progress: 0.0,
            chapter_count,
            special_panel_kind: None,
            last_used_at: now,
            dormant: false,
            background_loading: false,
            pinned_as_bubble: true,
            preferred_window_mode: target_mode,
            local_detail_stack: Vec::new(),
            metadata: BTreeMap::new(),
        };
        self.workspaces.insert(0, created);
        if focus {
            self.record_workspace_selection(&ws_id);
            self.selected_workspace_id = Some(ws_id.clone());
            self.window_mode = target_mode;
            self.bar_state = BubbleBarVisualState::Collapsed;
            self.overflow_open = false;
        }
        let protected = if focus {
            Some(ws_id.clone())
        } else {
            self.selected_workspace_id.clone()
        };
        self.recompute_lru_dormancy(protected.as_deref(), memory_snapshot);
        self.workspaces
            .iter()
            .find(|w| w.workspace_id == ws_id)
            .cloned()
            .unwrap()
    }

    pub fn open_special_panel(
        &mut self,
        panel_kind: SpecialPanelKind,
        single_instance: bool,
        focus: bool,
        initial_window_mode: Option<WorkspaceWindowMode>,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> WorkspaceBubbleItem {
        let target_mode = self.active_focus_window_mode(initial_window_mode);
        if single_instance {
            if let Some(idx) = self.workspaces.iter().position(|w| {
                w.kind == WorkspaceBubbleKind::SpecialPanel && w.special_panel_kind == Some(panel_kind)
            }) {
                if let Some(mode) = initial_window_mode.filter(|m| *m != WorkspaceWindowMode::Collapsed) {
                    self.workspaces[idx].preferred_window_mode = mode;
                }
                let existing_id = self.workspaces[idx].workspace_id.clone();
                if focus {
                    self.select_in_mode(&existing_id, true, true, target_mode, memory_snapshot);
                    return self
                        .active_workspace()
                        .cloned()
                        .unwrap_or_else(|| self.workspaces[idx].clone());
                }
                self.wake_in_background(&existing_id, memory_snapshot);
                return self
                    .workspaces
                    .iter()
                    .find(|w| w.workspace_id == existing_id)
                    .cloned()
                    .unwrap();
            }
        }

        let id = self.next_workspace_id();
        self.tick += 1;
        let now = self.tick;
        let created = WorkspaceBubbleItem {
            workspace_id: id.clone(),
            display_title: panel_kind.default_title().to_string(),
            kind: WorkspaceBubbleKind::SpecialPanel,
            custom_kind: None,
            artist_id: String::new(),
            avatar_url: None,
            item_count: 0,
            progress: 0.0,
            chapter_count: 0,
            special_panel_kind: Some(panel_kind),
            last_used_at: now,
            dormant: false,
            background_loading: false,
            pinned_as_bubble: true,
            preferred_window_mode: target_mode,
            local_detail_stack: Vec::new(),
            metadata: BTreeMap::new(),
        };
        self.workspaces.insert(0, created);
        if focus {
            self.record_workspace_selection(&id);
            self.selected_workspace_id = Some(id.clone());
            self.window_mode = target_mode;
            self.bar_state = BubbleBarVisualState::Collapsed;
            self.overflow_open = false;
        }
        let protected = if focus {
            Some(id.clone())
        } else {
            self.selected_workspace_id.clone()
        };
        self.recompute_lru_dormancy(protected.as_deref(), memory_snapshot);
        self.workspaces
            .iter()
            .find(|w| w.workspace_id == id)
            .cloned()
            .unwrap()
    }

    /// 通用打开/聚焦（供 Rossi 漫画气泡或任意外部业务自定义工作区复用）。
    pub fn open_or_focus(
        &mut self,
        item: WorkspaceBubbleItem,
        focus: bool,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> WorkspaceBubbleItem {
        self.tick += 1;
        let now = self.tick;
        let target_mode = self.active_focus_window_mode(Some(item.preferred_window_mode));
        let ws_id = item.workspace_id.clone();

        if let Some(idx) = self.workspaces.iter().position(|w| w.workspace_id == ws_id) {
            let prev = self.workspaces[idx].clone();
            let mut next = item;
            next.pinned_as_bubble = prev.pinned_as_bubble || next.pinned_as_bubble;
            if next.local_detail_stack.is_empty() {
                next.local_detail_stack = prev.local_detail_stack;
            }
            next.last_used_at = now;
            next.dormant = false;
            next.preferred_window_mode = target_mode;
            self.workspaces[idx] = next;
        } else {
            let mut created = item;
            created.last_used_at = now;
            created.dormant = false;
            created.preferred_window_mode = target_mode;
            self.workspaces.insert(0, created);
        }

        if focus {
            self.record_workspace_selection(&ws_id);
            self.selected_workspace_id = Some(ws_id.clone());
            self.window_mode = target_mode;
            self.bar_state = BubbleBarVisualState::Collapsed;
            self.overflow_open = false;
        }
        let protected = if focus {
            Some(ws_id.clone())
        } else {
            self.selected_workspace_id.clone()
        };
        self.recompute_lru_dormancy(protected.as_deref(), memory_snapshot);
        self.workspaces
            .iter()
            .find(|w| w.workspace_id == ws_id)
            .cloned()
            .unwrap()
    }

    pub fn select_workspace(
        &mut self,
        workspace_id: &str,
        collapse_bar: bool,
        record_current_in_back_stack: bool,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> bool {
        // A jump keeps the current stage. Old per-item floating defaults must
        // not turn a fullscreen jump (or a fresh selection) into a window.
        self.select_in_mode(
            workspace_id, collapse_bar, record_current_in_back_stack,
            self.active_focus_window_mode(None), memory_snapshot,
        )
    }

    fn select_in_mode(
        &mut self,
        workspace_id: &str,
        collapse_bar: bool,
        record_current_in_back_stack: bool,
        mode: WorkspaceWindowMode,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> bool {
        let Some(idx) = self
            .workspaces
            .iter()
            .position(|w| w.workspace_id == workspace_id)
        else {
            return false;
        };

        let was_dormant = self.workspaces[idx].dormant;
        let display_title = self.workspaces[idx].display_title.clone();

        self.tick += 1;
        let now = self.tick;
        self.workspaces[idx].last_used_at = now;
        self.workspaces[idx].dormant = false;

        if record_current_in_back_stack {
            self.record_workspace_selection(workspace_id);
        } else {
            self.focus_stack.retain(|id| id != workspace_id);
            self.focus_stack.push(workspace_id.to_string());
        }

        self.selected_workspace_id = Some(workspace_id.to_string());
        self.window_mode = mode;
        self.workspaces[idx].preferred_window_mode = mode;
        self.overflow_open = false;
        if collapse_bar {
            self.bar_state = BubbleBarVisualState::Collapsed;
        }
        let protected = self.selected_workspace_id.clone();
        self.recompute_lru_dormancy(protected.as_deref(), memory_snapshot);
        self.last_wakeup_message = if was_dormant {
            Some(format!("已从后台休眠恢复 {display_title}"))
        } else {
            None
        };
        true
    }

    /// 顶栏/底栏气泡左右滑动快切：
    /// - 多个气泡：按 `step`（+1 / -1）循环切换；
    /// - 单个气泡：已聚焦则收起回主界面，未聚焦则切入该气泡。
    pub fn swipe_cycle_workspace(
        &mut self,
        step: i32,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> bool {
        let len = self.workspaces.len();
        if len == 0 {
            return false;
        }
        if len == 1 {
            if self.is_workspace_focused() {
                self.collapse_to_feed();
            } else {
                let first_id = self.workspaces[0].workspace_id.clone();
                self.select_workspace(&first_id, true, true, memory_snapshot);
            }
            return true;
        }

        let current_idx = self
            .effective_selected_id()
            .and_then(|sel| self.workspaces.iter().position(|w| w.workspace_id == sel))
            .unwrap_or(0) as isize;
        let step_norm = if step >= 0 { 1isize } else { -1isize };
        let next_idx = ((current_idx + step_norm).rem_euclid(len as isize)) as usize;
        let next_id = self.workspaces[next_idx].workspace_id.clone();
        self.select_workspace(&next_id, true, true, memory_snapshot)
    }

    pub fn set_window_mode(
        &mut self,
        mode: WorkspaceWindowMode,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) {
        if mode == WorkspaceWindowMode::Collapsed {
            self.collapse_to_feed();
            return;
        }
        let target_id = self
            .selected_workspace_id
            .clone()
            .or_else(|| self.workspaces.first().map(|w| w.workspace_id.clone()));
        let Some(target_id) = target_id else {
            return;
        };
        if !self.is_workspace_focused() {
            self.select_workspace(&target_id, true, true, memory_snapshot);
        }
        self.window_mode = mode;
        if let Some(ws) = self
            .workspaces
            .iter_mut()
            .find(|w| w.workspace_id == target_id)
        {
            ws.preferred_window_mode = mode;
        }
        self.overflow_open = false;
        self.bar_state = BubbleBarVisualState::Collapsed;
    }

    pub fn toggle_floating_mode(&mut self, memory_snapshot: Option<WorkspaceMemorySnapshot>) {
        match self.window_mode {
            WorkspaceWindowMode::Floating => {
                self.set_window_mode(WorkspaceWindowMode::Fullscreen, memory_snapshot)
            }
            WorkspaceWindowMode::Fullscreen | WorkspaceWindowMode::Collapsed => {
                self.set_window_mode(WorkspaceWindowMode::Floating, memory_snapshot)
            }
        }
    }

    /// 配置「多气泡减少到单气泡」时采用的窗口模式；`Collapsed` 归一为 `Fullscreen`。
    pub fn set_single_bubble_window_mode(&mut self, mode: WorkspaceWindowMode) {
        self.single_bubble_window_mode = if mode == WorkspaceWindowMode::Collapsed {
            WorkspaceWindowMode::Fullscreen
        } else {
            mode
        };
    }

    fn apply_single_bubble_window_mode(&mut self, previous_len: usize) {
        if previous_len <= 1 || self.workspaces.len() != 1 || !self.is_workspace_focused() {
            return;
        }
        let mode = self.single_bubble_window_mode;
        self.window_mode = mode;
        if let Some(remaining_id) = self.selected_workspace_id.clone() {
            if let Some(ws) = self
                .workspaces
                .iter_mut()
                .find(|w| w.workspace_id == remaining_id)
            {
                ws.preferred_window_mode = mode;
            }
        }
    }

    pub fn collapse_to_feed(&mut self) {
        self.focus_stack.clear();
        self.window_mode = WorkspaceWindowMode::Collapsed;
        self.overflow_open = false;
        if self.bar_state == BubbleBarVisualState::Expanded {
            self.bar_state = BubbleBarVisualState::Collapsed;
        }
    }

    pub fn pin_workspace_as_bubble(
        &mut self,
        workspace_id: &str,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) {
        if let Some(ws) = self
            .workspaces
            .iter_mut()
            .find(|w| w.workspace_id == workspace_id)
        {
            ws.pinned_as_bubble = true;
        }
        if self.effective_selected_id() == Some(workspace_id) && self.is_workspace_focused() {
            self.navigate_back_in_workspace(memory_snapshot);
        }
    }

    pub fn open_local_detail(
        &mut self,
        workspace_id: &str,
        work_id: String,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> bool {
        let Some(idx) = self
            .workspaces
            .iter()
            .position(|w| w.workspace_id == workspace_id)
        else {
            return false;
        };
        self.tick += 1;
        let ws = &mut self.workspaces[idx];
        ws.local_detail_stack.retain(|id| id != &work_id);
        ws.local_detail_stack.push(work_id);
        ws.last_used_at = self.tick;
        ws.dormant = false;
        let protected = self.selected_workspace_id.clone();
        self.recompute_lru_dormancy(protected.as_deref(), memory_snapshot);
        true
    }

    pub fn pop_local_detail(&mut self, workspace_id: &str) -> bool {
        let Some(ws) = self
            .workspaces
            .iter_mut()
            .find(|w| w.workspace_id == workspace_id)
        else {
            return false;
        };
        ws.local_detail_stack.pop().is_some()
    }

    pub fn close_all_local_details(&mut self, workspace_id: &str) -> bool {
        let Some(ws) = self
            .workspaces
            .iter_mut()
            .find(|w| w.workspace_id == workspace_id)
        else {
            return false;
        };
        if ws.local_detail_stack.is_empty() {
            return false;
        }
        ws.local_detail_stack.clear();
        true
    }

    /// 1:1 对齐 `WorkspaceManager.navigateBackInWorkspace`：
    /// 作品详情 -> 当前气泡页 -> 上一层打开它的气泡页 -> 主信息流；
    /// 未固定为气泡的直开阅读器返回时自动销毁。
    pub fn navigate_back_in_workspace(
        &mut self,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> bool {
        if !self.is_workspace_focused() {
            return false;
        }
        let active_id = self.effective_selected_id().map(|s| s.to_string());
        if let Some(ref ws_id) = active_id {
            if let Some(idx) = self.workspaces.iter().position(|w| &w.workspace_id == ws_id) {
                if !self.workspaces[idx].local_detail_stack.is_empty() {
                    self.workspaces[idx].local_detail_stack.pop();
                    return true;
                }
                if !self.workspaces[idx].pinned_as_bubble {
                    self.dismiss_workspace(ws_id, memory_snapshot);
                    return true;
                }
            }
        }

        let live_ids: HashSet<String> = self
            .workspaces
            .iter()
            .map(|w| w.workspace_id.clone())
            .collect();
        self.focus_stack.retain(|id| live_ids.contains(id));
        if let Some(ref ws_id) = active_id {
            self.focus_stack.retain(|id| id != ws_id);
        }

        if let Some(prev_id) = self.focus_stack.last().cloned() {
            self.select_workspace(&prev_id, true, false, memory_snapshot);
            return true;
        }
        self.collapse_to_feed();
        true
    }

    pub fn dismiss_workspace(
        &mut self,
        workspace_id: &str,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> bool {
        let previous_len = self.workspaces.len();
        let Some(idx) = self
            .workspaces
            .iter()
            .position(|w| w.workspace_id == workspace_id)
        else {
            return false;
        };
        self.workspaces.remove(idx);
        self.usage_by_id.remove(workspace_id);
        let live_ids: HashSet<String> = self
            .workspaces
            .iter()
            .map(|w| w.workspace_id.clone())
            .collect();
        self.focus_stack.retain(|id| live_ids.contains(id));

        if self.selected_workspace_id.as_deref() == Some(workspace_id) {
            let return_id = if self.is_workspace_focused() {
                self.focus_stack.last().cloned()
            } else {
                None
            };
            if let Some(prev_id) = return_id {
                self.select_workspace(&prev_id, true, false, memory_snapshot);
                self.apply_single_bubble_window_mode(previous_len);
                return true;
            } else {
                self.selected_workspace_id = None;
                self.last_wakeup_message = None;
                self.focus_stack.clear();
                self.window_mode = WorkspaceWindowMode::Collapsed;
                self.bar_state = BubbleBarVisualState::Collapsed;
            }
        }

        if self.overflow_workspaces().is_empty() {
            self.overflow_open = false;
        }
        let protected = self.selected_workspace_id.clone();
        self.recompute_lru_dormancy(protected.as_deref(), memory_snapshot);
        self.apply_single_bubble_window_mode(previous_len);
        true
    }

    /// Batch-dismiss matching workspaces while preserving single-dismiss focus fallback semantics.
    pub fn dismiss_workspaces(
        &mut self,
        workspace_ids: &[String],
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> usize {
        let mut removed = 0usize;
        for id in workspace_ids {
            if self.dismiss_workspace(id, memory_snapshot) {
                removed += 1;
            }
        }
        removed
    }

    pub fn dismiss_other_workspaces(
        &mut self,
        keep_workspace_id: &str,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> usize {
        let ids: Vec<String> = self
            .workspaces
            .iter()
            .filter(|w| w.workspace_id != keep_workspace_id)
            .map(|w| w.workspace_id.clone())
            .collect();
        self.dismiss_workspaces(&ids, memory_snapshot)
    }

    pub fn dismiss_workspaces_before(
        &mut self,
        workspace_id: &str,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> usize {
        let Some(idx) = self
            .workspaces
            .iter()
            .position(|w| w.workspace_id == workspace_id)
        else {
            return 0;
        };
        let ids: Vec<String> = self.workspaces[..idx]
            .iter()
            .map(|w| w.workspace_id.clone())
            .collect();
        self.dismiss_workspaces(&ids, memory_snapshot)
    }

    pub fn dismiss_workspaces_after(
        &mut self,
        workspace_id: &str,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> usize {
        let Some(idx) = self
            .workspaces
            .iter()
            .position(|w| w.workspace_id == workspace_id)
        else {
            return 0;
        };
        let ids: Vec<String> = self.workspaces[idx + 1..]
            .iter()
            .map(|w| w.workspace_id.clone())
            .collect();
        self.dismiss_workspaces(&ids, memory_snapshot)
    }

    pub fn dismiss_dormant_workspaces(
        &mut self,
        keep_workspace_id: Option<&str>,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> usize {
        let ids: Vec<String> = self
            .workspaces
            .iter()
            .filter(|w| w.dormant && keep_workspace_id != Some(w.workspace_id.as_str()))
            .map(|w| w.workspace_id.clone())
            .collect();
        self.dismiss_workspaces(&ids, memory_snapshot)
    }

    pub fn dismiss_all_workspaces(&mut self) -> usize {
        let ids: Vec<String> = self
            .workspaces
            .iter()
            .map(|w| w.workspace_id.clone())
            .collect();
        self.dismiss_workspaces(&ids, None)
    }

    pub fn set_bar_state(&mut self, next: BubbleBarVisualState) {
        if self.bar_state == next {
            return;
        }
        self.bar_state = next;
        if next != BubbleBarVisualState::Expanded {
            self.overflow_open = false;
        }
    }

    pub fn toggle_bar_expanded(&mut self) {
        let next = if self.bar_state == BubbleBarVisualState::Expanded {
            BubbleBarVisualState::Collapsed
        } else {
            BubbleBarVisualState::Expanded
        };
        self.set_bar_state(next);
    }

    pub fn toggle_overflow(&mut self) {
        if !self.overflow_workspaces().is_empty() {
            self.overflow_open = !self.overflow_open;
        } else {
            self.overflow_open = false;
        }
    }

    pub fn last_wakeup_message(&self) -> Option<&str> {
        self.last_wakeup_message.as_deref()
    }

    pub fn consume_wakeup_message(&mut self) {
        self.last_wakeup_message = None;
    }





    fn active_focus_window_mode(
        &self,
        preferred: Option<WorkspaceWindowMode>,
    ) -> WorkspaceWindowMode {
        if let Some(mode) = preferred {
            if mode != WorkspaceWindowMode::Collapsed {
                return mode;
            }
        }
        if self.window_mode == WorkspaceWindowMode::Floating {
            WorkspaceWindowMode::Floating
        } else {
            WorkspaceWindowMode::Fullscreen
        }
    }

    fn wake_in_background(
        &mut self,
        workspace_id: &str,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) {
        if let Some(ws) = self
            .workspaces
            .iter_mut()
            .find(|w| w.workspace_id == workspace_id)
        {
            self.tick += 1;
            ws.last_used_at = self.tick;
            ws.dormant = false;
        }
        let protected = self
            .selected_workspace_id
            .clone()
            .or_else(|| Some(workspace_id.to_string()));
        self.recompute_lru_dormancy(protected.as_deref(), memory_snapshot);
    }

    fn record_workspace_selection(&mut self, workspace_id: &str) {
        if !self.is_workspace_focused() {
            self.focus_stack.clear();
        } else if let Some(current_id) = self.selected_workspace_id.clone() {
            self.focus_stack.retain(|id| id != &current_id);
            self.focus_stack.push(current_id);
        }
        self.focus_stack.retain(|id| id != workspace_id);
        self.focus_stack.push(workspace_id.to_string());
    }

    pub(crate) fn recompute_lru_dormancy(
        &mut self,
        protected_id: Option<&str>,
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    ) -> usize {
        let dormant_ids = compute_dormant_workspace_ids(
            &self.workspaces,
            protected_id,
            &self.usage_by_id,
            memory_snapshot,
            &self.retention_config,
        );
        let mut newly_recycled = 0;
        for ws in &mut self.workspaces {
            let should_dormant = dormant_ids.contains(&ws.workspace_id);
            if ws.dormant != should_dormant {
                if should_dormant {
                    self.usage_by_id.remove(&ws.workspace_id);
                    newly_recycled += 1;
                }
                ws.dormant = should_dormant;
                if should_dormant {
                    ws.background_loading = false;
                }
            }
        }
        newly_recycled
    }
}

#[cfg(test)]
mod batch_dismiss_tests {
    use super::*;

    #[test]
    fn batch_dismiss_methods_and_wakeup_getter_work() {
        let mut engine = BubbleEngine::new(vec![], None, WorkspaceRetentionConfig::default());
        for (id, name) in [("1", "A"), ("2", "B"), ("3", "C"), ("4", "D")] {
            engine.open_artist(id.into(), name.into(), String::new(), false, true, None, None);
        }
        // Order: [ws-4, ws-3, ws-2, ws-1]
        assert_eq!(engine.dismiss_workspaces_before("ws-3", None), 1);
        assert_eq!(engine.workspaces().len(), 3);
        assert_eq!(engine.dismiss_workspaces_after("ws-2", None), 1);
        assert_eq!(engine.workspaces().len(), 2);
        assert_eq!(engine.dismiss_other_workspaces("ws-2", None), 1);
        assert_eq!(engine.workspaces()[0].workspace_id, "ws-2");
        assert_eq!(engine.dismiss_all_workspaces(), 1);
        assert!(engine.workspaces().is_empty());
        assert_eq!(engine.bar_state, BubbleBarVisualState::Collapsed);
        assert_eq!(engine.last_wakeup_message(), None);
    }

    #[test]
    fn dismiss_dormant_workspaces_respects_keep_id() {
        let mut engine = BubbleEngine::new(vec![], None, WorkspaceRetentionConfig::default());
        for id in ["1", "2", "3", "4", "5", "6"] {
            engine.open_artist(
                id.into(),
                format!("Artist {id}"),
                String::new(),
                false,
                true,
                None,
                None,
            );
        }
        engine.trim_under_memory_pressure(Some(WorkspaceMemorySnapshot {
            used_bytes: 95,
            max_bytes: 100,
        }));
        let dormant_ids: Vec<String> = engine
            .workspaces()
            .iter()
            .filter(|w| w.dormant)
            .map(|w| w.workspace_id.clone())
            .collect();
        assert!(!dormant_ids.is_empty());
        let kept = dormant_ids[0].clone();
        let removed = engine.dismiss_dormant_workspaces(Some(&kept), None);
        assert_eq!(removed, dormant_ids.len() - 1);
        assert!(engine.workspaces().iter().any(|w| w.workspace_id == kept));
    }
}

pub mod center;
pub mod novels;
use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DownloadStatus {
    Queued,
    Running,
    Paused,
    Completed,
    Failed,
    Cancelled,
}

impl DownloadStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Queued => "queued",
            Self::Running => "running",
            Self::Paused => "paused",
            Self::Completed => "completed",
            Self::Failed => "failed",
            Self::Cancelled => "cancelled",
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct DownloadTask {
    pub task_id: String,
    pub source: String,
    pub title: String,
    pub target_path: String,
    pub status: DownloadStatus,
    pub progress: f32,
    pub bytes_downloaded: u64,
    pub total_bytes: Option<u64>,
    pub error: Option<String>,
    pub attempt: u32,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct DownloadSummary {
    pub total: usize,
    pub queued: usize,
    pub running: usize,
    pub paused: usize,
    pub completed: usize,
    pub failed: usize,
    pub cancelled: usize,
    pub overall_progress: f32,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct DownloadQueueView {
    pub summary: DownloadSummary,
    pub tasks: Vec<DownloadTask>,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum DownloadEvent {
    Enqueue {
        task_id: String,
        source: String,
        title: String,
        target_path: String,
    },
    MarkRunning {
        task_id: String,
    },
    UpdateProgress {
        task_id: String,
        progress: f32,
        bytes_downloaded: u64,
        total_bytes: Option<u64>,
    },
    Pause {
        task_id: String,
    },
    Resume {
        task_id: String,
    },
    Complete {
        task_id: String,
        bytes_downloaded: Option<u64>,
    },
    Fail {
        task_id: String,
        error: String,
    },
    Cancel {
        task_id: String,
    },
    Retry {
        task_id: String,
    },
    ClearFinished,
}

pub const DEFAULT_PROGRESS_THROTTLE_MS: u64 = 120;
pub const DEFAULT_PROGRESS_MIN_DELTA: f32 = 0.01;
pub const DEFAULT_MAX_CONCURRENCY: usize = 3;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct DownloadThrottlePolicy {
    pub min_interval_ms: u64,
    pub min_delta: f32,
}

impl Default for DownloadThrottlePolicy {
    fn default() -> Self {
        Self {
            min_interval_ms: DEFAULT_PROGRESS_THROTTLE_MS,
            min_delta: DEFAULT_PROGRESS_MIN_DELTA,
        }
    }
}

#[derive(Debug, Clone, Default)]
pub struct DownloadQueueState {
    /// Deterministic order by insertion sequence; lookup by task_id.
    order: Vec<String>,
    tasks: BTreeMap<String, DownloadTask>,
    /// Tracks last emitted progress timestamp per task for jitter throttling.
    last_progress_emit_ms: BTreeMap<String, u64>,
}

impl DownloadQueueState {
    pub fn validate(&self, event: &DownloadEvent) -> Result<(), StateError> {
        match event {
            DownloadEvent::Enqueue {
                task_id,
                source,
                target_path,
                ..
            } => {
                if task_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "task_id".into(),
                    });
                }
                if source.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "source".into(),
                    });
                }
                if target_path.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "target_path".into(),
                    });
                }
                if self.tasks.contains_key(task_id.trim()) {
                    return Err(StateError::DuplicateDownloadTask(task_id.trim().into()));
                }
                Ok(())
            }
            DownloadEvent::MarkRunning { task_id } => {
                let task = self.get_task(task_id)?;
                if task.status != DownloadStatus::Queued {
                    return Err(invalid_transition(task_id, task.status, "start"));
                }
                Ok(())
            }
            DownloadEvent::UpdateProgress {
                task_id, progress, ..
            } => {
                if !progress.is_finite() {
                    return Err(StateError::NonFiniteProgress);
                }
                let task = self.get_task(task_id)?;
                if task.status != DownloadStatus::Running {
                    return Err(invalid_transition(task_id, task.status, "update_progress"));
                }
                Ok(())
            }
            DownloadEvent::Pause { task_id } => {
                let task = self.get_task(task_id)?;
                if !matches!(
                    task.status,
                    DownloadStatus::Queued | DownloadStatus::Running
                ) {
                    return Err(invalid_transition(task_id, task.status, "pause"));
                }
                Ok(())
            }
            DownloadEvent::Resume { task_id } => {
                let task = self.get_task(task_id)?;
                if task.status != DownloadStatus::Paused {
                    return Err(invalid_transition(task_id, task.status, "resume"));
                }
                Ok(())
            }
            DownloadEvent::Complete { task_id, .. } => {
                let task = self.get_task(task_id)?;
                if task.status != DownloadStatus::Running {
                    return Err(invalid_transition(task_id, task.status, "complete"));
                }
                Ok(())
            }
            DownloadEvent::Fail { task_id, .. } => {
                let task = self.get_task(task_id)?;
                if !matches!(
                    task.status,
                    DownloadStatus::Queued | DownloadStatus::Running
                ) {
                    return Err(invalid_transition(task_id, task.status, "fail"));
                }
                Ok(())
            }
            DownloadEvent::Cancel { task_id } => {
                let task = self.get_task(task_id)?;
                if !matches!(
                    task.status,
                    DownloadStatus::Queued
                        | DownloadStatus::Running
                        | DownloadStatus::Paused
                        | DownloadStatus::Failed
                ) {
                    return Err(invalid_transition(task_id, task.status, "cancel"));
                }
                Ok(())
            }
            DownloadEvent::Retry { task_id } => {
                let task = self.get_task(task_id)?;
                if !matches!(
                    task.status,
                    DownloadStatus::Failed | DownloadStatus::Cancelled
                ) {
                    return Err(invalid_transition(task_id, task.status, "retry"));
                }
                Ok(())
            }
            DownloadEvent::ClearFinished => Ok(()),
        }
    }

    /// Number of tasks currently executing.
    pub fn running_count(&self) -> usize {
        self.tasks
            .values()
            .filter(|t| t.status == DownloadStatus::Running)
            .count()
    }

    /// Remaining concurrent execution slots for the given concurrency cap.
    pub fn available_slots(&self, max_concurrency: usize) -> usize {
        max_concurrency.saturating_sub(self.running_count())
    }

    /// Deterministically selects queued task IDs in FIFO insertion order
    /// up to `available_slots(max_concurrency)`.
    pub fn schedulable_task_ids(&self, max_concurrency: usize) -> Vec<String> {
        let slots = self.available_slots(max_concurrency);
        if slots == 0 {
            return Vec::new();
        }
        self.order
            .iter()
            .filter(|id| {
                self.tasks
                    .get(*id)
                    .is_some_and(|t| t.status == DownloadStatus::Queued)
            })
            .take(slots)
            .cloned()
            .collect()
    }

    /// Applies a progress update only when it satisfies the throttle policy,
    /// suppressing high-frequency sub-threshold jitter while always passing
    /// the first emission, completion (`>= 1.0`), delta jumps, and interval ticks.
    pub fn apply_progress_throttled(
        &mut self,
        task_id: &str,
        progress: f32,
        bytes_downloaded: u64,
        total_bytes: Option<u64>,
        now_ms: u64,
        policy: DownloadThrottlePolicy,
    ) -> Result<bool, StateError> {
        if !progress.is_finite() {
            return Err(StateError::NonFiniteProgress);
        }
        let id = task_id.trim();
        let clamped = progress.clamp(0.0, 1.0);
        let (status, prev_progress, prev_bytes, prev_total) = {
            let task = self.get_task(id)?;
            (
                task.status,
                task.progress,
                task.bytes_downloaded,
                task.total_bytes,
            )
        };
        if status != DownloadStatus::Running {
            return Err(invalid_transition(id, status, "update_progress"));
        }
        if (prev_progress - clamped).abs() < f32::EPSILON
            && prev_bytes == bytes_downloaded
            && prev_total == total_bytes
        {
            return Ok(false);
        }
        let force_emit = clamped >= 1.0;
        let allow = match self.last_progress_emit_ms.get(id) {
            None => true,
            Some(&last_ms) => {
                force_emit
                    || now_ms.saturating_sub(last_ms) >= policy.min_interval_ms
                    || (clamped - prev_progress).abs() >= policy.min_delta
            }
        };
        if !allow {
            return Ok(false);
        }
        let task = self.get_task_mut(id)?;
        task.progress = clamped;
        task.bytes_downloaded = bytes_downloaded;
        task.total_bytes = total_bytes;
        self.last_progress_emit_ms.insert(id.to_string(), now_ms);
        Ok(true)
    }

    pub fn apply(&mut self, event: DownloadEvent) -> Result<bool, StateError> {
        self.validate(&event)?;

        match event {
            DownloadEvent::Enqueue {
                task_id,
                source,
                title,
                target_path,
            } => {
                let id = task_id.trim().to_string();
                let task = DownloadTask {
                    task_id: id.clone(),
                    source: source.trim().to_string(),
                    title: if title.trim().is_empty() {
                        id.clone()
                    } else {
                        title.trim().to_string()
                    },
                    target_path: target_path.trim().to_string(),
                    status: DownloadStatus::Queued,
                    progress: 0.0,
                    bytes_downloaded: 0,
                    total_bytes: None,
                    error: None,
                    attempt: 0,
                };
                self.order.push(id.clone());
                self.tasks.insert(id, task);
                Ok(true)
            }
            DownloadEvent::MarkRunning { task_id } => {
                let task = self.get_task_mut(&task_id)?;
                task.status = DownloadStatus::Running;
                task.attempt = task.attempt.saturating_add(1);
                task.error = None;
                Ok(true)
            }
            DownloadEvent::UpdateProgress {
                task_id,
                progress,
                bytes_downloaded,
                total_bytes,
            } => {
                let clamped = progress.clamp(0.0, 1.0);
                let task = self.get_task_mut(&task_id)?;
                if (task.progress - clamped).abs() < f32::EPSILON
                    && task.bytes_downloaded == bytes_downloaded
                    && task.total_bytes == total_bytes
                {
                    return Ok(false);
                }
                task.progress = clamped;
                task.bytes_downloaded = bytes_downloaded;
                task.total_bytes = total_bytes;
                Ok(true)
            }
            DownloadEvent::Pause { task_id } => {
                let id = task_id.trim().to_string();
                let task = self.get_task_mut(&id)?;
                task.status = DownloadStatus::Paused;
                self.last_progress_emit_ms.remove(&id);
                Ok(true)
            }
            DownloadEvent::Resume { task_id } => {
                let task = self.get_task_mut(&task_id)?;
                task.status = DownloadStatus::Queued;
                task.error = None;
                Ok(true)
            }
            DownloadEvent::Complete {
                task_id,
                bytes_downloaded,
            } => {
                let id = task_id.trim().to_string();
                let task = self.get_task_mut(&id)?;
                task.status = DownloadStatus::Completed;
                task.progress = 1.0;
                task.error = None;
                if let Some(bytes) = bytes_downloaded {
                    task.bytes_downloaded = bytes;
                    if task.total_bytes.is_none() {
                        task.total_bytes = Some(bytes);
                    }
                }
                self.last_progress_emit_ms.remove(&id);
                Ok(true)
            }
            DownloadEvent::Fail { task_id, error } => {
                let id = task_id.trim().to_string();
                let task = self.get_task_mut(&id)?;
                task.status = DownloadStatus::Failed;
                task.error = Some(error);
                self.last_progress_emit_ms.remove(&id);
                Ok(true)
            }
            DownloadEvent::Cancel { task_id } => {
                let id = task_id.trim().to_string();
                let task = self.get_task_mut(&id)?;
                task.status = DownloadStatus::Cancelled;
                self.last_progress_emit_ms.remove(&id);
                Ok(true)
            }
            DownloadEvent::Retry { task_id } => {
                let id = task_id.trim().to_string();
                let task = self.get_task_mut(&id)?;
                task.status = DownloadStatus::Queued;
                task.progress = 0.0;
                task.bytes_downloaded = 0;
                task.error = None;
                self.last_progress_emit_ms.remove(&id);
                Ok(true)
            }
            DownloadEvent::ClearFinished => {
                let before = self.tasks.len();
                self.tasks.retain(|_, t| {
                    !matches!(
                        t.status,
                        DownloadStatus::Completed | DownloadStatus::Cancelled
                    )
                });
                self.order.retain(|id| self.tasks.contains_key(id));
                self.last_progress_emit_ms
                    .retain(|id, _| self.tasks.contains_key(id));
                Ok(self.tasks.len() != before)
            }
        }
    }

    pub fn task(&self, task_id: &str) -> Option<&DownloadTask> {
        self.tasks.get(task_id.trim())
    }

    pub fn view(&self) -> DownloadQueueView {
        let mut summary = DownloadSummary::default();
        let mut tasks = Vec::with_capacity(self.order.len());
        let mut progress_sum = 0.0_f32;
        let mut active_or_done_count = 0usize;

        for id in &self.order {
            if let Some(task) = self.tasks.get(id) {
                summary.total += 1;
                match task.status {
                    DownloadStatus::Queued => {
                        summary.queued += 1;
                        active_or_done_count += 1;
                    }
                    DownloadStatus::Running => {
                        summary.running += 1;
                        progress_sum += task.progress;
                        active_or_done_count += 1;
                    }
                    DownloadStatus::Paused => {
                        summary.paused += 1;
                        progress_sum += task.progress;
                        active_or_done_count += 1;
                    }
                    DownloadStatus::Completed => {
                        summary.completed += 1;
                        progress_sum += 1.0;
                        active_or_done_count += 1;
                    }
                    DownloadStatus::Failed => summary.failed += 1,
                    DownloadStatus::Cancelled => summary.cancelled += 1,
                }
                tasks.push(task.clone());
            }
        }

        summary.overall_progress = if active_or_done_count == 0 {
            0.0
        } else {
            (progress_sum / active_or_done_count as f32).clamp(0.0, 1.0)
        };

        DownloadQueueView { summary, tasks }
    }

    fn get_task(&self, task_id: &str) -> Result<&DownloadTask, StateError> {
        self.tasks
            .get(task_id.trim())
            .ok_or_else(|| StateError::DownloadTaskNotFound(task_id.trim().into()))
    }

    fn get_task_mut(&mut self, task_id: &str) -> Result<&mut DownloadTask, StateError> {
        self.tasks
            .get_mut(task_id.trim())
            .ok_or_else(|| StateError::DownloadTaskNotFound(task_id.trim().into()))
    }
}

fn invalid_transition(task_id: &str, from: DownloadStatus, action: &str) -> StateError {
    StateError::InvalidDownloadTransition {
        task_id: task_id.trim().into(),
        from: from.as_str().into(),
        action: action.into(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn enqueue(state: &mut DownloadQueueState, id: &str) {
        state
            .apply(DownloadEvent::Enqueue {
                task_id: id.into(),
                source: "pixiv".into(),
                title: format!("Work {id}"),
                target_path: format!("/tmp/{id}.png"),
            })
            .unwrap();
    }

    #[test]
    fn scheduler_respects_fifo_and_concurrency_cap() {
        let mut state = DownloadQueueState::default();
        for id in ["t1", "t2", "t3", "t4"] {
            enqueue(&mut state, id);
        }
        assert_eq!(state.available_slots(2), 2);
        assert_eq!(state.schedulable_task_ids(2), vec!["t1", "t2"]);

        state
            .apply(DownloadEvent::MarkRunning {
                task_id: "t1".into(),
            })
            .unwrap();
        state
            .apply(DownloadEvent::Pause {
                task_id: "t2".into(),
            })
            .unwrap();
        assert_eq!(state.running_count(), 1);
        assert_eq!(state.available_slots(2), 1);
        // Paused t2 is skipped in favor of queued t3.
        assert_eq!(state.schedulable_task_ids(2), vec!["t3"]);

        state
            .apply(DownloadEvent::MarkRunning {
                task_id: "t3".into(),
            })
            .unwrap();
        assert_eq!(state.available_slots(2), 0);
        assert!(state.schedulable_task_ids(2).is_empty());
    }

    #[test]
    fn progress_throttling_suppresses_jitter_and_emits_completion() {
        let mut state = DownloadQueueState::default();
        enqueue(&mut state, "p1");
        state
            .apply(DownloadEvent::MarkRunning {
                task_id: "p1".into(),
            })
            .unwrap();
        let policy = DownloadThrottlePolicy {
            min_interval_ms: 120,
            min_delta: 0.05,
        };

        // First progress update always passes.
        assert!(
            state
                .apply_progress_throttled("p1", 0.10, 100, Some(1000), 1000, policy)
                .unwrap()
        );
        // Rapid tiny update within interval and below delta is suppressed.
        assert!(
            !state
                .apply_progress_throttled("p1", 0.11, 110, Some(1000), 1040, policy)
                .unwrap()
        );
        assert!((state.task("p1").unwrap().progress - 0.10).abs() < f32::EPSILON);
        // Delta jump >= 0.05 passes even inside interval.
        assert!(
            state
                .apply_progress_throttled("p1", 0.18, 180, Some(1000), 1050, policy)
                .unwrap()
        );
        // Elapsed >= 120ms passes even for small delta.
        assert!(
            state
                .apply_progress_throttled("p1", 0.19, 190, Some(1000), 1180, policy)
                .unwrap()
        );
        // Completion (1.0) always bypasses throttle.
        assert!(
            state
                .apply_progress_throttled("p1", 1.0, 1000, Some(1000), 1190, policy)
                .unwrap()
        );
        // Clearing finished tasks also drops throttle timestamps.
        state
            .apply(DownloadEvent::Complete {
                task_id: "p1".into(),
                bytes_downloaded: Some(1000),
            })
            .unwrap();
        assert!(state.apply(DownloadEvent::ClearFinished).unwrap());
        assert!(state.last_progress_emit_ms.is_empty());
    }

    #[test]
    fn state_machine_rejects_invalid_transitions_and_computes_summary() {
        let mut state = DownloadQueueState::default();
        enqueue(&mut state, "a");
        enqueue(&mut state, "b");
        assert!(matches!(
            state.apply(DownloadEvent::Complete {
                task_id: "a".into(),
                bytes_downloaded: None,
            }),
            Err(StateError::InvalidDownloadTransition { .. })
        ));
        assert!(matches!(
            state.apply(DownloadEvent::UpdateProgress {
                task_id: "a".into(),
                progress: f32::NAN,
                bytes_downloaded: 0,
                total_bytes: None,
            }),
            Err(StateError::NonFiniteProgress)
        ));
        state
            .apply(DownloadEvent::MarkRunning {
                task_id: "a".into(),
            })
            .unwrap();
        state
            .apply(DownloadEvent::UpdateProgress {
                task_id: "a".into(),
                progress: 0.5,
                bytes_downloaded: 50,
                total_bytes: Some(100),
            })
            .unwrap();
        state
            .apply(DownloadEvent::Fail {
                task_id: "b".into(),
                error: "timeout".into(),
            })
            .unwrap();
        let view = state.view();
        assert_eq!(view.summary.total, 2);
        assert_eq!(view.summary.running, 1);
        assert_eq!(view.summary.failed, 1);
        // Overall progress averages active/done tasks (only "a" at 0.5; failed "b" excluded).
        assert!((view.summary.overall_progress - 0.5).abs() < f32::EPSILON);
    }
}

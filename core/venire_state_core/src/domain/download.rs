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

#[derive(Debug, Clone, Default)]
pub struct DownloadQueueState {
    /// Deterministic order by insertion sequence; lookup by task_id.
    order: Vec<String>,
    tasks: BTreeMap<String, DownloadTask>,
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
                let task = self.get_task_mut(&task_id)?;
                task.status = DownloadStatus::Paused;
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
                let task = self.get_task_mut(&task_id)?;
                task.status = DownloadStatus::Completed;
                task.progress = 1.0;
                task.error = None;
                if let Some(bytes) = bytes_downloaded {
                    task.bytes_downloaded = bytes;
                    if task.total_bytes.is_none() {
                        task.total_bytes = Some(bytes);
                    }
                }
                Ok(true)
            }
            DownloadEvent::Fail { task_id, error } => {
                let task = self.get_task_mut(&task_id)?;
                task.status = DownloadStatus::Failed;
                task.error = Some(error);
                Ok(true)
            }
            DownloadEvent::Cancel { task_id } => {
                let task = self.get_task_mut(&task_id)?;
                task.status = DownloadStatus::Cancelled;
                Ok(true)
            }
            DownloadEvent::Retry { task_id } => {
                let task = self.get_task_mut(&task_id)?;
                task.status = DownloadStatus::Queued;
                task.progress = 0.0;
                task.bytes_downloaded = 0;
                task.error = None;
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

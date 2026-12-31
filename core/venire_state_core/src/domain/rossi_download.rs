//! Crux domain for Rossi Download Queue Scheduler, Chapter Matcher,
//! Hashed Asset Storage Summary, and Reader Activity Gate (`NSH-112`).
//!
//! Ported from:
//! - `vendor/rossi/lib/page/download/adapters/download_chapter_matcher.dart`
//! - `vendor/rossi/lib/service/download/{download_queue_manager,reader_activity_gate,download_speed_meter}.dart`

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

use crate::revision::StateError;

// ── DownloadChapterMatcher (exact port) ─────────────────────────────────────

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DownloadChapterRef {
    pub id: String,
    pub request_id: String,
    pub order: i32,
}

impl DownloadChapterRef {
    pub fn effective_request_id(&self) -> &str {
        if self.request_id.trim().is_empty() {
            &self.id
        } else {
            &self.request_id
        }
    }

    pub fn matches(&self, target: &str) -> bool {
        let normalized = target.trim();
        if normalized.is_empty() {
            return false;
        }
        self.id == normalized
            || self.effective_request_id() == normalized
            || self.order.to_string() == normalized
    }
}

pub fn find_download_chapter<'a>(
    chapters: &'a [DownloadChapterRef],
    target: &str,
    fallback_to_first: bool,
) -> Option<&'a DownloadChapterRef> {
    chapters
        .iter()
        .find(|ch| ch.matches(target))
        .or_else(|| if fallback_to_first { chapters.first() } else { None })
}

// ── Download Queue Scheduler & Reader Activity Gate ─────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum RossiDownloadPhase {
    #[default]
    Queued,
    Running,
    Paused,
    YieldedToReader,
    Completed,
    Failed,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RossiDownloadJob {
    pub task_id: String,
    pub source: String,
    pub comic_id: String,
    pub title: String,
    pub chapter_ids: Vec<String>,
    pub phase: RossiDownloadPhase,
    pub pinned: bool,
    pub priority: i32,
    pub completed_pages: u32,
    pub total_pages: u32,
    pub retry_count: u8,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct DownloadStorageSummary {
    pub total_bytes: u64,
    pub comic_count: u32,
    pub chapter_count: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RossiDownloadEvent {
    Enqueue {
        task_id: String,
        source: String,
        comic_id: String,
        title: String,
        chapter_ids: Vec<String>,
        pinned: bool,
    },
    SetConcurrencyLimit {
        max_concurrent: u8,
    },
    SetReaderActive {
        active: bool,
    },
    SetTaskPinned {
        task_id: String,
        pinned: bool,
    },
    PauseTask {
        task_id: String,
    },
    ResumeTask {
        task_id: String,
    },
    PauseAll,
    ResumeAll,
    UpdateProgress {
        task_id: String,
        completed_pages: u32,
        total_pages: u32,
        bytes_per_sec: u64,
    },
    CompleteTask {
        task_id: String,
    },
    FailTask {
        task_id: String,
        error: String,
    },
    DeleteDownloadedComic {
        source: String,
        comic_id: String,
    },
    UpdateStorageSummary {
        summary: DownloadStorageSummary,
    },
}

#[derive(Debug, Clone)]
pub struct RossiDownloadState {
    pub jobs: BTreeMap<String, RossiDownloadJob>,
    pub max_concurrent: u8,
    pub reader_active: bool,
    pub bytes_per_sec: u64,
    pub storage_summary: DownloadStorageSummary,
}

impl Default for RossiDownloadState {
    fn default() -> Self {
        Self {
            jobs: BTreeMap::new(),
            max_concurrent: 3,
            reader_active: false,
            bytes_per_sec: 0,
            storage_summary: DownloadStorageSummary::default(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct RossiDownloadView {
    pub active_count: usize,
    pub queued_count: usize,
    pub paused_count: usize,
    pub completed_count: usize,
    pub failed_count: usize,
    pub effective_concurrency: u8,
    pub reader_active: bool,
    pub bytes_per_sec: u64,
    pub storage_summary: DownloadStorageSummary,
    pub ordered_task_ids: Vec<String>,
}

impl RossiDownloadState {
    pub fn effective_concurrency(&self) -> u8 {
        if self.reader_active {
            1.min(self.max_concurrent)
        } else {
            self.max_concurrent.max(1)
        }
    }

    pub fn validate(&self, event: &RossiDownloadEvent) -> Result<(), StateError> {
        match event {
            RossiDownloadEvent::Enqueue {
                task_id,
                source,
                comic_id,
                ..
            } => {
                if task_id.trim().is_empty()
                    || source.trim().is_empty()
                    || comic_id.trim().is_empty()
                {
                    return Err(StateError::EmptyIdentifier {
                        field: "download_task".into(),
                    });
                }
                Ok(())
            }
            RossiDownloadEvent::DeleteDownloadedComic { source, comic_id } => {
                if source.trim().is_empty() || comic_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "downloaded_comic".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    fn rebalance_schedule(&mut self) {
        let limit = usize::from(self.effective_concurrency());
        let mut ordered: Vec<String> = self.ordered_ids();
        let mut running = 0usize;
        for id in ordered.drain(..) {
            let Some(job) = self.jobs.get_mut(&id) else {
                continue;
            };
            match job.phase {
                RossiDownloadPhase::Running => {
                    if running < limit {
                        running += 1;
                    } else if self.reader_active {
                        job.phase = RossiDownloadPhase::YieldedToReader;
                    } else {
                        job.phase = RossiDownloadPhase::Queued;
                    }
                }
                RossiDownloadPhase::Queued | RossiDownloadPhase::YieldedToReader => {
                    if running < limit {
                        job.phase = RossiDownloadPhase::Running;
                        running += 1;
                    }
                }
                _ => {}
            }
        }
    }

    fn ordered_ids(&self) -> Vec<String> {
        let mut list: Vec<&RossiDownloadJob> = self.jobs.values().collect();
        list.sort_by(|a, b| {
            b.pinned
                .cmp(&a.pinned)
                .then_with(|| b.priority.cmp(&a.priority))
                .then_with(|| a.task_id.cmp(&b.task_id))
        });
        list.into_iter().map(|j| j.task_id.clone()).collect()
    }

    pub fn apply(&mut self, event: RossiDownloadEvent) -> bool {
        match event {
            RossiDownloadEvent::Enqueue {
                task_id,
                source,
                comic_id,
                title,
                chapter_ids,
                pinned,
            } => {
                let id = task_id.trim().to_string();
                self.jobs.insert(
                    id.clone(),
                    RossiDownloadJob {
                        task_id: id,
                        source: source.trim().to_string(),
                        comic_id: comic_id.trim().to_string(),
                        title,
                        chapter_ids,
                        phase: RossiDownloadPhase::Queued,
                        pinned,
                        priority: 0,
                        completed_pages: 0,
                        total_pages: 0,
                        retry_count: 0,
                        error: None,
                    },
                );
                self.rebalance_schedule();
                true
            }
            RossiDownloadEvent::SetConcurrencyLimit { max_concurrent } => {
                let clamped = max_concurrent.clamp(1, 8);
                if self.max_concurrent == clamped {
                    return false;
                }
                self.max_concurrent = clamped;
                self.rebalance_schedule();
                true
            }
            RossiDownloadEvent::SetReaderActive { active } => {
                if self.reader_active == active {
                    return false;
                }
                self.reader_active = active;
                self.rebalance_schedule();
                true
            }
            RossiDownloadEvent::SetTaskPinned { task_id, pinned } => {
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    if job.pinned == pinned {
                        return false;
                    }
                    job.pinned = pinned;
                    self.rebalance_schedule();
                    return true;
                }
                false
            }
            RossiDownloadEvent::PauseTask { task_id } => {
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    job.phase = RossiDownloadPhase::Paused;
                    self.rebalance_schedule();
                    return true;
                }
                false
            }
            RossiDownloadEvent::ResumeTask { task_id } => {
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    job.phase = RossiDownloadPhase::Queued;
                    job.error = None;
                    self.rebalance_schedule();
                    return true;
                }
                false
            }
            RossiDownloadEvent::PauseAll => {
                let mut changed = false;
                for job in self.jobs.values_mut() {
                    if matches!(
                        job.phase,
                        RossiDownloadPhase::Running
                            | RossiDownloadPhase::Queued
                            | RossiDownloadPhase::YieldedToReader
                    ) {
                        job.phase = RossiDownloadPhase::Paused;
                        changed = true;
                    }
                }
                changed
            }
            RossiDownloadEvent::ResumeAll => {
                let mut changed = false;
                for job in self.jobs.values_mut() {
                    if job.phase == RossiDownloadPhase::Paused {
                        job.phase = RossiDownloadPhase::Queued;
                        changed = true;
                    }
                }
                if changed {
                    self.rebalance_schedule();
                }
                changed
            }
            RossiDownloadEvent::UpdateProgress {
                task_id,
                completed_pages,
                total_pages,
                bytes_per_sec,
            } => {
                self.bytes_per_sec = bytes_per_sec;
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    job.completed_pages = completed_pages;
                    job.total_pages = total_pages;
                    return true;
                }
                false
            }
            RossiDownloadEvent::CompleteTask { task_id } => {
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    job.phase = RossiDownloadPhase::Completed;
                    self.rebalance_schedule();
                    return true;
                }
                false
            }
            RossiDownloadEvent::FailTask { task_id, error } => {
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    job.phase = RossiDownloadPhase::Failed;
                    job.retry_count = job.retry_count.saturating_add(1);
                    job.error = Some(error);
                    self.rebalance_schedule();
                    return true;
                }
                false
            }
            RossiDownloadEvent::DeleteDownloadedComic { .. } => true,
            RossiDownloadEvent::UpdateStorageSummary { summary } => {
                self.storage_summary = summary;
                true
            }
        }
    }

    pub fn view(&self) -> RossiDownloadView {
        let mut active_count = 0;
        let mut queued_count = 0;
        let mut paused_count = 0;
        let mut completed_count = 0;
        let mut failed_count = 0;
        for job in self.jobs.values() {
            match job.phase {
                RossiDownloadPhase::Running => active_count += 1,
                RossiDownloadPhase::Queued | RossiDownloadPhase::YieldedToReader => {
                    queued_count += 1
                }
                RossiDownloadPhase::Paused => paused_count += 1,
                RossiDownloadPhase::Completed => completed_count += 1,
                RossiDownloadPhase::Failed => failed_count += 1,
            }
        }
        RossiDownloadView {
            active_count,
            queued_count,
            paused_count,
            completed_count,
            failed_count,
            effective_concurrency: self.effective_concurrency(),
            reader_active: self.reader_active,
            bytes_per_sec: self.bytes_per_sec,
            storage_summary: self.storage_summary.clone(),
            ordered_task_ids: self.ordered_ids(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn chapter_matcher_and_reader_activity_gate() {
        let chapters = vec![
            DownloadChapterRef {
                id: "ch_1".into(),
                request_id: "req_100".into(),
                order: 1,
            },
            DownloadChapterRef {
                id: "ch_2".into(),
                request_id: "".into(),
                order: 2,
            },
        ];
        assert_eq!(find_download_chapter(&chapters, "req_100", false).unwrap().id, "ch_1");
        assert_eq!(find_download_chapter(&chapters, "2", false).unwrap().id, "ch_2");

        let mut st = RossiDownloadState::default();
        for i in 1..=3 {
            st.apply(RossiDownloadEvent::Enqueue {
                task_id: format!("t{i}"),
                source: "bika".into(),
                comic_id: format!("{i}"),
                title: format!("Comic {i}"),
                chapter_ids: vec!["ch_1".into()],
                pinned: false,
            });
        }
        assert_eq!(st.view().active_count, 3);
        st.apply(RossiDownloadEvent::SetReaderActive { active: true });
        assert_eq!(st.view().effective_concurrency, 1);
        assert_eq!(st.view().active_count, 1);
        assert_eq!(st.view().queued_count, 2);
    }
}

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

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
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
    Cancelled,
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

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct DownloadStorageSummary {
    pub total_bytes: u64,
    pub comic_count: u32,
    pub chapter_count: u32,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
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
    SetTaskPriority {
        task_id: String,
        priority: i32,
    },
    PauseTask {
        task_id: String,
    },
    ResumeTask {
        task_id: String,
    },
    RetryTask {
        task_id: String,
    },
    CancelTask {
        task_id: String,
    },
    ClearFinished,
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

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct RossiDownloadView {
    pub active_count: usize,
    pub queued_count: usize,
    #[serde(default)]
    pub yielded_count: usize,
    pub paused_count: usize,
    pub completed_count: usize,
    pub failed_count: usize,
    #[serde(default)]
    pub cancelled_count: usize,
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
            RossiDownloadEvent::SetTaskPriority { task_id, priority } => {
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    if job.priority == priority {
                        return false;
                    }
                    job.priority = priority;
                    self.rebalance_schedule();
                    return true;
                }
                false
            }
            RossiDownloadEvent::PauseTask { task_id } => {
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    if job.phase == RossiDownloadPhase::Paused {
                        return false;
                    }
                    job.phase = RossiDownloadPhase::Paused;
                    self.rebalance_schedule();
                    return true;
                }
                false
            }
            RossiDownloadEvent::ResumeTask { task_id } => {
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    if job.phase != RossiDownloadPhase::Paused {
                        return false;
                    }
                    job.phase = RossiDownloadPhase::Queued;
                    job.error = None;
                    self.rebalance_schedule();
                    return true;
                }
                false
            }
            RossiDownloadEvent::RetryTask { task_id } => {
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    if !matches!(
                        job.phase,
                        RossiDownloadPhase::Failed | RossiDownloadPhase::Cancelled
                    ) {
                        return false;
                    }
                    job.phase = RossiDownloadPhase::Queued;
                    job.completed_pages = 0;
                    job.error = None;
                    self.rebalance_schedule();
                    return true;
                }
                false
            }
            RossiDownloadEvent::CancelTask { task_id } => {
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    if matches!(
                        job.phase,
                        RossiDownloadPhase::Completed | RossiDownloadPhase::Cancelled
                    ) {
                        return false;
                    }
                    job.phase = RossiDownloadPhase::Cancelled;
                    self.rebalance_schedule();
                    return true;
                }
                false
            }
            RossiDownloadEvent::ClearFinished => {
                let before = self.jobs.len();
                self.jobs.retain(|_, job| {
                    !matches!(
                        job.phase,
                        RossiDownloadPhase::Completed | RossiDownloadPhase::Cancelled
                    )
                });
                self.jobs.len() != before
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
                let Some(job) = self.jobs.get_mut(task_id.trim()) else {
                    return false;
                };
                let clamped_completed = if total_pages > 0 {
                    completed_pages.min(total_pages)
                } else {
                    completed_pages
                };
                if job.completed_pages == clamped_completed
                    && job.total_pages == total_pages
                    && self.bytes_per_sec == bytes_per_sec
                {
                    return false;
                }
                job.completed_pages = clamped_completed;
                job.total_pages = total_pages;
                self.bytes_per_sec = bytes_per_sec;
                true
            }
            RossiDownloadEvent::CompleteTask { task_id } => {
                if let Some(job) = self.jobs.get_mut(task_id.trim()) {
                    if job.phase == RossiDownloadPhase::Completed {
                        return false;
                    }
                    job.phase = RossiDownloadPhase::Completed;
                    if job.total_pages > 0 {
                        job.completed_pages = job.total_pages;
                    }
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
                if self.storage_summary == summary {
                    return false;
                }
                self.storage_summary = summary;
                true
            }
        }
    }

    pub fn view(&self) -> RossiDownloadView {
        let mut active_count = 0;
        let mut queued_count = 0;
        let mut yielded_count = 0;
        let mut paused_count = 0;
        let mut completed_count = 0;
        let mut failed_count = 0;
        let mut cancelled_count = 0;
        for job in self.jobs.values() {
            match job.phase {
                RossiDownloadPhase::Running => active_count += 1,
                RossiDownloadPhase::Queued => queued_count += 1,
                RossiDownloadPhase::YieldedToReader => {
                    queued_count += 1;
                    yielded_count += 1;
                }
                RossiDownloadPhase::Paused => paused_count += 1,
                RossiDownloadPhase::Completed => completed_count += 1,
                RossiDownloadPhase::Failed => failed_count += 1,
                RossiDownloadPhase::Cancelled => cancelled_count += 1,
            }
        }
        RossiDownloadView {
            active_count,
            queued_count,
            yielded_count,
            paused_count,
            completed_count,
            failed_count,
            cancelled_count,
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
    use crate::{HostAck, HostOperation, VenireEvent, VenireStateRuntime};

    fn enqueue(task_id: &str, comic_id: &str, pinned: bool) -> RossiDownloadEvent {
        RossiDownloadEvent::Enqueue {
            task_id: task_id.into(),
            source: "bika".into(),
            comic_id: comic_id.into(),
            title: format!("Comic {comic_id}"),
            chapter_ids: vec!["ch_1".into()],
            pinned,
        }
    }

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
        assert_eq!(
            find_download_chapter(&chapters, "req_100", false)
                .unwrap()
                .id,
            "ch_1"
        );
        assert_eq!(
            find_download_chapter(&chapters, " 2 ", false).unwrap().id,
            "ch_2"
        );
        assert_eq!(
            find_download_chapter(&chapters, "ch_2", false).unwrap().id,
            "ch_2"
        );
        assert!(find_download_chapter(&chapters, "   ", false).is_none());
        assert_eq!(
            find_download_chapter(&chapters, "missing", true)
                .unwrap()
                .id,
            "ch_1"
        );

        let mut st = RossiDownloadState::default();
        for i in 1..=3 {
            st.apply(enqueue(&format!("t{i}"), &i.to_string(), false));
        }
        assert_eq!(st.view().active_count, 3);
        assert_eq!(st.view().yielded_count, 0);

        st.apply(RossiDownloadEvent::SetReaderActive { active: true });
        let view = st.view();
        assert_eq!(view.effective_concurrency, 1);
        assert_eq!(view.active_count, 1);
        assert_eq!(view.queued_count, 2);
        assert_eq!(view.yielded_count, 2);

        st.apply(RossiDownloadEvent::SetReaderActive { active: false });
        let view = st.view();
        assert_eq!(view.effective_concurrency, 3);
        assert_eq!(view.active_count, 3);
        assert_eq!(view.yielded_count, 0);
    }

    #[test]
    fn pinning_priority_and_concurrency_clamping() {
        let mut st = RossiDownloadState::default();
        assert!(!st.apply(RossiDownloadEvent::SetConcurrencyLimit { max_concurrent: 3 }));
        assert!(st.apply(RossiDownloadEvent::SetConcurrencyLimit { max_concurrent: 99 }));
        assert_eq!(st.view().effective_concurrency, 8);
        assert!(st.apply(RossiDownloadEvent::SetConcurrencyLimit { max_concurrent: 0 }));
        assert_eq!(st.view().effective_concurrency, 1);

        st.apply(enqueue("t1", "1", false));
        st.apply(enqueue("t2", "2", false));
        st.apply(enqueue("t3", "3", false));
        assert_eq!(st.view().ordered_task_ids, vec!["t1", "t2", "t3"]);

        st.apply(RossiDownloadEvent::SetTaskPriority {
            task_id: "t2".into(),
            priority: 10,
        });
        assert_eq!(st.view().ordered_task_ids, vec!["t2", "t1", "t3"]);
        assert_eq!(st.jobs["t2"].phase, RossiDownloadPhase::Running);
        assert_eq!(st.jobs["t1"].phase, RossiDownloadPhase::Queued);

        st.apply(RossiDownloadEvent::SetTaskPinned {
            task_id: "t3".into(),
            pinned: true,
        });
        assert_eq!(st.view().ordered_task_ids, vec!["t3", "t2", "t1"]);
        assert_eq!(st.jobs["t3"].phase, RossiDownloadPhase::Running);
        assert_eq!(st.jobs["t2"].phase, RossiDownloadPhase::Queued);
    }

    #[test]
    fn lifecycle_bulk_ops_retry_cancel_and_clear_finished() {
        let mut st = RossiDownloadState::default();
        st.apply(enqueue("t1", "1", false));
        st.apply(enqueue("t2", "2", false));

        assert!(st.apply(RossiDownloadEvent::PauseAll));
        assert_eq!(st.view().paused_count, 2);
        assert!(!st.apply(RossiDownloadEvent::PauseAll));

        assert!(st.apply(RossiDownloadEvent::ResumeAll));
        assert_eq!(st.view().active_count, 2);

        assert!(st.apply(RossiDownloadEvent::FailTask {
            task_id: "t1".into(),
            error: "timeout".into(),
        }));
        assert_eq!(st.jobs["t1"].retry_count, 1);
        assert_eq!(st.view().failed_count, 1);

        assert!(st.apply(RossiDownloadEvent::RetryTask {
            task_id: "t1".into(),
        }));
        assert_eq!(st.jobs["t1"].phase, RossiDownloadPhase::Running);
        assert!(st.jobs["t1"].error.is_none());

        assert!(st.apply(RossiDownloadEvent::CompleteTask {
            task_id: "t1".into(),
        }));
        assert!(st.apply(RossiDownloadEvent::CancelTask {
            task_id: "t2".into(),
        }));
        assert!(!st.apply(RossiDownloadEvent::CancelTask {
            task_id: "t1".into(),
        }));

        let view = st.view();
        assert_eq!(view.completed_count, 1);
        assert_eq!(view.cancelled_count, 1);

        assert!(st.apply(RossiDownloadEvent::ClearFinished));
        assert!(st.jobs.is_empty());
        assert!(!st.apply(RossiDownloadEvent::ClearFinished));
    }

    #[test]
    fn progress_update_is_atomic_clamped_and_idempotent() {
        let mut st = RossiDownloadState::default();
        st.apply(enqueue("t1", "1", false));

        assert!(!st.apply(RossiDownloadEvent::UpdateProgress {
            task_id: "missing".into(),
            completed_pages: 5,
            total_pages: 10,
            bytes_per_sec: 4096,
        }));
        assert_eq!(st.bytes_per_sec, 0);

        assert!(st.apply(RossiDownloadEvent::UpdateProgress {
            task_id: "t1".into(),
            completed_pages: 15,
            total_pages: 10,
            bytes_per_sec: 2048,
        }));
        assert_eq!(st.jobs["t1"].completed_pages, 10);
        assert_eq!(st.bytes_per_sec, 2048);

        assert!(!st.apply(RossiDownloadEvent::UpdateProgress {
            task_id: "t1".into(),
            completed_pages: 10,
            total_pages: 10,
            bytes_per_sec: 2048,
        }));
    }

    #[test]
    fn crux_runtime_invariants_throttling_revision_and_effects() {
        let rt = VenireStateRuntime::buffered();
        assert_eq!(rt.view().revision, 0);

        assert!(rt
            .dispatch(VenireEvent::RossiDownload(enqueue("  ", "1", false)))
            .is_err());
        assert!(rt
            .dispatch(VenireEvent::RossiDownload(
                RossiDownloadEvent::DeleteDownloadedComic {
                    source: "bika".into(),
                    comic_id: " ".into(),
                }
            ))
            .is_err());
        assert_eq!(rt.view().revision, 0);

        let enqueue_ev = VenireEvent::RossiDownload(enqueue("t1", "42", true));
        assert!(!enqueue_ev.is_throttlable_progress());
        let rev1 = rt.dispatch(enqueue_ev).unwrap();
        assert_eq!(rev1, 1);

        let ops: Vec<HostOperation> = rt
            .drain_host_buffer()
            .into_iter()
            .map(|mut req| {
                let op = req.operation.clone();
                let _ = rt.resolve_buffered_host(&mut req, HostAck::Ok);
                op
            })
            .collect();
        assert_eq!(
            ops,
            vec![HostOperation::ScheduleRossiDownload {
                task_id: "t1".into(),
                source: "bika".into(),
                comic_id: "42".into(),
                chapter_ids: vec!["ch_1".into()],
            }]
        );

        let progress_ev = VenireEvent::RossiDownload(RossiDownloadEvent::UpdateProgress {
            task_id: "t1".into(),
            completed_pages: 3,
            total_pages: 10,
            bytes_per_sec: 1024,
        });
        assert!(progress_ev.is_throttlable_progress());
        let rev2 = rt.dispatch(progress_ev).unwrap();
        assert!(rev2 > rev1);

        let complete_ev = VenireEvent::RossiDownload(RossiDownloadEvent::CompleteTask {
            task_id: "t1".into(),
        });
        assert!(!complete_ev.is_throttlable_progress());
        let rev3 = rt.dispatch(complete_ev).unwrap();
        assert!(rev3 > rev2);

        let del_ev = VenireEvent::RossiDownload(RossiDownloadEvent::DeleteDownloadedComic {
            source: "bika".into(),
            comic_id: "42".into(),
        });
        let rev4 = rt.dispatch(del_ev).unwrap();
        assert!(rev4 > rev3);
        let del_ops: Vec<HostOperation> = rt
            .drain_host_buffer()
            .into_iter()
            .map(|mut req| {
                let op = req.operation.clone();
                let _ = rt.resolve_buffered_host(&mut req, HostAck::Ok);
                op
            })
            .collect();
        assert_eq!(
            del_ops,
            vec![HostOperation::DeleteRossiDownloadedComic {
                source: "bika".into(),
                comic_id: "42".into(),
            }]
        );
    }
}

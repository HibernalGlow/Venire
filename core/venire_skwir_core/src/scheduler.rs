// Adapted from Skwir v0.10.0, crates/core/src/scheduler.rs (Apache-2.0).
// Modified for Venire mobile read-only use. See UPSTREAM.md.
use crate::cancel::CancelToken;
use std::cmp::Ordering;
use std::collections::BinaryHeap;

/// Task priority. Lower runs first; within a priority, the most recently
/// submitted task runs first (LIFO), which approximates "what the user is
/// looking at right now".
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum Priority {
    /// Needed to paint what is on screen.
    Visible = 0,
    /// Requested by the user but not yet visible.
    Normal = 1,
    /// Speculative or maintenance work.
    Background = 2,
}

type Job = Box<dyn FnOnce() + Send + 'static>;
struct Task {
    priority: Priority,
    seq: u64,
    cancel: CancelToken,
    job: Job,
}

impl PartialEq for Task {
    fn eq(&self, other: &Self) -> bool {
        self.priority == other.priority && self.seq == other.seq
    }
}
impl Eq for Task {}
impl PartialOrd for Task {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}
impl Ord for Task {
    fn cmp(&self, other: &Self) -> Ordering {
        // BinaryHeap is a max-heap: lower priority value and higher seq win.
        other
            .priority
            .cmp(&self.priority)
            .then(self.seq.cmp(&other.seq))
    }
}

/// One local queue. The host's IO executor owns the worker and budget.
/// No implicit thread pool, remote lanes or window callbacks.
pub struct Scheduler {
    queue: BinaryHeap<Task>,
    sequence: u64,
    capacity: std::num::NonZeroUsize,
}

impl Scheduler {
    pub fn new(capacity: std::num::NonZeroUsize) -> Self {
        Self {
            queue: BinaryHeap::new(),
            sequence: 0,
            capacity,
        }
    }

    /// Submit work with a token also visible inside a running job.
    pub fn spawn(
        &mut self,
        priority: Priority,
        cancel: CancelToken,
        job: impl FnOnce(CancelToken) + Send + 'static,
    ) -> std::io::Result<()> {
        crate::fs::active(&cancel)?;
        if self.queue.len() == self.capacity.get() {
            self.queue.retain(|task| !task.cancel.is_cancelled());
            if self.queue.len() == self.capacity.get() {
                return Err(std::io::ErrorKind::WouldBlock.into());
            }
        }
        self.sequence = self
            .sequence
            .checked_add(1)
            .ok_or_else(|| std::io::Error::other("queue sequence exhausted"))?;
        self.queue.push(Task {
            priority,
            seq: self.sequence,
            cancel: cancel.clone(),
            job: Box::new(move || job(cancel)),
        });
        Ok(())
    }

    /// Run on the caller's IO worker. Skip cancelled entries and run at most one job.
    pub fn run_next(&mut self) -> bool {
        while let Some(task) = self.queue.pop() {
            if !task.cancel.is_cancelled() {
                (task.job)();
                return true;
            }
        }
        false
    }
}

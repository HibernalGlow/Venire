// Venire Task 3.2: Incremental listing, visible-item hydration, event coalescing,
// timeout/volume-offline handling, and closed-list generation guards.
// GPL-3.0-or-later.
use std::collections::HashMap;
use std::io;
use std::num::NonZeroUsize;
use std::ops::Range;
use std::time::{Duration, Instant};

use crate::{CancelToken, Changes, Dir, Entry, EntryId, Location, Metadata};

/// Structured error returned by [`ListingSession`] operations.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ListingError {
    Closed,
    Cancelled,
    StaleGeneration { expected: u64, actual: u64 },
    StaleEntry { id: EntryId },
    VolumeOffline { detail: String },
    TimedOut { hydrated: usize },
    Io { kind: io::ErrorKind, detail: String },
}

impl ListingError {
    pub fn from_io(err: io::Error) -> Self {
        let kind = err.kind();
        let raw = err.raw_os_error();
        if kind == io::ErrorKind::Interrupted {
            return Self::Cancelled;
        }
        if kind == io::ErrorKind::InvalidData {
            // Callers with an EntryId convert this into StaleEntry; keep fallback clear.
            return Self::Io {
                kind,
                detail: err.to_string(),
            };
        }
        if is_volume_offline_os_error(kind, raw) {
            return Self::VolumeOffline {
                detail: err.to_string(),
            };
        }
        Self::Io {
            kind,
            detail: err.to_string(),
        }
    }
}

fn is_volume_offline_os_error(kind: io::ErrorKind, raw_os_error: Option<i32>) -> bool {
    if matches!(
        kind,
        io::ErrorKind::NotFound | io::ErrorKind::NotConnected | io::ErrorKind::BrokenPipe
    ) {
        return true;
    }
    // ENXIO (6), EIO (5), ENODEV (19), ESTALE (70 macOS / 116 Linux), EHOSTDOWN/ENETDOWN
    matches!(raw_os_error, Some(5 | 6 | 19 | 70 | 116))
}

/// Summary of one visible-range metadata hydration pass.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct HydrationReport {
    pub hydrated: usize,
    pub already_hydrated: usize,
    pub stale_removed: usize,
    pub timed_out: bool,
}

/// Stateful, window-free directory listing session with generation and close guards.
///
/// Guarantees that a closed or superseded listing can never accept late batches,
/// late metadata hydration results, or late watch events.
pub struct ListingSession {
    location: Location,
    generation: u64,
    closed: bool,
    cancel: CancelToken,
    entries: Vec<Entry>,
    metadata: HashMap<EntryId, Metadata>,
    pending_changes: Changes,
    backlog_merges: usize,
}

impl ListingSession {
    pub fn new(location: Location, generation: u64) -> Self {
        Self {
            location,
            generation,
            closed: false,
            cancel: CancelToken::new(),
            entries: Vec::new(),
            metadata: HashMap::new(),
            pending_changes: Changes::default(),
            backlog_merges: 0,
        }
    }

    pub fn location(&self) -> &Location {
        &self.location
    }

    pub fn generation(&self) -> u64 {
        self.generation
    }

    pub fn is_closed(&self) -> bool {
        self.closed
    }

    pub fn cancel_token(&self) -> CancelToken {
        self.cancel.clone()
    }

    pub fn entries(&self) -> &[Entry] {
        &self.entries
    }

    pub fn metadata_of(&self, id: EntryId) -> Option<Metadata> {
        self.metadata.get(&id).copied()
    }

    pub fn backlog_merges(&self) -> usize {
        self.backlog_merges
    }

    /// Close this listing session and cancel any in-flight reads bound to its token.
    pub fn close(&mut self) {
        self.closed = true;
        self.cancel.cancel();
    }

    /// Reset for a new directory reload, bumping generation and rotating the cancel token.
    pub fn reset_for_reload(&mut self, location: Location) -> u64 {
        self.cancel.cancel();
        self.location = location;
        self.generation = self.generation.saturating_add(1);
        self.closed = false;
        self.cancel = CancelToken::new();
        self.entries.clear();
        self.metadata.clear();
        self.pending_changes = Changes::default();
        self.backlog_merges = 0;
        self.generation
    }

    fn guard_generation(&self, generation: u64) -> Result<(), ListingError> {
        if self.closed {
            return Err(ListingError::Closed);
        }
        if generation != self.generation {
            return Err(ListingError::StaleGeneration {
                expected: self.generation,
                actual: generation,
            });
        }
        if self.cancel.is_cancelled() {
            return Err(ListingError::Cancelled);
        }
        Ok(())
    }

    /// Accept one incremental batch produced for `generation`.
    /// Rejects late results after `close()` or after a reload bumped `generation`.
    pub fn apply_batch(
        &mut self,
        generation: u64,
        batch: Vec<Entry>,
    ) -> Result<usize, ListingError> {
        self.guard_generation(generation)?;
        let added = batch.len();
        self.entries.extend(batch);
        Ok(added)
    }

    /// Accept a single entry's hydrated metadata for `generation`.
    pub fn apply_metadata(
        &mut self,
        generation: u64,
        id: EntryId,
        meta: Metadata,
    ) -> Result<(), ListingError> {
        self.guard_generation(generation)?;
        if !self.entries.iter().any(|e| e.id() == id) {
            return Err(ListingError::StaleEntry { id });
        }
        self.metadata.insert(id, meta);
        Ok(())
    }

    /// Coalesce backlogged watch events into a single dirty set; rejects events if closed.
    pub fn enqueue_changes(&mut self, generation: u64, changes: Changes) -> Result<(), ListingError> {
        self.guard_generation(generation)?;
        self.pending_changes.merge(changes);
        self.backlog_merges += 1;
        Ok(())
    }

    /// Drain coalesced watch changes accumulated since the last UI/refresh tick.
    pub fn drain_pending_changes(&mut self) -> Changes {
        self.backlog_merges = 0;
        std::mem::take(&mut self.pending_changes)
    }

    /// Stream an authorized local directory into this session in incremental batches,
    /// invoking `on_first_batch` / `on_batch` as each chunk arrives.
    pub fn load_incremental(
        &mut self,
        dir: &Dir,
        batch_size: NonZeroUsize,
        mut on_batch: impl FnMut(&[Entry]) -> bool,
    ) -> Result<usize, ListingError> {
        let generation = self.generation;
        self.guard_generation(generation)?;
        let token = self.cancel.clone();
        let mut total = 0usize;
        let mut batches = Vec::new();
        let mut aborted_early = false;

        let res = dir.list_batched(batch_size, &token, |batch| {
            let keep_going = on_batch(&batch);
            batches.push(batch);
            if !keep_going {
                aborted_early = true;
            }
            keep_going
        });

        match res {
            Ok(()) => {}
            Err(e) => return Err(ListingError::from_io(e)),
        }

        for batch in batches {
            total += self.apply_batch(generation, batch)?;
        }
        if aborted_early && self.closed {
            return Err(ListingError::Closed);
        }
        Ok(total)
    }

    /// Hydrate metadata only for the visible slice `visible_range`, bounded by `timeout`.
    /// Stale entries (same-name replacement with changed inode/dev) are detected and evicted.
    pub fn hydrate_visible(
        &mut self,
        dir: &Dir,
        visible_range: Range<usize>,
        timeout: Duration,
    ) -> Result<HydrationReport, ListingError> {
        let generation = self.generation;
        self.guard_generation(generation)?;

        let deadline = Instant::now() + timeout;
        let len = self.entries.len();
        let start = visible_range.start.min(len);
        let end = visible_range.end.min(len);

        let mut report = HydrationReport {
            hydrated: 0,
            already_hydrated: 0,
            stale_removed: 0,
            timed_out: false,
        };
        let mut stale_ids = Vec::new();

        for idx in start..end {
            if self.cancel.is_cancelled() {
                return Err(ListingError::Cancelled);
            }
            if Instant::now() > deadline {
                report.timed_out = true;
                break;
            }
            let entry = &self.entries[idx];
            let id = entry.id();
            if self.metadata.contains_key(&id) {
                report.already_hydrated += 1;
                continue;
            }
            match dir.metadata(entry) {
                Ok(meta) => {
                    self.metadata.insert(id, meta);
                    report.hydrated += 1;
                }
                Err(err) if err.kind() == io::ErrorKind::InvalidData => {
                    stale_ids.push(id);
                }
                Err(err) => {
                    return Err(ListingError::from_io(err));
                }
            }
        }

        if !stale_ids.is_empty() {
            report.stale_removed = stale_ids.len();
            self.entries.retain(|e| !stale_ids.contains(&e.id()));
            for id in stale_ids {
                self.metadata.remove(&id);
            }
        }

        Ok(report)
    }
}

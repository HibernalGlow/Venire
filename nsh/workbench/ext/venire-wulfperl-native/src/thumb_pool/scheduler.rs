//! Framework-agnostic visible-set priority scheduler, direction-aware viewport
//! prefetch planner, dual-queue (`light`/`heavy`) reranking with pre-I/O
//! cancellation, and concurrent whole-file read budget gate.
//!
//! Pure `std` Rust — zero UI framework, FFI, or `vendor/` dependencies.

use std::collections::{HashMap, HashSet, VecDeque};
use std::sync::{Condvar, Mutex};

use super::cache::{Ask, ThumbCache};

/// Minimum heavy worker concurrency for low-core hosts.
pub const MIN_HEAVY_WORKERS: usize = 4;
/// Worker cap per pool when low-memory mode (`few`) is enabled.
pub const FEW_WORKERS: usize = 4;
/// Default concurrent whole-file read budget for heavy decoders (512 MiB).
pub const READ_BUDGET_BYTES: u64 = 512 << 20;
/// Low-memory concurrent whole-file read budget (128 MiB).
pub const SMALL_READ_BUDGET_BYTES: u64 = 128 << 20;
/// File size threshold at or above which thumbnails route to the heavy pool (8 MiB).
pub const HEAVY_FILE_THRESHOLD_BYTES: u64 = 8 << 20;

/// Classifies a thumbnail decode request into `JobClass::Light` or `JobClass::Heavy`
/// matching `venire_state_core::domain::thumb_budget::classify_thumb_job`.
pub fn classify_job_class(path: &str, byte_size: u64) -> JobClass {
    if byte_size >= HEAVY_FILE_THRESHOLD_BYTES {
        return JobClass::Heavy;
    }
    let trimmed = path.trim();
    let Some(ext) = trimmed.rsplit('.').next() else {
        return JobClass::Light;
    };
    if !trimmed.contains('.') {
        return JobClass::Light;
    }
    match ext.to_ascii_lowercase().as_str() {
        "png" | "tif" | "tiff" | "avif" | "jxl" | "webp" | "heic" | "heif" | "gif" | "psd"
        | "pdf" | "cbz" | "cbr" | "cb7" | "cbt" | "zip" | "rar" | "7z" | "tar" => JobClass::Heavy,
        _ => JobClass::Light,
    }
}

/// Computes heavy worker count from light worker count (at least `MIN_HEAVY_WORKERS`).
#[inline]
pub const fn heavy_workers(light_workers: usize) -> usize {
    if light_workers < MIN_HEAVY_WORKERS {
        MIN_HEAVY_WORKERS
    } else {
        light_workers
    }
}

/// Scroll direction reported by the host `<List>` / virtual grid.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ScrollDir {
    #[default]
    Idle,
    Down,
    Up,
}

/// Viewport geometry for a single frame of a virtualized thumbnail grid.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Viewport {
    /// First visible item index (inclusive).
    pub first: usize,
    /// Last visible item index (inclusive).
    pub last: usize,
    /// Total item count in the current directory/collection.
    pub total: usize,
    /// Number of columns per row (at least 1).
    pub cols: usize,
    /// Number of rows per screen page (at least 1).
    pub page_rows: usize,
    pub dir: ScrollDir,
}

/// Direction-aware viewport planning matching Rosier `ui_browse.rs`:
/// - Marks visible tiles `first..=last` first so on-screen tiles always rank ahead.
/// - When `Idle` and visible tiles are still missing, skips lookahead so first-paint
///   gets 100% of worker capacity.
/// - When `Idle` and visible tiles are complete, prefetches `2 * page` rows down then
///   `1 * page` row up (nearest first), bounded by `cache.want_ahead()`.
/// - When scrolling `Down`/`Up`, prefetches strictly in the travel direction, bounded
///   by `cache.want_ahead()`.
pub fn plan_viewport_frame<T>(cache: &mut ThumbCache<T>, vp: Viewport) -> Ask {
    cache.begin_frame();
    if vp.total == 0 {
        return cache.ask();
    }

    let first = vp.first.min(vp.total - 1);
    let last = vp.last.min(vp.total - 1).max(first);
    for i in first..=last {
        cache.saw(i);
    }

    let page_items = vp.cols.max(1).saturating_mul(vp.page_rows.max(1));
    match vp.dir {
        ScrollDir::Idle => {
            if !cache.wanted.is_empty() {
                return cache.ask();
            }
            let down_end = last.saturating_add(1).saturating_add(page_items.saturating_mul(2)).min(vp.total);
            for i in (last + 1)..down_end {
                if !cache.want_ahead(i) {
                    return cache.ask();
                }
            }
            let up_start = first.saturating_sub(page_items);
            for i in (up_start..first).rev() {
                if !cache.want_ahead(i) {
                    return cache.ask();
                }
            }
        }
        ScrollDir::Down => {
            for i in (last + 1)..vp.total {
                if !cache.want_ahead(i) {
                    break;
                }
            }
        }
        ScrollDir::Up => {
            for i in (0..first).rev() {
                if !cache.want_ahead(i) {
                    break;
                }
            }
        }
    }

    cache.ask()
}

/// Unique identity of a thumbnail decode request.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct JobKey {
    pub index: usize,
    pub side: u32,
    pub epoch: u64,
}

/// Routing class distinguishing fast disk-hit / JPEG work from heavy decoders
/// (full-frame PNG, AVIF, JXL, TIFF, CBZ/CBR/PDF cover extraction).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum JobClass {
    Light,
    Heavy,
}

/// Scheduled thumbnail job descriptor.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ThumbJob {
    pub key: JobKey,
    pub class: JobClass,
    pub byte_size: u64,
    pub keep: bool,
}

impl ThumbJob {
    pub const fn new(index: usize, side: u32, epoch: u64, class: JobClass, byte_size: u64) -> Self {
        Self {
            key: JobKey { index, side, epoch },
            class,
            byte_size,
            keep: true,
        }
    }
}

/// Diagnostic counters exported by `ThumbScheduler::stats()`.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct SchedulerStats {
    pub light_queued: usize,
    pub heavy_queued: usize,
    pub running: usize,
    pub wanted: usize,
    pub cancelled_before_io: u64,
    pub handed_to_heavy: u64,
    pub low_memory: bool,
}

#[derive(Default)]
struct SchedulerState {
    light: VecDeque<ThumbJob>,
    heavy: VecDeque<ThumbJob>,
    /// Current UI priority table (`key -> rank`, where `0` is highest priority).
    wanted: HashMap<JobKey, usize>,
    /// Keys currently being processed by a worker (prevents duplicate dispatch).
    running: HashSet<JobKey>,
    low_memory: bool,
    cancelled_before_io: u64,
    handed_to_heavy: u64,
}

/// Dual-queue (`light` + `heavy`) visible-set priority scheduler with `rerank`,
/// binary-inserted heavy handoff (`place`), and pre-I/O cancellation.
pub struct ThumbScheduler {
    state: Mutex<SchedulerState>,
}

impl Default for ThumbScheduler {
    fn default() -> Self {
        Self::new()
    }
}

impl ThumbScheduler {
    pub fn new() -> Self {
        Self {
            state: Mutex::new(SchedulerState::default()),
        }
    }

    /// Enables or disables low-memory worker throttling (`FEW_WORKERS = 4`).
    pub fn set_low_memory(&self, low_memory: bool) {
        let mut st = self.state.lock().unwrap_or_else(|e| e.into_inner());
        st.low_memory = low_memory;
    }

    /// Returns whether worker index `worker_idx` is permitted to take work under
    /// the current memory mode.
    pub fn worker_allowed(&self, worker_idx: usize) -> bool {
        let st = self.state.lock().unwrap_or_else(|e| e.into_inner());
        !st.low_memory || worker_idx < FEW_WORKERS
    }

    /// Replaces the desired work set with `jobs` (highest priority first).
    ///
    /// Existing queued `heavy` jobs are retained only if still wanted and re-sorted
    /// by their new priority rank (`rerank`). Jobs already queued in `heavy` are
    /// omitted from `light` (`not_waiting`) so light workers never re-probe them.
    pub fn set_wanted(&self, jobs: Vec<ThumbJob>) {
        let mut st = self.state.lock().unwrap_or_else(|e| e.into_inner());
        st.wanted = jobs
            .iter()
            .enumerate()
            .map(|(rank, job)| (job.key, rank))
            .collect();
        let SchedulerState { heavy, wanted, .. } = &mut *st;
        rerank(heavy, wanted);
        st.light = not_waiting(jobs, heavy);
    }

    /// Dequeues the highest-priority light job for `worker_idx`, skipping any job
    /// no longer in `wanted` or already running.
    pub fn dequeue_light(&self, worker_idx: usize) -> Option<ThumbJob> {
        self.dequeue(false, worker_idx)
    }

    /// Dequeues the highest-priority heavy job for `worker_idx`, skipping any job
    /// no longer in `wanted` or already running.
    pub fn dequeue_heavy(&self, worker_idx: usize) -> Option<ThumbJob> {
        self.dequeue(true, worker_idx)
    }

    fn dequeue(&self, heavy: bool, worker_idx: usize) -> Option<ThumbJob> {
        let mut st = self.state.lock().unwrap_or_else(|e| e.into_inner());
        if st.low_memory && worker_idx >= FEW_WORKERS {
            return None;
        }
        loop {
            let candidate = if heavy {
                st.heavy.pop_front()
            } else {
                st.light.pop_front()
            }?;
            if st.wanted.contains_key(&candidate.key) && !st.running.contains(&candidate.key) {
                st.running.insert(candidate.key);
                return Some(candidate);
            }
        }
    }

    /// Hands a cache-missed heavy job from a light worker to the heavy queue,
    /// inserting it by current priority rank (`place`) so late on-screen tiles jump
    /// ahead of off-screen lookahead rows.
    ///
    /// Returns `true` if queued, or `false` if already dropped from `wanted` or
    /// already present in `heavy`.
    pub fn handoff_to_heavy(&self, job: ThumbJob) -> bool {
        let mut st = self.state.lock().unwrap_or_else(|e| e.into_inner());
        st.running.remove(&job.key);
        if !st.wanted.contains_key(&job.key) {
            st.cancelled_before_io = st.cancelled_before_io.saturating_add(1);
            return false;
        }
        if st.heavy.iter().any(|existing| existing.key == job.key) {
            return false;
        }
        let SchedulerState { heavy, wanted, .. } = &mut *st;
        place(heavy, job, wanted);
        st.handed_to_heavy = st.handed_to_heavy.saturating_add(1);
        true
    }

    /// Pre-I/O cancellation guard: checks whether `key` is still wanted right before
    /// reading from disk. If the viewport moved on, removes `key` from `running`,
    /// increments `cancelled_before_io`, and returns `false`.
    pub fn confirm_wanted_before_io(&self, key: JobKey) -> bool {
        let mut st = self.state.lock().unwrap_or_else(|e| e.into_inner());
        if st.wanted.contains_key(&key) {
            true
        } else {
            st.running.remove(&key);
            st.cancelled_before_io = st.cancelled_before_io.saturating_add(1);
            false
        }
    }

    /// Marks `key` as no longer running once decoding finishes or fails.
    pub fn finish(&self, key: JobKey) {
        let mut st = self.state.lock().unwrap_or_else(|e| e.into_inner());
        st.running.remove(&key);
    }

    /// Returns a point-in-time snapshot of queue lengths and counters.
    pub fn stats(&self) -> SchedulerStats {
        let st = self.state.lock().unwrap_or_else(|e| e.into_inner());
        SchedulerStats {
            light_queued: st.light.len(),
            heavy_queued: st.heavy.len(),
            running: st.running.len(),
            wanted: st.wanted.len(),
            cancelled_before_io: st.cancelled_before_io,
            handed_to_heavy: st.handed_to_heavy,
            low_memory: st.low_memory,
        }
    }
}

/// Retains only heavy jobs still in `wanted` and sorts them by ascending rank.
fn rerank(heavy: &mut VecDeque<ThumbJob>, wanted: &HashMap<JobKey, usize>) {
    heavy.retain(|j| wanted.contains_key(&j.key));
    heavy.make_contiguous().sort_by_key(|j| wanted[&j.key]);
}

/// Filters `jobs` to exclude keys already queued in `heavy`.
fn not_waiting(jobs: Vec<ThumbJob>, heavy: &VecDeque<ThumbJob>) -> VecDeque<ThumbJob> {
    let waiting: HashSet<JobKey> = heavy.iter().map(|j| j.key).collect();
    jobs.into_iter()
        .filter(|j| !waiting.contains(&j.key))
        .collect()
}

/// Binary-inserts `job` into `heavy` ordered by `wanted` rank (stable for equal rank).
fn place(heavy: &mut VecDeque<ThumbJob>, job: ThumbJob, wanted: &HashMap<JobKey, usize>) {
    let rank = |j: &ThumbJob| wanted.get(&j.key).copied().unwrap_or(usize::MAX);
    let target_rank = rank(&job);
    let at = heavy.partition_point(|j| rank(j) <= target_rank);
    heavy.insert(at, job);
}

/// Concurrent byte-budget gate limiting whole-file reads across heavy workers
/// (default `READ_BUDGET_BYTES = 512 MiB`). A single file larger than the entire
/// budget is still allowed when no other file is held, preventing starvation.
pub struct ReadBudgetGate {
    budget: u64,
    held: Mutex<u64>,
    cv: Condvar,
}

pub struct ReadPermit<'a> {
    gate: &'a ReadBudgetGate,
    bytes: u64,
}

impl Drop for ReadPermit<'_> {
    fn drop(&mut self) {
        let mut held = self.gate.held.lock().unwrap_or_else(|e| e.into_inner());
        *held = held.saturating_sub(self.bytes);
        self.gate.cv.notify_all();
    }
}

impl ReadBudgetGate {
    pub const fn new(budget: u64) -> Self {
        Self {
            budget,
            held: Mutex::new(0),
            cv: Condvar::new(),
        }
    }

    pub fn held_bytes(&self) -> u64 {
        *self.held.lock().unwrap_or_else(|e| e.into_inner())
    }

    pub fn budget_bytes(&self) -> u64 {
        self.budget
    }

    /// Non-blocking budget check matching `enter()`'s starvation-free rule:
    /// allows `bytes` when `held == 0` or `held + bytes <= budget`.
    pub fn try_enter(&self, bytes: u64) -> Option<ReadPermit<'_>> {
        let mut held = self.held.lock().unwrap_or_else(|e| e.into_inner());
        if *held > 0 && held.saturating_add(bytes) > self.budget {
            return None;
        }
        *held = held.saturating_add(bytes);
        Some(ReadPermit { gate: self, bytes })
    }

    /// Blocks until `bytes` fits within the remaining budget (or `held == 0`).
    pub fn enter(&self, bytes: u64) -> ReadPermit<'_> {
        let mut held = self.held.lock().unwrap_or_else(|e| e.into_inner());
        while *held > 0 && held.saturating_add(bytes) > self.budget {
            held = self.cv.wait(held).unwrap_or_else(|e| e.into_inner());
        }
        *held = held.saturating_add(bytes);
        ReadPermit { gate: self, bytes }
    }
}

#[cfg(test)]
mod tests {
    use std::sync::atomic::{AtomicU64, Ordering};

    use super::*;
    use crate::thumb_pool::cache::SQUARE_PX;

    fn job(index: usize, class: JobClass) -> ThumbJob {
        ThumbJob::new(index, SQUARE_PX, 1, class, 1024)
    }

    #[test]
    fn idle_viewport_prioritizes_first_screen_before_prefetch() {
        let mut cache: ThumbCache<u32> = ThumbCache::new();
        let vp = Viewport {
            first: 20,
            last: 23,
            total: 200,
            cols: 4,
            page_rows: 2,
            dir: ScrollDir::Idle,
        };

        // Visible tiles missing -> must NOT enqueue lookahead tiles yet.
        let ask1 = plan_viewport_frame(&mut cache, vp);
        assert_eq!(ask1.tiles, vec![20, 21, 22, 23]);

        // Once visible tiles finish, Idle prefetches 2*page down (16) then 1*page up (8).
        for t in ask1.tiles {
            cache.finish(t, ask1.side, ask1.epoch, Some(t as u32));
        }
        let ask2 = plan_viewport_frame(&mut cache, vp);
        let expected_down: Vec<usize> = (24..40).collect();
        let expected_up: Vec<usize> = (12..20).rev().collect();
        let mut expected = expected_down;
        expected.extend(expected_up);
        assert_eq!(ask2.tiles, expected);
    }

    #[test]
    fn directional_scroll_prefetches_only_in_travel_direction() {
        let mut cache: ThumbCache<u32> = ThumbCache::new();
        let ep = cache.epoch();
        for i in 10..=13 {
            cache.finish(i, SQUARE_PX, ep, Some(i as u32));
        }

        let down = plan_viewport_frame(
            &mut cache,
            Viewport {
                first: 10,
                last: 13,
                total: 30,
                cols: 4,
                page_rows: 2,
                dir: ScrollDir::Down,
            },
        );
        assert_eq!(down.tiles, (14..30).collect::<Vec<_>>());

        let up = plan_viewport_frame(
            &mut cache,
            Viewport {
                first: 10,
                last: 13,
                total: 30,
                cols: 4,
                page_rows: 2,
                dir: ScrollDir::Up,
            },
        );
        assert_eq!(up.tiles, (0..10).rev().collect::<Vec<_>>());
    }

    #[test]
    fn heavy_queue_reranks_on_pagedown_and_places_late_visible_first() {
        let sched = ThumbScheduler::new();
        // Page 1: heavy jobs 1 and 2 are handed off to the heavy queue.
        sched.set_wanted(vec![job(1, JobClass::Heavy), job(2, JobClass::Heavy)]);
        let j1 = sched.dequeue_light(0).unwrap();
        let j2 = sched.dequeue_light(1).unwrap();
        assert!(sched.handoff_to_heavy(j1));
        assert!(sched.handoff_to_heavy(j2));
        assert_eq!(sched.stats().heavy_queued, 2);

        // PageDown: visible tiles are now [7, 8], while 2 is still in lookahead and 1 is off-screen.
        sched.set_wanted(vec![
            job(7, JobClass::Heavy),
            job(8, JobClass::Heavy),
            job(2, JobClass::Heavy),
        ]);
        // Job 1 must be pruned from heavy; job 2 stays in heavy and is NOT duplicated in light.
        assert_eq!(sched.stats().heavy_queued, 1);
        assert_eq!(sched.stats().light_queued, 2);

        // Light workers pick up 7 and 8 and hand them to heavy out-of-order (8 then 7).
        let j7 = sched.dequeue_light(0).unwrap();
        let j8 = sched.dequeue_light(1).unwrap();
        assert_eq!((j7.key.index, j8.key.index), (7, 8));
        assert!(sched.handoff_to_heavy(j8));
        assert!(sched.handoff_to_heavy(j7));

        // Heavy workers must drain in strict visible-first order: 7, 8, 2.
        let order = [
            sched.dequeue_heavy(0).unwrap().key.index,
            sched.dequeue_heavy(1).unwrap().key.index,
            sched.dequeue_heavy(2).unwrap().key.index,
        ];
        assert_eq!(order, [7, 8, 2]);
        assert!(sched.dequeue_heavy(3).is_none());
    }

    #[test]
    fn pre_io_cancellation_skips_offscreen_work_and_clears_running() {
        let sched = ThumbScheduler::new();
        sched.set_wanted(vec![job(10, JobClass::Heavy), job(11, JobClass::Heavy)]);
        let j10 = sched.dequeue_light(0).unwrap();
        let j11 = sched.dequeue_light(1).unwrap();

        // Viewport scrolls away from 10 while keeping 11.
        sched.set_wanted(vec![job(11, JobClass::Heavy), job(12, JobClass::Light)]);
        assert!(!sched.confirm_wanted_before_io(j10.key));
        assert!(sched.confirm_wanted_before_io(j11.key));

        let stats = sched.stats();
        assert_eq!(stats.cancelled_before_io, 1);
        assert_eq!(stats.running, 1);
        sched.finish(j11.key);
        assert_eq!(sched.stats().running, 0);
    }

    #[test]
    fn low_memory_mode_caps_active_workers_to_few() {
        let sched = ThumbScheduler::new();
        sched.set_low_memory(true);
        sched.set_wanted((0..6).map(|i| job(i, JobClass::Light)).collect());

        assert!(sched.worker_allowed(0));
        assert!(sched.worker_allowed(FEW_WORKERS - 1));
        assert!(!sched.worker_allowed(FEW_WORKERS));
        assert!(sched.dequeue_light(FEW_WORKERS).is_none());
        assert_eq!(sched.dequeue_light(0).unwrap().key.index, 0);

        // Lifting low-memory mode allows worker `FEW_WORKERS` to resume.
        sched.set_low_memory(false);
        assert_eq!(sched.dequeue_light(FEW_WORKERS).unwrap().key.index, 1);
        assert_eq!(heavy_workers(2), MIN_HEAVY_WORKERS);
        assert_eq!(heavy_workers(8), 8);
    }

    #[test]
    fn read_budget_gate_bounds_concurrent_file_bytes() {
        let gate = ReadBudgetGate::new(256 << 20);
        let held = AtomicU64::new(0);
        let peak = AtomicU64::new(0);
        let chunk = 100 << 20;

        std::thread::scope(|s| {
            for _ in 0..6 {
                s.spawn(|| {
                    let _permit = gate.enter(chunk);
                    let cur = held.fetch_add(chunk, Ordering::SeqCst) + chunk;
                    peak.fetch_max(cur, Ordering::SeqCst);
                    std::thread::sleep(std::time::Duration::from_millis(20));
                    held.fetch_sub(chunk, Ordering::SeqCst);
                });
            }
        });

        let peak_bytes = peak.load(Ordering::SeqCst);
        assert!(
            peak_bytes <= 256 << 20 && peak_bytes >= 2 * chunk,
            "expected peak in [200 MiB, 256 MiB], got {} MiB",
            peak_bytes >> 20
        );
        assert_eq!(gate.held_bytes(), 0);
    }

    #[test]
    fn classifies_light_and_heavy_jobs() {
        assert_eq!(classify_job_class("page_01.jpg", 120_000), JobClass::Light);
        assert_eq!(classify_job_class("page_02.JPEG", 4 << 20), JobClass::Light);
        assert_eq!(classify_job_class("huge.jpg", HEAVY_FILE_THRESHOLD_BYTES), JobClass::Heavy);
        assert_eq!(classify_job_class("cover.png", 1024), JobClass::Heavy);
        assert_eq!(classify_job_class("scan.tiff", 1024), JobClass::Heavy);
        assert_eq!(classify_job_class("book.pdf", 1024), JobClass::Heavy);
        assert_eq!(classify_job_class("volume.cbz", 1024), JobClass::Heavy);
    }

    #[test]
    fn read_budget_gate_try_enter_enforces_non_blocking_limit() {
        let gate = ReadBudgetGate::new(200 << 20);
        assert_eq!(gate.budget_bytes(), 200 << 20);
        let p1 = gate.try_enter(150 << 20).expect("first permit should fit");
        assert!(gate.try_enter(60 << 20).is_none(), "second permit exceeds 200 MiB");
        let p2 = gate.try_enter(50 << 20).expect("exact fit should succeed");
        assert_eq!(gate.held_bytes(), 200 << 20);
        drop(p1);
        drop(p2);
        assert_eq!(gate.held_bytes(), 0);
        // Oversized single file allowed when held == 0 (starvation-free).
        let _big = gate.try_enter(300 << 20).expect("oversized single file allowed");
    }
}

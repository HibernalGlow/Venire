//! Framework-agnostic pure Rust PoC for NSH-69 Track A:
//! - `ThumbCache<T>`: 96 MiB / 24 MiB budgeted thumbnail cache with FIFO eviction
//!   sparing visible/ahead tiles, anti-flicker `stale` retention on resize, `remap`,
//!   and `Ask` deduplication.
//! - `ThumbScheduler` + `plan_viewport_frame` + `ReadBudgetGate`: direction-aware
//!   viewport planning, light/heavy dual-queue priority reranking, pre-I/O
//!   cancellation, and 512 MiB whole-file read budgeting.

pub mod cache;
pub mod scheduler;

pub use cache::{
    APART_EPOCH, Ask, BUDGET_BYTES, LARGE_PX, MEDIUM_PX, SMALL_BUDGET_BYTES, SMALL_PX, SQUARE_PX,
    ThumbCache, WHOLE_FLAG, is_apart, is_whole, side_px,
};
pub use scheduler::{
    FEW_WORKERS, JobClass, JobKey, MIN_HEAVY_WORKERS, READ_BUDGET_BYTES, ReadBudgetGate,
    ReadPermit, SMALL_READ_BUDGET_BYTES, SchedulerStats, ScrollDir, ThumbJob, ThumbScheduler,
    Viewport, heavy_workers, plan_viewport_frame,
};

#[cfg(test)]
mod tests {
    use super::*;

    /// End-to-end PoC verification across rapid scroll + PageDown + resize + remap
    /// combining `ThumbCache`, `plan_viewport_frame`, and `ThumbScheduler`.
    #[test]
    fn end_to_end_scroll_budget_rerank_and_cancel_pipeline() {
        let mut cache: ThumbCache<String> = ThumbCache::new();
        cache.set_side(MEDIUM_PX); // 512px square -> 1 MiB/tile -> capacity = 96 (96 MiB)
        let sched = ThumbScheduler::new();

        // 1. First viewport (items 0..=15) on a 500-item mixed gallery.
        let ask1 = plan_viewport_frame(
            &mut cache,
            Viewport {
                first: 0,
                last: 15,
                total: 500,
                cols: 4,
                page_rows: 4,
                dir: ScrollDir::Down,
            },
        );
        assert_eq!(ask1.tiles.len(), cache.capacity());
        assert_eq!(&ask1.tiles[..16], &(0..16).collect::<Vec<_>>()[..]);

        let jobs1: Vec<ThumbJob> = ask1
            .tiles
            .iter()
            .map(|&idx| {
                let class = if idx % 3 == 0 {
                    JobClass::Heavy
                } else {
                    JobClass::Light
                };
                ThumbJob::new(idx, ask1.side, ask1.epoch, class, 512 * 1024)
            })
            .collect();
        cache.mark_submitted(jobs1.len());
        sched.set_wanted(jobs1);

        // Worker starts processing tile 0 (heavy) and tile 1 (light), then user jumps to Page 10.
        let heavy_old = sched.dequeue_light(0).unwrap();
        assert_eq!(heavy_old.key.index, 0);
        assert!(sched.handoff_to_heavy(heavy_old.clone()));
        let running_old = sched.dequeue_heavy(0).unwrap();
        assert_eq!(running_old.key.index, 0);

        // 2. Rapid jump to items 200..=215 (scrolling down).
        let ask2 = plan_viewport_frame(
            &mut cache,
            Viewport {
                first: 200,
                last: 215,
                total: 500,
                cols: 4,
                page_rows: 4,
                dir: ScrollDir::Down,
            },
        );
        let jobs2: Vec<ThumbJob> = ask2
            .tiles
            .iter()
            .map(|&idx| ThumbJob::new(idx, ask2.side, ask2.epoch, JobClass::Light, 128 * 1024))
            .collect();
        sched.set_wanted(jobs2);

        // Pre-I/O check cancels the stale off-screen heavy job from page 1.
        assert!(!sched.confirm_wanted_before_io(running_old.key));
        assert_eq!(sched.stats().cancelled_before_io, 1);

        // Drain all 96 tiles of page 10 plus 20 extra tiles to verify 96 MiB eviction cap.
        while let Some(job) = sched.dequeue_light(0) {
            if sched.confirm_wanted_before_io(job.key) {
                let uri = format!("file:///thumbs/{}_{}.jpg", job.key.side, job.key.index);
                cache.finish(job.key.index, job.key.side, job.key.epoch, Some(uri));
                sched.finish(job.key);
            }
        }
        assert_eq!(cache.len(), 96);
        assert!(cache.estimated_held_bytes() <= BUDGET_BYTES);
        assert!((200..=215).all(|i| cache.get(i).is_some()));

        // 3. Resize to 768px: visible 200..=215 remain as stale placeholders; off-screen 80 tiles drop.
        let dropped = cache.set_side(LARGE_PX);
        assert_eq!(dropped.len(), 80);
        assert_eq!(cache.len(), 16);
        assert!((200..=215).all(|i| cache.is_stale(i) && cache.get(i).is_some()));
    }
}

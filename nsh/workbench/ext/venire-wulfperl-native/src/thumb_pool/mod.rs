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
    FEW_WORKERS, HEAVY_FILE_THRESHOLD_BYTES, JobClass, JobKey, MIN_HEAVY_WORKERS,
    READ_BUDGET_BYTES, ReadBudgetGate, ReadPermit, SMALL_READ_BUDGET_BYTES, SchedulerStats,
    ScrollDir, ThumbJob, ThumbScheduler, Viewport, classify_job_class, heavy_workers,
    plan_viewport_frame,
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

    /// Headless 20,000-item rapid scroll, jump, resize, and low-memory budget benchmark.
    #[test]
    fn benchmark_20k_rapid_scroll_budget_and_resize() {
        use std::time::Instant;

        const TOTAL_ITEMS: usize = 20_000;
        const COLS: usize = 4;
        const PAGE_ROWS: usize = 4;
        const VISIBLE_COUNT: usize = COLS * PAGE_ROWS;

        let mut cache: ThumbCache<String> = ThumbCache::new();
        cache.set_side(MEDIUM_PX); // 512px -> 1 MiB/tile -> 96 MiB cap (96 tiles)
        let sched = ThumbScheduler::new();

        let t0 = Instant::now();
        let mut frames = 0usize;
        let mut peak_bytes = 0usize;
        let mut low_mem_peak_bytes = 0usize;
        let mut total_evictions = 0usize;
        let mut total_submitted = 0usize;

        let mut run_frame =
            |first: usize, dir: ScrollDir, drain_limit: usize, cache: &mut ThumbCache<String>| {
                let last = (first + VISIBLE_COUNT - 1).min(TOTAL_ITEMS - 1);
                let ask = plan_viewport_frame(
                    cache,
                    Viewport {
                        first,
                        last,
                        total: TOTAL_ITEMS,
                        cols: COLS,
                        page_rows: PAGE_ROWS,
                        dir,
                    },
                );
                let jobs: Vec<ThumbJob> = ask
                    .tiles
                    .iter()
                    .map(|&idx| {
                        let class = if idx % 3 == 0 {
                            JobClass::Heavy
                        } else {
                            JobClass::Light
                        };
                        ThumbJob::new(idx, ask.side, ask.epoch, class, 256 * 1024)
                    })
                    .collect();
                total_submitted += jobs.len();
                sched.set_wanted(jobs);

                let mut drained = 0usize;
                while drained < drain_limit {
                    let Some(job) = sched.dequeue_light(0) else {
                        break;
                    };
                    if job.class == JobClass::Heavy {
                        let _ = sched.handoff_to_heavy(job);
                        if let Some(hjob) = sched.dequeue_heavy(0) {
                            if sched.confirm_wanted_before_io(hjob.key) {
                                let uri = format!(
                                    "file:///bench/{}_{}.jpg",
                                    hjob.key.side, hjob.key.index
                                );
                                let (_, evicted) = cache.finish(
                                    hjob.key.index,
                                    hjob.key.side,
                                    hjob.key.epoch,
                                    Some(uri),
                                );
                                total_evictions += evicted.len();
                                sched.finish(hjob.key);
                                drained += 1;
                            }
                        }
                        continue;
                    }
                    if sched.confirm_wanted_before_io(job.key) {
                        let uri = format!("file:///bench/{}_{}.jpg", job.key.side, job.key.index);
                        let (_, evicted) = cache.finish(
                            job.key.index,
                            job.key.side,
                            job.key.epoch,
                            Some(uri),
                        );
                        total_evictions += evicted.len();
                        sched.finish(job.key);
                        drained += 1;
                    }
                }
                frames += 1;
                if cache.small {
                    low_mem_peak_bytes = low_mem_peak_bytes.max(cache.estimated_held_bytes());
                } else {
                    peak_bytes = peak_bytes.max(cache.estimated_held_bytes());
                }
            };

        // Phase 1: Idle first screen.
        run_frame(0, ScrollDir::Idle, 32, &mut cache);
        // Phase 2: 80 rapid downward scroll frames + large jumps across 20,000 items.
        for step in 0..80 {
            let first = (step * 240).min(TOTAL_ITEMS - VISIBLE_COUNT);
            run_frame(first, ScrollDir::Down, 20, &mut cache);
        }
        // Phase 3: Reverse scroll upward for 20 frames.
        for step in 0..20 {
            let first = 19_000usize.saturating_sub(step * 400);
            run_frame(first, ScrollDir::Up, 20, &mut cache);
        }
        // Phase 4: Mid-scroll resize 512px -> 768px (visible tiles stay stale, zero white flash).
        let before_resize_visible = cache.visible.clone();
        let cached_visible_before = before_resize_visible
            .iter()
            .filter(|&&i| cache.get(i).is_some())
            .count();
        let _dropped_resize = cache.set_side(LARGE_PX);
        let stale_retained = before_resize_visible
            .iter()
            .filter(|&&i| cache.is_stale(i))
            .count();
        assert_eq!(stale_retained, cached_visible_before);

        // Phase 5: Switch to 24 MiB low-memory mode and run 20 more frames at 320px.
        cache.set_side(SQUARE_PX);
        let _evicted_lm = cache.set_small(true);
        sched.set_low_memory(true);
        for step in 0..20 {
            let first = (step * 800).min(TOTAL_ITEMS - VISIBLE_COUNT);
            run_frame(first, ScrollDir::Down, 24, &mut cache);
        }

        let elapsed = t0.elapsed();
        let stats = sched.stats();
        println!(
            "NSH69_BENCH total_items={TOTAL_ITEMS} frames={frames} elapsed_ms={:.3} us_per_frame={:.1} \
             peak_mib={:.2} budget_mib={:.2} low_mem_peak_mib={:.2} low_mem_budget_mib={:.2} \
             submitted={total_submitted} evictions={total_evictions} \
             cancelled_before_io={} handed_to_heavy={} resize_stale_retained={stale_retained}",
            elapsed.as_secs_f64() * 1000.0,
            elapsed.as_secs_f64() * 1_000_000.0 / frames as f64,
            peak_bytes as f64 / (1024.0 * 1024.0),
            BUDGET_BYTES as f64 / (1024.0 * 1024.0),
            low_mem_peak_bytes as f64 / (1024.0 * 1024.0),
            SMALL_BUDGET_BYTES as f64 / (1024.0 * 1024.0),
            stats.cancelled_before_io,
            stats.handed_to_heavy,
        );

        assert!(
            peak_bytes <= BUDGET_BYTES,
            "desktop peak {peak_bytes} > {BUDGET_BYTES}"
        );
        assert!(
            low_mem_peak_bytes <= SMALL_BUDGET_BYTES,
            "low-memory peak {low_mem_peak_bytes} > {SMALL_BUDGET_BYTES}"
        );
        assert!(stats.handed_to_heavy > 0, "expected heavy worker handoffs");
    }
}

//! Framework-agnostic generic `ThumbCache<T>` with 96 MiB / 24 MiB memory budget
//! eviction, anti-flicker `stale` retention on tile resize, `Ask` deduplication,
//! and anti-thrashing ahead-prefetch capping (modeled on Rosier `thumbcache.rs`).
//!
//! Zero UI framework, FFI, or `vendor/` dependencies — pure `std` Rust.

use std::collections::{HashMap, HashSet, VecDeque};

/// Default memory budget for decoded grid thumbnails (96 MiB).
pub const BUDGET_BYTES: usize = 96 << 20;
/// Low-memory / mobile budget for decoded grid thumbnails (24 MiB).
pub const SMALL_BUDGET_BYTES: usize = 24 << 20;

/// High-bit flag indicating aspect-preserving ("whole" / justified) thumbnails
/// rather than cropped square tiles.
pub const WHOLE_FLAG: u32 = 1 << 31;

/// Canonical thumbnail side tiers in pixels.
pub const SMALL_PX: u32 = 160;
pub const SQUARE_PX: u32 = 320;
pub const MEDIUM_PX: u32 = 512;
pub const LARGE_PX: u32 = 768;

/// Epoch base for auxiliary caches sharing a worker pool with the main grid.
pub const APART_EPOCH: u64 = 1 << 63;

/// Minimum retained tiles for square mode at normal budget.
const SQUARE_FLOOR: usize = 96;
/// Minimum retained tiles for whole-aspect mode at normal budget.
const WHOLE_FLOOR: usize = 48;

/// Strips the `WHOLE_FLAG` bit and returns the pixel side length (at least 1).
#[inline]
pub const fn side_px(side: u32) -> u32 {
    let px = side & !WHOLE_FLAG;
    if px == 0 { 1 } else { px }
}

/// Returns `true` when `side` encodes an aspect-preserving ("whole") thumbnail.
#[inline]
pub const fn is_whole(side: u32) -> bool {
    (side & WHOLE_FLAG) != 0
}

/// Returns `true` if `epoch` belongs to an `apart()` auxiliary cache.
#[inline]
pub const fn is_apart(epoch: u64) -> bool {
    epoch >= APART_EPOCH
}

/// Snapshot of what the current frame asks workers to produce, ordered nearest-first.
/// Two frames producing an equal `Ask` need zero rescheduling.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Ask {
    pub tiles: Vec<usize>,
    pub side: u32,
    pub epoch: u64,
    /// Monotonic count of results accepted by `take()`. Ensures that a tile
    /// immediately evicted on arrival still produces a distinct `Ask` next frame.
    pub results: u64,
}

/// Generic thumbnail cache and eviction engine parameterized over the host handle `T`
/// (e.g. a `file://` disk URI handle, GPU texture handle, or test token).
pub struct ThumbCache<T> {
    /// Whether newly generated thumbnails should be persisted to disk cache.
    pub keep: bool,
    /// Low-memory mode (`24 MiB` budget and 1/4 floor instead of `96 MiB`).
    pub small: bool,
    images: HashMap<usize, T>,
    /// FIFO insertion order (oldest first) used during budget eviction.
    order: VecDeque<usize>,
    failed: HashSet<usize>,
    /// Visible tiles retained at the previous `side` until replacements arrive.
    stale: HashSet<usize>,
    /// Tiles requested this frame that still need decoding (visible first, then ahead).
    pub wanted: VecDeque<usize>,
    /// Tiles currently on screen; never evicted.
    pub visible: HashSet<usize>,
    /// Off-screen lookahead tiles requested this frame; spared from eviction.
    ahead: HashSet<usize>,
    side: u32,
    epoch: u64,
    pub pending: usize,
    results: u64,
}

impl<T> Default for ThumbCache<T> {
    fn default() -> Self {
        Self::new()
    }
}

impl<T> ThumbCache<T> {
    pub fn new() -> Self {
        Self {
            keep: true,
            small: false,
            images: HashMap::new(),
            order: VecDeque::new(),
            failed: HashSet::new(),
            stale: HashSet::new(),
            wanted: VecDeque::new(),
            visible: HashSet::new(),
            ahead: HashSet::new(),
            side: SQUARE_PX,
            epoch: 0,
            pending: 0,
            results: 0,
        }
    }

    /// Creates an auxiliary cache whose epochs live in the upper half (`>= APART_EPOCH`).
    pub fn apart() -> Self {
        Self {
            epoch: APART_EPOCH,
            ..Self::new()
        }
    }

    #[inline]
    pub fn side(&self) -> u32 {
        self.side
    }

    #[inline]
    pub fn epoch(&self) -> u64 {
        self.epoch
    }

    #[inline]
    pub fn len(&self) -> usize {
        self.images.len()
    }

    #[inline]
    pub fn is_empty(&self) -> bool {
        self.images.is_empty()
    }

    #[inline]
    pub fn in_use(&self) -> bool {
        !self.images.is_empty() || !self.wanted.is_empty()
    }

    #[inline]
    pub fn get(&self, i: usize) -> Option<&T> {
        self.images.get(&i)
    }

    #[inline]
    pub fn failed(&self, i: usize) -> bool {
        self.failed.contains(&i)
    }

    #[inline]
    pub fn is_stale(&self, i: usize) -> bool {
        self.stale.contains(&i)
    }

    #[inline]
    pub fn ahead_len(&self) -> usize {
        self.ahead.len()
    }

    /// Returns `true` if tile `i` has no fresh thumbnail and has not failed.
    #[inline]
    pub fn needs(&self, i: usize) -> bool {
        (!self.images.contains_key(&i) || self.stale.contains(&i)) && !self.failed.contains(&i)
    }

    /// Active memory budget in bytes (`96 MiB` desktop / `24 MiB` low-memory).
    #[inline]
    pub fn budget_bytes(&self) -> usize {
        if self.small {
            SMALL_BUDGET_BYTES
        } else {
            BUDGET_BYTES
        }
    }

    /// Estimated decoded byte cost per tile for the current `side`.
    /// Square tiles budget `px * px * 4` (BGRA8); whole-aspect tiles budget `2x` (`px * px * 8`).
    #[inline]
    pub fn estimated_tile_bytes(&self) -> usize {
        let px = side_px(self.side) as usize;
        let bpp = if is_whole(self.side) { 8 } else { 4 };
        px.saturating_mul(px).saturating_mul(bpp).max(1)
    }

    /// Maximum number of thumbnails retained under the active memory budget and floor.
    pub fn capacity(&self) -> usize {
        let per = self.estimated_tile_bytes();
        let floor = if is_whole(self.side) {
            WHOLE_FLOOR
        } else {
            SQUARE_FLOOR
        };
        if self.small {
            (SMALL_BUDGET_BYTES / per).max(floor / 4)
        } else {
            (BUDGET_BYTES / per).max(floor)
        }
    }

    /// Total estimated decoded bytes currently held in `images`.
    #[inline]
    pub fn estimated_held_bytes(&self) -> usize {
        self.images.len().saturating_mul(self.estimated_tile_bytes())
    }

    /// Resets per-frame visibility and prefetch sets before recording the new frame.
    pub fn begin_frame(&mut self) {
        self.visible.clear();
        self.ahead.clear();
        self.wanted.clear();
    }

    /// Records that tile `i` is visible in the current viewport.
    pub fn saw(&mut self, i: usize) {
        if self.visible.insert(i) && self.needs(i) {
            self.wanted.push_back(i);
        }
    }

    /// Requests lookahead prefetch for off-screen tile `i`.
    ///
    /// Returns `false` once `visible.len() + ahead.len() >= capacity()`, stopping
    /// prefetch before it can evict older in-frame tiles and trigger a thrashing loop.
    pub fn want_ahead(&mut self, i: usize) -> bool {
        if self.visible.len() + self.ahead.len() >= self.capacity() {
            return false;
        }
        // Failed tiles hold no decoded image and do not consume a prefetch slot.
        if !self.visible.contains(&i)
            && !self.failed.contains(&i)
            && self.ahead.insert(i)
            && self.needs(i)
        {
            self.wanted.push_back(i);
        }
        true
    }

    /// Clears all cached thumbnails, bumps `epoch`, and returns dropped handles.
    pub fn clear(&mut self) -> Vec<T> {
        self.order.clear();
        self.stale.clear();
        self.failed.clear();
        self.wanted.clear();
        self.pending = 0;
        self.epoch = self.epoch.wrapping_add(1);
        self.images.drain().map(|(_, t)| t).collect()
    }

    /// Toggles low-memory (`24 MiB`) mode and immediately evicts excess off-screen entries.
    pub fn set_small(&mut self, small: bool) -> Vec<T> {
        if self.small == small {
            return Vec::new();
        }
        self.small = small;
        self.evict()
    }

    /// Switches target thumbnail `side`. Visible tiles remain in `stale` until
    /// their replacements arrive (preventing resize flicker); off-screen tiles are dropped.
    pub fn set_side(&mut self, side: u32) -> Vec<T> {
        if self.side == side {
            return Vec::new();
        }
        self.side = side;
        self.make_anew()
    }

    fn make_anew(&mut self) -> Vec<T> {
        let keep: HashMap<usize, T> = self
            .images
            .extract_if(|i, _| self.visible.contains(i))
            .collect();
        let gone = self.clear();
        self.stale = keep.keys().copied().collect();
        self.order = keep.keys().copied().collect();
        self.images = keep;
        gone
    }

    /// Remaps cached thumbnails after directory insertions, deletions, or re-sorting.
    /// Increments `epoch` so in-flight results for old indices are automatically dropped.
    pub fn remap(&mut self, to: impl Fn(usize) -> Option<usize>) -> Vec<T> {
        let mut gone = Vec::new();
        let mut images = HashMap::with_capacity(self.images.len());
        for (i, t) in self.images.drain() {
            match to(i) {
                Some(k) => {
                    let _ = images.insert(k, t);
                }
                None => gone.push(t),
            }
        }
        self.images = images;
        self.order = self
            .order
            .iter()
            .filter_map(|&i| to(i))
            .filter(|k| self.images.contains_key(k))
            .collect();
        self.failed = self.failed.iter().filter_map(|&i| to(i)).collect();
        self.stale = self
            .stale
            .iter()
            .filter_map(|&i| to(i))
            .filter(|k| self.images.contains_key(k))
            .collect();
        self.wanted.clear();
        self.visible.clear();
        self.ahead.clear();
        self.pending = 0;
        self.epoch = self.epoch.wrapping_add(1);
        gone
    }

    /// Builds the deduplicated `Ask` for the current frame.
    pub fn ask(&self) -> Ask {
        Ask {
            tiles: self
                .wanted
                .iter()
                .copied()
                .filter(|&i| self.needs(i))
                .collect(),
            side: self.side,
            epoch: self.epoch,
            results: self.results,
        }
    }

    /// Records the number of jobs submitted for an `Ask`.
    pub fn mark_submitted(&mut self, count: usize) {
        self.pending = count;
    }

    /// Accepts a completed thumbnail (or `None` on decode failure).
    /// Returns `(accepted, replaced_handle)`. Call `evict()` after draining a batch.
    pub fn take(&mut self, i: usize, side: u32, epoch: u64, image: Option<T>) -> (bool, Option<T>) {
        if epoch != self.epoch
            || side != self.side
            || (self.images.contains_key(&i) && !self.stale.contains(&i))
        {
            return (false, None);
        }
        self.pending = self.pending.saturating_sub(1);
        self.results = self.results.wrapping_add(1);
        let replaced_stale = self.stale.remove(&i);
        let Some(image) = image else {
            self.failed.insert(i);
            return (true, self.images.remove(&i));
        };
        let old = self.images.insert(i, image);
        if !replaced_stale {
            self.order.push_back(i);
        }
        (true, old)
    }

    /// Evicts oldest off-screen entries until `images.len() <= capacity()`,
    /// strictly sparing tiles in `visible` and `ahead`.
    pub fn evict(&mut self) -> Vec<T> {
        let max = self.capacity();
        let mut out = Vec::new();
        let mut guard = self.order.len();
        while self.images.len() > max && guard > 0 {
            guard -= 1;
            let Some(i) = self.order.pop_front() else {
                break;
            };
            if self.visible.contains(&i) || self.ahead.contains(&i) {
                self.order.push_back(i);
                continue;
            }
            if let Some(handle) = self.images.remove(&i) {
                self.stale.remove(&i);
                out.push(handle);
            }
        }
        out
    }

    /// Convenience helper combining `take()` and `evict()` for a single completion.
    pub fn finish(&mut self, i: usize, side: u32, epoch: u64, image: Option<T>) -> (bool, Vec<T>) {
        let (used, old) = self.take(i, side, epoch, image);
        let released = old.into_iter().chain(self.evict()).collect();
        (used, released)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn capacity_matches_96mb_and_24mb_budget_formulas() {
        let mut cache: ThumbCache<u32> = ThumbCache::new();
        // 320px square: 320 * 320 * 4 = 409_600 bytes -> 96 MiB / 409_600 = 245.
        assert_eq!(cache.budget_bytes(), 96 << 20);
        assert_eq!(cache.capacity(), 245);

        // 512px square: 512 * 512 * 4 = 1 MiB -> exactly 96 (also matches floor = 96).
        cache.set_side(MEDIUM_PX);
        assert_eq!(cache.capacity(), 96);

        // 768px square: 768 * 768 * 4 = 2.25 MiB -> 42 < floor 96, clamped to floor 96.
        cache.set_side(LARGE_PX);
        assert_eq!(cache.capacity(), 96);

        // 768px whole-aspect: floor is 48.
        cache.set_side(LARGE_PX | WHOLE_FLAG);
        assert_eq!(cache.capacity(), 48);

        // Low-memory mode: 24 MiB budget, floor / 4 = 12 for whole-aspect.
        cache.set_small(true);
        assert_eq!(cache.budget_bytes(), 24 << 20);
        assert_eq!(cache.capacity(), 12);

        // 320px square in low-memory mode: 24 MiB / 409_600 = 61 (> floor 24).
        cache.set_side(SQUARE_PX);
        assert_eq!(cache.capacity(), 61);
    }

    #[test]
    fn eviction_enforces_96mb_budget_while_sparing_visible_and_ahead() {
        let mut cache: ThumbCache<usize> = ThumbCache::new();
        cache.set_side(MEDIUM_PX); // capacity = 96 (exactly 96 MiB)
        let cap = cache.capacity();
        assert_eq!(cap, 96);

        cache.begin_frame();
        cache.saw(0);
        for i in 1..=5 {
            assert!(cache.want_ahead(i));
        }

        let mut evicted = Vec::new();
        for i in 0..(cap + 4) {
            let (used, dropped) = cache.finish(i, MEDIUM_PX, cache.epoch(), Some(i));
            assert!(used);
            evicted.extend(dropped);
        }

        // Tiles 0 (visible) and 1..=5 (ahead) must survive; 6, 7, 8, 9 are evicted first.
        assert_eq!(evicted, vec![6, 7, 8, 9]);
        assert_eq!(cache.len(), cap);
        assert!(cache.estimated_held_bytes() <= BUDGET_BYTES);
        for protected in 0..=5 {
            assert!(cache.get(protected).is_some(), "protected tile {protected} was evicted");
        }
    }

    #[test]
    fn want_ahead_caps_prefetch_to_prevent_thrashing() {
        let mut cache: ThumbCache<usize> = ThumbCache::new();
        cache.set_side(SQUARE_PX * 3); // 960px -> hits floor 96
        let cap = cache.capacity();

        let mut total_decoded = 0usize;
        for _frame in 0..16 {
            cache.begin_frame();
            for i in 0..12 {
                cache.saw(i);
            }
            for i in 12..(cap * 2) {
                if !cache.want_ahead(i) {
                    break;
                }
            }
            let ask = cache.ask();
            if ask.tiles.is_empty() {
                break;
            }
            for tile in ask.tiles {
                total_decoded += 1;
                cache.finish(tile, ask.side, ask.epoch, Some(tile));
            }
        }

        assert!(cache.ask().tiles.is_empty(), "cache should converge without thrashing");
        assert!(total_decoded <= cap, "decoded {total_decoded} > capacity {cap}");
        assert!((0..12).all(|i| cache.get(i).is_some()));
    }

    #[test]
    fn set_side_keeps_visible_as_stale_and_drops_offscreen() {
        let mut cache: ThumbCache<usize> = ThumbCache::new();
        cache.begin_frame();
        cache.saw(0);
        cache.saw(1);
        let ep = cache.epoch();
        cache.finish(0, SQUARE_PX, ep, Some(100));
        cache.finish(1, SQUARE_PX, ep, Some(101));

        // Scroll so only tile 0 is visible, then resize to 512px.
        cache.begin_frame();
        cache.saw(0);
        let dropped = cache.set_side(MEDIUM_PX);
        assert_eq!(dropped, vec![101], "off-screen tile 1 must be released");
        assert_eq!(cache.get(0), Some(&100), "visible tile 0 kept as stale placeholder");
        assert!(cache.is_stale(0));
        assert!(cache.needs(0), "stale visible tile must be re-requested at new side");

        // Stale completion from old epoch is rejected.
        assert_eq!(cache.finish(0, SQUARE_PX, ep, Some(999)), (false, vec![]));

        // Fresh completion at new side replaces stale placeholder and returns old handle.
        let new_ep = cache.epoch();
        assert_eq!(cache.finish(0, MEDIUM_PX, new_ep, Some(200)), (true, vec![100]));
        assert!(!cache.is_stale(0));
        assert_eq!(cache.get(0), Some(&200));
    }

    #[test]
    fn remap_preserves_surviving_tiles_and_rejects_old_epoch_results() {
        let mut cache: ThumbCache<usize> = ThumbCache::new();
        let ep = cache.epoch();
        cache.finish(0, SQUARE_PX, ep, Some(10));
        cache.finish(1, SQUARE_PX, ep, Some(11));
        cache.finish(2, SQUARE_PX, ep, None); // failed

        // Insert a new item at index 0; old index 1 was deleted.
        let gone = cache.remap(|old| if old == 1 { None } else { Some(old + 1) });
        assert_eq!(gone, vec![11]);
        assert_eq!(cache.get(1), Some(&10));
        assert_eq!(cache.get(0), None);
        assert!(cache.failed(3) && !cache.failed(2));

        // Late result from pre-remap epoch is dropped.
        assert_eq!(cache.finish(0, SQUARE_PX, ep, Some(77)), (false, vec![]));
    }

    #[test]
    fn ask_dedup_changes_when_immediately_evicted_result_arrives() {
        let mut cache: ThumbCache<usize> = ThumbCache::new();
        cache.set_side(LARGE_PX);
        let cap = cache.capacity();
        let ep = cache.epoch();

        cache.begin_frame();
        for i in 0..(cap - 1) {
            cache.saw(i);
            cache.finish(i, LARGE_PX, ep, Some(i));
        }
        let target = cap;
        assert!(cache.want_ahead(target));
        let ask_before = cache.ask();
        assert_eq!(ask_before.tiles, vec![target]);

        // Viewport grows to fill capacity; target is evicted immediately upon arrival.
        cache.begin_frame();
        for i in 0..cap {
            cache.saw(i);
        }
        cache.finish(cap - 1, LARGE_PX, ep, Some(cap - 1));
        let (used, evicted) = cache.finish(target, LARGE_PX, ep, Some(target));
        assert!(used);
        assert_eq!(evicted, vec![target]);

        // Next frame asks for `target` again; `results` counter makes `Ask` unequal.
        cache.begin_frame();
        cache.saw(target);
        let ask_after = cache.ask();
        assert_eq!(ask_after.tiles, vec![target]);
        assert_ne!(ask_before, ask_after);
    }
}

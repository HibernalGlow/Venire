// Venire Task 4.11: GPUI ImageCache-aligned icon/thumbnail cache with Resource-only
// admission, non-Resource bypass, same-name replacement invalidation, in-flight
// single-flight dedup & cancellation, scroll eviction, cx.drop_image hook, and
// separate CPU / in-flight / GPU byte accounting.
// GPL-3.0-or-later.
use std::collections::HashMap;
use std::ops::Range;

/// Source category governing whether an image enters `ImageCache` or bypasses it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum ImageSourceKind {
    /// App icons & directory thumbnails eligible for `ImageCache`.
    Resource,
    /// Reader full pages or external streams that must bypass the thumbnail cache.
    BypassExternal,
}

/// Variant discriminator isolating distinct decoded representations of the same source.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum ImageVariant {
    Icon { size_px: u32, dpr_x100: u16 },
    Thumbnail { max_edge_px: u32 },
    ReaderPreview { width_px: u32, height_px: u32, filter_id: u8 },
}

/// Cache key binding logical source, file-identity version (for same-name replacement),
/// and decoded variant.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct ImageCacheKey {
    pub source_id: String,
    pub identity_version: u64,
    pub variant: ImageVariant,
}

impl ImageCacheKey {
    pub fn new(source_id: impl Into<String>, identity_version: u64, variant: ImageVariant) -> Self {
        Self {
            source_id: source_id.into(),
            identity_version,
            variant,
        }
    }
}

/// Decoded image payload stored in cache with separate CPU and GPU byte sizes.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CachedImageHandle {
    pub texture_id: u64,
    pub cpu_bytes: usize,
    pub gpu_bytes: usize,
    pub row_index: Option<usize>,
    last_used_tick: u64,
}

/// Separate accounting for CPU, in-flight, and GPU memory plus decode/hit/drop counters.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct ImageCacheMetrics {
    pub cpu_bytes: usize,
    pub in_flight_bytes: usize,
    pub gpu_bytes: usize,
    pub decode_starts: u64,
    pub coalesced_waiters: u64,
    pub cache_hits: u64,
    pub cache_misses: u64,
    pub bypass_count: u64,
    pub evictions: u64,
    pub dropped_images: u64,
}

/// Outcome of requesting an image through [`PanelImageCache::request`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CacheLookup {
    Hit(CachedImageHandle),
    Bypassed,
    DecodeStarted { request_id: u64 },
    Coalesced { request_id: u64, waiter_count: usize },
}

struct InFlightEntry {
    request_id: u64,
    waiter_count: usize,
    estimated_bytes: usize,
    row_index: Option<usize>,
}

/// Bounded cache aligned with GPUI `ImageCache` semantics and `cx.drop_image` lifecycle.
pub struct PanelImageCache {
    max_cpu_bytes: usize,
    max_gpu_bytes: usize,
    tick: u64,
    next_request_id: u64,
    next_texture_id: u64,
    entries: HashMap<ImageCacheKey, CachedImageHandle>,
    in_flight: HashMap<ImageCacheKey, InFlightEntry>,
    dropped_texture_ids: Vec<u64>,
    metrics: ImageCacheMetrics,
}

impl PanelImageCache {
    pub fn new(max_cpu_bytes: usize, max_gpu_bytes: usize) -> Self {
        Self {
            max_cpu_bytes,
            max_gpu_bytes,
            tick: 0,
            next_request_id: 1,
            next_texture_id: 1,
            entries: HashMap::new(),
            in_flight: HashMap::new(),
            dropped_texture_ids: Vec::new(),
            metrics: ImageCacheMetrics::default(),
        }
    }

    pub fn metrics(&self) -> ImageCacheMetrics {
        self.metrics
    }

    pub fn len(&self) -> usize {
        self.entries.len()
    }

    pub fn is_empty(&self) -> bool {
        self.entries.is_empty()
    }

    pub fn in_flight_count(&self) -> usize {
        self.in_flight.len()
    }

    /// Texture IDs released via `cx.drop_image` equivalent since last drain.
    pub fn drain_dropped_textures(&mut self) -> Vec<u64> {
        std::mem::take(&mut self.dropped_texture_ids)
    }

    /// Request an image. Non-`Resource` sources bypass cache without affecting residency.
    /// Same-key concurrent misses coalesce into a single decode.
    pub fn request(
        &mut self,
        source_kind: ImageSourceKind,
        key: ImageCacheKey,
        estimated_in_flight_bytes: usize,
        row_index: Option<usize>,
    ) -> CacheLookup {
        if source_kind != ImageSourceKind::Resource {
            self.metrics.bypass_count += 1;
            return CacheLookup::Bypassed;
        }

        self.tick += 1;
        let now = self.tick;

        if let Some(entry) = self.entries.get_mut(&key) {
            entry.last_used_tick = now;
            entry.row_index = row_index.or(entry.row_index);
            self.metrics.cache_hits += 1;
            return CacheLookup::Hit(entry.clone());
        }

        self.metrics.cache_misses += 1;

        if let Some(flight) = self.in_flight.get_mut(&key) {
            flight.waiter_count += 1;
            self.metrics.coalesced_waiters += 1;
            return CacheLookup::Coalesced {
                request_id: flight.request_id,
                waiter_count: flight.waiter_count,
            };
        }

        // Invalidate any stale identity_version for the exact same (source_id, variant)
        // when a same-name replacement is observed.
        self.evict_stale_versions(&key);

        let request_id = self.next_request_id;
        self.next_request_id += 1;
        self.metrics.decode_starts += 1;
        self.metrics.in_flight_bytes += estimated_in_flight_bytes;

        self.in_flight.insert(
            key,
            InFlightEntry {
                request_id,
                waiter_count: 1,
                estimated_bytes: estimated_in_flight_bytes,
                row_index,
            },
        );
        CacheLookup::DecodeStarted { request_id }
    }

    /// Cancel one waiter for an in-flight decode. Cancels and frees `in_flight_bytes`
    /// only when the last waiter leaves.
    pub fn cancel_waiter(&mut self, key: &ImageCacheKey) -> bool {
        let Some(flight) = self.in_flight.get_mut(key) else {
            return false;
        };
        if flight.waiter_count > 1 {
            flight.waiter_count -= 1;
            return false;
        }
        if let Some(removed) = self.in_flight.remove(key) {
            self.metrics.in_flight_bytes = self
                .metrics
                .in_flight_bytes
                .saturating_sub(removed.estimated_bytes);
            return true;
        }
        false
    }

    /// Finish an in-flight decode and move accounting from `in_flight_bytes` to
    /// `cpu_bytes` + `gpu_bytes`. Stale or cancelled requests are dropped cleanly.
    pub fn complete_decode(
        &mut self,
        key: ImageCacheKey,
        request_id: u64,
        cpu_bytes: usize,
        gpu_bytes: usize,
    ) -> Option<CachedImageHandle> {
        let matches = self
            .in_flight
            .get(&key)
            .is_some_and(|f| f.request_id == request_id);
        if !matches {
            return None;
        }
        let flight = self.in_flight.remove(&key)?;
        self.metrics.in_flight_bytes = self
            .metrics
            .in_flight_bytes
            .saturating_sub(flight.estimated_bytes);

        self.tick += 1;
        let texture_id = self.next_texture_id;
        self.next_texture_id += 1;

        let handle = CachedImageHandle {
            texture_id,
            cpu_bytes,
            gpu_bytes,
            row_index: flight.row_index,
            last_used_tick: self.tick,
        };

        self.metrics.cpu_bytes += cpu_bytes;
        self.metrics.gpu_bytes += gpu_bytes;
        self.entries.insert(key, handle.clone());
        self.enforce_budget();
        Some(handle)
    }

    /// Evict cached rows outside the active scroll window (calling `drop_image` hook).
    pub fn evict_outside_window(&mut self, visible_rows: Range<usize>) -> usize {
        let to_evict: Vec<ImageCacheKey> = self
            .entries
            .iter()
            .filter_map(|(k, v)| match v.row_index {
                Some(row) if !visible_rows.contains(&row) => Some(k.clone()),
                _ => None,
            })
            .collect();
        let count = to_evict.len();
        for key in to_evict {
            self.drop_entry(&key, true);
        }
        count
    }

    /// Explicit `cx.drop_image` equivalent for a specific key.
    pub fn drop_image(&mut self, key: &ImageCacheKey) -> bool {
        self.drop_entry(key, false)
    }

    fn evict_stale_versions(&mut self, incoming: &ImageCacheKey) {
        let stale: Vec<ImageCacheKey> = self
            .entries
            .keys()
            .filter(|k| {
                k.source_id == incoming.source_id
                    && k.variant == incoming.variant
                    && k.identity_version != incoming.identity_version
            })
            .cloned()
            .collect();
        for key in stale {
            self.drop_entry(&key, true);
        }
    }

    fn enforce_budget(&mut self) {
        while self.metrics.cpu_bytes > self.max_cpu_bytes
            || self.metrics.gpu_bytes > self.max_gpu_bytes
        {
            let Some(oldest_key) = self
                .entries
                .iter()
                .min_by_key(|(_, v)| v.last_used_tick)
                .map(|(k, _)| k.clone())
            else {
                break;
            };
            self.drop_entry(&oldest_key, true);
        }
    }

    fn drop_entry(&mut self, key: &ImageCacheKey, count_eviction: bool) -> bool {
        let Some(removed) = self.entries.remove(key) else {
            return false;
        };
        self.metrics.cpu_bytes = self.metrics.cpu_bytes.saturating_sub(removed.cpu_bytes);
        self.metrics.gpu_bytes = self.metrics.gpu_bytes.saturating_sub(removed.gpu_bytes);
        self.metrics.dropped_images += 1;
        if count_eviction {
            self.metrics.evictions += 1;
        }
        self.dropped_texture_ids.push(removed.texture_id);
        true
    }
}

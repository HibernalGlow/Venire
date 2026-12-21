use venire_skwir_panel::{
    CacheLookup, ImageCacheKey, ImageSourceKind, ImageVariant, PanelImageCache,
};

#[test]
fn resource_hit_bypass_variant_isolation_and_same_name_replacement() {
    let mut cache = PanelImageCache::new(1024 * 1024, 2 * 1024 * 1024);

    // Non-Resource sources bypass cache completely
    let ext_key = ImageCacheKey::new(
        "/books/page1.png",
        1,
        ImageVariant::ReaderPreview {
            width_px: 1920,
            height_px: 1080,
            filter_id: 1,
        },
    );
    assert_eq!(
        cache.request(ImageSourceKind::BypassExternal, ext_key, 64_000, None),
        CacheLookup::Bypassed
    );
    assert_eq!(cache.metrics().bypass_count, 1);
    assert_eq!(cache.metrics().decode_starts, 0);

    // Resource miss -> decode -> hit
    let thumb_v1 = ImageCacheKey::new(
        "/books/cover.png",
        100,
        ImageVariant::Thumbnail { max_edge_px: 256 },
    );
    let req_id = match cache.request(ImageSourceKind::Resource, thumb_v1.clone(), 40_000, Some(0)) {
        CacheLookup::DecodeStarted { request_id } => request_id,
        other => panic!("expected DecodeStarted, got {other:?}"),
    };
    assert_eq!(cache.metrics().in_flight_bytes, 40_000);
    assert_eq!(cache.metrics().cpu_bytes, 0);
    assert_eq!(cache.metrics().gpu_bytes, 0);

    let handle_v1 = cache
        .complete_decode(thumb_v1.clone(), req_id, 32_000, 64_000)
        .unwrap();
    assert_eq!(cache.metrics().in_flight_bytes, 0);
    assert_eq!(cache.metrics().cpu_bytes, 32_000);
    assert_eq!(cache.metrics().gpu_bytes, 64_000);

    match cache.request(ImageSourceKind::Resource, thumb_v1.clone(), 40_000, Some(0)) {
        CacheLookup::Hit(hit) => {
            assert_eq!(hit.texture_id, handle_v1.texture_id);
            assert_eq!(hit.cpu_bytes, 32_000);
            assert_eq!(hit.gpu_bytes, 64_000);
        }
        other => panic!("expected Hit, got {other:?}"),
    }
    assert_eq!(cache.metrics().cache_hits, 1);

    // Variant isolation: Icon variant of same file is distinct from Thumbnail
    let icon_v1 = ImageCacheKey::new(
        "/books/cover.png",
        100,
        ImageVariant::Icon {
            size_px: 32,
            dpr_x100: 200,
        },
    );
    assert!(matches!(
        cache.request(ImageSourceKind::Resource, icon_v1, 4_000, Some(0)),
        CacheLookup::DecodeStarted { .. }
    ));

    // Same-name replacement (version 100 -> 101) evicts old thumbnail and drops its GPU texture
    let thumb_v2 = ImageCacheKey::new(
        "/books/cover.png",
        101,
        ImageVariant::Thumbnail { max_edge_px: 256 },
    );
    assert!(matches!(
        cache.request(ImageSourceKind::Resource, thumb_v2, 40_000, Some(0)),
        CacheLookup::DecodeStarted { .. }
    ));
    assert_eq!(cache.drain_dropped_textures(), vec![handle_v1.texture_id]);
    assert_eq!(cache.metrics().cpu_bytes, 0);
    assert_eq!(cache.metrics().gpu_bytes, 0);
}

#[test]
fn single_flight_dedup_concurrent_cancel_scroll_eviction_and_drop_image() {
    let mut cache = PanelImageCache::new(500_000, 500_000);
    let key = ImageCacheKey::new(
        "/books/01.png",
        1,
        ImageVariant::Thumbnail { max_edge_px: 256 },
    );

    // 3 concurrent callers coalesce into 1 decode
    let req_id = match cache.request(ImageSourceKind::Resource, key.clone(), 50_000, Some(1)) {
        CacheLookup::DecodeStarted { request_id } => request_id,
        other => panic!("expected DecodeStarted, got {other:?}"),
    };
    assert_eq!(
        cache.request(ImageSourceKind::Resource, key.clone(), 50_000, Some(1)),
        CacheLookup::Coalesced {
            request_id: req_id,
            waiter_count: 2
        }
    );
    assert_eq!(
        cache.request(ImageSourceKind::Resource, key.clone(), 50_000, Some(1)),
        CacheLookup::Coalesced {
            request_id: req_id,
            waiter_count: 3
        }
    );
    assert_eq!(cache.metrics().decode_starts, 1);
    assert_eq!(cache.metrics().coalesced_waiters, 2);
    assert_eq!(cache.metrics().in_flight_bytes, 50_000);

    // Cancelling 2 of 3 waiters keeps decode alive
    assert!(!cache.cancel_waiter(&key));
    assert!(!cache.cancel_waiter(&key));
    assert_eq!(cache.in_flight_count(), 1);

    // Cancelling last waiter frees in_flight_bytes and makes late completion a no-op
    assert!(cache.cancel_waiter(&key));
    assert_eq!(cache.in_flight_count(), 0);
    assert_eq!(cache.metrics().in_flight_bytes, 0);
    assert!(cache.complete_decode(key.clone(), req_id, 20_000, 40_000).is_none());

    // Populate rows 0..4 and verify scroll eviction drops off-screen rows via drop_image
    let mut handles = Vec::new();
    for row in 0..4usize {
        let rk = ImageCacheKey::new(
            format!("/books/row_{row}.png"),
            1,
            ImageVariant::Thumbnail { max_edge_px: 256 },
        );
        let id = match cache.request(ImageSourceKind::Resource, rk.clone(), 10_000, Some(row)) {
            CacheLookup::DecodeStarted { request_id } => request_id,
            other => panic!("unexpected {other:?}"),
        };
        handles.push((rk.clone(), cache.complete_decode(rk, id, 10_000, 20_000).unwrap()));
    }
    assert_eq!(cache.metrics().cpu_bytes, 40_000);
    assert_eq!(cache.metrics().gpu_bytes, 80_000);

    // Visible window moves to 2..4 -> rows 0 and 1 evicted
    let evicted = cache.evict_outside_window(2..4);
    assert_eq!(evicted, 2);
    assert_eq!(cache.metrics().cpu_bytes, 20_000);
    assert_eq!(cache.metrics().gpu_bytes, 40_000);
    assert_eq!(cache.drain_dropped_textures().len(), 2);

    // Explicit cx.drop_image on row 2
    assert!(cache.drop_image(&handles[2].0));
    assert_eq!(cache.metrics().cpu_bytes, 10_000);
    assert_eq!(cache.metrics().gpu_bytes, 20_000);
    assert_eq!(cache.drain_dropped_textures(), vec![handles[2].1.texture_id]);
}

//! NSH-60 D8 unit tests for `venire-novel-nshm` (`NovelFacade` & internal helpers).
//!
//! Designed to be mounted from `src/lib.rs` via `#[cfg(test)] mod tests_nsh60;`
//! without adding extra crate dependencies (uses Rust 2024 `std::task::Waker::noop`).

use std::future::Future;
use std::pin::pin;
use std::task::{Context, Poll, Waker};

use serde_json::Value;

use super::*;

fn block_on<F: Future>(fut: F) -> F::Output {
    let waker = Waker::noop();
    let mut cx = Context::from_waker(waker);
    let mut fut = pin!(fut);
    match fut.as_mut().poll(&mut cx) {
        Poll::Ready(output) => output,
        Poll::Pending => panic!("NovelFacade async method unexpectedly returned Poll::Pending"),
    }
}

fn parse_json(raw: &str) -> Value {
    serde_json::from_str(raw).unwrap_or_else(|e| panic!("invalid JSON reply: {e}; raw={raw}"))
}

// ---------------------------------------------------------------------------
// Scenario 1: open_document(true/false) + close_document
// ---------------------------------------------------------------------------

#[test]
fn open_document_local_txt_and_pixiv_modes_with_close_lifecycle() {
    let local_source = "第一章 启程\n第一段正文。\n[newpage]\n第二章 尾声\n第二段正文。";
    let local_raw = block_on(NovelFacade::open_document(local_source.to_string(), true));
    let local_resp: OpenDocumentResponse =
        serde_json::from_str(&local_raw).expect("open_document(local_txt=true) response");

    assert!(local_resp.ok);
    assert!(local_resp.handle >= 1);
    assert_eq!(local_resp.doc_hash.len(), 16);
    assert_eq!(
        local_resp.total_utf16,
        local_source.encode_utf16().count() as u32
    );
    assert_eq!(local_resp.block_count as usize, local_resp.blocks.len());
    // In local_txt mode, Pixiv `[newpage]` tags remain plain text while Chinese chapter headings are detected.
    assert_eq!(local_resp.page_break_count, 0);
    assert_eq!(local_resp.chapters.len(), 2);
    assert_eq!(local_resp.chapters[0].title, "第一章 启程");
    assert_eq!(local_resp.chapters[1].title, "第二章 尾声");

    let pixiv_source =
        "[chapter:序章]\n第一段正文。\n[newpage]\n[chapter:终章]\n[pixivimage:12345-1]\n尾声。";
    let pixiv_raw = block_on(NovelFacade::open_document(pixiv_source.to_string(), false));
    let pixiv_resp: OpenDocumentResponse =
        serde_json::from_str(&pixiv_raw).expect("open_document(local_txt=false) response");

    assert!(pixiv_resp.ok);
    assert_ne!(pixiv_resp.handle, local_resp.handle);
    assert_eq!(
        pixiv_resp.total_utf16,
        pixiv_source.encode_utf16().count() as u32
    );
    assert_eq!(pixiv_resp.page_break_count, 1);
    assert_eq!(pixiv_resp.chapters.len(), 2);
    assert_eq!(pixiv_resp.chapters[0].title, "序章");
    assert_eq!(pixiv_resp.chapters[1].title, "终章");
    assert_eq!(pixiv_resp.image_markers.len(), 1);
    assert_eq!(pixiv_resp.image_markers[0].target, "pixivimage:12345-1");

    // Closing an active handle returns closed=true; repeating close returns closed=false.
    let close1 = parse_json(&NovelFacade::close_document(local_resp.handle));
    assert_eq!(close1["ok"], true);
    assert_eq!(close1["handle"], local_resp.handle);
    assert_eq!(close1["closed"], true);

    let close2 = parse_json(&NovelFacade::close_document(local_resp.handle));
    assert_eq!(close2["ok"], true);
    assert_eq!(close2["closed"], false);

    // Closed handle is rejected by downstream session APIs.
    let after_close = parse_json(&NovelFacade::anchor_at(local_resp.handle, 0));
    assert_eq!(after_close["ok"], false);
    assert_eq!(after_close["error"], "invalid_document_handle");

    // Closing an unknown handle is safe and idempotent.
    let unknown_close = parse_json(&NovelFacade::close_document(u32::MAX));
    assert_eq!(unknown_close["ok"], true);
    assert_eq!(unknown_close["closed"], false);

    let cleanup = parse_json(&NovelFacade::close_document(pixiv_resp.handle));
    assert_eq!(cleanup["closed"], true);
}

// ---------------------------------------------------------------------------
// Scenario 2: compute_style_key determinism & ignoring non-layout fields
// ---------------------------------------------------------------------------

#[test]
fn compute_style_key_is_deterministic_and_ignores_non_layout_fields() {
    let fp = "NotoSerifCJKsc-Regular@1.0";
    let base_prefs = serde_json::json!({
        "font": "serif",
        "fontSize": 20.0,
        "lineHeight": 1.65,
        "paragraphSpacing": 0.6,
        "letterSpacing": 0.0,
        "weight": 400,
        "indent": 2,
        "rightToLeft": false,
        "maxWidth": 800.0,
        "theme": "paper",
        "foreground": 0xFF302B25u32,
        "background": 0xFFF5EFDFu32,
        "brightness": -1.0,
        "speechRate": 1.0,
        "speechPitch": 1.0,
        "speechLocale": "zh-CN",
        "fullscreen": true,
        "keepScreenOn": true,
        "autoScrollSpeed": 24.0,
        "eyeBreakMinutes": 20
    })
    .to_string();

    let r1 = parse_json(&NovelFacade::compute_style_key(
        base_prefs.clone(),
        fp.to_string(),
    ));
    let r2 = parse_json(&NovelFacade::compute_style_key(base_prefs, fp.to_string()));
    assert_eq!(r1["ok"], true);
    assert_eq!(r2["ok"], true);

    let key1 = r1["style_key"].as_str().expect("style_key string");
    let key2 = r2["style_key"].as_str().expect("style_key string");
    assert_eq!(key1.len(), 16);
    assert!(key1.bytes().all(|b| b.is_ascii_hexdigit()));
    assert_eq!(key1, key2);

    // Changing only non-layout fields (theme, colors, brightness, TTS, fullscreen, mode) must not change style_key.
    let non_layout_mutated = serde_json::json!({
        "font": "serif",
        "fontSize": 20.0,
        "lineHeight": 1.65,
        "paragraphSpacing": 0.6,
        "letterSpacing": 0.0,
        "weight": 400,
        "indent": 2,
        "rightToLeft": false,
        "maxWidth": 800.0,
        "theme": "night",
        "foreground": 0xFFE0E0E0u32,
        "background": 0xFF121212u32,
        "brightness": 0.35,
        "speechRate": 1.8,
        "speechPitch": 1.25,
        "speechLocale": "ja-JP",
        "fullscreen": false,
        "keepScreenOn": false,
        "autoScrollSpeed": 80.0,
        "eyeBreakMinutes": 45,
        "mode": "paged",
        "horizontalMargin": 48.0,
        "verticalMargin": 36.0
    })
    .to_string();
    let r_non_layout = parse_json(&NovelFacade::compute_style_key(
        non_layout_mutated,
        fp.to_string(),
    ));
    assert_eq!(r_non_layout["ok"], true);
    assert_eq!(r_non_layout["style_key"].as_str(), Some(key1));

    // Changing a layout field (fontSize) or font_stack_fingerprint must produce a distinct style_key.
    let layout_mutated = serde_json::json!({
        "font": "serif",
        "fontSize": 24.0,
        "lineHeight": 1.65
    })
    .to_string();
    let r_layout = parse_json(&NovelFacade::compute_style_key(
        layout_mutated,
        fp.to_string(),
    ));
    assert_eq!(r_layout["ok"], true);
    assert_ne!(r_layout["style_key"].as_str(), Some(key1));

    let r_fp = parse_json(&NovelFacade::compute_style_key(
        "{}".to_string(),
        "PingFangSC-Regular@2.0".to_string(),
    ));
    assert_eq!(r_fp["ok"], true);
    assert_ne!(r_fp["style_key"].as_str(), Some(key1));

    // Invalid JSON falls back deterministically to normalized defaults.
    let r_default = parse_json(&NovelFacade::compute_style_key(
        "{}".to_string(),
        fp.to_string(),
    ));
    let r_invalid = parse_json(&NovelFacade::compute_style_key(
        "{not-json".to_string(),
        fp.to_string(),
    ));
    assert_eq!(r_invalid["style_key"], r_default["style_key"]);
}

// ---------------------------------------------------------------------------
// Scenario 3: request_measurements -> commit_measurements_and_paginate
// (empty/invalid JSON, no cache pollution, and zero-drift Anchor resolution)
// ---------------------------------------------------------------------------

#[test]
fn parse_host_results_strict_handles_empty_array_map_and_invalid_json() {
    let empty = parse_host_results_strict("   ").expect("whitespace-only returns empty map");
    assert!(empty.is_empty());

    let arr = parse_host_results_strict(
        r#"[{"block_index":2,"line_breaks":[0,4],"line_heights":[24.0,24.0],"height":48.0}]"#,
    )
    .expect("array format");
    assert_eq!(arr.len(), 1);
    assert_eq!(arr[&2].line_breaks, vec![0, 4]);
    assert_eq!(arr[&2].height, 48.0);

    let map = parse_host_results_strict(
        r#"{"5":{"line_breaks":[0],"line_heights":[30.0],"height":30.0}}"#,
    )
    .expect("map format");
    assert_eq!(map.len(), 1);
    assert_eq!(map[&5].height, 30.0);

    let bad = parse_host_results_strict("{broken-json");
    assert!(bad.is_err());
    assert!(
        bad.unwrap_err().contains("invalid_measure_results_json"),
        "error should carry invalid_measure_results_json prefix"
    );
}

#[test]
fn request_measurements_commit_paginate_and_anchor_zero_drift() {
    let source =
        "[chapter:第一章]\n第一段测试正文🌅包含代理对。\n第二段测试正文用于触发分页。\n[newpage]\n第三段在新页开始。";
    let open_resp: OpenDocumentResponse = serde_json::from_str(&block_on(
        NovelFacade::open_document(source.to_string(), false),
    ))
    .expect("open_document response");
    let handle = open_resp.handle;

    let style_resp = parse_json(&NovelFacade::compute_style_key(
        "{}".to_string(),
        "TestFont@1".to_string(),
    ));
    let style_key = style_resp["style_key"].as_str().unwrap().to_string();

    // Guard rails on invalid width / style_key.
    let bad_width = parse_json(&block_on(NovelFacade::request_measurements(
        handle,
        0.0,
        style_key.clone(),
    )));
    assert_eq!(bad_width["ok"], false);

    // Stage 1: Cold cache requests all measurable blocks (excluding PageBreak / Image).
    let req_resp: MeasureRequestsResponse = serde_json::from_str(&block_on(
        NovelFacade::request_measurements(handle, 360.0, style_key.clone()),
    ))
    .expect("request_measurements response");
    assert!(req_resp.ok);
    assert_eq!(req_resp.cached_blocks, 0);
    assert_eq!(req_resp.requests.len(), req_resp.total_measurable_blocks);
    assert!(req_resp.total_measurable_blocks >= 4);
    assert!(req_resp.requests.iter().all(|r| r.kind != "page_break"));

    // Invalid measurement JSON must fail strictly and MUST NOT pollute the layout cache.
    let bad_commit = parse_json(&block_on(NovelFacade::commit_measurements_and_paginate(
        handle,
        360.0,
        200.0,
        style_key.clone(),
        "[{bad_json".to_string(),
        String::new(),
    )));
    assert_eq!(bad_commit["ok"], false);
    assert!(
        bad_commit["error"]
            .as_str()
            .unwrap_or_default()
            .contains("invalid_measure_results_json")
    );

    let req_after_bad: MeasureRequestsResponse = serde_json::from_str(&block_on(
        NovelFacade::request_measurements(handle, 360.0, style_key.clone()),
    ))
    .expect("request_measurements after bad commit");
    assert_eq!(req_after_bad.cached_blocks, 0);
    assert_eq!(req_after_bad.requests.len(), req_resp.requests.len());

    // Invalid anchor JSON must also fail cleanly before mutating cache.
    let bad_anchor = parse_json(&block_on(NovelFacade::commit_measurements_and_paginate(
        handle,
        360.0,
        200.0,
        style_key.clone(),
        "[]".to_string(),
        "{not-an-anchor}".to_string(),
    )));
    assert_eq!(bad_anchor["ok"], false);
    assert!(
        bad_anchor["error"]
            .as_str()
            .unwrap_or_default()
            .contains("invalid_anchor_json")
    );

    // Stage 2 -> Stage 3: Supply valid host measurements & verify zero-drift Anchor resolution.
    let host_entries: Vec<Value> = req_resp
        .requests
        .iter()
        .map(|r| {
            serde_json::json!({
                "block_index": r.block_index,
                "line_breaks": [0],
                "line_heights": [120.0],
                "height": 120.0
            })
        })
        .collect();
    let results_json = serde_json::to_string(&host_entries).unwrap();

    // Anchor at the start of the third paragraph (after the surrogate-pair emoji).
    let target_block = open_resp
        .blocks
        .iter()
        .find(|b| b.text.contains("第三段"))
        .expect("third paragraph block");
    let target_offset = target_block.start_utf16;
    let anchor_resp = parse_json(&NovelFacade::anchor_at(handle, target_offset));
    assert_eq!(anchor_resp["ok"], true);
    let anchor_json = serde_json::to_string(&anchor_resp["anchor"]).unwrap();

    let commit_resp: PaginateSessionResponse = serde_json::from_str(&block_on(
        NovelFacade::commit_measurements_and_paginate(
            handle,
            360.0,
            200.0,
            style_key.clone(),
            results_json,
            anchor_json.clone(),
        ),
    ))
    .expect("commit_measurements_and_paginate response");

    assert!(commit_resp.ok);
    assert_eq!(
        commit_resp.cache_requests_delta,
        req_resp.total_measurable_blocks
    );
    assert!(commit_resp.page_count >= 2);
    assert_eq!(commit_resp.pages.len(), commit_resp.page_count);
    assert_eq!(commit_resp.pages[0].start_utf16, 0);
    assert_eq!(
        commit_resp.pages.last().unwrap().end_utf16,
        open_resp.total_utf16
    );
    for pair in commit_resp.pages.windows(2) {
        assert_eq!(pair[1].start_utf16, pair[0].end_utf16);
    }

    // Zero-drift Anchor check.
    assert_eq!(commit_resp.resolved_offset_utf16, Some(target_offset));
    let resolved_page = commit_resp
        .resolved_page_index
        .expect("resolved_page_index present");
    assert!(resolved_page < commit_resp.pages.len());
    assert!(commit_resp.pages[resolved_page].start_utf16 <= target_offset);
    assert!(target_offset < commit_resp.pages[resolved_page].end_utf16);

    // Cache is now warm: request_measurements returns 0 pending requests.
    let req_warm: MeasureRequestsResponse = serde_json::from_str(&block_on(
        NovelFacade::request_measurements(handle, 360.0, style_key.clone()),
    ))
    .expect("warm request_measurements");
    assert_eq!(req_warm.cached_blocks, req_warm.total_measurable_blocks);
    assert!(req_warm.requests.is_empty());

    // Changing viewport height re-paginates from cached measurements with 0 delta and 0 anchor drift.
    let reflow_resp: PaginateSessionResponse = serde_json::from_str(&block_on(
        NovelFacade::commit_measurements_and_paginate(
            handle,
            360.0,
            600.0,
            style_key,
            String::new(),
            anchor_json,
        ),
    ))
    .expect("reflow commit_measurements_and_paginate");
    assert!(reflow_resp.ok);
    assert_eq!(reflow_resp.cache_requests_delta, 0);
    assert_eq!(reflow_resp.resolved_offset_utf16, Some(target_offset));

    // Empty results_json on a separate style_key still succeeds under current permissive empty-string contract.
    let alt_style = parse_json(&NovelFacade::compute_style_key(
        "{}".to_string(),
        "EmptyCommitFont@1".to_string(),
    ))["style_key"]
        .as_str()
        .unwrap()
        .to_string();
    let empty_commit: PaginateSessionResponse = serde_json::from_str(&block_on(
        NovelFacade::commit_measurements_and_paginate(
            handle,
            360.0,
            200.0,
            alt_style,
            String::new(),
            String::new(),
        ),
    ))
    .expect("empty results_json commit");
    assert!(empty_commit.ok);
    assert!(empty_commit.page_count >= 1);

    let _ = NovelFacade::close_document(handle);
}

// ---------------------------------------------------------------------------
// Scenario 4: set_document_progress returns ok: true + crux_event
// ---------------------------------------------------------------------------

#[test]
fn set_document_progress_emits_ok_and_crux_event_with_monotonic_revision() {
    let source = "[chapter:第一章]\n开篇段落。\n[newpage]\n[chapter:第二章]\n终章正文内容。";
    let open_resp: OpenDocumentResponse = serde_json::from_str(&block_on(
        NovelFacade::open_document(source.to_string(), false),
    ))
    .expect("open_document response");
    let handle = open_resp.handle;

    let ch2_offset = open_resp.chapters[1].offset_utf16;
    let r1 = parse_json(&NovelFacade::set_document_progress(
        handle,
        "novel-10086".to_string(),
        ch2_offset,
    ));

    assert_eq!(r1["ok"], true);
    let rev1 = r1["revision"].as_u64().expect("revision u64");
    assert!(rev1 >= 1);
    assert_eq!(r1["anchor"]["offset"], ch2_offset);
    assert_eq!(r1["total_utf16"], open_resp.total_utf16);
    assert_eq!(r1["crux_event"]["domain"], "novel_progress");

    let payload = &r1["crux_event"]["payload"];
    assert_eq!(payload["type"], "update_progress");
    assert_eq!(payload["novel_id"], "novel-10086");
    assert_eq!(payload["chapter_index"], 1);
    assert_eq!(payload["char_offset"], u64::from(ch2_offset));
    assert_eq!(payload["total_chars"], u64::from(open_resp.total_utf16));

    let progress = payload["progress"].as_f64().expect("progress f64");
    let expected_progress = (ch2_offset as f32 / open_resp.total_utf16 as f32) as f64;
    assert!((progress - expected_progress).abs() < 1e-5);

    // Out-of-bounds offset clamps to total_utf16 with progress == 1.0 and strictly increasing revision.
    let r2 = parse_json(&NovelFacade::set_document_progress(
        handle,
        "novel-10086".to_string(),
        u32::MAX,
    ));
    assert_eq!(r2["ok"], true);
    let rev2 = r2["revision"].as_u64().expect("revision2 u64");
    assert!(rev2 > rev1);
    assert_eq!(r2["anchor"]["offset"], open_resp.total_utf16);
    assert_eq!(
        r2["crux_event"]["payload"]["char_offset"],
        u64::from(open_resp.total_utf16)
    );
    let progress2 = r2["crux_event"]["payload"]["progress"]
        .as_f64()
        .expect("progress2 f64");
    assert!((progress2 - 1.0).abs() < 1e-5);

    let _ = NovelFacade::close_document(handle);

    // Closed handle returns ok: false.
    let r_closed = parse_json(&NovelFacade::set_document_progress(
        handle,
        "novel-10086".to_string(),
        0,
    ));
    assert_eq!(r_closed["ok"], false);
    assert_eq!(r_closed["error"], "invalid_document_handle");
}

// ---------------------------------------------------------------------------
// Scenario 5: parse_style_key hex boundaries
// ---------------------------------------------------------------------------

#[test]
fn parse_style_key_hex_boundaries() {
    // 16-char zero-padded lowercase/uppercase hex & round-trip with format_u64_hex.
    assert_eq!(parse_style_key("0000000000000000"), Ok(0));
    assert_eq!(parse_style_key("00000000000000ff"), Ok(0xff));
    assert_eq!(parse_style_key("ffffffffffffffff"), Ok(u64::MAX));
    assert_eq!(parse_style_key("FFFFFFFFFFFFFFFF"), Ok(u64::MAX));
    let sample = 0x0123_4567_89ab_cdefu64;
    assert_eq!(parse_style_key(&format_u64_hex(sample)), Ok(sample));

    // `0x` / `0X` prefixes with whitespace trimming.
    assert_eq!(
        parse_style_key("0x1a2b3c4d5e6f7081"),
        Ok(0x1a2b_3c4d_5e6f_7081)
    );
    assert_eq!(parse_style_key("  0X00ff  "), Ok(0xff));

    // Current hex-first behavior on pure-digit string (without 0x prefix).
    assert_eq!(parse_style_key("10"), Ok(16));

    // Empty / whitespace-only rejected.
    assert!(
        parse_style_key("")
            .unwrap_err()
            .contains("must not be empty")
    );
    assert!(
        parse_style_key("   \t\n  ")
            .unwrap_err()
            .contains("must not be empty")
    );

    // Prefix-only, invalid chars, negative, and u64 overflow rejected.
    assert!(
        parse_style_key("0x")
            .unwrap_err()
            .contains("invalid hex style_key")
    );
    assert!(
        parse_style_key("0X")
            .unwrap_err()
            .contains("invalid hex style_key")
    );
    assert!(parse_style_key("0xzzzz").is_err());
    assert!(parse_style_key("not-hex").is_err());
    assert!(parse_style_key("-1").is_err());
    assert!(parse_style_key("12_34").is_err());
    assert!(parse_style_key("0x10000000000000000").is_err());
    assert!(parse_style_key("1ffffffffffffffff").is_err());
    assert!(parse_style_key("99999999999999999999").is_err());
}

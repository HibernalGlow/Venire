//! 移植自 CMP `ReaderDocumentTest.kt`（搜索断言待 `search` 模块落地后补齐）。

use crate::*;

fn u(s: &str) -> Vec<u16> {
    s.encode_utf16().collect()
}
fn idx(h: &str, n: &str) -> U16Off {
    let b = h.find(n).unwrap();
    h[..b].encode_utf16().count() as U16Off
}

#[test]
fn offsets_survive_pixiv_markup_and_anchor_resolves_after_prefix() {
    let source = "[chapter:第一章]\r\n题[[rb:漢字>かんじ]]尾[newpage][jump:1]\n第二页正文";
    let doc = parse_str(source, false);
    let text = doc
        .blocks
        .iter()
        .find(|b| b.text_string() == "题漢字尾")
        .expect("merged inline block");
    assert_eq!(text.spans[0].value, "かんじ");
    let hit_start = text.source_offset(1);
    assert_eq!(hit_start, idx(source, "漢字"));
    assert_eq!(text.source_offset(4), idx(source, "[newpage]"));
    let boundary = idx(source, "[newpage]") + 9;
    assert_eq!(doc.jump(2), Some(boundary));
    assert_eq!(doc.cloud_page(boundary - 1), 1);
    assert_eq!(doc.cloud_page(boundary), 2);
    assert_eq!(doc.outline()[0].title, "第一章");
    let anchor = Anchor::at(&u(source), hit_start);
    assert_eq!(
        anchor.resolve(&u(&format!("前言：\n{source}"))),
        hit_start + 4
    );
}

#[test]
fn txt_chapters_keep_literal_markup_and_speech_leaves_emoji_intact() {
    let source = "第一章 开篇\r\nA😀B[newpage]";
    let doc = parse_str(source, true);
    assert_eq!(
        doc.outline()
            .iter()
            .map(|c| c.title.as_str())
            .collect::<Vec<_>>(),
        vec!["第一章 开篇"]
    );
    assert_eq!(doc.page_starts, vec![0]);
    let chunks = doc.speech(idx(source, "A"), 2);
    assert_eq!(
        chunks.iter().map(|c| c.text.as_str()).collect::<String>(),
        "A😀B[newpage]"
    );
    assert!(chunks.iter().all(|c| !c.text.contains('\u{FFFD}')));
}

#[test]
fn image_markers_capture_offsets_and_fractions() {
    let source =
        "前文内容\n[pixivimage:12345]\n中段正文\n[pixivimage:12345-2]\n[uploadedimage:67890]\n结尾";
    let m = parse_str(source, false).image_markers();
    assert_eq!(m.len(), 3);
    assert_eq!(
        m.iter().map(|x| x.target.as_str()).collect::<Vec<_>>(),
        vec![
            "pixivimage:12345",
            "pixivimage:12345-2",
            "uploadedimage:67890"
        ]
    );
    assert_eq!(m.iter().map(|x| x.index).collect::<Vec<_>>(), vec![0, 1, 2]);
    assert_eq!(m[0].offset, idx(source, "[pixivimage:12345]"));
    assert_eq!(m[1].offset, idx(source, "[pixivimage:12345-2]"));
    assert_eq!(m[2].offset, idx(source, "[uploadedimage:67890]"));
    assert!((0.0..=1.0).contains(&m[0].fraction));
    assert!(m[0].fraction < m[1].fraction && m[1].fraction < m[2].fraction);
}

#[test]
fn page_break_without_following_chapter_adds_outline_entry() {
    let doc = parse_str("正文\n[newpage]\n续", false);
    let titles: Vec<_> = doc.outline().into_iter().map(|c| c.title).collect();
    assert_eq!(titles, vec!["开篇", "分页 2"]);
}

#[test]
fn literal_search_maps_hits_through_ruby_markup() {
    let source = "[chapter:第一章]\r\n题[[rb:漢字>かんじ]]尾[newpage][jump:1]\n第二页正文";
    let doc = parse_str(source, false);
    let r = search::find(&doc, "漢字尾", false, false, None);
    assert!(r.error.is_none());
    assert_eq!(r.hits.len(), 1);
    assert_eq!(r.hits[0].start, idx(source, "漢字"));
    assert_eq!(r.hits[0].end, idx(source, "[newpage]"));
}

#[test]
fn regex_reports_invalid_patterns_without_losing_literal_search() {
    let doc = parse_str("a.a Axa", true);
    assert!(search::find(&doc, "[", true, false, None).error.is_some());
    assert_eq!(search::find(&doc, "a.a", false, false, None).hits.len(), 1);
    assert_eq!(search::find(&doc, "a.a", true, false, None).hits.len(), 2);
    assert_eq!(search::find(&doc, "a.a", true, true, None).hits.len(), 1);
    assert!(
        search::find(&doc, "(a+)+", true, false, None)
            .error
            .is_some()
    );
    assert!(
        search::find(&doc, "(a)\\1", true, false, None)
            .error
            .is_some()
    );
}

#[test]
fn search_honours_cancellation() {
    let doc = parse_str("甲\n乙", true);
    let flag = std::sync::atomic::AtomicBool::new(true);
    assert!(
        search::find(&doc, "甲", false, false, Some(&flag))
            .error
            .is_some()
    );
}

#[test]
fn prefs_normalize_clamps_and_accepts_kotlin_json() {
    let p = Preferences::from_json(
        r#"{"fontSize":99,"lineHeight":0.1,"mode":"weird","theme":"night","font":"x","indent":9}"#,
    );
    assert_eq!(p.font_size, 48.0);
    assert_eq!(p.line_height, 1.0);
    assert_eq!(p.mode, "scroll");
    assert_eq!(p.theme, "night");
    assert_eq!(p.font, "serif");
    assert_eq!(p.indent, 4);
    assert_eq!(Preferences::from_json("garbage"), Preferences::default());
    assert!(p.to_json().contains("\"fontSize\":48"));
}

#[test]
fn mark_resolves_after_source_prefix_shift() {
    let source = u("甲乙丙丁戊己庚辛壬癸");
    let mark = Mark {
        id: "m1".into(),
        anchor: Anchor::at(&source, 2),
        end: 5,
        quote: "丙丁戊".into(),
        note: String::new(),
        color: Mark::DEFAULT_COLOR,
        bookmark: false,
    };
    assert_eq!(mark.resolve(&u("前言\n甲乙丙丁戊己庚辛壬癸")), (5, 8));
}

#[test]
fn shared_parity_fixture_matches_kotlin_baseline() {
    let path = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../vendor/ptilo/migration/contracts/novel_reader/parity_cases.json"
    );
    let raw = std::fs::read_to_string(path).expect("parity fixture");
    let root: serde_json::Value = serde_json::from_str(&raw).unwrap();
    let cases = root["cases"].as_array().unwrap();
    assert!(!cases.is_empty());
    for c in cases {
        let name = c["name"].as_str().unwrap();
        let doc = parse_str(c["source"].as_str().unwrap(), c["local"].as_bool().unwrap());
        match c["kind"].as_str().unwrap() {
            "document" => {
                let want: Vec<&str> = c["expected_outline"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|v| v.as_str().unwrap())
                    .collect();
                let got: Vec<String> = doc.outline().into_iter().map(|x| x.title).collect();
                assert_eq!(got, want, "{name}: outline");
                assert_eq!(
                    doc.page_starts.len() as u64,
                    c["expected_pages"].as_u64().unwrap(),
                    "{name}: pages"
                );
            }
            kind @ ("search" | "search_error") => {
                let r = search::find(
                    &doc,
                    c["query"].as_str().unwrap(),
                    c["regex"].as_bool().unwrap(),
                    c["match_case"].as_bool().unwrap(),
                    None,
                );
                if kind == "search" {
                    assert!(r.error.is_none(), "{name}: {:?}", r.error);
                    assert_eq!(
                        r.hits.len() as u64,
                        c["expected_hits"].as_u64().unwrap(),
                        "{name}: hits"
                    );
                } else {
                    assert!(r.error.is_some(), "{name}: expected error");
                }
            }
            other => panic!("{name}: unknown kind {other}"),
        }
    }
}

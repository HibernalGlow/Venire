//! Rossi FreyaFilePreferences. Serialize mutations and reload under its file
//! lock. Book/denoise/model and global upscale/translate preferences survive sessions.
use crate::{
    ReaderDispatchResult, ReaderEvent, SESSION, Source, core_lock, enhance::*, session,
    translate::{TranslatePrefs, TranslatePreprocessStage},
};
use anyhow::{Context, Result, ensure};
use serde_json::{Value, json};
use std::{
    fs,
    path::{Path, PathBuf},
    sync::{LazyLock, mpsc},
    time::{SystemTime, UNIX_EPOCH},
};

const BOOKS: &str = "flutter.realsr_book_overrides_json";
const DENOISE: &str = "flutter.image_denoise_books";
const AUTO: &str = "flutter.realsr_auto_upscale";
const THRESHOLD: &str = "flutter.realsr_resolution_threshold";
const CONDITIONAL: &str = "flutter.realsr_conditional_enabled";
const CLEAN: &str = "flutter.image_denoise_enabled";
const MODEL: &str = "flutter.realsr_mimage_onnx_model";
const ENGINE: &str = "flutter.realsr_apple_engine";
const FAMILY: &str = "flutter.realsr_coreml_family";
const VARIANT: &str = "flutter.realsr_coreml_variant";
const READER_MODEL: &str = "flutter.realsr_nsh_model";
const OCR_STAGE: &str = "flutter.ocr_preprocess_stage";
const OCR_AUTO: &str = "flutter.ocr_auto_translate_page";
const OCR_SKIP_INPAINT: &str = "flutter.ocr_skip_inpaint";

pub fn root() -> Option<PathBuf> {
    let home = std::env::var_os("FREYA_HOME")
        .filter(|s| !s.is_empty())
        .map(PathBuf::from)
        .or_else(|| std::env::home_dir().map(|p| p.join(".freya")))?;
    Some(home.join("projects/rossi"))
}

pub fn key(source: &Source, source_id: Option<&str>) -> String {
    match source {
        Source::Local { path } => session::path(path)
            .map(|p| {
                p.components()
                    .collect::<PathBuf>()
                    .to_string_lossy()
                    .into_owned()
            })
            .unwrap_or_default(),
        Source::Ptilo { artwork_id, .. } => {
            format!("{}:{artwork_id}", source_id.unwrap_or("pixiv"))
        }
        Source::BreezeComic {
            plugin_id,
            comic_id,
            ..
        } => format!("{plugin_id}:{comic_id}"),
    }
}

fn table(prefs: &Value, name: &str) -> Result<Value> {
    let Some(raw) = prefs.get(name) else {
        return Ok(json!({}));
    };
    let data: Value = serde_json::from_str(raw.as_str().context("invalid Rossi override")?)?;
    ensure!(data.is_object(), "invalid override table");
    Ok(data)
}

fn read(root: &Path) -> Result<Value> {
    let path = root.join("config/prefs.json");
    if !path.try_exists()? {
        return Ok(json!({}));
    }
    let prefs: Value = serde_json::from_slice(&fs::read(path)?)?;
    ensure!(prefs.is_object(), "invalid Rossi preferences");
    Ok(prefs)
}

fn preferences(p: &Value, key: &str) -> Result<(UpscaleState, TranslatePrefs, (usize, usize))> {
    let mut state = initial_state();
    state.auto_enabled = p[AUTO].as_bool().unwrap_or(false);
    state.resolution_threshold = p[THRESHOLD]
        .as_str()
        .and_then(normalize_resolution_threshold)
        .unwrap_or("720P")
        .to_string();
    state.conditional_enabled = p[CONDITIONAL].as_bool().unwrap_or(false);
    state.book_enabled = table(p, BOOKS)?[key]["e"]
        .as_bool()
        .or(p[AUTO].as_bool())
        .unwrap_or(false);
    state.denoise_enabled = table(p, DENOISE)?[key]
        .as_bool()
        .or(p[CLEAN].as_bool())
        .unwrap_or(false);
    let id = if cfg!(target_os = "macos") && p[ENGINE] != "mimage_onnx" {
        coreml_selection(
            p[FAMILY].as_str().unwrap_or_default(),
            p[VARIANT].as_str().unwrap_or_default(),
        )
        .id
    } else {
        [READER_MODEL, MODEL]
            .into_iter()
            .filter_map(|key| p[key].as_str())
            .find(|id| is_supported_model(id) && coreml_variant(id).is_none())
            .unwrap_or("realcugan_4x")
    };
    state.model_id = id.into();
    state.scale = model_scale(id);
    state.reset_page((0, 0));
    let translate_prefs = TranslatePrefs {
        preprocess_stage: p[OCR_STAGE]
            .as_str()
            .and_then(TranslatePreprocessStage::parse)
            .unwrap_or_default(),
        auto_translate_page: p[OCR_AUTO].as_bool().unwrap_or(false),
        skip_inpaint: p[OCR_SKIP_INPAINT].as_bool().unwrap_or(false),
    };
    let distance = |name: &str, fallback| p[name].as_i64().unwrap_or(fallback).clamp(0, 5) as usize;
    Ok((
        state,
        translate_prefs,
        (
            distance("flutter.realsr_prefetch_forward", 2),
            distance("flutter.realsr_prefetch_back", 1),
        ),
    ))
}

fn save(root: &Path, key: &str, change: ReaderEvent) -> Result<()> {
    let dir = root.join("config");
    fs::create_dir_all(&dir)?;
    let lock = fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(dir.join("prefs.json.lock"))?;
    #[cfg(unix)]
    rustix::fs::fcntl_lock(&lock, rustix::fs::FlockOperation::LockExclusive)?;
    #[cfg(not(unix))]
    lock.lock()?;
    let mut p = read(root)?;
    match change {
        ReaderEvent::SetUpscale { enabled } | ReaderEvent::SetDenoise { enabled } => {
            let book = matches!(change, ReaderEvent::SetUpscale { .. });
            let (field, default) = if book {
                (BOOKS, AUTO)
            } else {
                (DENOISE, CLEAN)
            };
            let mut data = table(&p, field)?;
            let map = data.as_object_mut().unwrap();
            map.remove(key);
            if enabled != p[default].as_bool().unwrap_or(false) {
                while map.len() >= 200 {
                    let oldest = map
                        .iter()
                        .min_by_key(|(_, v)| v["t"].as_u64().unwrap_or(0))
                        .unwrap()
                        .0
                        .clone();
                    map.remove(&oldest);
                }
                let stamp = SystemTime::now().duration_since(UNIX_EPOCH)?.as_millis() as u64;
                map.insert(
                    key.into(),
                    if book {
                        json!({"e":enabled,"t":stamp})
                    } else {
                        json!(enabled)
                    },
                );
            }
            p[field] = Value::String(data.to_string());
        }
        ReaderEvent::SetUpscaleModel { model_id } => {
            // MangaJaNai is an overlay in Rossi. Don't write an unrecognized
            // value into the shared base-model enum.
            ensure!(supported_here(&model_id), "unsupported model");
            if let Some(native) = coreml_variant(&model_id) {
                p[ENGINE] = json!("breeze_coreml");
                p[FAMILY] = json!(native.family);
                p[VARIANT] = json!(native.file);
            } else {
                if cfg!(target_os = "macos") {
                    p[ENGINE] = json!("mimage_onnx");
                }
                if model_id.starts_with("mangajanai_") || model_id == "nmkd_siax_4x" {
                    p[READER_MODEL] = json!(model_id);
                } else {
                    p.as_object_mut().unwrap().remove(READER_MODEL);
                    p[MODEL] = json!(model_id);
                }
            }
        }
        ReaderEvent::SetUpscaleAuto { enabled } => {
            p[AUTO] = json!(enabled);
        }
        ReaderEvent::SetUpscaleResolutionThreshold { threshold } => {
            let pref = threshold_to_rossi_pref(&threshold).context("invalid resolution threshold")?;
            p[THRESHOLD] = json!(pref);
        }
        ReaderEvent::SetUpscaleConditional { enabled } => {
            p[CONDITIONAL] = json!(enabled);
        }
        ReaderEvent::SetTranslatePreprocessStage { stage } => {
            let parsed =
                TranslatePreprocessStage::parse(&stage).context("invalid preprocess stage")?;
            p[OCR_STAGE] = json!(parsed.as_str());
        }
        ReaderEvent::SetTranslateAutoPage { enabled } => {
            p[OCR_AUTO] = json!(enabled);
        }
        ReaderEvent::SetTranslateSkipInpaint { enabled } => {
            p[OCR_SKIP_INPAINT] = json!(enabled);
        }
        _ => return Ok(()),
    }
    let mut tmp = tempfile::NamedTempFile::new_in(&dir)?;
    serde_json::to_writer(&mut tmp, &p)?;
    tmp.as_file().sync_all()?;
    tmp.persist(dir.join("prefs.json"))?;
    Ok(())
}

type Task = Box<dyn FnOnce() + Send>;
static IO: LazyLock<mpsc::Sender<Task>> = LazyLock::new(|| {
    let (tx, rx) = mpsc::channel::<Task>();
    std::thread::spawn(move || {
        for f in rx {
            f()
        }
    });
    tx
});

fn wake(id: u32) {
    if let Some(s) = SESSION.lock().unwrap().as_ref().filter(|s| s.id == id) {
        s.wake()
    }
}

pub fn restore(id: u32) -> bool {
    let (tx, rx) = mpsc::channel();
    let key = {
        let core = core_lock().lock().unwrap();
        if core.session() != id || core.sr_edited {
            return false;
        }
        core.book_key.clone()
    };
    let _ = IO.send(Box::new(move || {
        let prefs = root()
            .and_then(|root| read(&root).ok())
            .and_then(|p| preferences(&p, &key).ok());
        let _ = tx.send(prefs);
    }));
    let Ok(Some((state, translate_prefs, distances))) = rx.recv() else {
        return false;
    };
    let mut core = core_lock().lock().unwrap();
    if core.session() != id || core.sr_edited {
        return false;
    }
    core.restore_enhancement(state, translate_prefs, distances);
    drop(core);
    wake(id);
    true
}

pub fn change(event: ReaderEvent) -> ReaderDispatchResult {
    let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
    let mut error: Option<String> = None;
    let changed = match &event {
        ReaderEvent::SetUpscale { enabled } => core.set_upscale(*enabled),
        ReaderEvent::SetForceUpscale { enabled } => core.set_force_upscale(*enabled),
        ReaderEvent::SetDenoise { enabled } => core.set_denoise(*enabled),
        ReaderEvent::SetOriginalPreview { enabled } => core.set_original_preview(*enabled),
        ReaderEvent::SetUpscaleModel { model_id } => {
            if !supported_here(model_id) {
                error = Some("unsupported_model".into());
                false
            } else {
                core.set_upscale_model(model_id)
            }
        }
        ReaderEvent::SetUpscaleAuto { enabled } => core.set_upscale_auto(*enabled),
        ReaderEvent::SetUpscaleResolutionThreshold { threshold } => {
            if normalize_resolution_threshold(threshold).is_none() {
                error = Some(format!("invalid_resolution_threshold: {threshold}"));
                false
            } else {
                core.set_upscale_resolution_threshold(threshold)
            }
        }
        ReaderEvent::SetUpscaleConditional { enabled } => core.set_upscale_conditional(*enabled),
        ReaderEvent::SetTranslatePreprocessStage { stage } => {
            if let Some(parsed) = TranslatePreprocessStage::parse(stage) {
                core.set_translate_preprocess_stage(parsed)
            } else {
                error = Some(format!("invalid_preprocess_stage: {stage}"));
                false
            }
        }
        ReaderEvent::SetTranslateAutoPage { enabled } => core.set_translate_auto_page(*enabled),
        ReaderEvent::SetTranslateSkipInpaint { enabled } => {
            core.set_translate_skip_inpaint(*enabled)
        }
        _ => unreachable!(),
    };
    let id = core.session();
    let result = ReaderDispatchResult {
        ok: error.is_none(),
        changed,
        revision: core.revision(),
        session: id,
        error,
    };
    if changed {
        core.sr_edited = true;
        let is_global_pref = matches!(
            event,
            ReaderEvent::SetUpscaleAuto { .. }
                | ReaderEvent::SetUpscaleResolutionThreshold { .. }
                | ReaderEvent::SetUpscaleConditional { .. }
                | ReaderEvent::SetTranslatePreprocessStage { .. }
                | ReaderEvent::SetTranslateAutoPage { .. }
                | ReaderEvent::SetTranslateSkipInpaint { .. }
        );
        let is_book_pref = !core.book_key.is_empty()
            && matches!(
                event,
                ReaderEvent::SetUpscale { .. }
                    | ReaderEvent::SetDenoise { .. }
                    | ReaderEvent::SetUpscaleModel { .. }
            );
        if !cfg!(test) && (is_global_pref || (id != 0 && is_book_pref)) {
            let key = core.book_key.clone();
            let _ = IO.send(Box::new(move || {
                if let Some(root) = root()
                    && let Err(err) = save(&root, &key, event)
                {
                    eprintln!("Reader preferences: {err}");
                }
            }));
        }
        drop(core);
        wake(id);
    }
    result
}

#[test]
fn rossi_overrides_are_atomic_scoped_and_follow_global_when_reset() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    fs::create_dir(root.join("config")).unwrap();
    fs::write(
        root.join("config/prefs.json"),
        json!({
            "flutter.realsr_auto_upscale":true,
            "flutter.realsr_prefetch_forward":9,
            "flutter.realsr_prefetch_back":-1,
            "unrelated":{"keep":true},
        })
        .to_string(),
    )
    .unwrap();
    save(root, "book", ReaderEvent::SetUpscale { enabled: false }).unwrap();
    save(root, "book", ReaderEvent::SetDenoise { enabled: true }).unwrap();
    save(
        root,
        "book",
        ReaderEvent::SetUpscaleModel {
            model_id: "realesrgan_anime6b".into(),
        },
    )
    .unwrap();
    let p = read(root).unwrap();
    let (a, _, range) = preferences(&p, "book").unwrap();
    let (b, _, _) = preferences(&p, "other").unwrap();
    assert_eq!(range, (5, 0));
    assert!(!a.book_enabled && a.denoise_enabled && !a.force_upscale);
    assert!(b.book_enabled && !b.denoise_enabled);
    assert_eq!(b.model_id, "realesrgan_anime6b");
    assert_eq!(p["unrelated"]["keep"], true);
    save(root, "book", ReaderEvent::SetUpscale { enabled: true }).unwrap();
    assert_eq!(table(&read(root).unwrap(), BOOKS).unwrap(), json!({}));
}

#[test]
fn six_popover_prefs_round_trip_with_rossi_prefs_json_keys() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    fs::create_dir(root.join("config")).unwrap();
    save(root, "book", ReaderEvent::SetUpscaleAuto { enabled: true }).unwrap();
    save(
        root,
        "book",
        ReaderEvent::SetUpscaleResolutionThreshold {
            threshold: "1440P".into(),
        },
    )
    .unwrap();
    save(
        root,
        "book",
        ReaderEvent::SetUpscaleConditional { enabled: true },
    )
    .unwrap();
    save(
        root,
        "book",
        ReaderEvent::SetTranslatePreprocessStage {
            stage: "inpaint".into(),
        },
    )
    .unwrap();
    save(
        root,
        "book",
        ReaderEvent::SetTranslateAutoPage { enabled: true },
    )
    .unwrap();
    save(
        root,
        "book",
        ReaderEvent::SetTranslateSkipInpaint { enabled: true },
    )
    .unwrap();

    let p = read(root).unwrap();
    assert_eq!(p[AUTO], true);
    assert_eq!(p[THRESHOLD], "p1440");
    assert_eq!(p[CONDITIONAL], true);
    assert_eq!(p[OCR_STAGE], "inpaint");
    assert_eq!(p[OCR_AUTO], true);
    assert_eq!(p[OCR_SKIP_INPAINT], true);

    let (up, tr, _) = preferences(&p, "book").unwrap();
    assert!(up.auto_enabled);
    assert_eq!(up.resolution_threshold, "1440P");
    assert!(up.conditional_enabled);
    assert_eq!(tr.preprocess_stage, TranslatePreprocessStage::Inpaint);
    assert!(tr.auto_translate_page);
    assert!(tr.skip_inpaint);

    save(
        root,
        "book",
        ReaderEvent::SetUpscaleResolutionThreshold {
            threshold: "不限".into(),
        },
    )
    .unwrap();
    let p2 = read(root).unwrap();
    assert_eq!(p2[THRESHOLD], "p2160");
    assert_eq!(
        preferences(&p2, "book").unwrap().0.resolution_threshold,
        "不限"
    );
}

#[cfg(target_os = "macos")]
#[test]
fn coreml_preferences_keep_engines_separate() {
    let d = tempfile::tempdir().unwrap();
    let root = d.path();
    fs::create_dir(root.join("config")).unwrap();
    let prefs = json!({
        ENGINE:"breeze_coreml", FAMILY:"waifu2x", MODEL:"realcugan_4x",
        READER_MODEL:"mangajanai_4x", AUTO:true,
        "flutter.realsr_prefetch_forward":3, "flutter.realsr_prefetch_back":1
    });
    fs::write(root.join("config/prefs.json"), prefs.to_string()).unwrap();
    let (s, _, range) = preferences(&prefs, "book").unwrap();
    assert_eq!(s.model_id, "coreml_waifu2x");
    assert_eq!(s.scale, 2);
    assert!(s.book_enabled);
    assert_eq!(range, (3, 1));
    let select = |id: &str| {
        save(
            root,
            "book",
            ReaderEvent::SetUpscaleModel {
                model_id: id.to_owned(),
            },
        )
        .unwrap();
        let saved = read(root).unwrap();
        assert_eq!(preferences(&saved, "book").unwrap().0.model_id, id);
        saved
    };
    let native = select("coreml_realcugan");
    assert_eq!(native[FAMILY], "realcugan");
    assert_eq!(native[VARIANT], COREML_VARIANTS[1].file);
    assert_eq!(native[MODEL], "realcugan_4x");
    let onnx = select("realesrgan_anime6b");
    assert_eq!(onnx[ENGINE], "mimage_onnx");
    assert_eq!(onnx[VARIANT], native[VARIANT]);
    let restored = select("coreml_waifu2x");
    assert_eq!(restored[ENGINE], "breeze_coreml");
    assert_eq!(restored[MODEL], "realesrgan_anime6b");
}

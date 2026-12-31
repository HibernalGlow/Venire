//! Native OCR pipeline scheduling backed by `rossi_ocr_core`.
//! Maps persisted `TranslatePrefs` (`preprocess_stage` + `skip_inpaint`) directly
//! onto real stage execution gates and dynamic focus-rerouted chapter scheduling.

use crate::translate::{TranslatePrefs, TranslatePreprocessStage, TranslatedBlock};
use anyhow::Result;
use image::RgbImage;
use rossi_ocr_core::{
    CropPolicy, Detector, Ep, GroupParams, Inpainter, OcrPageScheduler, Recognizer, group_boxes,
    mask_from_blocks,
};
use std::path::{Path, PathBuf};

/// Execution plan derived from persisted `TranslatePrefs`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct OcrStagePlan {
    pub run_detect: bool,
    pub run_recognize: bool,
    pub run_inpaint: bool,
    pub run_translate: bool,
}

impl OcrStagePlan {
    pub fn from_prefs(prefs: &TranslatePrefs) -> Self {
        let wants_inpaint = matches!(
            prefs.preprocess_stage,
            TranslatePreprocessStage::Inpaint | TranslatePreprocessStage::Translate
        );
        Self {
            run_detect: true,
            run_recognize: true,
            run_inpaint: wants_inpaint && !prefs.skip_inpaint,
            run_translate: matches!(prefs.preprocess_stage, TranslatePreprocessStage::Translate),
        }
    }
}

/// Dynamic focus-rerouted chapter scheduler wrapping `rossi_ocr_core::OcrPageScheduler`.
#[derive(Debug, Clone)]
pub struct OcrChapterSchedule {
    inner: OcrPageScheduler,
}

impl OcrChapterSchedule {
    pub fn new(page_count: usize, start_page: usize) -> Self {
        Self {
            inner: OcrPageScheduler::new(page_count, start_page),
        }
    }

    pub fn focus(&mut self, page_index: usize) {
        self.inner.focus(page_index);
    }

    pub fn mark_done(&mut self, page_index: usize) {
        self.inner.mark_done(page_index);
    }

    pub fn next_page(&mut self) -> Option<usize> {
        self.inner.next()
    }

    pub fn remaining(&self) -> usize {
        self.inner.remaining()
    }

    pub fn is_done(&self) -> bool {
        self.inner.is_done()
    }
}

/// Standard Rossi OCR ONNX model layout under `<FREYA_HOME>/projects/rossi/models/ocr/`.
#[derive(Debug, Clone)]
pub struct OcrModelPaths {
    pub detector: PathBuf,
    pub encoder: PathBuf,
    pub decoder: PathBuf,
    pub vocab: PathBuf,
    pub inpainter: PathBuf,
}

impl OcrModelPaths {
    pub fn under_root(ocr_root: &Path) -> Self {
        Self {
            detector: ocr_root.join("ch_PP-OCRv4_det_infer.onnx"),
            encoder: ocr_root.join("encoder_model.onnx"),
            decoder: ocr_root.join("decoder_model.onnx"),
            vocab: ocr_root.join("vocab.txt"),
            inpainter: ocr_root.join("lama-manga-dynamic.onnx"),
        }
    }

    pub fn from_freya_root() -> Option<Self> {
        crate::sr_prefs::root().map(|root| Self::under_root(&root.join("models/ocr")))
    }

    /// Checks only the models required by the active stage plan (skips inpainter when `skip_inpaint` is on).
    pub fn is_available(&self, plan: &OcrStagePlan) -> bool {
        let det_ok = !plan.run_detect || self.detector.is_file();
        let rec_ok = !plan.run_recognize
            || (self.encoder.is_file() && self.decoder.is_file() && self.vocab.is_file());
        let inp_ok = !plan.run_inpaint || self.inpainter.is_file();
        det_ok && rec_ok && inp_ok
    }
}

pub struct OcrPageResult {
    pub blocks: Vec<TranslatedBlock>,
    pub inpainted: Option<RgbImage>,
    pub skipped_inpaint: bool,
}

/// Runs `rossi_ocr_core` detection -> grouping -> recognition -> optional inpainting on a page.
pub fn run_page_pipeline(
    models: &OcrModelPaths,
    plan: &OcrStagePlan,
    page: &RgbImage,
    ep: Ep,
) -> Result<OcrPageResult> {
    let (page_w, page_h) = page.dimensions();
    if page_w == 0 || page_h == 0 {
        return Ok(OcrPageResult {
            blocks: Vec::new(),
            inpainted: None,
            skipped_inpaint: !plan.run_inpaint,
        });
    }

    let mut detector = Detector::from_file(&models.detector, ep)?;
    let detection = detector.detect(page)?;
    let grouped = group_boxes(&detection.boxes, &GroupParams::default());
    if grouped.is_empty() {
        return Ok(OcrPageResult {
            blocks: Vec::new(),
            inpainted: None,
            skipped_inpaint: !plan.run_inpaint,
        });
    }

    let mut recognizer =
        Recognizer::from_files(&models.encoder, &models.decoder, &models.vocab, ep)?;
    let mut blocks = Vec::with_capacity(grouped.len());
    for (idx, block) in grouped.iter().enumerate() {
        let (x0, y0, x1, y1) = block.quad.aabb();
        let cx = x0.floor().clamp(0.0, (page_w - 1) as f32) as u32;
        let cy = y0.floor().clamp(0.0, (page_h - 1) as f32) as u32;
        let cw = (x1.ceil() as u32).clamp(cx + 1, page_w) - cx;
        let ch = (y1.ceil() as u32).clamp(cy + 1, page_h) - cy;
        let crop = image::imageops::crop_imm(page, cx, cy, cw, ch).to_image();
        let source_text = if plan.run_recognize {
            recognizer.recognize(&crop)?.text
        } else {
            String::new()
        };
        let fw = page_w as f32;
        let fh = page_h as f32;
        blocks.push(TranslatedBlock {
            id: idx as u32,
            x: cx as f32 / fw,
            y: cy as f32 / fh,
            width: cw as f32 / fw,
            height: ch as f32 / fh,
            source_text,
            translated_text: String::new(),
            vertical: ch > cw,
        });
    }

    let inpainted = if plan.run_inpaint {
        let mask = mask_from_blocks(&grouped, page_w, page_h, 3);
        if mask.iter().any(|&v| v != 0) {
            let mut inpainter = Inpainter::from_file(&models.inpainter, ep)?
                .with_crop(CropPolicy::AutoArea { gap: 32 });
            Some(inpainter.inpaint(page, &mask)?.image)
        } else {
            None
        }
    } else {
        None
    };

    Ok(OcrPageResult {
        blocks,
        inpainted,
        skipped_inpaint: !plan.run_inpaint,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stage_plan_respects_preprocess_stage_and_skip_inpaint() {
        let ocr_only = OcrStagePlan::from_prefs(&TranslatePrefs {
            preprocess_stage: TranslatePreprocessStage::Ocr,
            auto_translate_page: false,
            skip_inpaint: false,
        });
        assert!(ocr_only.run_detect && ocr_only.run_recognize);
        assert!(!ocr_only.run_inpaint && !ocr_only.run_translate);

        let inpaint_on = OcrStagePlan::from_prefs(&TranslatePrefs {
            preprocess_stage: TranslatePreprocessStage::Inpaint,
            auto_translate_page: false,
            skip_inpaint: false,
        });
        assert!(inpaint_on.run_inpaint && !inpaint_on.run_translate);

        let inpaint_skipped = OcrStagePlan::from_prefs(&TranslatePrefs {
            preprocess_stage: TranslatePreprocessStage::Translate,
            auto_translate_page: true,
            skip_inpaint: true,
        });
        assert!(!inpaint_skipped.run_inpaint && inpaint_skipped.run_translate);

        let full = OcrStagePlan::from_prefs(&TranslatePrefs {
            preprocess_stage: TranslatePreprocessStage::Translate,
            auto_translate_page: true,
            skip_inpaint: false,
        });
        assert!(full.run_detect && full.run_recognize && full.run_inpaint && full.run_translate);
    }

    #[test]
    fn chapter_schedule_reroutes_on_focus_without_duplicates() {
        let mut sched = OcrChapterSchedule::new(5, 0);
        assert_eq!(sched.next_page(), Some(0));
        sched.mark_done(3);
        sched.focus(2);
        assert_eq!(sched.next_page(), Some(2));
        assert_eq!(sched.next_page(), Some(4));
        assert_eq!(sched.next_page(), Some(1));
        assert_eq!(sched.next_page(), None);
        assert!(sched.is_done());
    }
}

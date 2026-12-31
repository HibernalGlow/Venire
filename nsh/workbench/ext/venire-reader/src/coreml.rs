//! Synchronous only on the reader's inference worker. The Swift bridge joins
//! both tile streams before returning any borrowed buffers to Rust.
use crate::enhance::{CoreMlVariant, native_canvas_fits};
use anyhow::{Result, ensure};
use rossi_reader_engine::PagePixels;
use std::{
    ffi::{CStr, CString, c_char},
    path::Path,
    sync::{
        Mutex,
        atomic::{AtomicBool, Ordering},
    },
};

// Serialize overlapping book lifetimes and eviction with Rossi's model load.
// ModelManager is an actor, but compilation itself has suspension points.
static LANE: Mutex<()> = Mutex::new(());

unsafe extern "C" {
    fn venire_reader_coreml(
        path: *const c_char,
        input: *const u8,
        output: *mut u8,
        width: usize,
        height: usize,
        block: usize,
        shrink: usize,
        scale: usize,
        crop: usize,
        stop: *const AtomicBool,
        check: extern "C" fn(*const AtomicBool) -> bool,
        message: *mut c_char,
        capacity: usize,
    ) -> bool;
    fn venire_reader_coreml_release();
}

extern "C" fn cancelled(stop: *const AtomicBool) -> bool {
    // SAFETY: this is the same live reference passed by run below.
    unsafe { (*stop).load(Ordering::Acquire) }
}

pub fn release() {
    let _guard = LANE.lock().unwrap_or_else(|e| e.into_inner());
    // SAFETY: no arguments, synchronous cache eviction on the worker.
    unsafe { venire_reader_coreml_release() }
}

pub fn run(
    pixels: &PagePixels,
    root: &Path,
    model: CoreMlVariant,
    stop: &AtomicBool,
) -> Result<PagePixels> {
    let (w, h) = (pixels.width as usize, pixels.height as usize);
    let scale = usize::from(model.scale);
    ensure!(
        w > 0
            && h > 0
            && (pixels.width, pixels.height) == (pixels.source_width, pixels.source_height),
        "invalid original"
    );
    let (width, height) = (w * scale, h * scale);
    ensure!(
        native_canvas_fits(model, pixels.width, pixels.height),
        "Core ML padded canvas exceeds 48 MP"
    );
    ensure!(pixels.rgba.len() == w * h * 4, "invalid RGBA");
    let path = root.join("coreml_models/MacOS-iOS").join(model.file);
    ensure!(path.try_exists()?, "Core ML model missing: {}", model.file);
    let path = CString::new(path.as_os_str().as_encoded_bytes())?;
    let _guard = LANE.lock().unwrap_or_else(|e| e.into_inner());
    ensure!(!cancelled(stop), "superseded");
    let mut message = [0u8; 1024];
    let mut rgba = vec![0; width * height * 4];
    // SAFETY: both RGBA lengths are checked above. The bridge validates the
    // output dimensions, bounds the error string and waits for all consumers.
    let ok = unsafe {
        venire_reader_coreml(
            path.as_ptr(),
            pixels.rgba.as_ptr(),
            rgba.as_mut_ptr(),
            w,
            h,
            model.block,
            model.shrink,
            scale,
            model.crop,
            stop,
            cancelled,
            message.as_mut_ptr().cast(),
            message.len(),
        )
    };
    ensure!(!cancelled(stop), "superseded");
    if !ok {
        anyhow::bail!(
            "Core ML: {}",
            CStr::from_bytes_until_nul(&message)?.to_string_lossy()
        );
    }
    // MultiArrayModel processes straight RGB and ignores the fourth byte.
    // Match reader_engine's nearest-neighbour alpha policy.
    for (y, row) in rgba.chunks_exact_mut(width * 4).enumerate() {
        let offset = y / scale * w;
        for (x, a) in row[3..].iter_mut().step_by(4).enumerate() {
            *a = pixels.rgba[(offset + x / scale) * 4 + 3];
        }
    }
    Ok(PagePixels {
        width: width as u32,
        height: height as u32,
        source_width: pixels.width,
        source_height: pixels.height,
        rgba,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::enhance::COREML_VARIANTS;
    fn sample() -> PagePixels {
        let mut rgba = vec![0; 171 * 183 * 4];
        for (i, px) in rgba.chunks_exact_mut(4).enumerate() {
            px.copy_from_slice(if i / 171 < 90 {
                &[210, 20, 10, 71]
            } else {
                &[10, 20, 210, 255]
            });
        }
        PagePixels {
            width: 171,
            height: 183,
            source_width: 171,
            source_height: 183,
            rgba,
        }
    }

    #[test]
    fn missing_coreml_never_falls_through_to_onnx() {
        let temp = tempfile::tempdir().unwrap();
        let error = run(
            &sample(),
            temp.path(),
            COREML_VARIANTS[0],
            &AtomicBool::new(false),
        )
        .err()
        .unwrap();
        assert!(error.to_string().contains("model missing"));
    }

    #[test]
    #[ignore = "requires the Rossi MacOS-iOS models in an isolated FREYA_HOME"]
    fn coreml_multitile_rgba_and_reload() {
        let models = crate::sr_prefs::root()
            .unwrap()
            .join("models/super_resolution");
        let original = sample();
        for model in &COREML_VARIANTS[..2] {
            let stop = AtomicBool::new(false);
            let output = run(&original, &models, *model, &stop).unwrap();
            assert_eq!((output.width, output.height), (342, 366));
            let px = |y: usize| &output.rgba[(y * 342 + 170) * 4..][..4];
            assert!(px(40)[0] > 150 && px(40)[2] < 55);
            assert!(px(312)[2] > 150 && px(312)[0] < 55);
            assert_eq!((px(179)[3], px(180)[3]), (71, 255));
            release();
            stop.store(true, Ordering::Release);
            assert!(run(&original, &models, *model, &stop).is_err());
        }
    }
}

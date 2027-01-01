//! Project the same priority queue into temporary file handles for GPUI
//! and mixed-media hosts. The original stays mounted until Image.onLoad.
use crate::{
    core_lock,
    enhance::*,
    pipeline::{Inputs, Output, Pipeline, Plan, Status},
};

use serde_json::json;
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
};

static ACTIVE: Mutex<Option<Projection>> = Mutex::new(None);
struct Projection {
    session: u32,
    inputs: Inputs,
    worker: Option<Pipeline>,
    pages: HashMap<usize, Page>,
    options: Options,
    pressure: u64,
}
#[derive(Default)]
struct Page {
    file: Option<Arc<tempfile::TempPath>>,
    uri: String,
    size: (u32, u32),
    output: (u32, u32),
    phase: UpscalePhase,
    reason: Option<String>,
}
pub(super) fn inputs(id: u32) -> Option<Inputs> {
    let slot = ACTIVE.lock().unwrap();
    slot.as_ref()
        .filter(|p| p.session == id)
        .map(|p| p.inputs.clone())
}

pub fn clear() {
    ACTIVE.lock().unwrap().take();
}
pub fn begin(session: u32, inputs: Inputs) {
    #[cfg(feature = "image-viewport")]
    if let Inputs::Remote(_, files, _) = &inputs {
        crate::local_viewport::begin_online(session, files.clone());
    }
    *ACTIVE.lock().unwrap() = Some(Projection {
        session,
        inputs,
        worker: None,
        pages: HashMap::new(),
        options: Options::default(),
        pressure: 0,
    });
}
pub fn invalidate(pressure: bool) {
    if let Some(p) = ACTIVE.lock().unwrap().as_mut() {
        if pressure {
            if let Inputs::Remote(_, files, _) = &p.inputs {
                files.trim();
            }
            p.pages.clear();
            p.worker = None;
        }
        if let Some(worker) = p.worker.as_mut() {
            worker.cancel()
        }
    }
}

pub fn project(id: u32, width: u32, height: u32) -> String {
    let mut slot = ACTIVE.lock().unwrap();
    let Some(p) = slot.as_mut().filter(|p| p.session == id) else {
        return "{}".into();
    };
    let mut core = core_lock().lock().unwrap();
    if core.session() != id {
        return "{}".into();
    }
    let view = core.projection();
    let mut state = view.upscale.clone();
    if !state.effective_enabled() || view.image_pages.is_empty() || width == 0 || height == 0 {
        p.worker = None;
        p.pages.clear();
        return "{}".into();
    }
    if p.pressure != view.memory_pressure_count {
        p.pressure = view.memory_pressure_count;
        p.worker = None;
        p.pages.clear();
    }
    let mut views: Vec<_> = view
        .image_pages
        .iter()
        .map(|&page| view.image_view(page, width / view.image_pages.len() as u32, height))
        .collect();
    views.sort_by_key(|v| v.page != view.source_page);
    let plan = Plan::new(
        views,
        state.options(),
        view.page,
        view.page_count,
        if !core.can_prefetch() {
            (0, 0)
        } else {
            core.distances.unwrap_or((2, 1))
        },
        |i| view.order.get(i).copied().unwrap_or(i),
    );
    let worker = p
        .worker
        .get_or_insert_with(|| Pipeline::new(p.inputs.clone(), true, || {}));
    if p.options.model != plan.options.model || p.options.denoise != plan.options.denoise {
        p.pages.clear();
    }
    p.options = plan.options.clone();
    let retained = p
        .pages
        .iter()
        .filter_map(|(&index, page)| {
            let v = plan.views[..plan.visible]
                .iter()
                .find(|v| v.page == index)?;
            (page.file.is_some()
                && crate::pipeline::recipe(*v, page.size, &plan.options)
                    .is_ok_and(|o| o.model.is_some() == (page.output.0 > page.size.0)))
            .then_some(index)
        })
        .collect::<Vec<_>>();
    if worker.submit(plan, retained.clone()) {
        p.pages.retain(|index, _| retained.contains(index));
    }
    while let Some(update) = worker.poll() {
        let page = p.pages.entry(update.page).or_default();
        page.size = update.source;
        page.phase = match update.status {
            Status::Processing => UpscalePhase::Processing,
            Status::Ready(Output::File(file, size)) => {
                if let Ok(uri) = url::Url::from_file_path(file.as_ref()) {
                    page.uri = uri.to_string();
                    page.file = Some(file);
                    page.output = size;
                    UpscalePhase::Processing
                } else {
                    UpscalePhase::Failed
                }
            }
            Status::Skipped(reason) => {
                page.reason = Some(reason.into());
                UpscalePhase::Skipped
            }
            Status::Failed(e) => {
                page.reason = Some(e);
                UpscalePhase::Failed
            }
            _ => continue,
        };
    }
    let mut pending = false;
    let mut tracks = Vec::new();
    for index in &view.image_pages {
        let Some(page) = p.pages.get(index) else {
            pending = true;
            if *index == view.source_page {
                state.reset_page((0, 0));
            }
            continue;
        };
        if page.file.is_some() {
            tracks.push(
                json!({"index":index,"src":page.uri,"loaded":page.phase == UpscalePhase::Applied}),
            );
        } else if page.phase == UpscalePhase::Processing {
            pending = true;
        }
        if *index == view.source_page {
            state.present(
                page.size,
                page.phase,
                Some(page.output),
                page.reason.as_deref(),
            );
        }
    }
    let focus = view.source_page;
    core.report_upscale(id, focus, state.clone());
    json!({"tracks":tracks,"pending":pending,"upscale":state}).to_string()
}

pub fn presented(id: u32, page: usize, uri: &str, ok: bool) {
    let mut slot = ACTIVE.lock().unwrap();
    let Some(track) = slot
        .as_mut()
        .filter(|p| p.session == id)
        .and_then(|p| p.pages.get_mut(&page))
        .filter(|p| p.uri == uri && p.file.is_some())
    else {
        return;
    };
    track.phase = if ok {
        UpscalePhase::Applied
    } else {
        track.file = None;
        track.reason = Some("image_decode_failed".into());
        UpscalePhase::Failed
    };
}

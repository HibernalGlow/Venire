//! Enhancement is an optional second track, never a replacement for a
//! source-sized cache entry. Both tracks share one placement and clip.
use super::*;
use crate::{
    enhance::*,
    pipeline::{Output, Pipeline, Plan, Status},
};
use rossi_reader_engine::enhance::{
    PageDisplayFacts, PageDisplaySource, resolve_page_display_source,
};

#[derive(Default)]
pub(super) struct Tracks {
    worker: Option<Pipeline>,
    options: Options,
    textures: HashMap<usize, (Image, (u32, u32))>,
    upload: Option<(usize, Pending, (u32, u32))>,
    phase: Option<(UpscalePhase, Option<String>)>,
    bypass: bool,
    reported: Option<(usize, UpscaleState)>,
}

impl Tracks {
    pub fn image<'a>(&'a self, page: usize, raw: &'a Image) -> &'a Image {
        let track = self.textures.get(&page);
        let choice = resolve_page_display_source(PageDisplayFacts {
            bypasses_enhanced_track: self.bypass,
            upscale_enabled: true,
            has_super_resolution: track.is_some(),
            ..Default::default()
        });
        match (choice, track) {
            (PageDisplaySource::SuperResolved, Some((texture, _))) => texture,
            _ => raw,
        }
    }
    pub fn bytes(&self) -> u64 {
        self.textures.values().map(|(i, _)| i.bytes).sum::<u64>()
            + self
                .upload
                .as_ref()
                .map_or(0, |(_, pending, _)| pending.image.bytes)
    }
}

impl Viewport {
    #[cfg(test)]
    #[cfg(not(feature = "image-viewport"))]
    pub(crate) fn enhanced_bytes(&self) -> u64 {
        self.sr.bytes()
    }
    pub(super) fn enhance(
        &mut self,
        s: &Session,
        f: &mut GpuFrame,
        ready: bool,
        moving: bool,
        raw_upload: bool,
    ) {
        let focus = self.source(self.page.unwrap_or(self.anchor));
        let (mut state, distances) = {
            let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
            if core.session() != s.id {
                return;
            }
            (core.upscale().clone(), core.distances.unwrap_or((2, 1)))
        };
        let size = self.sizes[focus];
        let enabled = state.effective_enabled();
        let options = state.options();
        let changed = self.sr.options != options;
        if self.sr.options.model != options.model || self.sr.options.denoise != options.denoise {
            self.sr.textures.clear();
        }
        self.sr.options = options;
        if !enabled || !ready || self.failed {
            if !enabled {
                self.sr.worker = None;
            } else if let Some(worker) = &mut self.sr.worker {
                worker.cancel();
            }
            self.sr
                .textures
                .retain(|p, _| enabled && self.previous.iter().any(|(i, _)| i == p));
            self.sr.upload = None;
            self.sr.phase = None;
        } else if !moving || changed || self.sr.worker.is_none() {
            // The raw renderer deliberately normalizes its decode request to
            // Original. Reconstruct the actual draw scale for Rossi's gain gate.
            let mut views = self.requests.clone();
            for v in &mut views {
                v.visible = [0., 0., 1., 1.];
                v.zoom = (self.zoom.unwrap_or(1.) * self.input.pinch.unwrap_or(1.)).clamp(0.5, 8.);
                v.fit = if self.mode == Some(Mode::Vertical) {
                    Fit::Width
                } else {
                    self.fit.unwrap_or(Fit::Original)
                };
                if self.turn % 2 == 1 {
                    v.fit = match v.fit {
                        Fit::Width => Fit::Height,
                        Fit::Height => Fit::Width,
                        fit => fit,
                    };
                }
            }
            views.sort_by_key(|v| v.page != focus);
            let plan = Plan::new(
                views,
                state.options(),
                self.position(focus),
                self.sizes.len(),
                if self.pressure { (0, 0) } else { distances },
                |i| self.source(i),
            );
            // Reprojection alone must never flash back to raw or upload again.
            self.sr.textures.retain(|p, (_, dims)| {
                if let Some(view) = plan.views[..plan.visible].iter().find(|v| v.page == *p) {
                    let size = self.sizes[*p];
                    crate::pipeline::recipe(*view, size, &plan.options)
                        .is_ok_and(|o| o.model.is_some() == (dims.0 > size.0))
                } else {
                    self.previous.iter().any(|(i, _)| i == p)
                }
            });
            let Some(inputs) = s.inputs.get() else { return };
            let worker = self.sr.worker.get_or_insert_with(|| {
                let weak = Arc::downgrade(self.session.as_ref().unwrap());
                Pipeline::new(inputs.clone(), false, move || {
                    if let Some(s) = weak.upgrade() {
                        s.wake()
                    }
                })
            });
            if worker.submit(plan, self.sr.textures.keys().copied().collect()) {
                *s.enhancement.lock().unwrap() = worker.token();
                self.sr.upload = None;
                self.sr.phase = None;
            }
        }
        self.sr.bypass = state.original_preview;
        if let Some(worker) = &self.sr.worker {
            while self.sr.upload.is_none()
                && let Some(event) = worker.poll()
            {
                let phase = match event.status {
                    Status::Ready(Output::Texture(base)) => {
                        let cap =
                            if self.pressure || wulfperl::compute_budget::is_low_memory_budget() {
                                64 << 20
                            } else if cfg!(target_os = "android") {
                                96 << 20
                            } else {
                                384 << 20
                            };
                        let visible_raw = self
                            .cache
                            .values()
                            .filter(|c| c.used == self.frame)
                            .map(|c| c.image.bytes)
                            .sum::<u64>();
                        if self.sr.bytes() + visible_raw + base.byte_len() as u64 > cap {
                            if event.page == focus {
                                self.sr.phase =
                                    Some((UpscalePhase::Skipped, Some("texture_budget".into())));
                            }
                            continue;
                        }
                        let dims = (base.width, base.height);
                        let frame = rossi_reader_engine::FrameSet {
                            epoch: 0,
                            page: event.page,
                            source_size: event.source,
                            base,
                            detail: None,
                            timings: Default::default(),
                        };
                        self.sr.upload = Some((
                            event.page,
                            Pending::new(frame, f.device().limits().max_texture_dimension_2d),
                            dims,
                        ));
                        (UpscalePhase::Processing, None)
                    }
                    Status::Processing => (UpscalePhase::Processing, None),
                    Status::Failed(e) => (UpscalePhase::Failed, Some(e)),
                    Status::Skipped(reason) => (UpscalePhase::Skipped, Some(reason.into())),
                    _ => continue,
                };
                if event.page == focus {
                    self.sr.phase = Some(phase)
                }
            }
        }
        if let Some((_, pending, _)) = self.sr.upload.as_mut() {
            self.again = true;
            if !raw_upload && self.gpu.as_mut().unwrap().upload_frame(f, pending) {
                let (page, pending, dims) = self.sr.upload.take().unwrap();
                self.sr.textures.insert(page, (pending.image, dims));
            }
        }
        let (phase, reason) = self
            .sr
            .phase
            .clone()
            .unwrap_or((UpscalePhase::Queued, None));
        if !enabled {
            state.present(size, UpscalePhase::Disabled, None, None);
        } else if let Some((_, dims)) = self.sr.textures.get(&focus) {
            state.present(size, UpscalePhase::Applied, Some(*dims), None);
        } else {
            state.present(size, phase, None, reason.as_deref());
        }
        if self.sr.reported.as_ref() != Some(&(focus, state.clone())) {
            let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
            if !core.report_upscale(s.id, focus, state.clone())
                && (core.session() != s.id
                    || core.projection().source_page != focus
                    || core.upscale() != &state)
            {
                return;
            }
            drop(core);
            f.emit(
                "upscaleChanged",
                json!({"session":s.id,"sourcePage":focus,"upscale":state}),
            );
            self.sr.reported = Some((focus, state));
        }
    }
}

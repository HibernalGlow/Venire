//! Resolve the reader's source slot to a Rosier page, independently of display
//! order. Never let a second index silently substitute a different member.
use super::SIDE;
use anyhow::{Context, Result, ensure};
use image::{DynamicImage, RgbaImage};
use rossi_reader_engine::{BookHandle, Budget, ViewState, layout::Fit};
use std::{
    path::Path,
    sync::{Mutex, OnceLock},
    time::Duration,
};

// The generic thumbnail hook expands AVIF to full RGBA. Use the Reader's
// planar downsample path instead. Never supersede the visible book's epoch.
static THUMB: Mutex<()> = Mutex::new(());

pub(super) fn thumbnail_lane() -> std::sync::MutexGuard<'static, ()> {
    let lane = THUMB.lock().unwrap_or_else(|e| e.into_inner());
    wulfperl::compute_budget::yield_if_interactive_busy(Duration::from_secs(2));
    lane
}

pub(super) fn scaled_thumb(pixels: &rossi_reader_engine::PagePixels) -> Result<DynamicImage> {
    let max = pixels.width.max(pixels.height);
    let scale = |n: u32| (n * SIDE / max).max(1);
    let thumb = rossi_reader_engine::cut(
        pixels,
        [0., 0., 1., 1.],
        (scale(pixels.width), scale(pixels.height)),
        false,
    )?;
    Ok(DynamicImage::ImageRgba8(
        RgbaImage::from_raw(thumb.width, thumb.height, thumb.rgba)
            .context("invalid scaled thumb")?,
    ))
}

#[cfg(feature = "image-viewport")]
pub(super) fn archive_thumb(
    source: &std::sync::Arc<wulfperl::reader_source::ReaderSource>,
    index: usize,
    cache: &super::Cache,
) -> Result<DynamicImage> {
    let handle = cache.previews.get_or_init(|| {
        BookHandle::from_index(
            source.clone(),
            Budget {
                cache_bytes: 0,
                full_bytes: 0,
                ..Budget::default()
            },
        )
        .ok()
    });
    avif_thumb(
        handle.as_ref().context("preview unavailable")?,
        index,
        Some(cache),
    )
}

fn avif_thumb(
    book: &BookHandle,
    index: usize,
    cache: Option<&super::Cache>,
) -> Result<DynamicImage> {
    let _lane = thumbnail_lane();
    if let Some(cache) = cache {
        ensure!(
            !cache.stopped.load(std::sync::atomic::Ordering::Acquire),
            "closed"
        );
        let active = cache
            .scaled
            .lock()
            .unwrap()
            .iter()
            .find(|v| v.0 == index)
            .and_then(|v| v.1.upgrade());
        if let Some(pixels) = active
            && pixels.width.max(pixels.height) >= SIDE
        {
            return scaled_thumb(&pixels);
        }
    }
    let mut view = ViewState::new(index, SIDE, SIDE);
    view.fit = Fit::Contain;
    let frame = book.render(view)?;
    let pixels = std::sync::Arc::unwrap_or_clone(frame.base);
    let image = RgbaImage::from_raw(pixels.width, pixels.height, pixels.rgba)
        .context("invalid AVIF preview")?;
    Ok(super::downsample(DynamicImage::ImageRgba8(image)))
}
use wulfperl::rosier_adapter::{
    MediaPage, MediaSource, PageDecodeRoute, RosierMediaBackend, ThumbnailSpec,
    generate_thumbnail_routed,
};

pub(super) struct Index {
    source: MediaSource,
    pages: Vec<MediaPage>,
    previews: OnceLock<Option<BookHandle>>,
}

impl Index {
    pub(super) fn open(path: &Path) -> Option<Self> {
        let source = MediaSource::from_path(path);
        let pages = RosierMediaBackend::new().list_pages(&source).ok()?;
        Some(Self {
            source,
            pages,
            previews: OnceLock::new(),
        })
    }

    pub(super) fn page(
        &self,
        index: usize,
        name: &str,
        cache: &super::Cache,
    ) -> Option<DynamicImage> {
        let page = self.pages.get(index)?;
        if page.display_name != name {
            return None;
        }
        if matches!(page.decode_route, PageDecodeRoute::WulfperlAvif) {
            let handle = self.previews.get_or_init(|| {
                let path = self.source.require_local_path().ok()?;
                BookHandle::with_budget(
                    vec![path.to_owned()],
                    Budget {
                        cache_bytes: 0,
                        full_bytes: 0,
                        ..Budget::default()
                    },
                )
                .ok()
            });
            if let Some(book) = handle
                && book.page_name(index) == Some(page.display_name.as_str())
            {
                return avif_thumb(book, index, Some(cache)).ok();
            }
        }
        routed(&self.source, page).ok()
    }
}

fn routed(source: &MediaSource, page: &MediaPage) -> Result<DynamicImage> {
    let thumb = generate_thumbnail_routed(
        &RosierMediaBackend::new(),
        source,
        Some(page),
        ThumbnailSpec {
            max_long_side: SIDE,
            ..Default::default()
        },
    )?;
    let image = RgbaImage::from_raw(thumb.width, thumb.height, thumb.rgba)
        .context("invalid Rosier thumbnail")?;
    // External decoders can interpret the target as a width rather than a long side.
    Ok(super::downsample(DynamicImage::ImageRgba8(image)))
}

/// Breeze hashes filenames without an extension. A folder member with an
/// explicit decode route avoids both a folder scan and extension-based guessing.
pub(super) fn file(asset: &crate::online::Asset) -> Result<(DynamicImage, bool)> {
    if asset.suffix == Some("avif") && asset.still {
        let opened = asset.open()?;
        return Ok((avif_thumb(&opened.book, 0, None)?, false));
    }
    let path = &asset.path;
    let member = path
        .file_name()
        .and_then(|s| s.to_str())
        .context("invalid file")?;
    let route = match asset.suffix {
        Some("avif") => PageDecodeRoute::WulfperlAvif,
        Some("jxl") => PageDecodeRoute::WulfperlJxl,
        _ => PageDecodeRoute::Core,
    };
    let source = MediaSource::from_path(path.parent().context("missing cache directory")?);
    ensure!(
        source.require_local_path()?.is_dir(),
        "invalid image directory"
    );
    let page = MediaPage {
        source_id: source.source_id.clone(),
        member_name: member.to_owned(),
        display_name: member.to_owned(),
        page_index: 0,
        size_hint: None,
        decode_route: route,
    };
    let image = routed(&source, &page)?;
    // A smaller image was not resampled. The host can keep the detail URI.
    let shared = image.width().max(image.height()) < SIDE
        && matches!(asset.suffix, Some("png" | "jpg" | "webp"));
    Ok((image, shared))
}

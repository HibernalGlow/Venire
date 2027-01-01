//! Pure Rossi page overview decisions. Positions are in reading order, not source indices.
#[derive(Debug, PartialEq, Eq)]
pub enum StripAction {
    Ignore,
    Toggle,
    Overview,
}

pub fn strip_release(expanded: bool, dx: f64, dy: f64, vy: f64) -> StripAction {
    use StripAction::*;
    if ![dx, dy, vy].into_iter().all(f64::is_finite) || dy.abs() <= dx.abs() {
        return Ignore;
    }
    // Rossi's 220 pt/s flick. Slower swipes can finish at rest after a deliberate pull.
    let direction = if vy.abs() > 220.0 {
        vy
    } else if dy.abs() >= 48.0 {
        dy
    } else {
        return Ignore;
    };
    match (direction < 0.0, expanded) {
        (true, _) => Overview,
        (false, false) => Ignore,
        _ => Toggle,
    }
}

/// Comic previews are scoped to the whole work. Only use positional matches
/// when this is the sole chapter and the feed describes its page count.
/// The detail cover, when present, occupies its own slot before the feed.
pub fn detail_start(
    chapters: u32,
    pages: u32,
    covers: u32,
    slots: u32,
    declared: u32,
) -> Option<u32> {
    let available = slots.checked_sub(covers)?;
    (chapters == 1
        && available > 0
        && available <= pages
        && (if declared == 0 { available } else { declared }) == pages)
        .then_some(covers)
}

/// A click belongs to one inspector at one instant. Do not read the active
/// inspector again after the chapter or saved progress has loaded.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct DetailPreviewSelection {
    pub slot: u32,
    pub chapters: u32,
    pub covers: u32,
    pub slots: u32,
    pub declared: u32,
}

impl DetailPreviewSelection {
    pub fn source_page(&self, pages: u32) -> Option<u32> {
        if self.slot >= self.slots {
            return None;
        }
        let start = detail_start(self.chapters, pages, self.covers, self.slots, self.declared)?;
        self.slot.checked_sub(start)
    }
}

pub fn anchor(count: u32, percent: u32) -> u32 {
    ((u64::from(count.saturating_sub(1)) * u64::from(percent.min(100)) + 50) / 100) as u32
}

/// A stand-alone media slot can supply a poster, never send its video to the image decoder.
pub fn candidates<'a>(
    src: &'a str,
    thumbnail: Option<&'a str>,
    standalone: bool,
) -> impl Iterator<Item = &'a str> {
    thumbnail
        .filter(|s| !s.is_empty() && *s != src)
        .into_iter()
        .chain((!standalone).then_some(src))
}

pub fn filename(src: &str) -> &str {
    if crate::reader_source::is_breeze_scheme(src) {
        return "";
    }
    src.split(['?', '#'])
        .next()
        .unwrap_or_default()
        .rsplit(['/', '\\'])
        .next()
        .unwrap_or_default()
}

pub fn search<'a>(
    count: usize,
    order: &[usize],
    query: &str,
    name: impl Fn(usize) -> Option<&'a str>,
) -> Vec<u32> {
    let needle = query.trim().to_lowercase();
    if needle.is_empty() {
        return Vec::new();
    }
    (0..count)
        .filter(|&pos| {
            (pos + 1).to_string().contains(&needle)
                || name(order.get(pos).copied().unwrap_or(pos))
                    .is_some_and(|src| filename(src).to_lowercase().contains(&needle))
        })
        .map(|pos| pos as u32)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn reader_preview_swipe_opens_overview_from_either_height() {
        use StripAction::*;
        assert_eq!(strip_release(false, 0., -15., -221.), Overview);
        assert_eq!(strip_release(true, 2., -15., -221.), Overview);
        assert_eq!(strip_release(true, 1., -55., 0.), Overview);
        assert_eq!(strip_release(true, 1., 15., 221.), Toggle);
        assert_eq!(strip_release(false, 1., 15., 221.), Ignore);
        assert_eq!(strip_release(true, 90., -55., -400.), Ignore);
        assert_eq!(strip_release(true, 0., -12., -220.), Ignore);
        assert_eq!(strip_release(true, 0., f64::NAN, 0.), Ignore);
    }
    #[test]
    fn reader_preview_detail_alignment_skips_cover_and_rejects_samples() {
        assert_eq!(detail_start(1, 55, 1, 56, 0), Some(1));
        assert_eq!(detail_start(1, 55, 0, 55, 0), Some(0));
        assert_eq!(detail_start(1, 55, 1, 21, 55), Some(1));
        assert_eq!(detail_start(1, 55, 1, 21, 0), None);
        assert_eq!(detail_start(2, 55, 1, 56, 55), None);
        assert_eq!(detail_start(1, 55, 1, 56, 100), None);
        assert_eq!(detail_start(1, 55, 1, 1, 55), None);
    }
    #[test]
    fn reader_preview_names_and_anchors_use_display_order() {
        let names = ["a/Title.png?secret", "b/c.jpg"];
        let lookup = |i: usize| names.get(i).copied();
        assert_eq!(search(2, &[1, 0], "title", lookup), [1]);
        assert_eq!(search(2, &[1, 0], "1", lookup), [0]);
        assert!(search(2, &[], "secret", lookup).is_empty());
        assert_eq!(
            [0, 25, 50, 75, 100].map(|v| anchor(55, v)),
            [0, 14, 27, 41, 54]
        );
        assert_eq!(anchor(0, 75), 0);
    }
    #[test]
    fn reader_preview_poster_fallback_excludes_media() {
        assert_eq!(
            candidates("page", Some("small"), false).collect::<Vec<_>>(),
            ["small", "page"]
        );
        assert_eq!(
            candidates("page", None, false).collect::<Vec<_>>(),
            ["page"]
        );
        assert_eq!(candidates("page", Some("page"), false).count(), 1);
        assert_eq!(
            candidates("video", Some("poster"), true).collect::<Vec<_>>(),
            ["poster"]
        );
        assert_eq!(candidates("video", None, true).count(), 0);
    }
}

//! Reader slots are measured in screen axes. Rosier decodes before rotation.
use super::{ReaderFit, ReaderMode, ReaderViewModel};
use rossi_reader_engine::{ViewState, layout::Fit};

impl ReaderViewModel {
    pub(crate) fn image_view(&self, page: usize, width: u32, height: u32) -> ViewState {
        let mut view = ViewState::new(page, width.max(1), height.max(1));
        view.zoom = self.zoom;
        view.fit = match (self.mode, self.fit) {
            (ReaderMode::Vertical, _) | (_, ReaderFit::FitWidth) => Fit::Width,
            (_, ReaderFit::FitHeight) => Fit::Height,
            (_, ReaderFit::Original) => Fit::Original,
            (_, ReaderFit::Contain) => Fit::Contain,
        };
        if self.rotation % 180 == 90 {
            std::mem::swap(&mut view.width, &mut view.height);
            view.fit = match view.fit {
                Fit::Width => Fit::Height,
                Fit::Height => Fit::Width,
                fit => fit,
            };
        }
        view
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fit_uses_the_rotated_slot_and_relative_zoom_once() {
        let mut m = ReaderViewModel {
            fit: ReaderFit::Contain,
            ..Default::default()
        };
        let placement = |m: &ReaderViewModel| {
            m.image_view(3, 1800, 1600)
                .placement((1600, 2400), (0., 0.))
        };
        let rect = placement(&m);
        assert!((rect.width - 1066.6666).abs() < 0.01);
        assert_eq!(rect.height, 1600.);
        assert!(rect.x > 0. && rect.y == 0.);
        m.fit = ReaderFit::FitWidth;
        assert_eq!(placement(&m).height, 2700.);
        m.rotation = 90;
        assert_eq!(placement(&m).height, 1800.);
        m.fit = ReaderFit::FitHeight;
        assert_eq!(placement(&m).width, 1600.);
        m.mode = ReaderMode::Vertical;
        assert_eq!(placement(&m).height, 1800.);
        m.mode = ReaderMode::Paged;
        m.fit = ReaderFit::Original;
        m.zoom = 2.;
        assert_eq!(placement(&m).height, 4800.);
    }
}

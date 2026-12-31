//! Per-reader wheel gesture recognition. The shell supplies monotonic time and
//! a signed distance in resolved page order. No timers or deferred page turns.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WheelPaging {
    pub threshold: u32,
    pub interval_ms: u32,
    pub reverse_ms: u32,
}

impl Default for WheelPaging {
    fn default() -> Self {
        // Rossi ReaderInputController's point threshold and asymmetric cooldown.
        Self {
            threshold: 24,
            interval_ms: 280,
            reverse_ms: 120,
        }
    }
}

impl WheelPaging {
    pub const MIN: Self = Self {
        threshold: 4,
        interval_ms: 80,
        reverse_ms: 40,
    };
    pub const MAX: Self = Self {
        threshold: 120,
        interval_ms: 1000,
        reverse_ms: 500,
    };

    pub fn valid(&self) -> bool {
        (Self::MIN.threshold..=Self::MAX.threshold).contains(&self.threshold)
            && (Self::MIN.interval_ms..=Self::MAX.interval_ms).contains(&self.interval_ms)
            && (Self::MIN.reverse_ms..=Self::MAX.reverse_ms).contains(&self.reverse_ms)
    }
}

#[derive(Debug, Default)]
pub struct ReaderWheel {
    last_event: Option<u64>,
    last_turn: Option<(u64, bool)>,
    accumulated: f64,
    previous_distance: f64,
    absorbing: bool,
}

impl ReaderWheel {
    /// A line event represents a physical wheel detent. Only continuous point
    /// events accumulate travel or carry momentum. Both obey the same cooldown.
    pub fn accept(&mut self, now_ms: u64, delta: f64, lines: bool, config: WheelPaging) -> bool {
        if !delta.is_finite() || delta == 0.0 || self.last_event.is_some_and(|t| t > now_ms) {
            return false;
        }
        let config = if config.valid() {
            config
        } else {
            WheelPaging::default()
        };
        let gap = self.last_event.map_or(u64::MAX, |t| now_ms - t);
        self.last_event = Some(now_ms);
        let distance = delta.abs();
        let previous = std::mem::replace(&mut self.previous_distance, distance);
        if gap >= 90 || lines {
            self.accumulated = 0.0;
            self.absorbing = false;
        }

        let next = delta > 0.0;
        if let Some((turned_at, was_next)) = self.last_turn {
            let reverse = next != was_next;
            let wait = if reverse {
                config.reverse_ms
            } else {
                config.interval_ms
            };
            if now_ms - turned_at < u64::from(wait) {
                // Never bank suppressed movement for a delayed extra turn.
                self.accumulated = 0.0;
                return false;
            }
            if self.absorbing && !reverse && !(distance >= 12.0 && distance > previous * 1.5) {
                return false;
            }
        }

        self.absorbing = false;
        if (self.accumulated > 0.0) != next {
            self.accumulated = 0.0;
        }
        self.accumulated += delta;
        if !lines && self.accumulated.abs() < f64::from(config.threshold) {
            return false;
        }
        self.accumulated = 0.0;
        self.absorbing = !lines;
        self.last_turn = Some((now_ms, next));
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accumulates_only_within_one_direction_and_gesture() {
        let mut w = ReaderWheel::default();
        let cfg = WheelPaging::default();
        for (t, dy) in [(0, 16.), (90, 10.), (100, -18.), (110, 10.)] {
            assert!(!w.accept(t, dy, false, cfg));
        }
        assert!(w.accept(120, 14., false, cfg));
        assert!(!w.accept(239, -40., false, cfg));
        assert!(!w.accept(240, -10., false, cfg));
        assert!(w.accept(250, -14., false, cfg));
    }

    #[test]
    fn absorbs_long_tail_until_a_new_impulse_or_pause() {
        let mut w = ReaderWheel::default();
        let cfg = WheelPaging::default();
        let turns = (0..1000)
            .filter(|i| w.accept(i * 8, 48.0 - *i as f64 * 0.04, false, cfg))
            .count();
        assert_eq!(turns, 1);
        assert!(w.accept(8000, 32., false, cfg));
        assert!(!w.accept(8279, 40., false, cfg));
        assert!(!w.accept(8280, 2., false, cfg));
        assert!(w.accept(8370, 24., false, cfg));
    }

    #[test]
    fn notches_turn_once_and_custom_intervals_outlast_a_pause() {
        let mut w = ReaderWheel::default();
        let cfg = WheelPaging {
            threshold: 60,
            interval_ms: 600,
            reverse_ms: 200,
        };
        assert!(!w.accept(0, 59., false, cfg));
        assert!(w.accept(10, 1., false, cfg));
        assert!(!w.accept(410, 100., true, cfg));
        assert!(w.accept(610, 1., true, cfg));
        assert!(!w.accept(809, -1., true, cfg));
        assert!(w.accept(810, -1., true, cfg));
    }

    #[test]
    fn invalid_samples_do_not_poison_gesture_or_advance_clock() {
        let mut w = ReaderWheel::default();
        let cfg = WheelPaging::default();
        assert!(!w.accept(50, 12., false, cfg));
        for (t, delta) in [
            (1000, f64::NAN),
            (1000, 0.),
            (1000, f64::INFINITY),
            (10, 24.),
        ] {
            assert!(!w.accept(t, delta, false, cfg));
        }
        assert!(w.accept(60, 12., false, cfg));
    }
}

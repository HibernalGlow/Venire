use crate::{Fit, Mode};
use serde_json::{Value, json};
use std::time::{Duration, Instant};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Sort {
    #[default]
    Original,
    Name,
    Descending,
    Reverse,
}
impl Sort {
    pub fn parse(s: &str) -> Option<Self> {
        Some(match s {
            "original" => Self::Original,
            "name" => Self::Name,
            "name_desc" => Self::Descending,
            "reverse" => Self::Reverse,
            _ => return None,
        })
    }
    fn name(self) -> &'static str {
        match self {
            Self::Original => "original",
            Self::Name => "name",
            Self::Descending => "name_desc",
            Self::Reverse => "reverse",
        }
    }
}

#[derive(Default)]
pub struct Slideshow {
    pub interval: u32,
    pub paused: bool,
    pub deadline: Option<Instant>,
    remaining: Duration,
}
impl Slideshow {
    pub fn set(&mut self, interval: u32) {
        self.interval = interval;
        self.paused = false;
        self.restart();
    }
    pub fn restart(&mut self) {
        self.deadline = None;
        self.remaining = Duration::from_millis(self.interval.into());
    }
    pub fn pause(&mut self, paused: bool, now: Instant) {
        if self.interval == 0 || paused == self.paused {
            return;
        }
        self.paused = paused;
        if let Some(deadline) = self.deadline.take() {
            self.remaining = deadline.saturating_duration_since(now);
        }
    }
    pub fn due(&self, now: Instant) -> bool {
        self.deadline.is_some_and(|d| d <= now)
    }
    pub fn ready(&mut self, now: Instant) {
        if !self.paused && self.interval != 0 && self.deadline.is_none() {
            self.deadline = Some(now + self.remaining);
        }
    }
}

#[derive(Debug, Copy, Clone, PartialEq)]
pub struct Settings {
    pub sort: Sort,
    pub interval: u32,
    pub paused: bool,
    pub mode: Mode,
    pub rtl: bool,
    pub fit: Fit,
    pub zoom: f32,
    pub turn: u8,
}
impl Settings {
    pub fn event(self, session: u32) -> Value {
        let mode = match self.mode {
            Mode::Paged => "paged",
            Mode::Double => "double",
            Mode::Vertical => "vertical",
        };
        let fit = match self.fit {
            Fit::Original => "original",
            Fit::Width => "fit_width",
            Fit::Height => "fit_height",
            _ => "contain",
        };
        json!({"session":session,"sort":self.sort.name(),"intervalMs":self.interval,
        "paused":self.paused,"mode":mode,"direction":if self.rtl{"rtl"}else{"ltr"},
        "fit":fit,"zoom":self.zoom,"rotation":u16::from(self.turn)*90})
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn pause_preserves_only_unspent_dwell() {
        let mut s = Slideshow::default();
        let t = Instant::now();
        let at = |ms| t + Duration::from_millis(ms);
        s.set(1000);
        assert!(!s.due(at(5000)));
        s.ready(t);
        s.pause(true, at(325));
        s.ready(at(1000));
        assert!(!s.due(at(2000)));
        s.pause(false, at(2000));
        s.ready(at(2000));
        assert!(!s.due(at(2674)));
        assert!(s.due(at(2675)));
        s.restart();
        s.ready(at(2700));
        assert_eq!(s.deadline, Some(at(3700)));
        s.set(0);
        s.pause(true, at(3000));
        s.ready(at(3000));
        assert!(!s.paused && s.deadline.is_none());
    }
}

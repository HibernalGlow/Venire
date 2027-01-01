//! NSH-102. Surface leases are independent of player lifetime. The newest
//! Reader wins over all detail views, including late mounts during transitions.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Surface {
    pub ticket: u32,
    pub key: String,
    pub reader: bool,
}
pub enum Event {
    Mount(Surface),
    Unmount(u32),
    Expire,
    ReaderVisible(bool),
}
#[derive(Debug, PartialEq, Eq)]
pub enum Effect {
    Keep,
    Open(u32),
    Transfer(u32),
    Suspend,
    Close,
}
#[derive(Default)]
pub struct Playback {
    surfaces: Vec<Surface>,
    loaded: Option<String>,
    readers: usize,
}
impl Playback {
    pub fn owner(&self) -> Option<&Surface> {
        self.surfaces.iter().rev().find(|s| s.reader).or_else(|| {
            if self.readers == 0 {
                self.surfaces.last()
            } else {
                None
            }
        })
    }
    pub fn update(&mut self, event: Event) -> Effect {
        let before = self.owner().map(|s| s.ticket);
        match event {
            Event::Mount(surface) => {
                if self.surfaces.iter().any(|s| s.ticket == surface.ticket) {
                    return Effect::Keep;
                }
                self.surfaces.push(surface);
            }
            Event::Unmount(ticket) => self.surfaces.retain(|s| s.ticket != ticket),
            Event::ReaderVisible(open) => {
                self.readers = if open {
                    self.readers + 1
                } else {
                    self.readers.saturating_sub(1)
                };
            }
            Event::Expire => {
                if before.is_none() && self.loaded.take().is_some() {
                    return Effect::Close;
                }
                return Effect::Keep;
            }
        }
        let Some(next) = self.owner() else {
            return if before.is_some() {
                Effect::Suspend
            } else {
                Effect::Keep
            };
        };
        let ticket = next.ticket;
        if before == Some(ticket) {
            return Effect::Keep;
        }
        if self.loaded.as_ref() == Some(&next.key) {
            return Effect::Transfer(ticket);
        }
        self.loaded = Some(next.key.clone());
        Effect::Open(ticket)
    }
}

#[cfg(test)]
mod tests {
    use super::{Effect::*, Event::*, *};
    fn show(ticket: u32, key: &str, reader: bool) -> Event {
        Mount(Surface {
            ticket,
            key: key.into(),
            reader,
        })
    }
    #[test]
    fn image_pages_cover_detail() {
        let mut p = Playback::default();
        assert_eq!(p.update(show(1, "a", false)), Open(1));
        assert_eq!(p.update(ReaderVisible(true)), Suspend);
        assert_eq!(p.update(show(2, "a", true)), Transfer(2));
        assert_eq!(p.update(Unmount(2)), Suspend);
        assert_eq!(p.update(show(3, "b", false)), Keep);
        assert!(p.owner().is_none());
        assert_eq!(p.update(ReaderVisible(false)), Open(3));
    }
    #[test]
    fn priority_and_stale_release() {
        let mut p = Playback::default();
        assert_eq!(p.update(show(1, "a", false)), Open(1));
        assert_eq!(p.update(show(2, "a", true)), Transfer(2));
        assert_eq!(p.update(show(3, "a", false)), Keep);
        assert_eq!(p.update(Unmount(1)), Keep);
        assert_eq!(p.update(show(4, "b", true)), Open(4));
        assert_eq!(p.update(Unmount(2)), Keep);
        assert_eq!(p.update(Unmount(4)), Open(3));
        assert_eq!(p.update(Unmount(3)), Suspend);
        assert_eq!(p.update(show(5, "a", true)), Transfer(5));
        assert_eq!(p.update(Expire), Keep);
        assert_eq!(p.update(Unmount(5)), Suspend);
        assert_eq!(p.update(Expire), Close);
        assert_eq!(p.update(Expire), Keep);
    }
    #[test]
    fn mixed_media_sequence_and_chapter_switch_release_previous() {
        let mut p = Playback::default();
        // Start on detail video A, open Reader on static image (suspends detail).
        assert_eq!(p.update(show(1, "vid-a", false)), Open(1));
        assert_eq!(p.update(ReaderVisible(true)), Suspend);
        // Reader flips image -> video A (transfers existing lease without reload).
        assert_eq!(p.update(show(2, "vid-a", true)), Transfer(2));
        // Reader flips video A -> static image (unmounts A, suspends immediately).
        assert_eq!(p.update(Unmount(2)), Suspend);
        // Reader flips static image -> video A before 500ms expire (transfers back).
        assert_eq!(p.update(show(3, "vid-a", true)), Transfer(3));
        // Reader switches to video B / next chapter (opens B, replaces owner).
        assert_eq!(p.update(show(4, "vid-b", true)), Open(4));
        assert_eq!(p.update(Unmount(3)), Keep);
        // The detail must stay suspended until the Reader itself is dismissed.
        assert_eq!(p.update(Unmount(4)), Suspend);
        assert!(p.owner().is_none());
        assert_eq!(p.update(ReaderVisible(false)), Open(1));
        assert_eq!(p.update(Unmount(1)), Suspend);
        assert_eq!(p.update(Expire), Close);
    }
}

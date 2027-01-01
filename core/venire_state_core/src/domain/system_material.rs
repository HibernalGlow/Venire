//! Pure appearance preference reducer. Each brightness has its own persisted profile.
//! Only background colors consume the percentages in the view.
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord)]
#[serde(rename_all = "camelCase")]
pub enum Zone {
    Window,
    Sidebar,
    Content,
    Canvas,
    Inspector,
    Overlay,
}
use Zone::*;
const ZONES: [Zone; 6] = [Window, Sidebar, Content, Canvas, Inspector, Overlay];

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum Mode {
    Follow,
    Independent,
    Opaque,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum Preset {
    Classic,
    Native,
    Clear,
    Immersive,
    Custom,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
struct Tint {
    mode: Mode,
    opacity: u8,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
struct Palette {
    global: u8,
    zones: BTreeMap<Zone, Tint>,
}

impl Palette {
    fn new(preset: Preset) -> Self {
        let (global, opacities) = match preset {
            Preset::Classic => (15, [100, 15, 100, 100, 100, 100]),
            Preset::Native | Preset::Custom => (15, [15, 15, 35, 60, 25, 75]),
            Preset::Clear => (5, [5, 5, 15, 30, 15, 60]),
            Preset::Immersive => (20, [20, 20, 45, 100, 40, 85]),
        };
        let zones = ZONES
            .into_iter()
            .zip(opacities)
            .map(|(zone, opacity)| {
                let mode = if opacity == 100 {
                    Mode::Opaque
                } else if opacity == global {
                    Mode::Follow
                } else {
                    Mode::Independent
                };
                (zone, Tint { mode, opacity })
            })
            .collect();
        Self { global, zones }
    }

    fn valid(&self) -> bool {
        self.global <= 100
            && self.zones.len() == ZONES.len()
            && self.zones.values().all(|t| t.opacity <= 100)
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Profile {
    revision: u64,
    enabled: bool,
    preset: Preset,
    custom: Palette,
}

#[derive(Debug, Deserialize)]
#[serde(tag = "op", rename_all = "camelCase")]
pub enum Edit {
    Enable { enabled: bool },
    Choose { preset: Preset },
    Global { opacity: u8 },
    FollowAll,
    Mode { zone: Zone, mode: Mode },
    Opacity { zone: Zone, opacity: u8 },
    Sidebar { enabled: bool },
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Request {
    saved: String,
    legacy_enabled: bool,
    legacy_opacity: f64,
    edit: Option<Edit>,
}

#[derive(Serialize)]
pub struct View {
    profile: Profile,
    #[serde(flatten)]
    palette: Palette,
    effective: BTreeMap<Zone, u8>,
}

impl Profile {
    fn restore(req: &Request) -> Self {
        if let Ok(saved) = serde_json::from_str::<Self>(&req.saved) {
            if saved.custom.valid() {
                return saved;
            }
        }
        let mut custom = Palette::new(Preset::Classic);
        custom.global = req.legacy_opacity.clamp(0., 100.).round() as u8;
        custom.zones.get_mut(&Sidebar).unwrap().opacity = custom.global;
        Self {
            revision: 0,
            enabled: req.legacy_enabled,
            preset: if !req.legacy_enabled {
                Preset::Native
            } else if custom.global == 15 {
                Preset::Classic
            } else {
                Preset::Custom
            },
            custom,
        }
    }

    fn palette(&self) -> Palette {
        if self.preset == Preset::Custom {
            self.custom.clone()
        } else {
            Palette::new(self.preset)
        }
    }

    fn apply(&mut self, edit: Edit) {
        match edit {
            Edit::Enable { enabled } => self.enabled = enabled,
            Edit::Choose { preset } => self.preset = preset,
            change => {
                let mut palette = self.palette();
                match change {
                    Edit::Global { opacity } => palette.global = opacity.min(100),
                    Edit::FollowAll => {
                        for tint in palette.zones.values_mut() {
                            tint.mode = Mode::Follow;
                        }
                    }
                    Edit::Mode { zone, mode } => palette.zones.get_mut(&zone).unwrap().mode = mode,
                    Edit::Opacity { zone, opacity } => {
                        palette.zones.insert(
                            zone,
                            Tint {
                                mode: Mode::Independent,
                                opacity: opacity.min(100),
                            },
                        );
                    }
                    Edit::Sidebar { enabled } => {
                        // The old quick switch must never turn on unrelated surfaces.
                        if enabled && !self.enabled {
                            palette = Palette::new(Preset::Classic);
                            palette.global = self.custom.zones[&Sidebar].opacity;
                            self.enabled = true;
                        }
                        let tint = palette.zones.get_mut(&Sidebar).unwrap();
                        if tint.mode == Mode::Follow {
                            tint.opacity = palette.global;
                        }
                        tint.mode = if enabled {
                            Mode::Independent
                        } else {
                            Mode::Opaque
                        };
                    }
                    _ => unreachable!(),
                }
                self.custom = palette;
                self.preset = Preset::Custom;
            }
        }
        self.revision = self.revision.saturating_add(1);
    }
}

pub fn resolve(req: Request) -> View {
    let mut profile = Profile::restore(&req);
    if let Some(edit) = req.edit {
        profile.apply(edit);
    }
    let palette = profile.palette();
    let effective = palette
        .zones
        .iter()
        .map(|(&zone, tint)| {
            let opacity = match tint.mode {
                Mode::Follow => palette.global,
                Mode::Independent => tint.opacity,
                Mode::Opaque => 100,
            };
            (zone, opacity)
        })
        .collect();
    View {
        profile,
        palette,
        effective,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn start(enabled: bool, opacity: f64) -> View {
        resolve(Request {
            saved: String::new(),
            legacy_enabled: enabled,
            legacy_opacity: opacity,
            edit: None,
        })
    }
    fn change(v: &View, edit: Edit) -> View {
        resolve(Request {
            saved: serde_json::to_string(&v.profile).unwrap(),
            legacy_enabled: false,
            legacy_opacity: 15.,
            edit: Some(edit),
        })
    }
    #[test]
    fn defaults_and_legacy_are_distinct() {
        let v = start(false, 15.);
        assert!(!v.profile.enabled);
        assert_eq!(ZONES.map(|z| v.effective[&z]), [15, 15, 35, 60, 25, 75]);
        let v = start(true, 32.);
        assert_eq!(
            ZONES.map(|z| v.effective[&z]),
            [100, 32, 100, 100, 100, 100]
        );
        assert_eq!(start(true, -4.).effective[&Sidebar], 0);
        assert_eq!(start(true, 110.).effective[&Sidebar], 100);
    }
    #[test]
    fn custom_survives_presets_and_master_switch() {
        let light = change(&start(false, 15.), Edit::Enable { enabled: true });
        let dark = change(
            &light,
            Edit::Opacity {
                zone: Canvas,
                opacity: 0,
            },
        );
        let other = change(
            &dark,
            Edit::Choose {
                preset: Preset::Immersive,
            },
        );
        assert_eq!(other.effective[&Canvas], 100);
        let restored = change(
            &change(&other, Edit::Enable { enabled: false }),
            Edit::Choose {
                preset: Preset::Custom,
            },
        );
        assert!(!restored.profile.enabled);
        assert_eq!(restored.effective[&Canvas], 0);
        assert_eq!(restored.profile.revision, 5);
        assert_eq!(light.effective[&Canvas], 60);
    }
    #[test]
    fn follow_and_independent_and_opaque() {
        let v = change(&start(false, 15.), Edit::FollowAll);
        let v = change(
            &v,
            Edit::Mode {
                zone: Inspector,
                mode: Mode::Independent,
            },
        );
        let v = change(
            &v,
            Edit::Mode {
                zone: Content,
                mode: Mode::Opaque,
            },
        );
        let v = change(&v, Edit::Global { opacity: 42 });
        assert_eq!(ZONES.map(|z| v.effective[&z]), [42, 42, 100, 42, 25, 42]);
    }
    #[test]
    fn quick_switch_only_enables_sidebar_and_preserves_tint() {
        let v = change(&start(false, 35.), Edit::Sidebar { enabled: true });
        assert_eq!(
            ZONES.map(|z| v.effective[&z]),
            [100, 35, 100, 100, 100, 100]
        );
        let v = change(&v, Edit::Sidebar { enabled: false });
        assert_eq!(v.effective[&Sidebar], 100);
        assert_eq!(
            change(&v, Edit::Sidebar { enabled: true }).effective[&Sidebar],
            35
        );
    }
}

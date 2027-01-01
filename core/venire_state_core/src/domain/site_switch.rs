//! Pure, framework-agnostic Crux state slice for multi-site switching and
//! sidebar/navigation linkage (NSH-76).
//!
//! 1:1 Rust port of Flutter's `ptilo_site_archetype.dart` +
//! `ptilo_direct_site_catalog.dart` canonicalization rules.
//! Zero UI framework dependencies, zero I/O, deterministic & unit-testable.

use serde::{Deserialize, Serialize};

use crate::revision::{Revisioned, StateError};

/// Site information architecture archetype (site-as-workspace + typed navigation).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SiteArchetype {
    Pixiv,
    CreatorArchive,
    Booru,
    Comic,
    Messaging,
    Social,
}

impl SiteArchetype {
    pub fn id(self) -> &'static str {
        match self {
            Self::Pixiv => "pixiv",
            Self::CreatorArchive => "creator_archive",
            Self::Booru => "booru",
            Self::Comic => "comic",
            Self::Messaging => "messaging",
            Self::Social => "social",
        }
    }

    pub fn is_standalone(self) -> bool {
        matches!(self, Self::Messaging | Self::Social)
    }

    pub fn default_home_tab(self) -> &'static str {
        match self {
            Self::Pixiv | Self::Comic => "recommend",
            Self::CreatorArchive | Self::Booru => "search",
            Self::Messaging => "chats",
            Self::Social => "feed",
        }
    }

    pub fn short_badge(self) -> &'static str {
        match self {
            Self::Pixiv => "Pixiv",
            Self::CreatorArchive => "归档",
            Self::Booru => "Booru",
            Self::Comic => "Breeze",
            Self::Messaging | Self::Social => "社交",
        }
    }
}

/// Sidebar section classification per archetype.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SidebarSection {
    Browse,
    Spine,
    Standalone,
    Other,
}

impl SidebarSection {
    pub fn label(self) -> &'static str {
        match self {
            Self::Browse => "站点浏览",
            Self::Spine => "全局资产",
            Self::Standalone | Self::Other => "",
        }
    }
}

pub const GLOBAL_SPINE_TABS: &[&str] = &[
    "library",
    "quickreview",
    "stats",
    "me",
    "downloads",
    "settings",
    "browser",
];

pub fn is_global_spine_tab(tab: &str) -> bool {
    let lower = tab.trim().to_ascii_lowercase();
    GLOBAL_SPINE_TABS.contains(&lower.as_str())
}

/// Canonicalizes a site/instance ID for workspace deduplication and layout keys.
pub fn canonical_site_key(raw: &str) -> String {
    let mut s = raw.trim().to_ascii_lowercase();
    if s.is_empty() || s == "ptilo" || s == "pixiv" {
        return "pixiv".to_string();
    }
    if let Some(rest) = s.strip_prefix("booru.") {
        s = rest.to_string();
    } else if let Some(rest) = s.strip_prefix("prisma.") {
        s = rest.to_string();
    }
    match s.as_str() {
        "danbooru_v2" => "danbooru".to_string(),
        "gelbooru_dapi" | "gelbooru_v02" => "gelbooru".to_string(),
        "pawarchive" => "pawchive".to_string(),
        "yande.re" => "yandere".to_string(),
        "konachan.net" | "konachan.com" => "konachan".to_string(),
        "e-shuushuu" | "e_shuushuu" => "eshuushuu".to_string(),
        "are.na" | "are_na" => "arena".to_string(),
        "derpibooru" | "furbooru" => "philomena".to_string(),
        "e926" => "e621".to_string(),
        "anime-pictures" => "anime_pictures".to_string(),
        "rule34_us" => "rule34us".to_string(),
        "rule34_paheal" => "paheal".to_string(),
        "shimmie" => "shimmie2".to_string(),
        "tg" => "telegram".to_string(),
        "twitter" => "x".to_string(),
        _ => s,
    }
}

/// Infers `SiteArchetype` from a single source/instance identifier.
pub fn resolve_archetype_for_instance(instance_id: &str) -> SiteArchetype {
    let norm = instance_id.trim().to_ascii_lowercase();
    if norm == "telegram" || norm == "tg" {
        return SiteArchetype::Messaging;
    }
    if norm == "x" || norm == "twitter" {
        return SiteArchetype::Social;
    }
    if norm == "rossi" || norm.starts_with("breeze.") {
        return SiteArchetype::Comic;
    }
    if norm.is_empty() || norm == "pixiv" || norm == "ptilo" {
        return SiteArchetype::Pixiv;
    }
    match norm.as_str() {
        "pawchive"
        | "pawarchive"
        | "prisma.pawchive"
        | "kemono"
        | "prisma.kemono"
        | "coomer"
        | "prisma.coomer"
        | "fapello"
        | "booru.fapello"
        | "prisma.fapello"
        | "arena"
        | "prisma.arena"
        | "creator_archive" => SiteArchetype::CreatorArchive,
        _ => SiteArchetype::Booru,
    }
}

/// Infers the dominant `SiteArchetype` from enabled instance IDs (or workspace ID).
pub fn resolve_archetype_from_instances(
    enabled_instances: &[String],
    workspace_id: &str,
) -> SiteArchetype {
    let non_empty: Vec<&str> = enabled_instances
        .iter()
        .map(|s| s.trim())
        .filter(|s| !s.is_empty())
        .collect();
    if non_empty.is_empty() {
        return resolve_archetype_for_instance(workspace_id);
    }
    if non_empty.iter().any(|id| id.eq_ignore_ascii_case("pixiv")) {
        return SiteArchetype::Pixiv;
    }
    resolve_archetype_for_instance(non_empty[0])
}

/// Declarative per-archetype tab gating.
pub fn allows_tab(archetype: SiteArchetype, tab_name: &str, allow_discover_legacy: bool) -> bool {
    let lower = tab_name.trim().to_ascii_lowercase();
    if lower.is_empty() {
        return false;
    }
    if lower == "chats" {
        return archetype == SiteArchetype::Messaging;
    }
    if lower == "feed" {
        return archetype == SiteArchetype::Social;
    }
    if !archetype.is_standalone() && is_global_spine_tab(&lower) {
        return true;
    }
    match archetype {
        SiteArchetype::Messaging => lower == "chats",
        SiteArchetype::Social => lower == "feed",
        SiteArchetype::Pixiv => matches!(
            lower.as_str(),
            "recommend" | "discover" | "ranking" | "following" | "search" | "keep" | "watchlater"
        ),
        SiteArchetype::CreatorArchive => {
            matches!(lower.as_str(), "following" | "search")
                || (allow_discover_legacy && lower == "discover")
        }
        SiteArchetype::Booru => {
            lower == "search" || (allow_discover_legacy && lower == "discover")
        }
        SiteArchetype::Comic => {
            matches!(lower.as_str(), "recommend" | "search" | "wulfperl")
                || (allow_discover_legacy && lower == "discover")
        }
    }
}

/// Contextual navigation tab label per archetype.
pub fn tab_label(archetype: SiteArchetype, tab_id: &str, default_label: &str) -> String {
    let lower = tab_id.trim().to_ascii_lowercase();
    if archetype == SiteArchetype::CreatorArchive && lower == "following" {
        return "关注创作者".to_string();
    }
    if matches!(
        archetype,
        SiteArchetype::CreatorArchive | SiteArchetype::Booru | SiteArchetype::Comic
    ) && lower == "search"
    {
        return "搜索".to_string();
    }
    if archetype == SiteArchetype::Messaging && lower == "chats" {
        return if default_label.is_empty() {
            "会话".to_string()
        } else {
            default_label.to_string()
        };
    }
    if archetype == SiteArchetype::Social && lower == "feed" {
        return if default_label.is_empty() {
            "动态".to_string()
        } else {
            default_label.to_string()
        };
    }
    default_label.to_string()
}

/// Classifies a route into its sidebar section for the given archetype.
pub fn classify_sidebar_section(archetype: SiteArchetype, tab_id: &str) -> SidebarSection {
    let lower = tab_id.trim().to_ascii_lowercase();
    if lower.is_empty() {
        return SidebarSection::Other;
    }
    if archetype.is_standalone() {
        return if lower == archetype.default_home_tab() {
            SidebarSection::Standalone
        } else {
            SidebarSection::Other
        };
    }
    let is_browse = match archetype {
        SiteArchetype::Pixiv => matches!(
            lower.as_str(),
            "recommend" | "discover" | "ranking" | "following" | "search"
        ),
        SiteArchetype::CreatorArchive => matches!(lower.as_str(), "following" | "search"),
        SiteArchetype::Booru => matches!(lower.as_str(), "search" | "discover"),
        SiteArchetype::Comic => matches!(lower.as_str(), "recommend" | "search"),
        SiteArchetype::Messaging | SiteArchetype::Social => false,
    };
    if is_browse {
        SidebarSection::Browse
    } else if is_global_spine_tab(&lower) {
        SidebarSection::Spine
    } else {
        SidebarSection::Other
    }
}

/// Crux Event -> Model -> Effect -> ViewModel slice for active site switching.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SiteSwitchModel {
    pub active_workspace_id: String,
    pub canonical_site_key: String,
    pub archetype: SiteArchetype,
    pub active_route: String,
    pub last_fallback: bool,
    pub revision: u64,
}

impl Default for SiteSwitchModel {
    fn default() -> Self {
        Self {
            active_workspace_id: "ptilo".to_string(),
            canonical_site_key: "pixiv".to_string(),
            archetype: SiteArchetype::Pixiv,
            active_route: "recommend".to_string(),
            last_fallback: false,
            revision: 0,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum SiteSwitchEvent {
    SwitchWorkspace {
        workspace_id: String,
        site_key: Option<String>,
        archetype: Option<SiteArchetype>,
        requested_route: Option<String>,
        allow_discover_legacy: bool,
    },
    SelectRoute {
        route_id: String,
        allow_discover_legacy: bool,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum SiteSwitchEffect {
    CloseDetailPanel,
    PersistWorkspaceSession {
        previous_workspace_id: String,
        previous_route: String,
    },
    SwitchBackendWorkspace {
        workspace_id: String,
        canonical_site_key: String,
        archetype: SiteArchetype,
    },
    TriggerRouteFeed {
        canonical_site_key: String,
        route_id: String,
        restore: bool,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SiteSwitchViewModel {
    pub active_workspace_id: String,
    pub canonical_site_key: String,
    pub archetype: SiteArchetype,
    pub default_home_route: String,
    pub active_route: String,
    pub did_fallback: bool,
    pub is_standalone: bool,
    pub badge_text: String,
}

impl SiteSwitchModel {
    pub fn view_model(&self) -> Revisioned<SiteSwitchViewModel> {
        Revisioned::new(
            self.revision,
            SiteSwitchViewModel {
                active_workspace_id: self.active_workspace_id.clone(),
                canonical_site_key: self.canonical_site_key.clone(),
                archetype: self.archetype,
                default_home_route: self.archetype.default_home_tab().to_string(),
                active_route: self.active_route.clone(),
                did_fallback: self.last_fallback,
                is_standalone: self.archetype.is_standalone(),
                badge_text: self.archetype.short_badge().to_string(),
            },
        )
    }

    pub fn update(&mut self, event: SiteSwitchEvent) -> Result<Vec<SiteSwitchEffect>, StateError> {
        match event {
            SiteSwitchEvent::SwitchWorkspace {
                workspace_id,
                site_key,
                archetype,
                requested_route,
                allow_discover_legacy,
            } => {
                let ws_id = workspace_id.trim();
                if ws_id.is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "workspace_id".to_string(),
                    });
                }
                let canonical = canonical_site_key(site_key.as_deref().unwrap_or(ws_id));
                let next_arch = archetype.unwrap_or_else(|| resolve_archetype_for_instance(&canonical));
                let candidate = requested_route
                    .unwrap_or_else(|| self.active_route.clone())
                    .trim()
                    .to_ascii_lowercase();
                let (next_route, did_fallback) = if !candidate.is_empty()
                    && allows_tab(next_arch, &candidate, allow_discover_legacy)
                {
                    (candidate, false)
                } else {
                    (next_arch.default_home_tab().to_string(), true)
                };

                let prev_ws = self.active_workspace_id.clone();
                let prev_route = self.active_route.clone();
                if prev_ws == ws_id
                    && self.canonical_site_key == canonical
                    && self.archetype == next_arch
                    && prev_route == next_route
                    && self.last_fallback == did_fallback
                {
                    return Ok(Vec::new());
                }

                self.active_workspace_id = ws_id.to_string();
                self.canonical_site_key = canonical.clone();
                self.archetype = next_arch;
                self.active_route = next_route.clone();
                self.last_fallback = did_fallback;
                self.revision = self.revision.saturating_add(1);

                Ok(vec![
                    SiteSwitchEffect::CloseDetailPanel,
                    SiteSwitchEffect::PersistWorkspaceSession {
                        previous_workspace_id: prev_ws,
                        previous_route: prev_route,
                    },
                    SiteSwitchEffect::SwitchBackendWorkspace {
                        workspace_id: ws_id.to_string(),
                        canonical_site_key: canonical.clone(),
                        archetype: next_arch,
                    },
                    SiteSwitchEffect::TriggerRouteFeed {
                        canonical_site_key: canonical,
                        restore: next_route == "recommend",
                        route_id: next_route,
                    },
                ])
            }
            SiteSwitchEvent::SelectRoute {
                route_id,
                allow_discover_legacy,
            } => {
                let candidate = route_id.trim().to_ascii_lowercase();
                if candidate.is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "route_id".to_string(),
                    });
                }
                let (next_route, did_fallback) =
                    if allows_tab(self.archetype, &candidate, allow_discover_legacy) {
                        (candidate, false)
                    } else {
                        (self.archetype.default_home_tab().to_string(), true)
                    };
                if self.active_route == next_route && self.last_fallback == did_fallback {
                    return Ok(Vec::new());
                }
                self.active_route = next_route.clone();
                self.last_fallback = did_fallback;
                self.revision = self.revision.saturating_add(1);
                Ok(vec![SiteSwitchEffect::TriggerRouteFeed {
                    canonical_site_key: self.canonical_site_key.clone(),
                    restore: next_route == "recommend",
                    route_id: next_route,
                }])
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn canonical_keys_and_archetypes_match_flutter() {
        assert_eq!(canonical_site_key("ptilo"), "pixiv");
        assert_eq!(canonical_site_key("booru.danbooru_v2"), "danbooru");
        assert_eq!(canonical_site_key("booru.gelbooru_dapi"), "gelbooru");
        assert_eq!(canonical_site_key("prisma.pawarchive"), "pawchive");
        assert_eq!(resolve_archetype_for_instance("danbooru"), SiteArchetype::Booru);
        assert_eq!(resolve_archetype_for_instance("pawchive"), SiteArchetype::CreatorArchive);
        assert_eq!(resolve_archetype_for_instance("kemono"), SiteArchetype::CreatorArchive);
        assert_eq!(resolve_archetype_for_instance("breeze.local"), SiteArchetype::Comic);
        assert_eq!(resolve_archetype_for_instance("telegram"), SiteArchetype::Messaging);
        assert_eq!(resolve_archetype_for_instance("x"), SiteArchetype::Social);
    }

    #[test]
    fn switching_across_archetypes_updates_routes_and_revisions() {
        let mut model = SiteSwitchModel::default();
        assert_eq!(model.revision, 0);

        // Pixiv -> Danbooru while on "ranking" falls back to "search"
        let fx = model
            .update(SiteSwitchEvent::SwitchWorkspace {
                workspace_id: "booru.danbooru".to_string(),
                site_key: None,
                archetype: None,
                requested_route: Some("ranking".to_string()),
                allow_discover_legacy: true,
            })
            .unwrap();
        assert_eq!(model.revision, 1);
        assert_eq!(model.canonical_site_key, "danbooru");
        assert_eq!(model.archetype, SiteArchetype::Booru);
        assert_eq!(model.active_route, "search");
        assert!(model.last_fallback);
        assert_eq!(fx.len(), 4);

        // Danbooru -> Pawchive with "following" stays on "following" and labels "关注创作者"
        model
            .update(SiteSwitchEvent::SwitchWorkspace {
                workspace_id: "pawchive".to_string(),
                site_key: None,
                archetype: None,
                requested_route: Some("following".to_string()),
                allow_discover_legacy: true,
            })
            .unwrap();
        assert_eq!(model.revision, 2);
        assert_eq!(model.archetype, SiteArchetype::CreatorArchive);
        assert_eq!(model.active_route, "following");
        assert!(!model.last_fallback);
        assert_eq!(tab_label(model.archetype, "following", "动态"), "关注创作者");
        assert_eq!(
            classify_sidebar_section(model.archetype, "following"),
            SidebarSection::Browse
        );
        assert_eq!(
            classify_sidebar_section(model.archetype, "library"),
            SidebarSection::Spine
        );

        // Pawchive -> Telegram locks to standalone "chats"
        model
            .update(SiteSwitchEvent::SwitchWorkspace {
                workspace_id: "telegram".to_string(),
                site_key: None,
                archetype: None,
                requested_route: Some("library".to_string()),
                allow_discover_legacy: false,
            })
            .unwrap();
        assert_eq!(model.revision, 3);
        assert_eq!(model.archetype, SiteArchetype::Messaging);
        assert_eq!(model.active_route, "chats");
        assert!(model.last_fallback);
        assert_eq!(
            classify_sidebar_section(model.archetype, "chats"),
            SidebarSection::Standalone
        );

        // Telegram -> X locks to standalone "feed"
        model
            .update(SiteSwitchEvent::SwitchWorkspace {
                workspace_id: "x".to_string(),
                site_key: None,
                archetype: None,
                requested_route: Some("chats".to_string()),
                allow_discover_legacy: false,
            })
            .unwrap();
        assert_eq!(model.revision, 4);
        assert_eq!(model.archetype, SiteArchetype::Social);
        assert_eq!(model.active_route, "feed");
        assert!(model.last_fallback);

        // Invalid empty workspace_id keeps revision atomic
        let err = model.update(SiteSwitchEvent::SwitchWorkspace {
            workspace_id: "   ".to_string(),
            site_key: None,
            archetype: None,
            requested_route: None,
            allow_discover_legacy: false,
        });
        assert!(err.is_err());
        assert_eq!(model.revision, 4);
    }
}

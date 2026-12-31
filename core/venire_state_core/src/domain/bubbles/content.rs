//! Ptilo workspace query planning and bounded viewport projections. Only a tab
//! and cursors enter Crux. The host executes these requests outside the model.
use super::*;
use crate::domain::artist_workspace::ArtistWorkspaceTab;
use serde_json::json;

const PAGE: usize = 60;

#[derive(Clone, Default, Debug, PartialEq)]
pub(super) struct Position {
    pub tab: ArtistWorkspaceTab,
    pub history: Vec<u32>,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Request {
    pub method: &'static str,
    pub params: Value,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum PageKind {
    Works,
    Authors,
    Chapters,
    Reader,
    Ranking,
    Series,
    Manga,
}

pub struct Query {
    pub request: Request,
    kind: PageKind,
    offset: u32,
}

fn request(method: &'static str, params: Value) -> Request {
    Request { method, params }
}

impl BubbleView {
    pub fn detail_request(&self) -> Result<Request, StateError> {
        let id = self
            .detail_id
            .as_deref()
            .and_then(|key| key.rsplit(':').next())
            .and_then(|v| v.parse::<u64>().ok())
            .filter(|id| *id > 0)
            .ok_or_else(|| invalid("missing current illustration"))?;
        Ok(request("illustration.detail", json!({"illustId":id})))
    }

    pub fn content_query(&self, id: &str, account: i64) -> Result<Query, StateError> {
        let w = self
            .workspaces
            .iter()
            .find(|w| w.workspace_id == id && w.mounted)
            .ok_or_else(|| invalid("unmounted workspace"))?;
        let key = || {
            w.content_id
                .filter(|id| *id > 0)
                .ok_or_else(|| invalid("missing content id"))
        };
        let offset = w.offset;
        use PageKind::*;
        let (kind, request) = match w.kind {
            WorkspaceBubbleKind::Artist => {
                let (kind, method) = match w.tab {
                    ArtistWorkspaceTab::Illusts => (Works, "user.illustrations"),
                    ArtistWorkspaceTab::Manga => (Works, "user.manga"),
                    ArtistWorkspaceTab::Novels => (Chapters, "user.novels"),
                    ArtistWorkspaceTab::Bookmarks => return Err(invalid("unsupported artist tab")),
                };
                (
                    kind,
                    request(method, json!({"userId":key()?,"offset":offset})),
                )
            }
            WorkspaceBubbleKind::Novel => {
                (Reader, request("novel.read", json!({"novelId":key()?})))
            }
            WorkspaceBubbleKind::NovelSeries => {
                (Series, request("novel.series", json!({"seriesId":key()?})))
            }
            WorkspaceBubbleKind::Manga => {
                (Manga, request("illust.series", json!({"seriesId":key()?})))
            }
            WorkspaceBubbleKind::SpecialPanel => match w.special_panel_kind {
                Some(SpecialPanelKind::LocalRanking) => {
                    (Ranking, request("search.presets.list", json!({})))
                }
                Some(SpecialPanelKind::RecommendedArtists) => (
                    Authors,
                    request(
                        "recommendation_history.feed",
                        json!({"accountId":account,"recommendationType":"artist","offset":offset,"limit":PAGE}),
                    ),
                ),
                _ => return Err(invalid("workspace uses an embedded panel")),
            },
            _ => return Err(invalid("unknown content kind")),
        };
        Ok(Query {
            request,
            kind,
            offset,
        })
    }
}

impl Query {
    pub fn ranking_request(&self, data: &Value) -> Option<Request> {
        if self.kind != PageKind::Ranking {
            return None;
        }
        let preset = data["lastLocalRankingPresetId"]
            .as_str()
            .filter(|s| !s.is_empty())?;
        Some(request(
            "local_ranking.list",
            json!({"presetId":preset,"sort":"bookmarks","limit":PAGE,"offset":self.offset}),
        ))
    }

    pub fn project(&self, mut data: Value) -> Result<Value, StateError> {
        use PageKind::*;
        if self.kind == Reader {
            let text = data["text"]
                .as_str()
                .ok_or_else(|| invalid("missing novel text"))?;
            return Ok(
                json!({"kind":"reader","text":text,"seriesId":data["seriesId"],"seriesTitle":data["seriesTitle"]}),
            );
        }
        if self.kind == Ranking && data.get("items").is_none() {
            return Ok(json!({"kind":"works","items":[]}));
        }
        let cursor = data["nextCursor"].as_str().and_then(|s| {
            s.split(['?', '&'])
                .find_map(|param| param.strip_prefix("offset=")?.parse::<u32>().ok())
        });
        let mut next = cursor.or_else(|| {
            data["nextOffset"]
                .as_u64()
                .and_then(|v| u32::try_from(v).ok())
        });
        let total = data["totalCount"].as_u64().unwrap_or_default();
        let rows = data["items"]
            .as_array_mut()
            .ok_or_else(|| invalid("missing page items"))?;
        let start = if matches!(self.kind, Series | Manga) {
            self.offset as usize
        } else {
            0
        };
        let end = (start + PAGE).min(rows.len());
        let consumed = self
            .offset
            .saturating_add((end.saturating_sub(start)) as u32);
        if rows.len() > end || u64::from(consumed) < total {
            next = Some(consumed);
        }
        let rows: Vec<_> = rows
            .iter_mut()
            .skip(start)
            .take(PAGE)
            .map(|row| match self.kind {
                Chapters | Series => {
                    json!({"id":row["id"],"title":row["title"],"coverUrl":row["coverUrl"]})
                }
                Authors => json!({"id":row.get("userId").unwrap_or(&row["id"]),
                "title":row.get("name").unwrap_or(&row["authorName"]),
                "coverUrl":row.get("avatarUrl").unwrap_or(&row["authorAvatarUrl"])}),
                _ => row.take(),
            })
            .collect();
        let kind = match self.kind {
            Authors => "artists",
            Chapters | Series => "chapters",
            _ => "works",
        };
        Ok(
            json!({"kind":kind,"items":rows,"next":next.filter(|v| *v > self.offset && !rows.is_empty())}),
        )
    }
}

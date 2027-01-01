use super::{Action, Model, Pending};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet, HashMap, VecDeque};

const HISTORY_LIMIT: usize = 2048;

#[derive(Deserialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Work {
    pub id: String,
    pub account_id: u64,
    pub scope: Option<u64>,
    #[serde(default)]
    private_star: bool,
    allow_unbookmark: Option<bool>,
    #[serde(default)]
    automatic: bool,
    pub author_id: u64,
    pub title: String,
    comment: Option<String>,
    pub artist_name: String,
    pub preview_url: String,
    #[serde(default)]
    pub page_count: u32,
    #[serde(default)]
    pub width: u32,
    #[serde(default)]
    pub height: u32,
}

// NSH card identity, Ptilo storage identity and Pixiv's numeric ids are
// distinct. In particular Flutter stores novels as pixiv:novel:<id>.
#[derive(Debug)]
struct Identity<'a> {
    source: &'a str,
    native: &'a str,
    number: Option<u64>,
    novel: bool,
}
impl<'a> Identity<'a> {
    fn parse(key: &'a str) -> Option<Self> {
        if key.len() > 512 {
            return None;
        }
        let (kind, id) = key.split_once(':')?;
        let (source, native) = match kind {
            "illust" | "pixiv" => ("pixiv", id),
            "novel" => ("pixiv", key),
            "booru" => {
                let (site, post) = id.split_once(':')?;
                if matches!(site, "pixiv" | "rossi" | "breeze") {
                    return None;
                }
                (site, post)
            }
            _ => return None,
        };
        if native.trim().is_empty() || source.trim().is_empty() {
            return None;
        }
        let novel = source == "pixiv" && native.starts_with("novel:");
        let number = if source == "pixiv" {
            let raw = native.strip_prefix("novel:").unwrap_or(native);
            let n = raw.parse::<u64>().ok()?;
            if n == 0 || n > 9_007_199_254_740_991 || n.to_string() != raw {
                return None;
            }
            Some(n)
        } else {
            None
        };
        Some(Self {
            source,
            native,
            number,
            novel,
        })
    }
    fn key(&self) -> String {
        if self.novel {
            self.native.into()
        } else if let Some(n) = self.number {
            format!("illust:{n}")
        } else {
            format!("booru:{}:{}", self.source, self.native)
        }
    }
    fn subject(&self) -> String {
        format!("{}:{}", self.source, self.native)
    }
    fn keep(&self, account: u64, method: &str) -> Value {
        json!({"method":method,"params":{"accountId":account,"sourceId":self.source,"nativeId":self.native}})
    }
}

pub(super) fn download_key(key: &str) -> Option<String> {
    Identity::parse(key).filter(|i| !i.novel).map(|i| i.key())
}

fn from_subject(subject: &str) -> Option<String> {
    let key = if subject.starts_with("pixiv:") || subject.starts_with("novel:") {
        subject.to_string()
    } else {
        format!("booru:{subject}")
    };
    Some(Identity::parse(&key)?.key())
}

// Profiles do not have a work id. Accept their namespace only when the
// canonical artist id and the request author agree.
fn pixiv_artist(id: &str, author: u64) -> Option<String> {
    if !(1..=9_007_199_254_740_991).contains(&author) {
        return None;
    }
    if id != format!("artist:{author}") && Identity::parse(id)?.number.is_none() {
        return None;
    }
    Some(format!("pixiv:{author}"))
}

impl Work {
    fn operation(&self, action: Action, add: bool) -> Option<(String, Value)> {
        if action == Action::Follow {
            let key = pixiv_artist(&self.id, self.author_id)?;
            let rpc = if add {
                json!({"method":"user.follow","params":{"userId":self.author_id,
                    "artistName":self.artist_name,"restrict":"public"}})
            } else {
                json!({"method":"user.unfollow","params":{"userId":self.author_id}})
            };
            return Some((key, rpc));
        }
        let id = Identity::parse(&self.id)?;
        let key = id.key();
        let op = match action {
            Action::Bookmark if id.number.is_some() => {
                let novel = id.novel;
                let mut params = if novel {
                    json!({"novelId":id.number?})
                } else {
                    json!({"illustId":id.number?})
                };
                if add {
                    params["restrict"] = json!(if self.private_star {
                        "private"
                    } else {
                        "public"
                    });
                    params["summary"] = json!({"title":self.title,"authorId":self.author_id,
                        "authorName":self.artist_name,"previewUrl":self.preview_url,
                        "width":self.width,"height":self.height,"pageCount":self.page_count});
                }
                let method = match (novel, add) {
                    (true, true) => "novel.bookmarks.add",
                    (true, false) => "novel.bookmarks.remove",
                    (false, true) => "bookmark.add",
                    (false, false) => "bookmark.remove",
                };
                json!({"method":method,"params":params})
            }
            Action::Bookmark => json!({
                "method":if add {"source_bookmark.add"} else {"source_bookmark.remove"},
                "params":{"canonicalKey":id.subject(),"sourceId":id.source,"nativeId":id.native,
                "title":self.title,"authorName":self.artist_name,"previewUrl":self.preview_url,
                "width":self.width,"height":self.height,"pageCount":self.page_count}
            }),
            Action::Comment if !id.novel && self.account_id > 0 => {
                let text = self.comment.as_deref()?.trim();
                if text.is_empty() || text.contains('\0') {
                    return None;
                }
                json!({"method":"illustration.comment.add","params":{"illustId":id.number?,"comment":text}})
            }
            Action::Keep => id.keep(self.account_id, "keep.toggle"),
            Action::Later => json!({
                "method":if add{"watch_later.add"}else{"watch_later.remove"},
                "params":{"accountId":self.account_id,"workId":id.number?,
                    "workType":if id.novel{"novel"}else{"illust"},
                    "title":self.title,"authorName":self.artist_name,"coverUrl":self.preview_url}
            }),
            _ => return None,
        };
        Some((key, op))
    }
}

impl Pending {
    // The RPC envelope is decoded by the existing native client. Validate
    // the inner receipt here before acknowledging an optimistic transition.
    pub(super) fn receipt(&self, account: u64, reply: &Value) -> Option<bool> {
        let id = Identity::parse(&self.key)?;
        match self.action {
            Action::Bookmark => {
                let valid = if let Some(n) = id.number {
                    reply[if id.novel { "novelId" } else { "illustId" }] == n
                } else {
                    reply["canonicalKey"] == id.subject()
                };
                if !valid {
                    return None;
                }
                reply["bookmarked"].as_bool()
            }
            Action::Comment if reply["illustId"] == id.number? && reply["posted"] == true => {
                Some(true)
            }
            Action::Follow if reply["userId"] == id.number? => reply["followed"].as_bool(),
            Action::Keep
                if reply["accountId"] == account
                    && reply["sourceId"] == id.source
                    && reply["nativeId"] == id.native =>
            {
                reply["kept"].as_bool()
            }
            Action::Later if reply["accountId"] == account && reply["workId"] == id.number? => {
                match reply["status"].as_str()? {
                    "added" => Some(true),
                    "removed" => Some(false),
                    _ => None,
                }
            }
            _ => None,
        }
    }
}

#[derive(Default)]
pub(super) struct Actions {
    pub account: u64,
    pub scope: u64,
    // One active account. Eviction advances a watermark so a delayed hydration
    // cannot resurrect an evicted write. Pending tickets live separately.
    writes: HashMap<(Action, String), (u64, bool)>,
    order: VecDeque<(u64, Action, String)>,
    floor: u64,
    later_since: u64,
    artists: BTreeMap<String, String>,
    later: BTreeSet<String>,
}
impl Actions {
    #[cfg(test)]
    pub fn len(&self) -> usize {
        self.writes.len()
    }
    pub fn changed(&self, action: Action, key: &str) -> bool {
        self.writes.contains_key(&(action, key.to_string()))
    }
    fn remember(&mut self, revision: u64, action: Action, key: &str, selected: bool) {
        self.writes
            .insert((action, key.into()), (revision, selected));
        self.order.push_back((revision, action, key.into()));
        if self.order.len() > HISTORY_LIMIT {
            let (stamp, action, key) = self.order.pop_front().unwrap();
            let pair = (action, key);
            if self.writes.get(&pair).is_some_and(|(rev, _)| *rev == stamp) {
                self.writes.remove(&pair);
                self.floor = stamp;
            }
        }
    }
    fn selected(&self, action: Action, key: &str, hint: bool) -> bool {
        match action {
            Action::Later => self.later.contains(key),
            Action::Follow => self.artists.contains_key(key),
            _ => self
                .writes
                .get(&(action, key.into()))
                .map_or(hint, |(_, v)| *v),
        }
    }
    fn patch(&mut self, action: Action, key: &str, selected: bool, name: &str) -> Value {
        let mut patch = json!({"action":action,"key":key,"selected":selected});
        if action == Action::Follow {
            if selected {
                self.artists.insert(key.into(), name.into());
            } else {
                self.artists.remove(key);
            }
        }
        if action == Action::Later {
            if selected {
                self.later.insert(key.into());
            } else {
                self.later.remove(key);
            }
        }
        if action == Action::Keep
            && let Some(id) = Identity::parse(key)
        {
            patch["subjectKey"] = json!(id.subject());
        }
        patch
    }
    pub fn project(&self, out: &mut Value, action: Action) {
        match action {
            Action::Follow => {
                out["followedArtists"] = json!(self.artists.values().collect::<BTreeSet<_>>())
            }
            Action::Later => out["watchLaterIds"] = json!(self.later),
            _ => {}
        }
    }
    fn later_read(&self, stamp: u64) -> Value {
        json!({"scope":self.scope,"since":stamp,"method":"watch_later.list","params":{"accountId":self.account}})
    }
}

#[derive(Deserialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Hint {
    id: String,
    author_id: u64,
    artist_name: String,
    bookmarked: Option<bool>,
    followed: Option<bool>,
}

impl Model {
    pub(super) fn bind(&mut self, account: u64, ticket: u64) -> Value {
        let mut rollbacks = Vec::new();
        self.jobs.retain(|_, p| {
            if p.action == Action::Translate {
                return true;
            }
            if matches!(p.action, Action::Keep | Action::Bookmark) {
                rollbacks.push(json!({"action":p.action,"key":p.key,"selected":p.before}));
            }
            false
        });
        self.actions = Actions {
            account,
            scope: ticket,
            ..Default::default()
        };
        json!({"scope":ticket,"rollback":rollbacks,"reads":[self.actions.later_read(ticket),
            {"scope":ticket,"since":ticket,"method":"keep.list","params":{"accountId":account}}]})
    }

    pub(super) fn work(&mut self, work: Work, action: Action, hint: bool) -> Option<Value> {
        if self.actions.scope != 0
            && (work.scope != Some(self.actions.scope) || work.account_id != self.actions.account)
        {
            return None;
        }
        let Some((key, _)) = work.operation(action, false) else {
            return Some(json!({"unsupported":true}));
        };
        let before = self.actions.selected(action, &key, hint);
        if action == Action::Keep && work.automatic && before {
            return None;
        }
        if action == Action::Bookmark
            && before
            && (work.automatic || work.allow_unbookmark == Some(false))
        {
            return None;
        }
        let (_, rpc) = work.operation(action, !before)?;
        let mut out = self.begin(action, key, before, work.artist_name, true)?;
        out["rpc"] = rpc;
        Some(out)
    }

    pub(super) fn pending(&self, action: Action, key: &str) -> bool {
        self.jobs
            .values()
            .any(|p| p.action == action && p.key == key)
    }
    pub(super) fn begin(
        &mut self,
        action: Action,
        key: String,
        before: bool,
        name: String,
        rpc: bool,
    ) -> Option<Value> {
        if key.trim().is_empty()
            || key.len() > 512
            || action == Action::Translate
            || (action == Action::Comment && !rpc)
            || self.jobs.len() >= 128
            || self.pending(action, &key)
        {
            return None;
        }
        let ticket = self.revision + 1;
        let mut out = self.actions.patch(action, &key, !before, &name);
        self.actions.project(&mut out, action);
        self.jobs.insert(
            ticket,
            Pending {
                action,
                key,
                before,
                name,
                rpc,
            },
        );
        out["ticket"] = json!(ticket);
        Some(out)
    }

    pub(super) fn finish(
        &mut self,
        ticket: u64,
        mut ok: bool,
        actual: Option<bool>,
        reply: Option<Value>,
    ) -> Option<Value> {
        let p = self.jobs.remove(&ticket)?;
        self.batches.remove(&ticket);
        let actual = if p.rpc && ok {
            let result = reply.and_then(|v| p.receipt(self.actions.account, &v));
            ok = result.is_some();
            result
        } else {
            actual
        };
        let selected = if ok {
            actual.unwrap_or(!p.before)
        } else {
            p.before
        };
        if !matches!(
            p.action,
            Action::Download | Action::Translate | Action::Comment
        ) {
            self.actions
                .remember(self.revision + 1, p.action, &p.key, selected);
        }
        let mut out = self.actions.patch(p.action, &p.key, selected, &p.name);
        self.actions.project(&mut out, p.action);
        out["ok"] = json!(ok);
        if ok && p.action == Action::Later {
            out["reads"] = json!([self.actions.later_read(self.revision + 1)]);
        }
        Some(out)
    }

    pub(super) fn read(&self, work: Work) -> Option<Value> {
        if work.scope != Some(self.actions.scope) || work.account_id != self.actions.account {
            return None;
        }
        let id = Identity::parse(&work.id)?;
        let mut reads = vec![id.keep(work.account_id, "keep.status")];
        if id.number.is_none() {
            reads.push(
                json!({"method":"source_bookmark.status","params":{"canonicalKey":id.subject()}}),
            );
        }
        for read in &mut reads {
            read["scope"] = json!(self.actions.scope);
            read["since"] = json!(self.revision + 1);
            read["key"] = json!(id.key());
        }
        Some(
            json!({"reads":reads,"pendingDownload":self.pending(Action::Download,&id.key()),
            "pendingComment":self.pending(Action::Comment,&id.key())}),
        )
    }

    fn allow_read(&self, action: Action, key: &str, since: u64) -> bool {
        since >= self.actions.floor
            && !self.pending(action, key)
            && self
                .actions
                .writes
                .get(&(action, key.to_owned()))
                .is_none_or(|(rev, _)| *rev <= since)
    }

    pub(super) fn hydrate(
        &mut self,
        method: &str,
        key: &str,
        since: u64,
        reply: Value,
    ) -> Option<Value> {
        match method {
            "keep.list" => {
                let rows = reply.as_array()?;
                if rows.len() > 128 {
                    return None;
                }
                let mut patches = vec![];
                for row in rows {
                    if row["accountId"] != self.actions.account {
                        return None;
                    }
                    let Some(key) = from_subject(row["canonicalKey"].as_str()?) else {
                        continue;
                    };
                    if self.allow_read(Action::Keep, &key, since) {
                        patches.push(self.actions.patch(Action::Keep, &key, true, ""));
                    }
                }
                Some(json!({"patches":patches}))
            }
            "watch_later.list" => {
                if since < self.actions.later_since || since < self.actions.floor {
                    return None;
                }
                let mut next = BTreeSet::new();
                for row in reply.as_array()? {
                    if row["accountId"] != self.actions.account {
                        return None;
                    }
                    let kind = match row["workType"].as_str()? {
                        "illust" | "manga" | "ugoira" => "illust",
                        "novel" => "novel",
                        _ => continue,
                    };
                    let id = row["workId"].as_u64()?;
                    next.insert(format!("{kind}:{id}"));
                }
                self.actions.later_since = since;
                for key in self
                    .actions
                    .later
                    .symmetric_difference(&next)
                    .cloned()
                    .collect::<Vec<_>>()
                {
                    if !self.allow_read(Action::Later, &key, since) {
                        continue;
                    }
                    if next.contains(&key) {
                        self.actions.later.insert(key);
                    } else {
                        self.actions.later.remove(&key);
                    }
                }
                Some(json!({"watchLaterIds":self.actions.later}))
            }
            "keep.status" | "source_bookmark.status" => {
                let action = if method == "keep.status" {
                    Action::Keep
                } else {
                    Action::Bookmark
                };
                if !self.allow_read(action, key, since) {
                    return None;
                }
                let p = Pending {
                    action,
                    key: key.into(),
                    before: false,
                    name: String::new(),
                    rpc: false,
                };
                let value = p.receipt(self.actions.account, &reply)?;
                self.actions.remember(self.revision + 1, action, key, value);
                Some(self.actions.patch(action, key, value, ""))
            }
            _ => None,
        }
    }

    pub(super) fn hints(&mut self, hints: Vec<Hint>) -> Option<Value> {
        if hints.len() > 128 {
            return None;
        }
        let mut patches = Vec::new();
        let mut follows = false;
        for hint in hints {
            if let Some(value) = hint.bookmarked
                && let Some(id) = Identity::parse(&hint.id).filter(|i| i.number.is_some())
            {
                let key = id.key();
                if !self.actions.changed(Action::Bookmark, &key)
                    && !self.pending(Action::Bookmark, &key)
                {
                    patches.push(self.actions.patch(Action::Bookmark, &key, value, ""));
                }
            }
            if let Some(value) = hint.followed
                && let Some(key) = pixiv_artist(&hint.id, hint.author_id)
                && !self.actions.changed(Action::Follow, &key)
                && !self.pending(Action::Follow, &key)
            {
                patches.push(
                    self.actions
                        .patch(Action::Follow, &key, value, &hint.artist_name),
                );
                follows = true;
            }
        }
        let mut out = json!({"patches":patches});
        if follows {
            self.actions.project(&mut out, Action::Follow);
        }
        Some(out)
    }

    pub(super) fn reaction(
        &mut self,
        action: Action,
        subject: &str,
        selected: bool,
    ) -> Option<Value> {
        let key = from_subject(subject)?;
        if action == Action::Bookmark && selected {
            return Some(json!({"bookmarkTarget":key}));
        }
        if action != Action::Keep || self.pending(action, &key) {
            return None;
        }
        self.actions
            .remember(self.revision + 1, action, &key, selected);
        Some(self.actions.patch(action, &key, selected, ""))
    }
}

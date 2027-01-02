//! Small detail projections shared by mounted panels. Text, thumbnails and tab
//! contents travel only with the operation that needs them.
mod actions;
mod comments;
mod dictionary;
pub mod download;
pub mod drag;
mod layout;
mod tabs;
pub mod tag_menu;
mod tag_pack;
mod tags;
mod translation;
use crate::Revisioned;
use crux_core::{
    App, Command, Core,
    capability::Operation,
    macros::effect,
    render::{RenderOperation, render},
};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::HashMap;

#[derive(Debug, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Event {
    CommentPage {
        work: u64,
        cursor: Option<u64>,
        offset: u64,
        rows: Vec<comments::Row>,
    },
    ReleaseComments {
        cursor: u64,
    },
    Dictionary {
        input: Value,
    },
    Tags {
        input: tags::Input,
    },
    TagLayout {
        input: tag_pack::Input,
    },
    TagMenu {
        change: tag_menu::Change,
    },
    Tabs {
        scope: String,
        change: tabs::Change,
    },
    Context {
        nav: String,
    },
    Edit {
        config: Value,
        scope: String,
        change: layout::Edit,
    },
    Translate {
        key: String,
        settings: Value,
        target: String,
        fields: Vec<translation::Field>,
        automatic: bool,
        #[serde(default)]
        dictionary: Value,
    },
    Translated {
        ticket: u64,
        replies: Value,
        display: String,
    },
    Cancel {
        key: String,
    },
    BindAccount {
        account_id: u64,
    },
    Read {
        work: actions::Work,
    },
    Hints {
        scope: u64,
        hints: Vec<actions::Hint>,
    },
    Hydrate {
        scope: u64,
        since: u64,
        method: String,
        #[serde(default)]
        key: String,
        reply: Value,
    },
    Reaction {
        action: Action,
        scope: u64,
        subject: String,
        selected: bool,
    },
    Work {
        action: Action,
        selected: bool,
        work: actions::Work,
    },
    Toggle {
        scope: Option<u64>,
        action: Action,
        key: String,
        selected: bool,
    },
    Finish {
        ticket: u64,
        ok: bool,
        actual: Option<bool>,
        reply: Option<Value>,
    },
    /// Hydration is allowed only before the first user intent for this key.
    Seed {
        action: Action,
        key: String,
        selected: bool,
    },
    Reset,
}
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Action {
    Bookmark,
    Keep,
    Follow,
    Later,
    Comment,
    Download,
    Translate,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(transparent)]
pub struct Output(Value);
impl Operation for Output {
    type Output = ();
}
#[effect]
#[derive(Debug)]
pub enum Effect {
    Render(RenderOperation),
    Output(Output),
}

#[derive(Debug, Default, Clone, Serialize)]
pub struct View {
    pub pending: usize,
}
#[derive(Debug)]
struct Pending {
    action: Action,
    key: String,
    before: bool,
    name: String,
    rpc: bool,
}
#[derive(Default)]
pub struct Model {
    comments: comments::Pages,
    tabs: tabs::Sessions,
    tag_menu: tag_menu::TagMenuState,
    revision: u64,
    jobs: HashMap<u64, Pending>,
    actions: actions::Actions,
    batches: HashMap<u64, translation::Batch>,
}

impl Model {
    fn apply(&mut self, event: Event) -> Option<Value> {
        let ticket = self.revision.checked_add(1)?;
        match event {
            Event::CommentPage {
                work,
                cursor,
                offset,
                rows,
            } => self.comments.merge(ticket, work, cursor, offset, rows),
            Event::ReleaseComments { cursor } => self.comments.release(cursor),
            Event::Dictionary { input } => dictionary::plan(input),
            Event::Tags { input } => tags::project(input),
            Event::TagLayout { input } => input.plan().map(|bands| json!({"bands":bands})),
            Event::TagMenu { change } => self.tag_menu.apply(change),
            Event::Tabs { scope, change } => self.tabs.apply(scope, change, ticket),
            Event::Context { nav } => Some(json!({"context":layout::context(&nav)})),
            Event::Edit {
                config,
                scope,
                change,
            } => layout::edit(config, &scope, change).map(|config| json!({"config":config})),
            Event::BindAccount { account_id } => {
                self.comments = Default::default();
                Some(self.bind(account_id, ticket))
            }
            Event::Hints { scope, hints } => {
                if self.actions.scope != scope {
                    return None;
                }
                self.hints(hints)
            }
            Event::Read { work } => self.read(work),
            Event::Hydrate {
                scope,
                since,
                method,
                key,
                reply,
            } => {
                if scope != self.actions.scope || since < scope || since > self.revision {
                    return None;
                }
                self.hydrate(&method, &key, since, reply)
            }
            Event::Reaction {
                action,
                scope,
                subject,
                selected,
            } => {
                if self.actions.scope != scope {
                    return None;
                }
                self.reaction(action, &subject, selected)
            }
            Event::Seed {
                action,
                key,
                selected,
            } => {
                if key.is_empty()
                    || self.actions.changed(action, &key)
                    || self.pending(action, &key)
                {
                    return None;
                }
                Some(json!({"action":action,"key":key,"selected":selected}))
            }
            Event::Work {
                action,
                selected,
                work,
            } => self.work(work, action, selected),
            Event::Toggle {
                action,
                key,
                selected,
                scope,
            } => {
                if self.actions.scope != scope.unwrap_or_default() {
                    return None;
                }
                let key = if action == Action::Download {
                    actions::download_key(&key)?
                } else {
                    key
                };
                self.begin(action, key, selected, String::new(), false)
            }
            Event::Translate {
                key,
                settings,
                target,
                fields,
                automatic,
                dictionary,
            } => {
                if key.trim().is_empty()
                    || self.jobs.len() >= 128
                    || !settings.is_object()
                    || (automatic
                        && (settings["automatic"] != true || settings["display"] == "originalOnly"))
                    || fields.is_empty()
                    // Detail comments include a separate field for each author and reply.
                    // Keep the byte budget and the older single-plan contract intact.
                    || fields.len() > if settings["detailSession"]["work"].is_string() {
                        translation::MAX_PLAN_FIELDS * 4
                    } else {
                        translation::MAX_PLAN_FIELDS
                    }
                    || fields.iter().map(|f| f.text.len()).sum::<usize>() > 128 * 1024
                {
                    return None;
                }
                let (batch, plans) =
                    translation::Batch::prepare(&settings, target, fields, dictionary);
                self.jobs
                    .retain(|_, j| j.action != Action::Translate || j.key != key);
                self.batches.retain(|id, _| self.jobs.contains_key(id));
                self.jobs.insert(
                    ticket,
                    Pending {
                        action: Action::Translate,
                        key,
                        before: false,
                        name: String::new(),
                        rpc: false,
                    },
                );
                self.batches.insert(ticket, batch);
                Some(json!({"ticket":ticket,"plans":plans}))
            }
            Event::Translated {
                ticket,
                replies,
                display,
            } => {
                let batch = self.batches.remove(&ticket)?;
                self.jobs.remove(&ticket);
                Some(batch.resolve(replies, &display))
            }
            Event::Cancel { key } => {
                let n = self.jobs.len();
                self.jobs
                    .retain(|_, j| j.action != Action::Translate || j.key != key);
                self.batches.retain(|id, _| self.jobs.contains_key(id));
                (n != self.jobs.len()).then(|| json!({"cancelled":true}))
            }
            Event::Finish {
                ticket,
                ok,
                actual,
                reply,
            } => self.finish(ticket, ok, actual, reply),
            Event::Reset => {
                self.comments = Default::default();
                self.tabs = Default::default();
                self.tag_menu = Default::default();
                self.jobs.clear();
                self.batches.clear();
                self.actions = Default::default();
                Some(json!({"reset":true}))
            }
        }
    }
}
#[derive(Default)]
pub struct DetailPanel;
impl App for DetailPanel {
    type Model = Model;
    type ViewModel = Revisioned<View>;
    type Event = Event;
    type Effect = Effect;
    fn update(&self, event: Event, m: &mut Model) -> Command<Effect, Event> {
        let Some(output) = m.apply(event) else {
            return Command::done();
        };
        m.revision += 1;
        render().and(Command::notify_shell(Output(output)).into())
    }
    fn view(&self, m: &Model) -> Self::ViewModel {
        Revisioned::new(
            m.revision,
            View {
                pending: m.jobs.len(),
            },
        )
    }
}
pub struct Runtime(Core<DetailPanel>);
impl Default for Runtime {
    fn default() -> Self {
        Self(Core::new())
    }
}
impl Runtime {
    pub fn dispatch(&mut self, event: Event) -> Value {
        let output = self
            .0
            .process_event(event)
            .into_iter()
            .find_map(|effect| match effect {
                Effect::Output(req) => Some(req.operation.0),
                _ => None,
            });
        json!({"snapshot":self.0.view(),"output":output})
    }
}
#[cfg(test)]
mod tests;

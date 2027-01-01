//! Small detail projections shared by mounted panels. Text, thumbnails and tab
//! contents travel only with the operation that needs them.
mod actions;
mod layout;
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
use std::collections::{HashMap, HashSet};

#[derive(Debug, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Event {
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
    Work {
        action: Action,
        selected: bool,
        work: actions::Work,
    },
    Toggle {
        action: Action,
        key: String,
        selected: bool,
    },
    Finish {
        ticket: u64,
        ok: bool,
        actual: Option<bool>,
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
}
#[derive(Default)]
pub struct Model {
    revision: u64,
    jobs: HashMap<u64, Pending>,
    changed: HashSet<(Action, String)>,
    batches: HashMap<u64, translation::Batch>,
}

impl Model {
    fn apply(&mut self, event: Event) -> Option<Value> {
        let ticket = self.revision.checked_add(1)?;
        match event {
            Event::Context { nav } => Some(json!({"context":layout::context(&nav)})),
            Event::Edit {
                config,
                scope,
                change,
            } => layout::edit(config, &scope, change).map(|config| json!({"config":config})),
            Event::Seed {
                action,
                key,
                selected,
            } => {
                if key.is_empty() || self.changed.contains(&(action, key.clone())) {
                    return None;
                }
                Some(json!({"action":action,"key":key,"selected":selected}))
            }
            Event::Work {
                action,
                selected,
                work,
            } => {
                let Some((key, operation)) = work.operation(action, !selected) else {
                    return Some(json!({"unsupported":true}));
                };
                let mut intent = self.apply(Event::Toggle {
                    action,
                    key,
                    selected,
                })?;
                intent["rpc"] = operation;
                Some(intent)
            }
            Event::Toggle {
                action,
                key,
                selected,
            } => {
                if key.trim().is_empty()
                    || action == Action::Translate
                    || self.jobs.len() >= 128
                    || self
                        .jobs
                        .values()
                        .any(|job| job.action == action && job.key == key)
                {
                    return None;
                }
                if !matches!(action, Action::Download) {
                    self.changed.insert((action, key.clone()));
                }
                self.jobs.insert(
                    ticket,
                    Pending {
                        action,
                        key: key.clone(),
                        before: selected,
                    },
                );
                Some(json!({"ticket":ticket,"action":action,"key":key,"selected":!selected}))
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
                    || fields.len() > 256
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
            Event::Finish { ticket, ok, actual } => {
                let Pending {
                    action,
                    key,
                    before,
                } = self.jobs.remove(&ticket)?;
                self.batches.remove(&ticket);
                let selected = if ok {
                    actual.unwrap_or(!before)
                } else {
                    before
                };
                Some(json!({"action":action,"key":key,"selected":selected,"ok":ok}))
            }
            Event::Reset => {
                self.jobs.clear();
                self.batches.clear();
                self.changed.clear();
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

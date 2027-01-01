//! Framework-independent board document and edit history. No viewport or host handles.
use crate::StateError;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};
use std::collections::{BTreeMap, HashSet, VecDeque};

const LIMIT: usize = 40;
pub const STAGE: &str = "__venire_preview_stage__";
type Items = Vec<Placement>;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Placement {
    pub id: String,
    #[serde(default = "two")]
    pub cols: i32,
    #[serde(default = "one")]
    pub rows: i32,
    #[serde(default = "visible")]
    pub visible: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub group_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub custom_height_dp: Option<f64>,
    #[serde(flatten)]
    pub extra: Map<String, Value>,
}
fn two() -> i32 {
    2
}
fn one() -> i32 {
    1
}
fn visible() -> bool {
    true
}
fn invalid(reason: &str) -> StateError {
    StateError::InvalidBoard(reason.into())
}

impl Placement {
    fn normalize(&mut self) {
        self.id = self.id.trim().into();
        self.cols = self.cols.clamp(1, 4);
        self.rows = self.rows.clamp(1, 6);
        self.custom_height_dp = self
            .custom_height_dp
            .filter(|h| h.is_finite())
            .map(|h| h.clamp(96., 720.));
        self.group_id = self
            .group_id
            .take()
            .map(|s| s.trim().to_owned())
            .filter(|s| !s.is_empty());
        if self.id == STAGE {
            self.visible = true;
            self.group_id = None;
        }
    }
    fn dynamic(&self) -> bool {
        self.id.starts_with("setting:")
            || matches!(self.id.as_str(), "settings:frequent" | "settings:recent")
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct BoardEvent {
    pub key: String,
    #[serde(flatten)]
    pub action: Edit,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Edit {
    Gesture {
        gesture: super::widget_gesture::Gesture,
    },
    Open {
        defaults: Items,
        #[serde(default)]
        saved: Option<Items>,
    },
    Cycle {
        id: String,
        columns: i32,
        #[serde(default)]
        spans: Option<Vec<(i32, i32)>>,
    },
    Update {
        item: Placement,
    },
    Add {
        item: Placement,
    },
    Move {
        id: String,
        delta: i32,
    },
    Drop {
        id: String,
        target: String,
    },
    Stack {
        id: String,
        target: String,
    },
    Unstack {
        id: String,
    },
    Remove {
        id: String,
    },
    Restore {
        id: String,
    },
    Shuffle {
        seed: u32,
        tokens: Vec<String>,
    },
    Undo,
    Redo,
    Reset,
}

#[derive(Debug, Clone, Default, PartialEq)]
struct Board {
    defaults: Items,
    items: Items,
    undo: VecDeque<Items>,
    redo: Vec<Items>,
}

#[derive(Debug, Clone, Default, PartialEq)]
pub struct Boards(BTreeMap<String, Board>);
pub type BoardViews = BTreeMap<String, BoardView>;
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct BoardView {
    pub items: Items,
    pub undo: usize,
    pub redo: usize,
}

fn clean(items: &mut Items) {
    let mut seen = HashSet::new();
    items.retain_mut(|p| {
        p.normalize();
        !p.id.is_empty() && seen.insert(p.id.clone())
    });
    let mut counts = BTreeMap::new();
    for g in items.iter().filter_map(|p| p.group_id.clone()) {
        *counts.entry(g).or_insert(0usize) += 1;
    }
    for p in items {
        if p.group_id.as_ref().is_some_and(|g| counts[g] == 1) {
            p.group_id = None;
        }
    }
}

impl Boards {
    pub fn view(&self) -> BoardViews {
        self.0
            .iter()
            .map(|(k, b)| {
                (
                    k.clone(),
                    BoardView {
                        items: b.items.clone(),
                        undo: b.undo.len(),
                        redo: b.redo.len(),
                    },
                )
            })
            .collect()
    }
    pub fn validate(&self, event: &BoardEvent) -> Result<(), StateError> {
        if event.key.trim().is_empty() {
            return Err(invalid("empty key"));
        }
        if let Edit::Open { .. } = event.action {
            return Ok(());
        }
        let b = self
            .0
            .get(&event.key)
            .ok_or_else(|| invalid("unopened board"))?;
        let exists = |id: &str| b.items.iter().any(|p| p.id == id);
        let valid = match &event.action {
            Edit::Gesture { gesture } => exists(&gesture.id),
            Edit::Cycle { id, columns, spans } => {
                exists(id)
                    && matches!(columns, 2 | 4)
                    && spans.as_ref().is_none_or(|options| {
                        options
                            .iter()
                            .all(|(c, r)| (1..=4).contains(c) && (1..=6).contains(r))
                    })
            }
            Edit::Update { item } => exists(&item.id),
            Edit::Add { item } => item.dynamic() && !exists(&item.id),
            Edit::Stack { id, target } => {
                id != STAGE && target != STAGE && id != target && exists(id) && exists(target)
            }
            Edit::Drop { id, target } => exists(id) && exists(target),
            Edit::Remove { id } => id != STAGE && exists(id),
            Edit::Move { id, .. } | Edit::Unstack { id } | Edit::Restore { id } => exists(id),
            _ => true,
        };
        if valid {
            Ok(())
        } else {
            Err(invalid("unknown or protected widget"))
        }
    }
    pub fn apply(&mut self, event: BoardEvent) -> bool {
        if self.validate(&event).is_err() {
            return false;
        }
        if let Edit::Open {
            mut defaults,
            saved,
        } = event.action
        {
            clean(&mut defaults);
            let mut items = saved.unwrap_or_default();
            // The Ptilo import API limits rows to 3. Wider stage spans round-trip as an extension.
            for p in &mut items {
                if let Some(n) = p.extra.remove("venireRows").and_then(|n| n.as_i64())
                    && p.rows == 3
                    && (4..=6).contains(&n)
                {
                    p.rows = n as i32;
                }
            }
            clean(&mut items);
            for p in &defaults {
                if !items.iter().any(|i| i.id == p.id) {
                    items.push(p.clone());
                }
            }
            let board = Board {
                defaults,
                items,
                ..Default::default()
            };
            if self
                .0
                .get(&event.key)
                .is_some_and(|prev| prev.items == board.items && prev.defaults == board.defaults)
            {
                return false;
            }
            self.0.insert(event.key, board);
            return true;
        }
        self.0.get_mut(&event.key).unwrap().edit(event.action)
    }
}

impl Board {
    fn edit(&mut self, action: Edit) -> bool {
        let mut next = self.items.clone();
        let index = |id: &str| self.items.iter().position(|p| p.id == id).unwrap();
        match action {
            Edit::Open { .. } => return false,
            Edit::Gesture { gesture } => {
                return gesture
                    .resolve(&self.items)
                    .is_some_and(|intent| self.edit(intent));
            }
            Edit::Undo => {
                let Some(prev) = self.undo.pop_back() else {
                    return false;
                };
                self.redo.push(std::mem::replace(&mut self.items, prev));
                return true;
            }
            Edit::Redo => {
                let Some(next) = self.redo.pop() else {
                    return false;
                };
                self.undo
                    .push_back(std::mem::replace(&mut self.items, next));
                return true;
            }
            Edit::Reset => next = self.defaults.clone(),
            Edit::Add { item } => next.push(item),
            Edit::Remove { id } => {
                let i = index(&id);
                if next[i].dynamic() {
                    next.remove(i);
                } else {
                    next[i].visible = false;
                    next[i].group_id = None;
                }
            }
            Edit::Restore { id } => next[index(&id)].visible = true,
            Edit::Unstack { id } => next[index(&id)].group_id = None,
            Edit::Stack { id, target } => {
                let t = index(&target);
                let group = next[t].group_id.clone().unwrap_or_else(|| {
                    let mut candidate = format!("group:{target}");
                    while next.iter().any(|p| p.group_id.as_ref() == Some(&candidate)) {
                        candidate.push('_');
                    }
                    candidate
                });
                next[t].group_id = Some(group.clone());
                let i = index(&id);
                next[i].group_id = Some(group);
                next[i].cols = next[t].cols;
                next[i].rows = next[t].rows;
                next[i].custom_height_dp = next[t].custom_height_dp;
                let item = next.remove(i);
                next.insert(if i < t { t } else { t + 1 }, item);
            }
            Edit::Cycle { id, columns, spans } => {
                // Use the stored span, not a potentially stale host projection.
                let mut item = next[index(&id)].clone();
                let options = spans
                    .as_deref()
                    .unwrap_or(&[(1, 1), (2, 1), (2, 2), (4, 1), (4, 2)]);
                let clamp_all = !options.iter().any(|&(c, _)| c <= columns);
                let mut seen = HashSet::new();
                let choices: Vec<_> = options
                    .iter()
                    .copied()
                    .filter(|&(c, _)| clamp_all || c <= columns)
                    .map(|(c, r)| (c.min(columns), r))
                    .filter(|span| seen.insert(*span))
                    .collect();
                if choices.is_empty() {
                    return false;
                }
                let pos = choices
                    .iter()
                    .position(|&span| span == (item.cols, item.rows))
                    .map_or(0, |i| (i + 1) % choices.len());
                (item.cols, item.rows) = choices[pos];
                item.custom_height_dp = None;
                return self.edit(Edit::Update { item });
            }
            Edit::Update { mut item } => {
                let i = index(&item.id);
                item.group_id = next[i].group_id.clone();
                item.visible = next[i].visible;
                for (name, value) in &next[i].extra {
                    if !matches!(
                        name.as_str(),
                        "shapeToken" | "presentation" | "surfaceStyle" | "chromeMode"
                    ) {
                        item.extra
                            .entry(name.clone())
                            .or_insert_with(|| value.clone());
                    }
                }
                if item.group_id.is_some() {
                    for p in next.iter_mut().filter(|p| p.group_id == item.group_id) {
                        p.cols = item.cols;
                        p.rows = item.rows;
                        p.custom_height_dp = item.custom_height_dp;
                    }
                }
                next[i] = item;
            }
            Edit::Move { ref id, .. } | Edit::Drop { ref id, .. } => {
                // Move whole stacks, skipping hidden cards and siblings.
                let group = next[index(id)].group_id.clone();
                let belongs =
                    |p: &Placement| p.id == *id || (group.is_some() && group == p.group_id);
                let mut slots = vec![];
                for p in next.iter().filter(|p| p.visible) {
                    if p.group_id.is_none()
                        || !slots.iter().any(|q: &&Placement| q.group_id == p.group_id)
                    {
                        slots.push(p);
                    }
                }
                let Some(from) = slots.iter().position(|p| belongs(p)) else {
                    return false;
                };
                let to = match &action {
                    Edit::Move { delta, .. } => {
                        (from as i64 + *delta as i64).clamp(0, slots.len() as i64 - 1) as usize
                    }
                    Edit::Drop { target, .. } => {
                        let dest = &next[index(target)];
                        slots
                            .iter()
                            .position(|p| {
                                p.id == *target
                                    || (dest.group_id.is_some() && p.group_id == dest.group_id)
                            })
                            .unwrap_or(from)
                    }
                    _ => unreachable!(),
                };
                if to == from {
                    return false;
                }
                let dest = slots[to].clone();
                let moved: Items = next.iter().filter(|p| belongs(p)).cloned().collect();
                next.retain(|p| !belongs(p));
                let at =
                    next.iter().position(|p| p.id == dest.id).unwrap() + usize::from(to > from);
                next.splice(at..at, moved);
            }
            Edit::Shuffle {
                mut seed,
                mut tokens,
            } => {
                if tokens.is_empty() {
                    return false;
                }
                for i in (1..tokens.len()).rev() {
                    seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
                    tokens.swap(i, seed as usize % (i + 1));
                }
                for (i, p) in next.iter_mut().enumerate() {
                    p.extra
                        .insert("shapeToken".into(), json!(tokens[i % tokens.len()]));
                }
            }
        }
        clean(&mut next);
        if next == self.items {
            return false;
        }
        if self.undo.len() >= LIMIT {
            self.undo.pop_front();
        }
        self.undo
            .push_back(std::mem::replace(&mut self.items, next));
        self.redo.clear();
        true
    }
}

/// Merge only the edited board into a fresh Flutter export. Never replace malformed data.
pub fn merge_document(
    mut document: Value,
    key: &str,
    board: &BoardView,
) -> Result<Value, StateError> {
    if !document.is_object() {
        return Err(invalid("invalid document"));
    }
    if document.get("widgetBoards").is_none() {
        document = json!({"widgetBoards":document});
    }
    // The import replaces every board. Reject malformed siblings as well.
    inspect_snapshot(&document)?;
    let boards = document["widgetBoards"]
        .as_object_mut()
        .ok_or_else(|| invalid("invalid widgetBoards"))?;
    let entry = boards.entry(key).or_insert_with(|| json!({}));
    if !entry.is_object() {
        return Err(invalid("invalid board"));
    }
    let mut items = board.items.clone();
    for item in &mut items {
        if item.rows > 3 {
            item.extra.insert("venireRows".into(), json!(item.rows));
            item.rows = 3;
        }
    }
    entry["items"] = json!(items);
    Ok(document)
}

/// Monotonic row-major packing. A stack consumes exactly its leader's footprint.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Slot {
    pub members: Vec<usize>,
    pub col: usize,
    pub row: usize,
    pub col_span: usize,
    pub row_span: usize,
}
impl BoardView {
    pub fn slots(&self, columns: usize) -> Vec<Slot> {
        let cols = columns.clamp(1, 4);
        let mut groups = BTreeMap::<&str, usize>::new();
        let mut slots = Vec::<Slot>::new();
        let mut cursor = 0;
        let mut used = Vec::<u8>::new();
        for (i, p) in self.items.iter().enumerate().filter(|(_, p)| p.visible) {
            if let Some(g) = p.group_id.as_deref() {
                if let Some(idx) = groups.get(g) {
                    slots[*idx].members.push(i);
                    continue;
                }
                groups.insert(g, slots.len());
            }
            let w = (p.cols.clamp(1, 4) as usize).min(cols);
            let h = p.rows.clamp(1, 6) as usize;
            loop {
                let (row, col) = (cursor / cols, cursor % cols);
                cursor += 1;
                if col + w > cols {
                    continue;
                }
                let mask = ((1u8 << w) - 1) << col;
                used.resize(used.len().max(row + h), 0);
                if used[row..row + h].iter().any(|bits| bits & mask != 0) {
                    continue;
                }
                for bits in &mut used[row..row + h] {
                    *bits |= mask;
                }
                slots.push(Slot {
                    members: vec![i],
                    col,
                    row,
                    col_span: w,
                    row_span: h,
                });
                break;
            }
        }
        slots
    }
}

/// Extract just one board. Refuse damaged envelopes so default data is never
/// silently written on top of an unreadable profile.
pub fn read_items(document: &Value, key: &str) -> Result<Option<Items>, StateError> {
    let boards = document
        .get("widgetBoards")
        .unwrap_or(document)
        .as_object()
        .ok_or_else(|| invalid("invalid widgetBoards"))?;
    let Some(board) = boards.get(key) else {
        return Ok(None);
    };
    serde_json::from_value(board["items"].clone())
        .map(Some)
        .map_err(|_| invalid("invalid items"))
}

/// Shared Ptilo layouts. Other applications and section-specific boards provide
/// their own defaults in Open. The file uses the Flutter persistence schema.
pub fn defaults_for(key: &str) -> Option<&'static [Placement]> {
    static BOARDS: std::sync::OnceLock<BTreeMap<String, Items>> = std::sync::OnceLock::new();
    BOARDS
        .get_or_init(|| {
            serde_json::from_str(include_str!("widget_defaults.json"))
                .expect("invalid bundled widget catalog")
        })
        .get(key)
        .map(Vec::as_slice)
}

#[test]
fn bundled_boards_fit_both_screen_sizes() {
    for (key, count) in [
        ("discover", 6),
        ("me", 9),
        ("following", 1),
        ("search", 5),
        ("stats", 12),
    ] {
        let items = defaults_for(key).unwrap().to_vec();
        assert_eq!(items.len(), count);
        let mut normalized = items.clone();
        clean(&mut normalized);
        assert_eq!(items, normalized);
        let view = BoardView {
            items,
            undo: 0,
            redo: 0,
        };
        for cols in [2, 4] {
            let mut occupied = HashSet::new();
            let slots = view.slots(cols);
            assert_eq!(slots.len(), count);
            for slot in slots {
                assert!(slot.col + slot.col_span <= cols);
                for x in slot.col..slot.col + slot.col_span {
                    for y in slot.row..slot.row + slot.row_span {
                        assert!(occupied.insert((x, y)));
                    }
                }
            }
        }
    }
}

/// Validate the entire snapshot before a file is offered for import. This never
/// dispatches Open, so a preview cannot replace a live board or its undo stack.
pub fn inspect_snapshot(document: &Value) -> Result<usize, StateError> {
    let boards = document
        .get("widgetBoards")
        .and_then(Value::as_object)
        .ok_or_else(|| invalid("expected a widgetBoards snapshot"))?;
    for key in boards.keys() {
        if key.trim().is_empty() {
            return Err(invalid("empty board key"));
        }
        let mut ids = HashSet::new();
        for item in read_items(document, key)?.ok_or_else(|| invalid("missing board"))? {
            if item.id.trim().is_empty() || !ids.insert(item.id.trim().to_owned()) {
                return Err(invalid("blank or duplicate widget id"));
            }
        }
    }
    Ok(boards.len())
}

#[test]
fn snapshot_checks_every_board_without_opening_it() {
    let mut data =
        json!({"widgetBoards":{"me":{"items":[{"id":"a"}]},"pageTop.search":{"items":[]}}});
    assert_eq!(inspect_snapshot(&data).unwrap(), 2);
    data["widgetBoards"]["pageTop.search"]["items"] = json!([{"id":"b"},{"id":" b "}]);
    assert!(inspect_snapshot(&data).is_err());
    assert!(inspect_snapshot(&json!({"settings":{}})).is_err());
}

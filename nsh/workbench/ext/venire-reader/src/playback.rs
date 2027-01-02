//! NSH-101. Serialize decoder operations off the UI thread. A NativeComponent
//! holds a ticket, never the player. The decoder survives view replacement.
use serde_json::{Value, json};
use std::{
    collections::{HashMap, VecDeque},
    sync::{
        Arc, Mutex, OnceLock,
        atomic::{AtomicU32, Ordering},
        mpsc,
    },
    time::{Duration, Instant},
};
use venire_media_core::{
    MediaTransportCommand as Command, MpvOp, mpv_ffi::SoftwarePlayer, translate_transport_command,
};
use venire_state_core::playback::{Effect, Event, Playback, Surface};

pub struct Frame {
    pub width: u32,
    pub height: u32,
    pub pixels: Vec<u8>,
}
#[derive(Default)]
struct Published {
    ticket: u32,
    frame: Option<Arc<Frame>>,
    status: Value,
}
static OUTPUT: Mutex<Published> = Mutex::new(Published {
    ticket: 0,
    frame: None,
    status: Value::Null,
});
type Redraw = Arc<dyn Fn() + Send + Sync>;
static VIEWS: Mutex<Vec<(u32, Redraw)>> = Mutex::new(Vec::new());
pub fn subscribe_frame(ticket: u32, redraw: Redraw) {
    if let Ok(mut views) = VIEWS.lock() {
        views.retain(|(id, _)| *id != ticket);
        views.push((ticket, redraw));
    }
}
pub fn unsubscribe_frame(ticket: u32) {
    if let Ok(mut views) = VIEWS.lock() {
        views.retain(|(id, _)| *id != ticket);
    }
}
fn invalidate() {
    let callbacks = VIEWS.lock().map(|v| v.clone()).unwrap_or_default();
    for (_, callback) in callbacks {
        callback()
    }
}
static NEXT: AtomicU32 = AtomicU32::new(1);
pub fn reader_visible(visible: bool) {
    send(Request::ReaderVisible(visible))
}
enum Request {
    ReaderVisible(bool),
    Mount(Surface, Value),
    Unmount(u32),
    Control(u32, Value),
}
fn send(request: Request) {
    static WORKER: OnceLock<mpsc::Sender<Request>> = OnceLock::new();
    let _ = WORKER
        .get_or_init(|| {
            let (tx, rx) = mpsc::channel();
            std::thread::spawn(move || Worker::default().run(rx));
            tx
        })
        .send(request);
}
fn supported_source(src: &str) -> bool {
    ["https://", "http://", "file:///", "/"]
        .iter()
        .any(|prefix| src.starts_with(prefix))
}
fn apply_command_state(state: &mut Value, cmd: &Command) {
    match cmd {
        Command::Play => state["playing"] = json!(true),
        Command::Pause => state["playing"] = json!(false),
        Command::Seek { position_ms } => {
            state["currentTimeSec"] = json!((*position_ms as f64 / 1000.0).max(0.0));
        }
        Command::SeekRelative { delta_ms } => {
            let cur = state["currentTimeSec"].as_f64().unwrap_or(0.0);
            state["currentTimeSec"] = json!((cur + *delta_ms as f64 / 1000.0).max(0.0));
        }
        Command::SetMuted { muted } => state["muted"] = json!(*muted),
        Command::SetVolume { percent } => {
            state["volume"] = json!((*percent as f64 / 100.0).clamp(0.0, 1.0));
        }
        Command::SetRate { rate } => {
            if rate.is_finite() {
                state["rate"] = json!(rate.clamp(0.25, 4.0));
            }
        }
        Command::SetLoopFile { enabled } => state["repeat"] = json!(*enabled),
        Command::SetAbLoop { range } => state["abLoop"] = json!(range),
        Command::SetFilter { filter } => state["filter"] = json!(filter),
        Command::SetSubtitleStyle { style } => state["subtitleStyle"] = json!(style),
        Command::SetSubtitleDelay { delay_ms } => state["subtitleDelayMs"] = json!(*delay_ms),
        Command::SelectSubtitleTrack { track_id } => {
            state["selectedSubtitleTrackId"] = json!(track_id);
        }
        Command::SelectAudioTrack { track_id } => {
            state["selectedAudioTrackId"] = json!(track_id);
        }
        Command::SetVideoEnabled { enabled } => state["audioOnly"] = json!(!*enabled),
        Command::SetGlslShaders { paths } => state["glslShaders"] = json!(paths),
        Command::ClearGlslShaders => state["glslShaders"] = json!([]),
        Command::StepFrame { .. }
        | Command::JumpChapter { .. }
        | Command::AddSubtitleFile { .. }
        | Command::Screenshot => {}
    }
}
pub fn mount(input: Value) -> u32 {
    let Some(key) = input["mediaKey"].as_str().filter(|s| !s.is_empty()) else {
        return 0;
    };
    let Some(src) = input["src"].as_str() else {
        return 0;
    };
    if !supported_source(src) {
        return 0;
    }
    let ticket = NEXT.fetch_add(1, Ordering::Relaxed);
    send(Request::Mount(
        Surface {
            ticket,
            key: key.into(),
            reader: input["owner"] == "reader",
        },
        input,
    ));
    ticket
}
pub fn unmount(ticket: u32) {
    send(Request::Unmount(ticket))
}
pub fn control(ticket: u32, cmd: Value) {
    send(Request::Control(ticket, cmd))
}
pub fn frame(ticket: u32) -> Option<Arc<Frame>> {
    let p = OUTPUT.lock().ok()?;
    if ticket == 0 || p.ticket != ticket {
        return None;
    }
    p.frame.clone()
}
pub fn status(ticket: u32) -> Value {
    OUTPUT
        .lock()
        .ok()
        .filter(|p| p.ticket == ticket && ticket != 0)
        .map(|p| p.status.clone())
        .unwrap_or(Value::Null)
}

#[derive(Default)]
struct Worker {
    model: Playback,
    inputs: HashMap<u32, Value>,
    decoder: Option<SoftwarePlayer>,
    key: String,
    instance: u32,
    expires: Option<Instant>,
    resume: VecDeque<(String, Value)>,
    state: Value,
    last_tick: Option<Instant>,
    opening: Option<Instant>,
}
impl Worker {
    fn run(&mut self, rx: mpsc::Receiver<Request>) {
        loop {
            let wait = if self.decoder.is_some() || self.expires.is_some() {
                Duration::from_millis(8)
            } else {
                Duration::from_secs(60)
            };
            let result = match rx.recv_timeout(wait) {
                Ok(req) => self.handle(req),
                Err(mpsc::RecvTimeoutError::Disconnected) => break,
                Err(_) => Ok(()),
            }
            .and_then(|_| self.tick());
            if let Err(error) = result {
                self.decoder = None;
                self.opening = None;
                self.state["buffering"] = json!(false);
                self.state["error"] = json!(error);
                self.state["playing"] = json!(false);
                self.publish();
            }
        }
    }
    fn handle(&mut self, req: Request) -> Result<(), String> {
        let effect = match req {
            Request::ReaderVisible(open) => self.model.update(Event::ReaderVisible(open)),
            Request::Mount(surface, input) => {
                self.inputs.insert(surface.ticket, input);
                self.model.update(Event::Mount(surface))
            }
            Request::Unmount(ticket) => {
                self.inputs.remove(&ticket);
                self.model.update(Event::Unmount(ticket))
            }
            Request::Control(ticket, command) => {
                if !self.model.owner().is_some_and(|s| s.ticket == ticket) {
                    return Ok(());
                }
                if command["type"] == "retry" {
                    if self.decoder.is_some() {
                        return Ok(());
                    }
                    // Only a failed decoder's current owner may replace an expired
                    // URL. A subsequent handoff must keep the refreshed original.
                    if let Some(src) = command["src"].as_str() {
                        if !supported_source(src) {
                            return Ok(());
                        }
                        for input in self.inputs.values_mut() {
                            if input["mediaKey"] == self.key {
                                input["src"] = json!(src);
                                input["headers"] = command["headers"].clone();
                            }
                        }
                    }
                    return self.open(ticket);
                }
                let Some(player) = self.decoder.as_mut() else {
                    return Ok(());
                };
                let Ok(cmd) = serde_json::from_value::<Command>(command) else {
                    return Ok(());
                };
                if matches!(cmd, Command::Play) && player.flag(c"eof-reached") {
                    player.op(MpvOp::Command {
                        args: vec!["seek".into(), "0".into(), "absolute".into()],
                    })?;
                }
                for op in translate_transport_command(&cmd) {
                    player.op(op)?
                }
                apply_command_state(&mut self.state, &cmd);
                self.last_tick = None;
                return Ok(());
            }
        };
        let changed = effect != Effect::Keep;
        match effect {
            Effect::Keep => (),
            Effect::Open(ticket) => self.open(ticket)?,
            Effect::Transfer(ticket) => {
                if self.expires.take().is_some()
                    && let Some(player) = self.decoder.as_mut()
                {
                    player.set(
                        "pause",
                        if self.state["playing"] == true {
                            "no"
                        } else {
                            "yes"
                        },
                    )?;
                }
                if let Ok(mut p) = OUTPUT.lock() {
                    p.ticket = ticket;
                    p.status = self.state.clone();
                }
            }
            Effect::Suspend => {
                self.expires = Some(Instant::now() + Duration::from_millis(500));
                if let Ok(mut p) = OUTPUT.lock() {
                    p.ticket = 0
                }
                if let Some(player) = self.decoder.as_mut() {
                    player.set("pause", "yes")?;
                }
            }
            Effect::Close => unreachable!(),
        }
        if changed {
            invalidate();
        }
        Ok(())
    }
    fn save(&mut self) {
        if self.state["ready"] != true || !self.state["error"].is_null() {
            return;
        }
        self.resume.retain(|(k, _)| k != &self.key);
        self.resume
            .push_front((self.key.clone(), self.state.clone()));
        self.resume.truncate(32);
    }
    fn open(&mut self, ticket: u32) -> Result<(), String> {
        self.save();
        self.decoder = None;
        self.expires = None;
        self.instance += 1;
        self.opening = Some(Instant::now());
        let input = &self.inputs[&ticket];
        self.key = input["mediaKey"].as_str().unwrap_or_default().to_owned();
        let prior = self
            .resume
            .iter()
            .find(|(k, _)| k == &self.key)
            .map(|(_, v)| v)
            .unwrap_or(input);
        self.state = json!({"instance":self.instance,"ready":false,"buffering":true,"repeat":prior["repeat"]!=false,"playing":prior["playing"]!=false,
            "muted":prior["muted"]!=false,"volume":prior["volume"].as_f64().unwrap_or(1.).clamp(0.,1.),
            "rate":prior["rate"].as_f64().unwrap_or(1.).clamp(0.25,4.),
            "currentTimeSec":prior["currentTimeSec"].as_f64().unwrap_or(0.).max(0.),
            "durationSec":0.,"error":null});
        if let Ok(mut p) = OUTPUT.lock() {
            *p = Published {
                ticket,
                frame: None,
                status: self.state.clone(),
            }
        }
        let mut player = SoftwarePlayer::new()?;
        player.set("keep-open", "yes")?;
        player.set(
            "loop-file",
            if self.state["repeat"] != false {
                "inf"
            } else {
                "no"
            },
        )?;
        player.set(
            "mute",
            if self.state["muted"] == true {
                "yes"
            } else {
                "no"
            },
        )?;
        player.set(
            "volume",
            &(self.state["volume"].as_f64().unwrap_or(1.) * 100.).to_string(),
        )?;
        player.set("speed", &self.state["rate"].to_string())?;
        player.set(
            "pause",
            if self.state["playing"] == true {
                "no"
            } else {
                "yes"
            },
        )?;
        if self.state["currentTimeSec"].as_f64().unwrap_or(0.) > 0. {
            player.set("start", &self.state["currentTimeSec"].to_string())?;
        }
        if let Some(headers) = input["headers"].as_object() {
            let map: std::collections::BTreeMap<String, String> = headers
                .iter()
                .filter_map(|(k, v)| v.as_str().map(|s| (k.clone(), s.to_owned())))
                .collect();
            if let Ok(entries) = venire_media_core::validate_and_format_http_headers(&map)
                && !entries.is_empty()
            {
                player.op(MpvOp::SetPropertyStringList {
                    name: "http-header-fields".into(),
                    values: entries,
                })?;
            }
        }
        player.op(MpvOp::Command {
            args: vec![
                "loadfile".into(),
                input["src"].as_str().unwrap_or_default().into(),
                "replace".into(),
            ],
        })?;
        self.decoder = Some(player);
        self.last_tick = None;
        Ok(())
    }
    fn publish(&self) {
        if let Ok(mut p) = OUTPUT.lock() {
            p.status = self.state.clone()
        }
    }
    fn tick(&mut self) -> Result<(), String> {
        if self.expires.is_some_and(|due| due <= Instant::now())
            && self.model.update(Event::Expire) == Effect::Close
        {
            self.save();
            self.decoder = None;
            self.expires = None;
            if let Ok(mut p) = OUTPUT.lock() {
                *p = Published::default()
            }
        }
        let Some(player) = self.decoder.as_mut() else {
            return Ok(());
        };
        player.poll()?;
        if self
            .opening
            .is_some_and(|t| t.elapsed() > Duration::from_secs(30))
        {
            return Err("No playable video frame".into());
        }
        if let Some((width, height, pixels)) = player.frame()? {
            self.opening = None;
            self.state["ready"] = json!(true);
            if let Ok(mut p) = OUTPUT.lock() {
                p.frame = Some(Arc::new(Frame {
                    width,
                    height,
                    pixels,
                }))
            }
            if let Some(owner) = self.model.owner() {
                let callback = VIEWS.lock().ok().and_then(|v| {
                    v.iter()
                        .find(|(id, _)| *id == owner.ticket)
                        .map(|(_, cb)| cb.clone())
                });
                if let Some(cb) = callback {
                    cb()
                }
            }
        }
        if self.expires.is_some()
            || self
                .last_tick
                .is_some_and(|t| t.elapsed() < Duration::from_millis(80))
        {
            return Ok(());
        }
        self.last_tick = Some(Instant::now());
        for (name, property) in [
            ("currentTimeSec", c"time-pos"),
            ("durationSec", c"duration"),
            ("rate", c"speed"),
        ] {
            if let Some(value) = player.number(property) {
                self.state[name] = json!(value);
            }
        }
        self.state["buffering"] = json!(self.opening.is_some() || player.flag(c"paused-for-cache"));
        self.state["playing"] = json!(!player.flag(c"pause"));
        self.state["muted"] = json!(player.flag(c"mute"));
        self.state["volume"] = json!(player.number(c"volume").unwrap_or(100.) / 100.);
        self.publish();
        Ok(())
    }
}

#[cfg(test)]
#[path = "playback_tests.rs"]
mod tests;

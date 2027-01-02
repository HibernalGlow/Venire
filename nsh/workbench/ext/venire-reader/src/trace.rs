//! Diagnostic GPU completion only. The NSH host owns surface presentation.
use nsh_gpu::GpuFrame;
use rossi_reader_engine::Timings;
use serde_json::json;
use std::{
    fs::OpenOptions,
    io::Write,
    sync::{
        OnceLock,
        mpsc::{self, Sender},
    },
    time::Instant,
};

struct Writer {
    tx: Sender<(Trace, Instant)>,
}
static WRITER: OnceLock<Option<Writer>> = OnceLock::new();

pub struct Trace {
    start: Instant,
    input: &'static str,
    pub timing: Timings,
    pub engine_us: u64,
    pub upload_us: u64,
    pub upload_start: Option<Instant>,
}
impl Trace {
    pub fn start(input: &'static str) -> Option<Self> {
        WRITER
            .get_or_init(|| {
                let path = std::env::var("VENIRE_OPTRACE").ok()?;
                let file = |s: &str| OpenOptions::new().create(true).append(true).open(s).ok();
                let mut events = file(&path)?;
                let mut stages = file(&format!("{path}.stages.jsonl"))?;
                let origin = Instant::now();
                let (tx, rx) = mpsc::channel::<(Trace, Instant)>();
                std::thread::spawn(move || {
                    for (seq, (op, end)) in rx.into_iter().enumerate() {
                        let elapsed = end.duration_since(op.start).as_secs_f64() * 1000.;
                        let t = op.start.saturating_duration_since(origin).as_secs_f64();
                        let row = json!({"seq":seq,"input":op.input,"ms":elapsed,"t":t});
                        let detail = json!({"seq":seq,"input":op.input,"engineUs":op.engine_us,
                    "archiveReadUs":op.timing.read_us,"decodeUs":op.timing.decode_us,
                    "resizeUs":op.timing.resize_us,"uploadUs":op.upload_us,
                    "uploadMs":op.upload_us as f64 / 1000.,
                    "gpuDoneMs":elapsed,"endpoint":"on_gpu_done",
                    "presentOwnedByHost":true});
                        if writeln!(stages, "{detail}").is_err()
                            || writeln!(events, "{row}").is_err()
                        {
                            break;
                        }
                    }
                });
                Some(Writer { tx })
            })
            .as_ref()?;
        Some(Self {
            start: Instant::now(),
            input,
            timing: Timings::default(),
            engine_us: 0,
            upload_us: 0,
            upload_start: None,
        })
    }
    pub fn requested(&mut self) {
        self.engine_us = self.start.elapsed().as_micros() as u64
    }
    pub fn finish(self, f: &mut GpuFrame) {
        if let Some(Some(writer)) = WRITER.get() {
            f.on_gpu_done(move || {
                let _ = writer.tx.send((self, Instant::now()));
            });
        }
    }
}

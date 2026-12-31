//! A single FIFO shared by all handles orders writes, clears and subsequent reads.
//! Database work never holds the engine registry lock.
use serde_json::{Value, json};
use std::sync::{Arc, Condvar, LazyLock, Mutex, mpsc};
use std::time::{Duration, Instant};
use tokio::sync::oneshot;
use venire_ptilo_native::PtiloBackend;
use venire_state_core::HostAck;

type Job = Box<dyn FnOnce() + Send>;
static QUEUE: LazyLock<mpsc::Sender<Job>> = LazyLock::new(|| {
    let (tx, rx) = mpsc::channel::<Job>();
    std::thread::Builder::new()
        .name("ptilo-bubbles".into())
        .spawn(move || {
            for run in rx {
                run()
            }
        })
        .expect("create workspace storage worker");
    tx
});

pub fn enqueue(run: impl FnOnce() + Send + 'static) -> Result<(), String> {
    QUEUE
        .send(Box::new(run))
        .map_err(|_| "workspace storage stopped".into())
}

pub async fn ordered<T: Send + 'static>(
    run: impl FnOnce() -> T + Send + 'static,
) -> Result<T, String> {
    let (tx, rx) = oneshot::channel();
    enqueue(move || {
        let _ = tx.send(run());
    })?;
    rx.await.map_err(|_| "workspace storage unavailable".into())
}

pub fn rpc(method: &str, params: Value) -> Result<Value, String> {
    let reply = PtiloBackend::dispatch_json_sync(method.into(), params.to_string());
    decode(method, &reply)
}

pub fn decode(method: &str, reply: &str) -> Result<Value, String> {
    let value: Value = serde_json::from_str(reply).map_err(|e| format!("{method}: {e}"))?;
    if value["ok"] == false {
        let message = value["error"]["message"]
            .as_str()
            .or_else(|| value["message"].as_str())
            .unwrap_or("storage error");
        return Err(format!("{method}: {message}"));
    }
    match value.get("ok") {
        Some(Value::Bool(true)) => value
            .get("data")
            .cloned()
            .ok_or_else(|| format!("{method}: missing data")),
        None if value.is_object() => Ok(value),
        _ => Err(format!("{method}: malformed reply")),
    }
}

fn write(account: i64, state: &Option<Value>) -> Result<(), String> {
    let (method, params) = match state {
        Some(state) => ("bubbles.save", json!({"accountId":account,"state":state})),
        None => ("bubbles.clear", json!({"accountId":account})),
    };
    let reply = rpc(method, params)?;
    if reply["accountId"] != account
        || match state {
            Some(_) => reply["saved"] != true,
            None => !reply["cleared"].is_boolean(),
        }
    {
        return Err(format!("{method}: missing acknowledgement"));
    }
    Ok(())
}

// Read and update the retry slot only on the FIFO worker. A successful later
// snapshot supersedes any previous failure, including a failed clear.
#[derive(Clone)]
pub struct Writer {
    failed: Arc<Mutex<Option<Option<Value>>>>,
    latest: Arc<(Mutex<u64>, Condvar)>,
    debounce: Duration,
    sink: fn(i64, &Option<Value>) -> Result<(), String>,
}

impl Default for Writer {
    fn default() -> Self {
        Self {
            failed: Default::default(),
            latest: Default::default(),
            debounce: Duration::from_millis(600),
            sink: write,
        }
    }
}

impl Writer {
    // Flutter waits 600 ms after the last edit. Wake a superseded write
    // immediately, keeping database work and waits off the UI thread.
    pub fn schedule(&self) -> (u64, Instant) {
        let (lock, wake) = &*self.latest;
        let mut n = lock.lock().unwrap_or_else(|e| e.into_inner());
        *n = n.wrapping_add(1);
        wake.notify_one();
        (*n, Instant::now() + self.debounce)
    }

    pub fn scheduled(&self, ticket: (u64, Instant), account: i64, state: Option<Value>) -> HostAck {
        if state.is_some() && !self.debounce.is_zero() {
            let (lock, wake) = &*self.latest;
            let latest = lock.lock().unwrap_or_else(|e| e.into_inner());
            let (current, _) = wake
                .wait_timeout_while(
                    latest,
                    ticket.1.saturating_duration_since(Instant::now()),
                    |n| *n == ticket.0,
                )
                .unwrap_or_else(|e| e.into_inner());
            if *current != ticket.0 {
                return HostAck::Ok;
            }
        }
        self.submit(account, state)
    }

    pub fn suspend(&self) -> Result<(), String> {
        self.schedule();
        let failed = self.failed.clone();
        enqueue(move || *failed.lock().unwrap_or_else(|e| e.into_inner()) = None)
    }

    fn submit(&self, account: i64, state: Option<Value>) -> HostAck {
        let result = (self.sink)(account, &state);
        *self.failed.lock().unwrap_or_else(|e| e.into_inner()) = result.is_err().then_some(state);
        match result {
            Ok(()) => HostAck::Ok,
            Err(message) => HostAck::Failed { message },
        }
    }

    pub fn retry(&self, account: i64) -> Option<HostAck> {
        let state = self
            .failed
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .take()?;
        Some(self.submit(account, state))
    }

    #[cfg(test)]
    pub fn mock(sink: fn(i64, &Option<Value>) -> Result<(), String>) -> Self {
        Self {
            sink,
            debounce: Duration::ZERO,
            ..Default::default()
        }
    }
}

#[test]
fn newer_snapshot_and_disabled_restore_invalidate_queued_saves() {
    let writer = Writer {
        sink: |_, _| panic!("obsolete snapshot reached storage"),
        ..Default::default()
    };
    let a = writer.schedule();
    let b = writer.schedule();
    assert_eq!(writer.scheduled(a, 3, Some(json!({}))), HostAck::Ok);
    writer.suspend().unwrap();
    assert_eq!(writer.scheduled(b, 3, Some(json!({}))), HostAck::Ok);
}

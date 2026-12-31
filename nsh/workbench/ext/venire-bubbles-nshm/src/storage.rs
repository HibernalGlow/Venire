//! A single FIFO shared by all handles orders writes, clears and subsequent reads.
//! Database work never holds the engine registry lock.
use serde_json::{Value, json};
use std::sync::{LazyLock, mpsc};
use tokio::sync::oneshot;
use venire_ptilo_native::PtiloBackend;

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
    Ok(value.get("data").cloned().unwrap_or(value))
}

pub fn write(account: i64, state: Option<Value>) -> Result<(), String> {
    let (method, params) = match state {
        Some(state) => ("bubbles.save", json!({"accountId":account,"state":state})),
        None => ("bubbles.clear", json!({"accountId":account})),
    };
    rpc(method, params).map(|_| ())
}

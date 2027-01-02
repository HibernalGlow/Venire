use serde_json::Value;
use std::sync::Mutex;
use venire_state_core::domain::{bubbles::gesture::Island, rossi_pages::PagesEvent};
use venire_state_core::{Revisioned, VenireEvent, VenireStateRuntime};

// The workbench has one pointer owner. Sampling must not serialize the whole
// strip or issue a Crux revision until an actual gesture command is committed.
fn island<W: std::ops::Deref<Target = VenireStateRuntime>>(
    write: impl FnOnce() -> W,
    input: &Value,
) -> Result<String, String> {
    static POINTER: Mutex<Option<(String, Island)>> = Mutex::new(None);
    let owner = input["owner"].as_str().ok_or("missing island owner")?;
    let mut pointer = POINTER.lock().unwrap_or_else(|e| e.into_inner());
    let idle = r#"{"claimed":false,"progress":0}"#.to_string();
    if input["sample"].is_null() {
        *pointer = Some((owner.into(), Island::default()));
        return Ok(idle);
    }
    let Some((id, gesture)) = pointer.as_mut() else {
        return Ok(idle);
    };
    if id != owner {
        return Ok(idle);
    }
    let sample = serde_json::from_value(input["sample"].clone()).map_err(|e| e.to_string())?;
    let mut feedback = gesture.sample(sample, owner);
    if input["sample"]["release"] == true {
        *pointer = None;
    }
    drop(pointer);
    let mut reply = serde_json::json!(feedback);
    if let Some(event) = feedback.command.take() {
        let runtime = write();
        if runtime
            .view_domain("rossi_pages")
            .data
            .rossi_pages
            .and_then(|pages| pages.floating)
            .as_deref()
            == Some(owner)
        {
            runtime
                .dispatch(VenireEvent::RossiPages(PagesEvent::Bubble {
                    event: Box::new(event),
                }))
                .map_err(|e| e.to_string())?;
            reply["changed"] = Value::Bool(true);
        }
    }
    Ok(reply.to_string())
}

pub(super) fn facade(raw: &str) -> Result<String, String> {
    handle(raw, crate::read_runtime, crate::write_runtime)
}

#[cfg(test)]
fn request(runtime: &VenireStateRuntime, raw: &str) -> Result<String, String> {
    handle(raw, || runtime, || runtime)
}

fn handle<R, W>(
    raw: &str,
    read: impl FnOnce() -> R,
    write: impl FnOnce() -> W,
) -> Result<String, String>
where
    R: std::ops::Deref<Target = VenireStateRuntime>,
    W: std::ops::Deref<Target = VenireStateRuntime>,
{
    let input: Value = crate::wire::decode(raw)?;
    let snapshot = match input["op"].as_str() {
        Some("view") => read().view_domain("rossi_pages"),
        Some("island") => return island(write, &input),
        Some("route") => {
            let id = input["id"].as_str().ok_or("missing page id")?;
            let route = read().rossi_page_route(id).ok_or("unknown Rossi page")?;
            return Ok(crate::wire::encode(&route));
        }
        op => {
            let checkpoint = op == Some("checkpoint");
            let event = serde_json::from_value(input).map_err(|e| e.to_string())?;
            let runtime = write();
            let revision = runtime
                .dispatch(VenireEvent::RossiPages(event))
                .map_err(|e| e.to_string())?;
            if checkpoint {
                drop(runtime);
                return Ok(crate::wire::encode(
                    &serde_json::json!({"revision":revision}),
                ));
            }
            runtime.view_domain("rossi_pages")
        }
    };
    Ok(crate::wire::encode(&Revisioned::new(
        snapshot.revision,
        snapshot.data.rossi_pages,
    )))
}

#[test]
fn rossi_pages_round_trip_only_reads_the_requested_action() {
    let rt = VenireStateRuntime::buffered();
    let result = request(&rt,r#"{"op":"open","pluginId":"one","title":"Ranking","route":{"kind":"shortcut","action":{"type":"openComicList","payload":{"scene":{"fnPath":"rank"}}}}}"#).unwrap();
    assert!(!result.contains("fnPath"));
    let view: Value = serde_json::from_str(&result).unwrap();
    assert_eq!(view["data"]["tabs"][0]["badge"], "ranking");
    let id = &view["data"]["active"];
    let call = |op: &str| {
        let input = serde_json::json!({"op":op,"id":id}).to_string();
        serde_json::from_str::<Value>(&request(&rt, &input).unwrap()).unwrap()
    };
    assert_eq!(
        call("route")["action"]["payload"]["scene"]["fnPath"],
        "rank"
    );
    assert_eq!(&call("detach")["data"]["floating"], id);
    assert_eq!(&call("dock")["data"]["active"], id);
    call("close");
    assert!(rt.rossi_page_route(id.as_str().unwrap()).is_none());
}

#[test]
fn rossi_pages_direct_home_entries_stay_independent() {
    use serde_json::json;
    let rt = VenireStateRuntime::buffered();
    let send = |event: Value| {
        let raw = request(&rt, &event.to_string()).unwrap();
        serde_json::from_str::<Value>(&raw).unwrap()
    };
    let mut ids = std::collections::HashSet::new();
    for (source, route) in [
        ("", json!({"kind":"manage"})),
        ("", json!({"kind":"search","keyword":""})),
        ("one", json!({"kind":"settings"})),
        (
            "one",
            json!({"kind":"comic","comicId":"42","externArgs":{"part":1},"cover":null}),
        ),
        ("one", json!({"kind":"bundle","tabId":"latest"})),
        ("one", json!({"kind":"bundle","tabId":"latest"})),
    ] {
        send(json!({"op":"home"}));
        let view = send(json!({"op":"open","pluginId":source,"title":"Title","route":route}));
        let id = &view["data"]["active"];
        assert!(ids.insert(id.as_str().unwrap().to_owned()));
        assert_eq!(view["data"]["tabs"].as_array().unwrap().len(), ids.len());
        assert_eq!(send(json!({"op":"route","id":id}))["kind"], route["kind"]);
    }
    let reconciled = send(json!({"op":"reconcile","enabled":[]}));
    assert_eq!(reconciled["data"]["tabs"].as_array().unwrap().len(), 2);
    assert!(reconciled["data"]["active"].is_null());
}

#[test]
fn suspended_reader_retains_its_cursor_without_a_book_tab() {
    use serde_json::json;
    let rt = VenireStateRuntime::buffered();
    let send = |event: Value| {
        let raw = request(&rt, &event.to_string()).unwrap();
        serde_json::from_str::<Value>(&raw).unwrap()["data"].clone()
    };
    let ticket = send(json!({"op":"beginReading"}))["readerTicket"].clone();
    assert_eq!(
        send(json!({"op":"startReader","ticket":ticket,"title":"A"}))["readerActive"],
        true
    );
    let saved = send(json!({"op":"suspendReader","page":42}));
    assert_eq!(saved["readerActive"], false);
    let page = send(
        json!({"op":"open","pluginId":"x","title":"B","route":{"kind":"comic","comicId":"b"}}),
    );
    let resumed = send(json!({"op":"resumeReader"}));
    assert_eq!(resumed["readerPage"], 42);
    assert_eq!(resumed["readerTitle"], "A");
    assert_eq!(send(json!({"op":"back"}))["active"], page["active"]);
}

#[test]
fn rossi_shell_bar_island_and_history_share_one_page_owner() {
    use serde_json::json;
    let rt = VenireStateRuntime::buffered();
    let call =
        |e: Value| serde_json::from_str::<Value>(&request(&rt, &e.to_string()).unwrap()).unwrap();
    let control = |event: Value| call(json!({"op":"bubble","event":event}))["data"].clone();
    let detach = |name: &str| {
        let id = call(json!({"op":"open","pluginId":"site","title":name,"route":{"kind":"comic","comicId":name}}))["data"]["active"].clone();
        let page = call(json!({"op":"detach","id":id}));
        assert_eq!(page["data"]["floating"], id);
        id
    };
    let extras = ["c", "d", "e", "f"].map(detach);
    let first = detach("a");
    let second = detach("b");
    control(json!({"op":"selectWorkspace","workspaceId":first}));
    control(json!({"op":"selectWorkspace","workspaceId":second}));
    assert_eq!(
        control(json!({"op":"toggleBarExpanded"}))["barState"],
        "expanded"
    );
    assert_eq!(
        control(json!({"op":"toggleOverflow"}))["overflowOpen"],
        true
    );
    let back = || control(json!({"op":"navigateBackInWorkspace"}));
    assert_eq!(back()["overflowOpen"], false);
    assert_eq!(back()["barState"], "collapsed");
    assert_eq!(back()["floating"], first);
    for id in extras {
        control(json!({"op":"dismissWorkspace","workspaceId":id}));
    }
    assert_eq!(
        control(json!({"op":"setWindowMode","mode":"collapsed"}))["floating"],
        Value::Null
    );
    assert_eq!(
        control(json!({"op":"setBarState","state":"stashed"}))["barState"],
        "stashed"
    );
    assert_eq!(
        control(json!({"op":"selectWorkspace","workspaceId":second}))["floating"],
        second
    );
    let gesture = |owner: &Value, x: i32, y: i32, release: bool| {
        call(
            json!({"op":"island","owner":owner,"sample":{"dx":x,"dy":y,"vx":0,"vy":0,"release":release}}),
        )
    };
    call(json!({"op":"island","owner":second}));
    assert_eq!(gesture(&second, -32, 0, false)["changed"], true);
    assert_eq!(
        rt.view().data.rossi_pages.floating.as_deref(),
        first.as_str()
    );
    gesture(&second, 0, -80, true);
    assert_eq!(rt.view().data.rossi_pages.bubbles.len(), 2);
    call(json!({"op":"island","owner":first}));
    assert_eq!(gesture(&first, 0, -80, true)["changed"], true);
    assert!(rt.rossi_page_route(first.as_str().unwrap()).is_none());
    let docked = call(json!({"op":"dock","id":second}));
    assert_eq!(docked["data"]["active"], second);
    assert_eq!(docked["data"]["bubbles"], json!([]));
    let before = rt.view().revision;
    assert!(
        request(
            &rt,
            r#"{"op":"bubble","event":{"op":"openTagSearch","tag":"foreign"}}"#
        )
        .is_err()
    );
    assert_eq!(rt.view().revision, before);
}

#[test]
fn feed_checkpoint_is_revisioned_and_background_scroll_cannot_erase_it() {
    use serde_json::json;
    let rt = VenireStateRuntime::buffered();
    let send = |event: Value| {
        serde_json::from_str::<Value>(&request(&rt, &event.to_string()).unwrap()).unwrap()
    };
    let opened =
        send(json!({"op":"open","pluginId":"one","title":"Ranking","route":{"kind":"bundle"}}));
    let id = &opened["data"]["active"];
    let save = |first, y| {
        send(json!({"op":"checkpoint","id":id,"position":{
            "first":first,"last":4,"y":y,"height":5000,"width":800,
            "anchor":if y>0 {json!({"key":"breeze:a:42","inset":100})} else {Value::Null}
        }}))
    };
    let saved = save(3, 2300);
    assert!(saved.get("data").is_none());
    assert_eq!(save(3, 2300), saved);
    let hidden = send(json!({"op":"home"}));
    assert_eq!(save(3, 0)["revision"], hidden["revision"]);
    let bad = json!({"op":"checkpoint","id":id,"position":{
        "first":5,"last":4,"y":20,"height":5000,"width":800
    }});
    assert!(request(&rt, &bad.to_string()).is_err());
    assert_eq!(send(json!({"op":"view"})), hidden);
    let restored = send(json!({"op":"select","id":id}));
    assert_eq!(restored["data"]["tabs"][0]["position"]["y"], 2300);
    assert_eq!(
        restored["data"]["tabs"][0]["position"]["anchor"]["key"],
        "breeze:a:42"
    );
}

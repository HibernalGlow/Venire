use super::*;
use crate::{VenireEvent, VenireStateRuntime};
use serde_json::json;

fn send(rt: &VenireStateRuntime, raw: Value) -> u64 {
    rt.dispatch(VenireEvent::Bubbles(serde_json::from_value(raw).unwrap()))
        .unwrap()
}

#[test]
fn restore_sparse_ids_and_preserve_extension_fields_without_leaking_them() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"restore","state":{"state":{"version":42,"workspaces":[
        {"workspaceId":"ws-2","kind":"artist","artistId":"77","opaque":[1,2],"localDetailStack":["i:1"]},
        {"workspaceId":"ws-2","kind":"artist"}],"selectedWorkspaceId":"ws-2","focusStack":["gone","ws-2"],"windowMode":"fullscreen","barState":"stashed"}}}),
    );
    assert!(rt.drain_host_buffer().is_empty());
    let view = rt.view().data.bubbles;
    assert_eq!(view.bar_state, BubbleBarVisualState::Stashed);
    assert_eq!(view.focus_stack, vec!["ws-2"]);
    assert_eq!(view.detail_id.as_deref(), Some("i:1"));
    assert!(!json!(view).to_string().contains("opaque"));
    send(
        &rt,
        json!({"op":"openArtist","artistId":"88","artistName":"B"}),
    );
    assert_ne!(rt.view().data.bubbles.workspaces[0].workspace_id, "ws-2");
    let effects = rt.drain_host_buffer();
    assert_eq!(effects.len(), 1);
    let HostOperation::PersistBubbles { state: Some(data) } = &effects[0].operation else {
        panic!()
    };
    assert_eq!(data["version"], 42);
    assert_eq!(data["workspaces"][1]["opaque"], json!([1, 2]));
    assert!(data["workspaces"][1].get("dormant").is_none());
}

#[test]
fn back_pops_one_layer_and_retains_search() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"openSpecialPanel","panelKind":"search","singleInstance":true}),
    );
    send(
        &rt,
        json!({"op":"openArtist","artistId":"1","artistName":"A"}),
    );
    send(
        &rt,
        json!({"op":"openLocalDetail","workspaceId":"ws-2","workId":"w"}),
    );
    assert_eq!(rt.view().data.bubbles.detail_id.as_deref(), Some("w"));
    send(&rt, json!({"op":"toggleBarExpanded"}));
    for expected in [Some("ws-2"), Some("ws-2"), Some("ws-1"), None] {
        send(&rt, json!({"op":"navigateBackInWorkspace"}));
        let v = rt.view().data.bubbles;
        assert_eq!(v.selected_workspace_id.as_deref(), expected);
        assert!(v.workspaces[1].mounted);
    }
    assert_eq!(
        rt.view().data.bubbles.window_mode,
        WorkspaceWindowMode::Collapsed
    );
}

#[test]
fn invalid_or_redundant_transitions_are_atomic() {
    let rt = VenireStateRuntime::buffered();
    let before = rt.view();
    assert!(
        rt.dispatch(VenireEvent::Bubbles(BubbleEvent::SelectWorkspace {
            workspace_id: "missing".into()
        }))
        .is_err()
    );
    send(&rt, json!({"op":"setBarState","state":"collapsed"}));
    assert_eq!(before, rt.view());
    assert!(rt.drain_host_buffer().is_empty());
}

#[test]
fn pressure_evicts_oldest_without_writing_runtime_flags() {
    let rt = VenireStateRuntime::buffered();
    for _ in 0..3 {
        send(
            &rt,
            json!({"op":"openArtist","artistId":"1","artistName":"A","forceNew":true}),
        );
    }
    rt.drain_host_buffer();
    send(
        &rt,
        json!({"op":"trimUnderMemoryPressure","memorySnapshot":{"usedBytes":92,"maxBytes":100}}),
    );
    let view = rt.view().data.bubbles;
    assert_eq!(view.live_workspace_count, 1);
    assert_eq!(view.workspaces[0].ordinal, Some(1));
    assert!(!view.workspaces[0].dormant);
    assert!(!view.workspaces[2].mounted);
    assert!(rt.drain_host_buffer().is_empty());
}

#[test]
fn tap_drag_reentry_and_directional_cycle() {
    use gesture::*;
    let mut s = Sample {
        edge: Edge::Down,
        dx: 0.,
        dy: 0.,
        elapsed_ms: 240.,
        in_drop_zone: true,
        was_dragging: false,
    };
    assert_eq!(classify(s), Feedback::Idle);
    s.dy = 4.;
    assert_eq!(classify(s), Feedback::OverDropZone);
    s.was_dragging = true;
    s.dy = 0.;
    assert_eq!(classify(s), Feedback::Dragging);
    s.in_drop_zone = false;
    s.dy = 64.;
    assert_eq!(classify(s), Feedback::OverDropZone);
    s.edge = Edge::Up;
    assert_eq!(classify(s), Feedback::Dragging);
    s.was_dragging = false;
    s.dx = 90.;
    assert_eq!(classify(s), Feedback::Previous);
}

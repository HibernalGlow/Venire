//! Export the actual Serde input and output types. Never link schema tooling into the shell.
use schemars::{JsonSchema, generate::SchemaSettings};
use serde_json::json;
use venire_state_nshm::*;

#[derive(JsonSchema)]
#[allow(dead_code)]
struct Inputs {
    event: StateEvent,
    command: StateCommand,
}

#[derive(JsonSchema)]
#[allow(dead_code)]
struct Outputs {
    snapshot: RevisionedViewModel,
    dispatch: DispatchResult,
    subscribe: SubscribeResult,
    delta: DeltaResult,
    execute: ExecuteResult,
}

fn main() {
    let inputs = SchemaSettings::draft07()
        .for_deserialize()
        .into_generator()
        .into_root_schema_for::<Inputs>();
    let outputs = SchemaSettings::draft07()
        .for_serialize()
        .into_generator()
        .into_root_schema_for::<Outputs>();
    let runtime = VenireStateRuntime::buffered();
    let initial = runtime.view();
    let input = VenireEvent::ArtistWorkspace(ArtistWorkspaceEvent::OpenArtist {
        source_id: "pixiv".into(),
        artist_id: "1".into(),
        display_name: "Example".into(),
    });
    runtime.dispatch(input.clone()).unwrap();
    let active = runtime.view();
    let delta = DeltaResult::Delta {
        cursor: format!("0:{}", active.revision),
        revision: active.revision,
        data: Box::new(runtime.delta_since(initial.revision).data),
    };
    println!(
        "{}",
        json!({ "inputs": inputs, "outputs": outputs, "initial": initial, "active": active, "input": input, "delta": delta })
    );
}

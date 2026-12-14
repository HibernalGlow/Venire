# Design

## Context

See `proposal.md` for motivation and scope. Current implementation already has a public QuickJS host contract (`VenireQjsPluginHost`) and a Rust `NativeSourceDriver`; both serve distinct plugin/source models and remain supported. Venire Rust cores are exposed to Flutter through generated FRB bindings, with native builds using `/Volumes/BOX/rossi-target`.

The Rutis Rust crate and a static Rust plugin were built for Android arm64 and iOS arm64 in an isolated probe. This verifies Rust target compilation and linking only. It does not verify a Flutter app, a Go archive, device execution, or runtime coexistence. The upstream rust2go README lists Linux, macOS, and Windows support. Android and iOS support remain unknown. The same README documents running with `GODEBUG=invalidptr=0,cgocheck=0` for its Go/Rust peer-pointer path, which requires a specific safety review before production use.

## Goals / Non-Goals

**Goals:**

- Give Rust plugins and Go modules one registration, dependency, invocation, cancellation, failure, and cleanup model.
- Keep plugin host implementation framework independent in `core/`, with app-level registration and generated FRB access.
- Build one Go runtime aggregate per host process and preserve a stable per-plugin capability identity above that aggregate.
- Make platform support evidence based, including signed mobile packaging and Android ABI selection.
- Preserve the existing QuickJS script ABI and native source routing while allowing a later, separately specified migration.

**Non-Goals:**

- Replacing or wrapping every existing QuickJS site script in Rutis.
- Shipping downloadable native plugin binaries on mobile.
- Supporting arbitrary user-authored native code, hot loading, or Go runtime replacement after installation.
- Making xsh the first product plugin. A later change can register xsh after the host and Go Hub pass platform gates.
- Replacing the existing Flutter to Rust FRB boundary with a new Dart FFI protocol.

## Decisions

### 1. Embed Rutis as the Rust lifecycle kernel

Add a framework independent `core/venire_plugin_host` crate that wraps Rutis APIs and exposes Venire-owned registration and error contracts. Keep Rutis un-forked initially. Rust-native plugins use Rutis plugin registration directly. A Venire wrapper owns stable plugin IDs, capability manifests, permissions, and the generated catalog.

Alternative considered: implement a new lifecycle engine in Venire. Rejected for the initial design because Rutis already provides dependency-gated activation, service registration, event handling, rollback, and cleanup. A focused wrapper also gives Venire a replacement seam if Rutis later proves insufficient.

### 2. Keep one Go Hub and adapt each Go plugin into the host lifecycle

`core_go/venire_go_hub` is one Go package graph and one Go runtime per host process. Its build-time registry composes Go modules into one archive or shared library. A Rust `GoHubDriver` owns the FFI boundary. Rust registers a Rutis adapter for each Go plugin manifest entry, so Rutis sees plugin identity and dependencies individually while all calls use the same Go runtime and serialized frame contract.

The Hub must expose bounded C ABI entry points for discovery, start, request, cancel, and stop. Every exported call recovers plugin panics into structured errors. A Go panic recovery boundary does not claim to contain runtime faults, process aborts, or memory corruption.

Alternative considered: one Rutis plugin representing the whole Go Hub. Rejected because it hides per-plugin dependency state, activation failures, and cleanup from the common host lifecycle. Alternative considered: one Go runtime per plugin. Rejected because Go c-archive/c-shared integration does not provide independent runtimes that can safely be linked repeatedly into one process.

### 3. Define a Venire-owned `PluginRuntimeDriver` seam

The driver contract carries versioned request and response frames, correlation IDs, plugin IDs, capability names, cancellation, event delivery, and structured errors. Rust owns serialization validation and applies per-plugin policy before dispatch. Drivers may implement the contract with Rust calls, a single in-process Go Hub, or a desktop-only Rutis process runtime when its behavior matches the same contract.

The host mounts one adapter per plugin into Rutis. The Go Hub is a shared transport/runtime service injected into those adapters. This keeps plugin dependency and cleanup semantics in Rutis while avoiding repeated Go runtime linkage.

Alternative considered: expose Rutis internal protocol types directly as the permanent Go ABI. Rejected because those types are not a Venire-owned compatibility contract and would couple the Go Hub to Rutis internals.

### 4. Evaluate rust2go before selecting it as the production bridge

Use rust2go as the first candidate for Cargo-driven Go archive compilation and asynchronous Rust/Go calls on its documented targets. Do not assume its builder or generated async bridge supports Android or iOS. The platform probe must compile the same minimal Hub through the actual Flutter/Rust build path for Android arm64 and iOS device/simulator targets. If rust2go cannot cover a target, evaluate a small Venire-owned C ABI adapter over the same Go Hub and frame protocol. Do not fork Rutis to solve Go code generation or platform toolchain gaps.

Cargo may orchestrate the build from `build.rs`, while Go, a C linker, the Android NDK, and Xcode toolchains remain build prerequisites. The build contract is one documented Cargo-driven command after prerequisites are installed, not a Go-free toolchain.

### 5. Package native code with the application

Android and iOS plugin code is compiled into or shipped inside the signed application package. The mobile host does not download native executables after installation. Android artifacts include only the ABI requested by the existing build configuration. Desktop release packaging may include the single Go Hub DLL where static linking is incompatible with the selected Windows toolchain.

Initial target plan, subject to build gates:

| Platform | Candidate Go artifact | Host integration | State |
| --- | --- | --- | --- |
| macOS | one `c-archive` | link into Rust host | proposed, unverified |
| Linux | one `c-archive` | link into Rust host | proposed, unverified |
| Android arm64 | one NDK-built `c-archive` | link into the packaged Rust library | unknown until build and device run |
| iOS device and simulator | one target-specific `c-archive` | link into the signed app's Rust library | unknown until build and device/simulator run |
| Windows MSVC | one `c-shared` Hub DLL | load the packaged DLL through an explicit host boundary | proposed, unverified |

### 6. Preserve QuickJS and NativeSource contracts

The new host does not change `VenireQjsPluginHost`, the Breeze JavaScript ABI, or `NativeSourceDriver`. QuickJS remains the sandbox for existing third-party site scripts. Credentials, Cookie values, host tokens, and database handles remain outside script arguments. A future migration of selected scripts requires its own compatibility and security evidence.

## Risks / Trade-offs

- [Risk] rust2go documents desktop targets only and may not generate or build its bridge for Android/iOS → [Mitigation] make target-specific compile and link probes a gate before adopting the crate; retain the Venire-owned frame ABI and evaluate a thin C ABI adapter if needed.
- [Risk] Go cgo and Rust/Flutter runtimes may contend over signals, threads, callbacks, or shutdown order → [Mitigation] run Android and iOS device/simulator stress tests covering callbacks, cancellation, repeated startup/shutdown, and Go runtime signals before product integration.
- [Risk] Go c-archive may not link with the default Windows MSVC toolchain → [Mitigation] test the Windows DLL path, dependency loading, signing, and shutdown behavior independently; do not call a DLL build equivalent to Rust static linkage.
- [Risk] `build.rs` can hide toolchain requirements and harm reproducible builds → [Mitigation] pin Go and bridge versions, emit precise rerun directives, write outputs only under Cargo `OUT_DIR`, and document required SDK/linker prerequisites.
- [Risk] `rust2go` documents disabling Go `invalidptr` and `cgocheck` checks for its peer-pointer path, which may weaken runtime diagnostics across the process → [Mitigation] inspect the exact generated/cgo path and Go versions, require a written safety case and stress evidence, and select the C ABI fallback if the required setting is unacceptable.
- [Risk] Rutis API or Tokio runtime assumptions may conflict with FRB initialization or app lifecycle → [Mitigation] keep Rutis behind the host crate and test create/use/shutdown through the actual generated FRB path on each host family.
- [Risk] Go `recover` cannot contain fatal runtime errors or arbitrary native faults → [Mitigation] constrain the Hub ABI, validate all frame lengths and versions, and report the containment boundary accurately.

## Migration Plan

1. Prove the Rust-only Rutis host and one Rust plugin on macOS through a minimal test crate.
2. Prove one Go Hub request/response and cancellation through the selected bridge on macOS. Keep the Hub to a single Go archive/runtime.
3. Prove Android arm64 and iOS device/simulator archive builds, final application linkage, FRB calls, shutdown, and stress behavior before declaring either mobile target supported.
4. Prove Linux and Windows packaging, including the Windows Hub DLL loading and error path.
5. Register a first real Go module only after generic host and target gates pass. Keep xsh integration and QuickJS migration as separate changes.

Rollback removes the new plugin catalog and host registration and restores direct calls to existing Rust or QuickJS paths. No existing plugin package or user data is migrated in the initial release.

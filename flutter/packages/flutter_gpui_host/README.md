# flutter_gpui_host

Embed [GPUI](https://www.gpui.rs/) views inside Flutter macOS applications with **zero-copy IOSurface Metal textures** and **native AppKit input/IME/focus**.

## Architecture

Traditional desktop embedding forces a tradeoff:
- **PlatformView-only**: breaks Flutter clipping, rounded cards, and overlay z-order.
- **Texture-only**: requires reimplementing pointer routing, focus, keyboard shortcuts, drag-and-drop, and CJK IME in Dart.

`flutter_gpui_host` decouples **rendering** from **input**:
1. **Rendering (`FlutterTexture` + `IOSurface`)**: The Swift host allocates up to 3 `CVPixelBuffer`s per size via `CVPixelBufferPool`, wraps them with `CVMetalTextureCache`, and hands the `MTLTexture` to GPUI's `MetalRenderer`. GPUI encodes an uncommitted `MTLCommandBuffer`; the host installs `addCompletedHandler`, commits, and notifies Flutter once the GPU finishes.
2. **Input (Transparent `AppKitView`)**: GPUI's child `GPUIView` sits as a transparent `NSView` inside Flutter's platform view slot, keeping mouse events, keyboard shortcuts, focus, and IME native to AppKit.
3. **Demand-driven & Resilient**: No idle polling or second `CVDisplayLink`. Frames are scheduled only when GPUI calls `wake`, capped at 60 fps, discarded on window occlusion, guarded by a `generation` epoch against stale resize completions, and automatically fall back to direct `CAMetalLayer` presentation after 4 consecutive offscreen failures.

## Repository Layout

- `packages/flutter_gpui_host/`: Thin Flutter macOS host plugin (`GpuiView`, `GpuiViewController`, `GpuiHostPlugin`, `GpuiAppleFramePool`).
- `rust/gpui_flutter_host/`: Generic Rust `cdylib` runtime bridge (`GpuiHostView` trait + `export_gpui_host_view!` macro).
- `patches/zed/`: Minimal, self-contained patches against Zed's `gpui_apple`, `gpui_macos`, and `gpui_platform` (no vendored Zed tree):
  - `metal_target.rs`: `MetalRenderer::encode_host_frame` into an external BGRA8 `MTLTexture`.
  - `host_frame.rs`: `gpui_host_{next_target,bind,frame}` C ABI hooks.
  - `macos.patch`: `MacPlatform::new_embedded()`, `gpui_platform::embedded_macos()`, child-view `convertPoint:fromView:` event coordinates.
  - `window.patch`: `MacWindow::open_embedded()` and host-driven frame submission.
- `scripts/`: macOS universal packaging (`lipo`, `@rpath`, `codesign`) and ABI verification helpers.

## C ABI Contract (Main-Thread Only)

Exported by `gpui_macos` (`host_frame.rs`, statically linked into your `.dylib`):
```c
void  gpui_host_next_target(bool host_target);
void  gpui_host_bind(void* native_view, int64_t view_id, void (*wake_cb)(int64_t));
void* gpui_host_frame(void* native_view, void* metal_texture, bool force); // +1 retained MTLCommandBuffer*
```

Exported by your Rust view crate via `export_gpui_host_view!`:
```c
typedef void (*GpuiHostEventCallback)(int64_t view_id, const char* event_json);

void* gpui_host_create(int64_t view_id, const char* params_json, GpuiHostEventCallback cb, void** out_view);
bool  gpui_host_command(void* handle, const char* cmd_json);
void  gpui_host_broadcast(const char* payload_json); // optional
void  gpui_host_drop(void* handle);
```

## Quick Start (macOS)

1. **Patch GPUI & build your `.dylib`**:
   Apply `patches/zed/*.patch` and copy `metal_target.rs` / `host_frame.rs` into your pinned Zed checkout, implement `GpuiHostView`, and export symbols with `gpui_flutter_host::export_gpui_host_view!(MyView, assets = MyAssets)`.
2. **Bundle the `.dylib` into your `.app/Contents/Frameworks/`**:
   Use `scripts/package_macos.sh` to set `@rpath/libyour_view.dylib` and codesign.
3. **Register in your Flutter macOS Runner**:
   ```swift
   import flutter_gpui_host

   GpuiHostPlugin.register(
     engine: flutterViewController.engine,
     viewType: "my_app/gpui",
     config: GpuiLibraryConfig(libraryName: "libmy_gpui_view.dylib")
   )
   ```
4. **Mount in Dart**:
   ```dart
   GpuiView(
     viewType: 'my_app/gpui',
     controller: controller,
     creationParams: {'initial': 'hello'},
     onEvent: (event) => debugPrint('$event'),
   )
   ```

## Current Scope & Limitations

- **macOS only** (`arm64` / `x86_64`). Windows (D3D11 + DXGI shared handle) and Linux (Vulkan/DMA-BUF) are not implemented yet.
- **Process-lived runtime**: GPUI registers Objective-C classes globally on load, so the `.dylib` stays loaded for the process lifetime and all embedded views share one GPUI runtime.
- **Upstream GPUI patches**: `macos.patch` and `window.patch` target a pinned Zed commit and must be rebased when upgrading GPUI.

## License

Apache-2.0. When distributing binaries linked against GPUI, retain Zed's `LICENSE-APACHE` notice.

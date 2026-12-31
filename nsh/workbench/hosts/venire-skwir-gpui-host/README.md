# `venire-skwir-gpui-host`

同进程 **NSH `0.11.1` + Skwir GPUI Fast** 桌面宿主：共享同一份 `gpui-fast` (`0.1.25`，与 `venire-gpui-host` 统一 patch 到 `quill/third_party/gpui-fast`)，并将 `vendor/rossi/rust/wulfperl` 的 `skwir-*` 依赖统一 patch 到本地 `Wulfperl/vendor/skwir`（单份 `skwir-core`）。`with-full` 包含小说模块，与 `with-app-all` 一样默认使用 `quill_stub`。额外启用 `with-quill` 才会编译 Quill 并注册 `NativeComponent("dev.venire/quill")`。

- **启用后，Skwir 与 Quill 同进程运行**。Breeze 的 QuickJS 通过独立动态库加载，避免与 NSH 运行时冲突。
- **与 `WulfperlSkwirTabView.tsx` 零改动对接**：`SkwirNative.available()` 返回 `true`、`dylib_path()` 返回 `""`，复用现有 `dev.venire/skwir` prop / command / event 契约。
- **不影响现有 `venire-gpui-host`（`gpui-fast`）**、AppKit、Android、iOS、Web、TUI 任何宿主。
- **NSH Taskfile 统一将构建产物输出至 `nsh/workbench/target`**，与 Breeze、NSH workbench 和其他 host 共用内置盘 Cargo target。

## 用法
```bash
# NSH hosts share the internal workbench Cargo target.
export CARGO_TARGET_DIR=nsh/workbench/target

# 只编译并缓存 Skwir GPUI 宿主，跳过 Quill，不启动服务或窗口
task build:nsh NSH_QUILL=0

# 直启（自动编译 + 拉起 dev server + 启动带内嵌 Skwir 的 GPUI 窗口）
task nsh NSH_TARGET=gpui-skwir

# 同时内嵌 Quill
task nsh NSH_TARGET=gpui-skwir NSH_QUILL=1

# 查看已启用的 feature 列表
nsh/workbench/target/debug/venire-skwir-gpui-host --print-features

# 完整 App.tsx 扩展 + 内嵌 Skwir
cargo run --manifest-path nsh/workbench/hosts/venire-skwir-gpui-host/Cargo.toml --features with-full -- --dev-server ws://127.0.0.1:8791/ws --app-id io.github.hibernalglow.venire
```

# `venire-skwir-gpui-host`

同进程 **NSH `0.11.1` + Skwir GPUI** 桌面宿主：共享同一份 GPUI 实例（来自 `Wulfperl/vendor/skwir/vendor/zed/crates/gpui{,_platform}` 与已升级到 `0.11.1` 的 `Wulfperl/embed/vendor/nsh-platform-gpui`），将完整的 `skwir-ui::embed::mount_embedded_shell` 注册为 `NativeComponent("dev.venire/skwir")`。

- **零 `dlopen` / 零 `libvenire_skwir_view.dylib` / 零 `nsh-platform-macos`**
- **与 `WulfperlSkwirTabView.tsx` 零改动对接**：`SkwirNative.available()` 返回 `true`、`dylib_path()` 返回 `""`，复用现有 `dev.venire/skwir` prop / command / event 契约。
- **不影响现有 `venire-gpui-host`（`gpui-fast`）**、AppKit、Android、iOS、Web、TUI 任何宿主。
- **NSH Taskfile 统一将构建产物输出至 `nsh/workbench/target`**，与 Breeze、NSH workbench 和其他 host 共用内置盘 Cargo target。

## 用法
```bash
# NSH hosts share the internal workbench Cargo target.
export CARGO_TARGET_DIR=nsh/workbench/target

# 直启（自动编译 + 拉起 dev server + 启动带内嵌 Skwir 的 GPUI 窗口）
task nsh NSH_TARGET=gpui-skwir

# 查看已启用的 feature 列表
cargo run --manifest-path nsh/workbench/hosts/venire-skwir-gpui-host/Cargo.toml -- --print-features

# 完整 App.tsx 扩展 + 内嵌 Skwir
cargo run --manifest-path nsh/workbench/hosts/venire-skwir-gpui-host/Cargo.toml --features with-app-all -- --dev-server ws://127.0.0.1:8791/ws --app-id io.github.hibernalglow.venire
```

# `venire-gpui-host`

裁剪版 GPUI 开发宿主，用于绕开官方 `nsh-gpui-host` 硬编码开启的重型 Cargo features 与无条件静态链接的扩展。

## 已裁剪的 `nsh-platform-gpui` / `nsh-base` Features
默认关闭：`editor`、`math`、`plot`、`shader`、`term`、`highlight`、`rich-editor`、`emoji-picker`、`webview`、`updater`、`video`、`shot`。
默认保留：`dev`、`js`、`net`、`svg`、`websocket`。

## 可选扩展 Features
| Feature | 作用 |
| --- | --- |
| `default` (`with-m3`, `with-ptilo`, `with-wulfperl`) | 最轻宿主：仅含薄 `dlopen` 桥和 `nsh-m3`，不拉 `rossi-reader-engine`、`venire_state_core`、`venire_novel_core`、`nsh-platform-macos` |
| `with-app-all` | 运行完整 `nsh/workbench/App.tsx`（额外启用 `with-reader`、`with-state`；仍禁用重型 NSH feature、`venire-novel-nshm` 与 `nsh-platform-macos`） |
| `with-quill` | 按需内嵌 Quill（`task nsh NSH_TARGET=gpui-slim NSH_QUILL=1`）。默认及 `with-app-all`、`with-full` 使用 `quill_stub`。 |
| `with-novel` | 额外链接 `venire-novel-nshm`（仅测试使用） |
| `with-skwir-native` | 链接原版 `venire-skwir-native`（会拉入 `nsh-platform-macos`；默认使用零依赖 `skwir_stub`，固定返回 `available() = false`，杜绝误 `dlopen` 旧 dylib） |
| `with-shot` | 启用 `nsh-platform-gpui/shot` 截图测试能力 |

## 用法
```bash
# NSH hosts share the internal workbench Cargo target.
export CARGO_TARGET_DIR=nsh/workbench/target

# 仅启动最轻宿主，连接 dev server（一个终端先跑 nsh dev --server-only）
cargo run --manifest-path nsh/workbench/hosts/venire-gpui-host/Cargo.toml -- --dev-server ws://127.0.0.1:8790/ws

# 运行完整 App.tsx 所需扩展
cargo run --manifest-path nsh/workbench/hosts/venire-gpui-host/Cargo.toml --features with-app-all -- --dev-server ws://127.0.0.1:8790/ws --app-id io.github.hibernalglow.venire

# 查看已启用的 feature 列表
cargo run --manifest-path nsh/workbench/hosts/venire-gpui-host/Cargo.toml -- --print-features
```

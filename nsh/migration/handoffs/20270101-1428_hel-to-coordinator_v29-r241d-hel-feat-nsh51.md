---
id: 20270101-1428_hel-to-coordinator_v29-r241d-hel-feat-nsh51
from: hel-r241d
to: coordinator
task: NSH-51
type: handoff
status: open
created: 2027-01-01 14:28
---

# [V29-R241D-HEL-FEAT-NSH51] NSH-51 全量 Rust 单测清零（21/21 通过）+ Dart 兼容分析 + `nsh test` 离线链接阻塞定位

## 摘要

承接 `20270101-1145_hel-to-coordinator_v29-r239z-hel-nsh51.md`。本轮宿主机 `/System/Volumes/Data` 可用空间已由上轮 `116Mi` 恢复至 **`12Gi`**（98% 已用），因此通过独立 Paseo 会话与终端（`NSH-51 Settings Core & Parity Verification (R241D)` / `nsh51-verify`）完整补跑了上轮受 `os error 28` 阻断的全部 Rust 单测与 Dart 静态分析，并精确复现定位了 `nsh test` 的版本与离线链接阻塞点。

严格遵守边界：本轮未修改任何共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`），未 `git commit`，未触碰 Telegram / 远程浏览器 / Quill 会话。

## 实测命令、退出码与结果

| 命令（执行端） | 退出码 | 实测结果 |
| --- | ---: | --- |
| `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/System/Volumes/Data`: `460Gi` 总量 / `421Gi` 已用 / **`12Gi` 可用**（98%） |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test nsh51_settings_schema_undo -- --nocapture` (Paseo) | `0` | **5 passed; 0 failed**（`0.00s`） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test widget_board -- --nocapture` (Paseo) | `0` | **5 passed; 0 failed**（`0.02s`） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib settings_activity -- --nocapture` (Paseo) | `0` | **2 passed; 0 failed**（`0.01s`） |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib widget_ -- --nocapture` (Paseo) | `0` | **7 passed; 0 failed**（`0.01s`，上轮 `os error 28` 阻塞已解除） |
| `cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --offline --lib settings_core -- --nocapture` (Paseo) | `0` | **2 passed; 0 failed**（`0.00s`，上轮未执行项已通过） |
| `dart analyze flutter/packages/venire_settings_kit/lib/src/venire_setting_entry.dart` (Paseo) | `0` | **0 errors, 0 warnings**；仅 1 条既有 `info`：`package:flutter/material.dart` 在 Flutter 3.47+ 弃用（建议迁至 `package:material_ui/material_ui.dart`） |
| `grep -rnE "flutter_rust_bridge\|uniffi\|jni\|WidgetBuilder\|IconData\|Color\|tsx\|TSX\|nsh-m3" core/venire_state_core/src/domain/settings_*.rs core/venire_state_core/src/domain/undo_history.rs nsh/workbench/ext/venire-state-nshm/src/settings_core.rs` | `0` | **CLEAN**（仅 2 处 doc 注释提及架构规则，零 UI/FRB/TSX 依赖） |
| `wc -l nsh/workbench/App.tsx` | `0` | `711` 行（既有并行改动，超出 `AGENTS.md` `<= 600` 约束，本轮未触碰） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WidgetBoardShowcase.test.tsx` (Paseo) | `1` | 阻塞：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/.nsh/bin/nsh --version` (Paseo) | `0` | `nsh 0.12.0 (7b4d3a7)` |
| `/Users/glow/.nsh/bin/nsh test --target macos --offline WidgetBoardShowcase.test.tsx` (Paseo) | `1` | 版本校验通过并编译至最终链接阶段，阻塞于离线 `ort-sys` 缺少 ONNX Runtime 库：`Undefined symbols for architecture arm64: "_OrtGetApiBase"`（未设置 `ORT_LIB_PATH` 且 `--offline` 禁止下载） |

统一构建目标：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。  
注：NSH-51 全部 **5 组 Rust 测试套件共 21/21 通过**（`0 failed`）。

## 截图 / 四联图现状（严禁伪造 `VERIFIED`）

- **本轮新截图与 `compare_parity.py` 四联图：未产出**，因 `WidgetBoardShowcase.test.tsx` 被上述 `nsh 0.11.1` 版本不匹配及 `nsh 0.12.0` 离线 `ort-sys` 链接失败阻断。
- **既有参考原图与四联图（非本轮新产出，原样保留）**：
  - `nsh/migration/screenshots/group_widget_board/live/`
  - `nsh/migration/screenshots/group_widget_board/live/compare/bento-mobile-4panel.png`
  - `nsh/migration/screenshots/group_widget_board/live/compare/desktop-4panel.png`
  - `nsh/migration/screenshots/group_widget_board/live/compare/mobile-4panel.png`
  - `nsh/migration/screenshots/group_widget_board/live/compare/rail-desktop-4panel.png`
- **当前状态维持 `IMPLEMENTED_PARTIAL_VERIFIED`（未标为 `VERIFIED`）**。

## 明确阻塞与剩余步骤

1. **统一 `nsh` 工具链版本**：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh-m3` 要求 `nsh 0.12.0`（本机 `/Users/glow/.nsh/bin/nsh` 已是 `0.12.0 (7b4d3a7)`）。建议 coordinator 同步 `build/nsh/nsh-latest` 或在任务指令中改为 `~/.nsh/bin/nsh`。
2. **补齐离线 `ort-sys` / ONNX Runtime 链接依赖**：在 `nsh 0.12.0 --offline` 构建 `nsh-app-nsh-m3-4aa20876-describe` 时，`ort-sys` 无法解析 `_OrtGetApiBase`。本机仅在第三方 Node 包下检出 `/opt/homebrew/lib/node_modules/@deepseek-ai/dsh/node_modules/sherpa-onnx-darwin-arm64/libonnxruntime.dylib`（未贸然混用以免 ABI 不兼容）。需由 coordinator / 宿主机配置匹配版本的 `ORT_LIB_PATH`、`pkg-config` 或在可控网络下预拉取 ONNX Runtime 预编译包。
3. **解除上述链接阻塞后**：在 Paseo 终端重跑 `WidgetBoardShowcase.test.tsx`，采集同尺寸/同主题/同状态桌面与移动端原图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>` 输出四联图与实测 `MAE` / `Match(<=12)` 后再评估升级为 `VERIFIED`。
4. **提醒 `coordinator`**：`nsh/workbench/App.tsx` 当前 `711` 行（超 `AGENTS.md` `<= 600` 行约束，系既有并行改动）。

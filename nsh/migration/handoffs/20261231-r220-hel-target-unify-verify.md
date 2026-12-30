# V29-R220-HEL-TARGET-UNIFY-VERIFY 回执

- **任务**：Cargo target 统一为 `nsh/workbench/target` 复核闭环
- **状态**：`VERIFIED`（无提交）
- **时间**：2026-12-31T01:44+08:00
- **环境**：`glow-air`；`/Users/glow/.local/zeron-cli/zeron status` exit 0（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）；Cargo `1.101.0 (6b5fa4792 2026-12-16)`（`/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin/cargo`）。

## 1. Cargo 配置一致性核对

- 根 `.cargo/config.toml`：
  - `[build] target-dir = "nsh/workbench/target"`（已统一，未发现 `/Volumes/BOX/rossi-target`）
  - `rustc-wrapper = ""` 保留未改
  - `PKG_CONFIG_PATH_aarch64_linux_android` 与 `[net] git-fetch-with-cli = true` 保留未改
- `nsh/workbench/.cargo/config.toml`：
  - `[build] target-dir = "target"`（相对 `nsh/workbench/` 解析为 `<repo>/nsh/workbench/target`，与根配置一致）
  - `[profile.dev]` / `[profile.test]` 加速配置保留未改

## 2. `cargo metadata --no-deps --format-version 1` 实测

- 仓库根 `/Users/glow/Base/Code/Freya/Venire`：无 `Cargo.toml`，返回 exit 101（`error: could not find Cargo.toml in /Users/glow/Base/Code/Freya/Venire or any parent directory`）。
- `tools/quill`：目录仅含 `README.md` 与 `fork.lock`（无 `Cargo.toml`），返回 exit 101（`error: could not find Cargo.toml in /Users/glow/Base/Code/Freya/Venire/tools/quill or any parent directory`）。
- 仓库内实际 Rust crate 逐一实测（全部 exit 0，`target_directory` 均统一为 `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）：
  - `core/freya_core` → `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
  - `nsh/workbench/ext/venire-quill-native` → `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
  - `nsh/workbench/ext/venire-breeze-native` → `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
  - `nsh/workbench/ext/venire-ptilo-native` → `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
  - `nsh/workbench/ext/venire-wulfperl-native` → `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`

## 3. Quill 构建 README / 脚本核查

- `tools/quill/README.md`：无 `/Volumes/BOX/rossi-target` 残留，已使用 `export CARGO_TARGET_DIR="$PWD/nsh/workbench/target"`。
- 注：外部独立同级仓库 `/Users/glow/Base/Code/Freya/quill/.cargo/config.toml` 不在本次 Venire 仓库授权目录内，未读取或修改。

## 4. 自有源码/文档同步更新（排除 `vendor/`、`.nsh/`、`nsh/migration/ledger/`、`done_queue.jsonl`）

全仓扫描（同时排除历史 `.log`、`backlog/archive/`、`docs/performance/`、`docs/adr/` 历史记录与 Xcode `ephemeral/*.xcfilelist`）后，已更新以下活跃文件，将 `nsh/workbench/target` 设为默认或优先探测路径：

1. `flutter/packages/venire_window_chrome/hook/build.dart`：macOS `CARGO_TARGET_DIR` 默认值从 `'/Volumes/BOX/rossi-target'` 改为向上解析 `<repo>/nsh/workbench/target`（`_resolveUnifiedTargetDir()`）。
2. `flutter/modules/module_rossi/lib/module_rossi.dart`：更新注释中的缓存路径为 `nsh/workbench/target/native-assets-hook`。
3. `build/freya-qa/GATES.md`：G1 CHECK 参数从 `/Volumes/BOX/rossi-target/aarch64-apple-darwin/debug` 更新为 `nsh/workbench/target/aarch64-apple-darwin/debug`。
4. `bridges/ptilo_bridge/lib/src/ptilo_daemon_locator.dart`：在 `/Volumes/BOX/rossi-target` 之前优先探测 `nsh/workbench/target/{release,debug}`。
5. `flutter/packages/venire_novel_reader/lib/src/rust_novel_native.dart`：向上探测 `nsh/workbench/target/{release,debug}` 置于旧版 `/Volumes/BOX/rossi-target` 回退之前，并更新注释。
6. `flutter/packages/venire_workspace_bubbles/lib/src/rust_bubble_ffi_native.dart`：向上探测 `nsh/workbench/target/{release,debug}` 置于旧版 `/Volumes/BOX/rossi-target` 回退之前，并更新注释。
7. `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`：新增 `nsh/workbench/target/{release,debug}` 探测，优先于旧版 `/Volumes/BOX/rossi-target`。
8. `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`：新增 `nsh/workbench/target/{release,debug}` 探测，优先于旧版 `/Volumes/BOX/nsh-target` 与 `/Volumes/BOX/rossi-target`。

（`nsh/workbench/ext/venire-breeze-native/src/lib.rs` 原已优先探测 `nsh/workbench/target`，未改动。）

## 5. 保留未改的历史记录与外部边界

- `docs/adr/0021-retire-standalone-app-shells.md`、`docs/parity/reports/discover_search_slice_visual_parity.md`、`docs/performance/manga-translation-m4-2026-12-12/*`、`backlog/archive/**`、`backlog/tasks/*`、`build/**/*.log`、`nsh/migration/ptilo_ast/*.log`、`nsh/migration/screenshots/**` 为历史验收/迁移记录或生成日志，保留原貌不篡改。
- 未执行 `git commit`；未覆盖任何并行工作；未修改 `vendor/`、`.nsh/`、`nsh/migration/ledger/`、`done_queue.jsonl`。

## 6. 视觉对比说明

本卡为纯 Cargo 构建配置与路径统一复核任务，无 UI 变更，不涉及 Flutter/NSH 截图与 `compare_parity.py` 四联图。

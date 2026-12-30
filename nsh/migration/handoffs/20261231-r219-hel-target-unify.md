# V29-R219-HEL-TARGET-UNIFY: Cargo target 目录统一为 `nsh/workbench/target`

- 日期：2026-12-31
- 执行端：glow-air
- 状态：PARTIAL（配置、脚本与自有文档已完成统一；`cargo metadata` 在当前受限沙盒内因无法访问 `/Users/glow/.rustup` 被阻断，待宿主终端补跑核验，未标为 `VERIFIED`）

## 1. 核心配置修改

- `.cargo/config.toml`：
  - `[build] target-dir` 从 `"/Volumes/BOX/rossi-target"` 改为 `"nsh/workbench/target"`（相对仓库根解析）。
  - 保留 `rustc-wrapper = ""`、`[env] PKG_CONFIG_PATH_aarch64_linux_android`、`[net] git-fetch-with-cli = true`。
- `nsh/workbench/.cargo/config.toml`：
  - 保持 `[build] target-dir = "target"`（相对 `nsh/workbench/` 解析，与根 `.cargo/config.toml` 绝对路径一致，均为 `<repo>/nsh/workbench/target`）。
  - 统一顶部注释，去掉旧 `/Volumes/BOX/rossi-target` 描述。

## 2. 同步更新的自有文档、脚本与 Skills

| 文件 | 修改内容 |
| --- | --- |
| `Taskfile.yml` | 顶部注释、全局 `env.CARGO_TARGET_DIR`、`rust:rossi`/`rust:ptilo`/`cli:build` 描述及 `logs` 回退路径统一改为 `{{.ROOT_DIR}}/nsh/workbench/target`（保留已有并行未提交改动） |
| `README.md` | 更新默认 Rust 构建缓存说明为 `nsh/workbench/target` |
| `docs/ARCHITECTURE.md` | 更新 `bridges/flutter_frb` 与共享构建缓存说明 |
| `docs/adr/0002-core-flutter-separation-and-rust-first.md` | 更新 Rust 缓存路径为 `nsh/workbench/target` |
| `docs/adr/0002-ptilo-core-bridge-and-storage.md` | 更新 Rust 缓存路径为 `nsh/workbench/target` |
| `docs/adr/0003-per-module-vendor-and-upstream-sync.md` | 更新 `vendor/rossi` 共享缓存说明 |
| `docs/adr/0006-parity-and-verification-gates.md` | 更新 Gate 1 缓存路径 |
| `docs/adr/0017-composable-rust-cli-architecture.md` | 更新全仓 `CARGO_TARGET_DIR` |
| `docs/adr/0018-ptilo-rustification-and-dual-bindings.md` | 更新共享构建缓存与 `CARGO_TARGET_DIR` |
| `docs/adr/0031-unified-rust-go-native-plugin-host.md` | 更新 Rust 缓存说明、探针临时目录与示例 `CARGO_TARGET_DIR` |
| `docs/adr/README.md` | 更新 ADR-0002 摘要 |
| `docs/PTILO_EXTERNAL_CAPABILITIES_PORTING.md` | 更新测试命令 `CARGO_TARGET_DIR` |
| `docs/handoff/PTILO_SINGLE_RUST_CONVERGENCE.md` | 更新动态库构建缓存说明 |
| `docs/design/manga-translation-pipeline.md` | 更新两处 `CARGO_TARGET_DIR` 示例 |
| `docs/venire_adrs_and_spec.md` | 更新两处 Rust 缓存说明 |
| `tools/ptilo_native/build_android.sh` | 默认 `CARGO_TARGET_DIR` 改为 `$repo/nsh/workbench/target` |
| `tools/ptilo_native/embed_macos.sh` | 默认 `CARGO_TARGET_DIR` 改为 `$repo/nsh/workbench/target` |
| `tools/ptilo_native/verify_persistence.sh` | 默认 `CARGO_TARGET_DIR` 改为 `$root/nsh/workbench/target` |
| `tools/ptilo_native/hmr_progress.py` | 默认 `CARGO_TARGET_DIR` 改为 `<repo>/nsh/workbench/target` |
| `tools/skwir/embed_macos.sh` | 默认 `CARGO_TARGET_DIR` 改为 `$root/nsh/workbench/target`（移除旧 `/Volumes/BOX` 分支） |
| `tools/skwir/package_standalone_dmg.sh` | 默认 `TARGET_DIR` 改为 `$ROOT/nsh/workbench/target`（移除旧 `/Volumes/BOX` 分支） |
| `tools/verify_plugin_host_mobile.py` | 默认 `CARGO_TARGET_DIR` 改为 `str(ROOT / "nsh/workbench/target")` |
| `tools/perf/rosier_parity/flutter_compare.py` | `LIB` 改为按 `CARGO_TARGET_DIR`（默认 `ROOT / "nsh/workbench/target"`）解析 |
| `nsh/README.md` | 更新 Rust 构建缓存说明 |
| `nsh/hosts/desktop-gpui/README.md` | 更新 Cargo target 说明 |
| `nsh/workbench/scripts/package_android_nsh.sh` | 更新注释与默认 `CARGO_TARGET_DIR` 为 `$REPO_ROOT/nsh/workbench/target` |
| `nsh/migration/tools/recapture_ui.py` | 更新 docstring 与 `--cargo-target-dir` 默认值为 `str(WORKBENCH_DIR / "target")` |
| `nsh/migration/tools/verify_nsh43_core_boundaries.py` | 更新默认 `CARGO_TARGET_DIR` 为 `str(repo_root / "nsh" / "workbench" / "target")` |
| `nsh/migration/tools/README_harness_template.md` | 更新 `export CARGO_TARGET_DIR` 示例 |
| `nsh/migration/ptilo_ast/README.md` | 更新 `export CARGO_TARGET_DIR` 示例 |
| `nsh/migration/ptilo_ast/lanes/A/capture.sh` | 更新默认 `CARGO_TARGET_DIR` |
| `nsh/migration/ptilo_ast/lanes/A/run_tests.sh` | 更新默认 `CARGO_TARGET_DIR` |
| `.agents/skills/flutter-to-nsh-migration/SKILL.md` | 更新 `CARGO_TARGET_DIR` 约定 |
| `.agents/skills/ptilo-flutter-to-nsh-ast/SKILL.md` | 更新 `export CARGO_TARGET_DIR` |
| `.agents/skills/ptilo-site-parity/references/qjs.md` | 更新 `PTILO_RUST_LIB` 示例路径 |
| `.agents/skills/venire-dev/references/build-and-migration.md` | 更新 Rust 构建缓存约定 |

## 3. 检查与排除边界

- `tools/quill/` 当前仅含 `README.md` 与 `fork.lock`（无 `Cargo.toml`）；`tools/quill/README.md` 已显式使用 `export CARGO_TARGET_DIR="$PWD/nsh/workbench/target"`，无 `/Volumes/BOX/rossi-target` 引用。
- 已按要求排除：`vendor/`、`.nsh/`、`nsh/migration/ledger/`、`done_queue.jsonl`、历史交接回执（`nsh/migration/handoffs/`）、归档变更（`backlog/archive/`）及历史性能记录（`docs/performance/`、`docs/parity/reports/`、`docs/adr/0021-retire-standalone-app-shells.md:36` 历史迁移记录）。
- 未删除任何既有已编译产物；未执行 `git commit`。
- **仍保留旧路径作为运行时探测回退的源码（未擅自删改，供调度者按需决定是否清理）**：
  - `bridges/ptilo_bridge/lib/src/ptilo_daemon_locator.dart:49,52`
  - `flutter/packages/venire_novel_reader/lib/src/rust_novel_native.dart:14,64,65`
  - `flutter/packages/venire_window_chrome/hook/build.dart:16`
  - `flutter/packages/venire_workspace_bubbles/lib/src/rust_bubble_ffi_native.dart:31,85,91,92`
  - `nsh/workbench/ext/venire-breeze-native/src/lib.rs:310,311`
  - `nsh/workbench/ext/venire-ptilo-native/src/lib.rs:275,276`
  - `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs:199,203`

## 4. `cargo metadata` 核验阻塞与待补跑命令

- 本机 `zeron status`：退出码 `0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。
- `zeron tool list`：退出码 `0`，但提示 `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`。
- 受限沙盒直接执行 `cargo metadata --no-deps --format-version 1`：
  - 默认环境：`rustup` 尝试向 `/Users/glow/.gemini/users/user1/.rustup` 下载 toolchain 并因无 DNS 失败；
  - 显式 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo`：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`，`ls /Users/glow/.rustup/toolchains/` 为 `Operation not permitted`。
  - 另查仓库根目录无 `Cargo.toml`、`tools/quill/` 无 `Cargo.toml`、`nsh/workbench/` 无 `Cargo.toml`；实测清单位于 `cli/Cargo.toml` 与 `core/*/Cargo.toml`。
- **宿主终端待补跑核验命令**：
  ```sh
  cargo metadata --no-deps --format-version 1 --manifest-path cli/Cargo.toml | python3 -c "import sys,json; print(json.load(sys.stdin)['target_directory'])"
  (cd tools/quill && cargo metadata --no-deps --format-version 1 --manifest-path ../../cli/Cargo.toml | python3 -c "import sys,json; print(json.load(sys.stdin)['target_directory'])")
  ```
  预期均输出 `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。

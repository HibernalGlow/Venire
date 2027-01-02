# V29-R243A-HEL-VERIFY-NSH10 Handoff — NSH-10 只读静态盘点（依赖边界、预编译 CLI 与零框架污染门禁）

- **Task**: `NSH-10` — `[Infra] 解除 reader-gpu-spike-native 依赖并用预编译 NSH CLI 验收`（ordinal: `10000`, milestone: `m-0`, dependencies: `[]`, status: `In Progress`）
- **Marker**: `[V29-R243A-HEL-VERIFY-NSH10]`
- **Date**: `2027-01-01T18:25-08:00`
- **Mode**: **纯只读静态盘点**（本机可用磁盘 `4.9Gi < 5Gi`，严格执行禁令：**未运行任何 Cargo/nsh 构建、`nsh test` 或截图采样**；未修改任何源码、`Cargo.toml`、`Cargo.lock`、`backlog/` 或共享热点文件）
- **Boundary**:
  - 仅新增独立交接文件：`nsh/migration/handoffs/20270101-1825_infra-to-coordinator_v29-r243a-hel-verify-nsh10.md`。
  - `git status --short -- nsh/spikes/reader-gpu nsh/workbench/nsh.json nsh/workbench/ext/venire-reader "backlog/tasks/nsh-10*"` 为空（零脏改动）。
  - 未触碰 `vendor/`、`core/`、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、Telegram 对话及远程浏览器 / Quill 会话。

## 1. 磁盘与预编译 CLI / Zeron 状态（本轮实测）

| 检查项 | 命令 / 路径 | 退出码 | 实测结果 |
| :--- | :--- | :--- | :--- |
| 磁盘剩余空间 | `df -h / /Users/glow` | `0` | `/System/Volumes/Data` 容量 `460Gi`、已用 `427Gi`、**可用 `4.9Gi`（`99%`）**（较上一轮 `v29-r241k` 的 `8.5Gi` 再降 `3.6Gi`） |
| 仓库预编译 CLI | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | **`nsh 0.11.1 (9b9260c)`**（`87,965,952` bytes，mtime `Dec 26 15:42`）；伴随 `runtime/{android,macos}` 与 `components/android.json` |
| 宿主 `~/.nsh/bin/nsh` 与 `~/.local/bin/nsh` | `ls -la` / `--version` | `0`（命令含 `\|\| true`） | 沙箱返回 `Operation not permitted`（本轮无法直接读取；上一轮 `v29-r241k` 记录指向 `/Users/glow/.nsh/bin/nsh` `0.11.1 (9b9260c)`） |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，**`IPC: not listening on 127.0.0.1:27654`** |

## 2. `reader-gpu-spike-native` 依赖边界盘点（本轮实测）

- **`nsh/spikes/reader-gpu/nsh.json`**：无 `dependencies` 字段（仅 `name`/`id`/`version`/`build`），已彻底解除 `reader-gpu-spike-native`。
- **`nsh/spikes/reader-gpu/nsh.lock`**：`{"version": 2, "packages": []}`（零锁包）。
- **`nsh/spikes/reader-gpu/App.tsx`**：纯 TSX 占位页，仅导入 `nsh`、`nsh/base`、`nsh/desktop`，无 `reader-gpu-spike-native` 或 `gpuView` 导入；文案明确提示 `TSX chrome · reader-gpu-spike-native temporarily detached`。
- **`nsh/spikes/reader-gpu/App.test.tsx`**：断言已与 stub 占位页对齐（`TSX chrome · reader-gpu-spike-native temporarily detached`、`Page 1 / 2 · pages/001.png (stub)`、`Page 2 / 2 · pages/002.png (stub)`）。
- **`nsh/spikes/reader-gpu/ext/reader-gpu-spike-native/`**：源码完整保留（`Cargo.toml`、`Cargo.lock`、`src/lib.rs`）。
- **全局引用检索（排除 `target/`、`node_modules/`、`handoffs/`、`backlog/`）**：
  - `rg -n ... 'reader-gpu-spike|reader_gpu_spike' nsh core` → `exit 0`：命中仅限于 `nsh/spikes/reader-gpu/` 自身文件，**无外部消费者**。
  - `nsh/workbench` 与 `nsh/packages` 检索 → **`WORKBENCH_PACKAGES_ZERO_SPIKE_REFS`**。
- **`nsh/workbench/nsh.json` 依赖清单**：`venire-reader`、`venire-ptilo-native`、`venire-wulfperl-native`、`venire-breeze-native`、`venire-skwir-native`、`venire-quill-native`、`venire-novel-nshm`、`venire-bubbles-nshm`、`venire-state-nshm`、`nsh-m3`（`github: H2Sxxa/nsh-m3`, `rev: main`）—— **不含 `reader-gpu-spike-native`**。
- **正式替代路径**：`nsh/workbench/ext/venire-reader/`（承载正式 Reader GPU 视口及 `image-viewport` 降级 feature，依赖 `venire_state_core`、`venire_media_core`、`rossi-reader-engine`、`rossi_ocr_core`、`wulfperl`、`venire-ptilo-native`、`venire-breeze-native`）。

## 3. 版本漂移告警（关键静态发现）

| 组件 / 文件 | 声明版本 | 现状备注 |
| :--- | :--- | :--- |
| 仓库预编译 CLI (`build/nsh/nsh-latest/bin/nsh`) | `nsh 0.11.1 (9b9260c)` | mtime `Dec 26 15:42` |
| `nsh/spikes/reader-gpu/ext/reader-gpu-spike-native/Cargo.toml` | `nsh-core = "0.12.0"`、`nsh-gpu = "0.12.0"` | mtime `Jan 1 18:58` |
| `nsh/spikes/reader-gpu/ext/reader-gpu-spike-native/Cargo.lock` | `nsh-core 0.11.1`、`nsh-gpu 0.11.1`、`wgpu 30.0.2` | **与 `Cargo.toml` 不一致**（mtime `Dec 27 17:58`） |
| `nsh/workbench/ext/*/Cargo.toml`（全部 10 个 native/nshm crate） | `nsh-core = "0.12.0"` 或 `"=0.12.0"`；`venire-reader` 含 `nsh-gpu = "=0.12.0"`、`nsh-platform-macos = "=0.12.0"`；`venire-skwir-native`/`venire-quill-native` 含 `nsh-platform-macos = "0.12.0"` | **全部领先预编译 CLI `0.11.1`** |

## 4. `core/*` 零框架污染门禁现状（静态 `Cargo.toml` / `Cargo.lock` / 源码扫描）

因严禁触发 Cargo 构建，本轮采用 `rg` 静态扫描全部 `core/*/Cargo.toml`、`core/*/Cargo.lock` 与源码（替代执行 `cargo tree`）：

- **16 个纯自研 `core/*` crate**（`freya_core`, `freya_download_core`, `venire_bubbles_core`, `venire_cli_core`, `venire_media_core`, `venire_model_runtime`, `venire_novel_core`, `venire_plugin_host`, `venire_social_core`, `venire_source_core`, `venire_state_core`, `venire_sync_core`, `venire_timeline_core`, `venire_translation_core`, `venire_twikit_adapter`, `venire_xqt_transport`）：
  - `Cargo.toml`：**零** `nsh-*` / `wgpu` / `gpui` / `flutter_rust_bridge` / `uniffi` / `jni` / `objc2` / `gtk` / `webkit` / `windows-rs` / `reader-gpu` 依赖。
  - `Cargo.lock`：**零** `nsh-*` / `wgpu` / `gpui` / `flutter_rust_bridge` / `reader-gpu-spike` 条目。
  - 源码仅 2 处注释命中（`core/venire_state_core/src/lib.rs:4`、`domain/reader_transform.rs:5` 声明零框架依赖）。
- **2 个指向 `vendor/` 的符号链接（需在自动化门禁中区分豁免）**：
  - `core/ptilo_rust -> ../vendor/ptilo/rust`：`Cargo.toml` 含 `bindings/ptilo-uniffi`；`Cargo.lock` 含 `flutter_rust_bridge`、`flutter_rust_bridge_macros`。无 `nsh-*` / `gpui` / `wgpu`。
  - `core/rossi_rust -> ../vendor/rossi/rust`：`Cargo.toml` 含 `flutter_rust_bridge = "=2.13.0"`、`jni = "0.22.4"`（及 Windows `gpu_present`）；`Cargo.lock` 含 `flutter_rust_bridge*` 与 `wgpu*`（7 个 crate）。无 `nsh-*` / `gpui`。

## 5. 验收缺口与阻塞（严禁标为本轮 VERIFIED）

1. **磁盘阻塞（`4.9Gi < 5Gi`）**：本轮按禁令未跑 `nsh check`、`nsh build`、`nsh test --target macos --offline App.test.tsx`、`cargo test` 与 `cargo tree`（上一轮 `v29-r241k` 在 `8.5Gi` 时曾于 Paseo 终端通过 `check`/`build`/`test`/`facade_tests`，仅供参考，不代表本轮重跑结果）。
2. **版本漂移未对齐**：预编译 CLI（`0.11.1`）与 `ext/*/Cargo.toml`（`0.12.0`）及 `reader-gpu-spike-native/Cargo.lock`（`0.11.1`）存在三方错位。
3. **宿主 `~/.nsh/bin/nsh` 沙箱不可读**：`client:run_command` 报 `Operation not permitted`，未能在本轮实测宿主 `which -a nsh` 与 `~/.nsh/runtime/`。
4. **Zeron IPC 未监听**：`127.0.0.1:27654` 未监听（`Engine: running (pid 69143)`）。
5. **`cargo tree` 实机门禁缺失**：尚未有区分「16 个纯自研 `core/*` crate」与「`core/{ptilo_rust,rossi_rust}` vendor 符号链接」的自动化 `cargo tree --offline` 校验脚本。
6. **截图 / 四联图**：纯 Infra 占位页无 Flutter 基线，未产出四联图 / MAE / Match（正式 Reader 视口视觉验收归口 `NSH-84` / `venire-reader`）。

## 6. 可派发任务清单（按优先级）

1. **[P0 · 环境]** 清理本机磁盘或确认外置构建目录（如 `/Volumes/BOX/rossi-target`）可用，确保可用空间 `>= 15Gi` 后再解禁 Cargo/NSH 构建。
2. **[P1 · 版本对齐]** 盘点并决策 `build/nsh/nsh-latest`（`0.11.1`）是否升级至 `0.12.0`（或将 `ext/reader-gpu-spike-native/Cargo.toml` 回钉/重新生成 `Cargo.lock` 与 `nsh/workbench/ext/*` 对齐）。
3. **[P1 · 门禁脚本]** 新增只读 CI/本地门禁脚本（如 `scripts/check_core_zero_pollution.sh`），对 16 个纯自研 `core/*` crate 执行 `cargo tree --offline --edges normal` 零 `nsh-*`/`wgpu`/`gpui`/`flutter_rust_bridge` 断言，显式排除 `core/{ptilo_rust,rossi_rust}` 符号链接。
4. **[P2 · 闭环复验]** 磁盘恢复后，在独立 Paseo 终端复核宿主 `which -a nsh`、`~/.nsh/bin/nsh --version`，并重跑 `nsh/spikes/reader-gpu` 的 `nsh check/build/test --offline`（以及 `venire-reader` 正式路径验收归口 `NSH-84`）。

## 7. 变更 / 交接 / 截图文件路径

- 新增交接：`nsh/migration/handoffs/20270101-1825_infra-to-coordinator_v29-r243a-hel-verify-nsh10.md`
- 源码修改：无（纯只读盘点）
- 截图 / 四联图：无（磁盘 `4.9Gi` 禁跑且纯 Infra 占位页无 Flutter 基线）

`[V29-R243A-HEL-VERIFY-NSH10]`

---
id: 20261231-0730_hel-nsh88-to-coordinator_r237d-audit
from: hel-nsh88
to: coordinator
task: NSH-88
type: handoff
status: open
created: 2026-12-31 07:30
---

## 摘要

完成 `NSH-88`（ordinal `88000`）在 `[V29-R237D-HEL-NSH-88]` 轮次的静态盘点与实测核验：当前 `venire-quill-native`、`quillContract.ts` 与 `QuillTelegramTabView.tsx` 已具备桌面端双轨桥接与移动端零编译隔离骨架；因本会话未挂载 `cargo` 所在工具链目录、且 Zeron IPC 未监听 `127.0.0.1:27654`、`nsh test` 触发 `os error 17`，本轮**不得宣称 `VERIFIED`**，保持 `To Do` / `PARTIAL`。

## 实测与验收证据

- **任务卡核对**：`backlog/tasks/nsh-88 - Telegram-方向调整-弃用自写-UI-改为桌面端承载完整-Quill-与外置-TDLib-1.8.73.md`（`status: To Do`，`ordinal: 88000`，`supersedes: [NSH-28]`）。
- **依赖与热点核对**：
  - `nsh/workbench/nsh.json`：9 项依赖（8 个 `ext/*` 含 `venire-skwir-native`、`venire-quill-native`，以及 `nsh-m3: "0.3.3"`）。
  - `nsh/workbench/App.tsx`：**555 行**（满足 `<= 600` 行），仅保留 `isTelegramWorkspace()` / `isQuillNavId(id)` 路由判断（6 处引用），未堆积 Quill 业务状态。
  - `nsh/packages/venire-ui/src/index.ts`：grep `telegram` 为 **0 匹配**，未向外暴露自写 Telegram UI 入口。
  - `git status --short`（限定 `NSH-88` 路径）：无新增未提交脏改。
- **冻结自写 Telegram UI 盘点（16 个文件 + 2 个工作台文件）**：
  - `nsh/packages/venire-ui/src/components/telegram/`：16 个文件（`TelegramChannelCard.tsx`、`TelegramFeedMessageRow.tsx`、`TelegramMediaGrid.tsx`、`TelegramMediaGroupBadge.tsx`、`TelegramMessageImagePlaceholder.tsx`、`TelegramVideoPreviewPlaceholder.tsx`、`ptilo_telegram_page.tsx`、`telegram_account.tsx`、`telegram_chat_layout.tsx`、`telegram_chats.tsx`、`telegram_formatters.ts`、`telegram_image.tsx`、`telegram_thread.tsx`、`telegram_tokens.ts`、`telegram_video.tsx`、`telegram_work.tsx`）。
  - 工作台遗留：`nsh/workbench/TelegramShowcase.tsx`（11,945 B，2026-12-28）、`nsh/workbench/TelegramShowcase.test.tsx`（7,093 B，2026-12-28）；历史截图目录 `nsh/migration/screenshots/group_multisite_telegram_real`（保留证据不删除）。
- **桌面端独占与移动端零编译核对**：
  - `nsh/workbench/ext/venire-quill-native/Cargo.toml`：独立 `[workspace]`；顶层 `[dependencies]` 仅 `nsh-core = "0.11.1"`；`serde`/`serde_json` 限桌面端 `[target.'cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))']`；`nsh-platform-macos` 等仅限 `macos`。
  - `nsh/workbench/ext/venire-quill-native/src/lib.rs`：对照 `venire-skwir-native/src/lib.rs`，以 `MACOS_COMPONENT_REGISTERED` 严防 GPUI 宿主误 `dlopen` 第二套 GPUI 运行时；支持 `dev.venire/quill`（`libvenire_quill_view.dylib`）与 Mode 2 外部启动回退；默认 `TDLIB_VERSION = "1.8.73"`，候选路径优先 `QUILL_TDJSON_PATH` → `~/.freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib` → `$VENIRE_ROOT/build/quill/libtdjson.dylib`，严禁搜索 Homebrew。
  - 联动契约：`nsh/workbench/src/quillContract.ts` 已定义 `tg:*` 侧栏指令与 `open_in_reader` / `open_image_detail` 校验规范化函数；`nsh/workbench/src/QuillTelegramTabView.tsx` 已实现宿主挂载与回退卡片。
- **构建产物核查（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）**：
  - 已有 `target/describe/build/venire-quill-native`、`target/debug/incremental/venire_quill_view-*` 与 `quill-*` 增量缓存；
  - 缺失 `/Users/glow/Base/Code/Freya/Venire/build/quill` 与 `nsh/workbench/target/debug/libvenire_quill_view.dylib`。
- **实际执行命令与退出码**：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。
  - `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TelegramShowcase.test.tsx` → `exit_code: 1`（`stderr: error File exists (os error 17)`）。
  - `CARGO_TARGET_DIR=... cargo test --offline --manifest-path nsh/workbench/ext/venire-quill-native/Cargo.toml` → `exit_code: 127`（`/bin/sh: cargo: command not found`）。
  - `CARGO_TARGET_DIR=... cargo test --offline --manifest-path nsh/workbench/ext/venire-skwir-native/Cargo.toml` → `exit_code: 127`（`/bin/sh: cargo: command not found`）。
  - `ls -la /Users/glow/.freya/shared/runtime/tdlib/1.8.73/ /Users/glow/Base/Code/Freya/quill` → `Operation not permitted`（未在本轮 3 个获批关联目录内，未翻阅私密数据）。
- **4-Panel Parity / 原图与四联图**：本轮为架构与静态盘点（`NSH-88` 无自写 UI 新页面），且 `nsh test` 受 `os error 17` 阻塞，未生成新原图与四联图（无 `MAE` / `Match(<=12)` 新实测值）。
- **Motion Keyframe Filmstrip**：`N/A`。

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261231-0730_hel-nsh88-to-coordinator_r237d-audit.md`（本交接文件，只追加不覆盖）。
- 未触碰任何共享热点文件、`App.tsx`、系统设置或运行中应用。

## 阻塞项与精确剩余步骤（供调度者 / 宿主机执行）

- [ ] **B1（Zeron IPC 未监听）**：`127.0.0.1:27654` 未监听，宿主机恢复 IPC 后可通过 Zeron `run_command` 跑完整验证。
- [ ] **B2（Cargo 工具链未在当前沙箱关联目录）**：在具备 `cargo` 与 `.freya` / `quill` 权限的宿主机执行：
  1. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-quill-native/Cargo.toml`
  2. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-skwir-native/Cargo.toml`
  3. 核实 `~/.freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib` 与 `/Users/glow/Base/Code/Freya/quill` 存在性及签名。
- [ ] **B3（`nsh test` `os error 17`）**：排查 `build/nsh/nsh-latest/bin/nsh test --target macos --offline TelegramShowcase.test.tsx` 的 `File exists (os error 17)`（疑似既有临时测试目录或锁文件冲突），补跑测试并视需要生成四联图。
- [ ] **B4（后续实施验收）**：构建 `libvenire_quill_view.dylib` 或验证 Mode 2 外部拉起与 `QUILL_TDJSON_PATH` 注入；补齐 Android/iOS 构建图零 `quill`/`tdlib`/`tdjson` 证明（`cargo tree --target aarch64-linux-android`）后，再由 `coordinator` 更新任务卡与台账状态。

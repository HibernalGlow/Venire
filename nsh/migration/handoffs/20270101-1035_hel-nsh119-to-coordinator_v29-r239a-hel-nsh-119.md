---
id: 20270101-1035_hel-nsh119-to-coordinator_v29-r239a-hel-nsh-119
from: hel-nsh119
to: coordinator
task: NSH-119
type: handoff
status: open
created: 2027-01-01 10:35
---

## 摘要

完成 `NSH-119`（桌面开发会话手动完整重载 TSX，ordinal `118000`）的独立会话模块核对与状态提示补齐：在 `nsh/workbench/src/devReload.tsx` 增加可用性原因判断（`non_desktop` / `release` / `unsupervised` / `ready`）与响应式重载状态（`idle` / `confirming` / `reloading` / `failed`），让 `DevReloadButton` 在确认与重启阶段禁用并展示状态文案、在请求失败时保留窗口并切换失败提示；同步扩充 `tools/nsh/dev_reload.test.ts` 覆盖全部分支。未触碰共享热点文件、系统设置、`vendor/` 或用户原生会话。当前状态保持 **未标 `VERIFIED`**（缺隔离桌面真实 GUI/截图核对，且沙盒内 `cargo test` 受 `.rustup` 访问限制阻塞）。

## 任务卡与现有机制核对

- 任务卡：`backlog/tasks/nsh-119 - 桌面开发会话手动完整重载-TSX.md`（ordinal `118000`，`status: In Progress`，AC #1 `[x]`、AC #2 `[x]`、AC #3 `[ ]`）。
- 既有实现核对：
  - `nsh/workbench/ext/venire-state-nshm/src/dev_launcher.rs`（49 行）：暴露 `DevLauncher.available()` 与一次性 `request_reload()`（`File::create_new(dir.join("reload"))`）。
  - `tools/nsh/dev_session.sh`（44 行）：为每次会话创建临时 `VENIRE_NSH_RELOAD_DIR`，仅当进程退出且存在 `reload` 文件时消费请求并重开同一入口。
  - `tools/nsh/dev_gpui.sh`：复用已编译 GPUI 宿主二进制并透传 `--gpui-host` 给 `dev_session.sh`。
  - `nsh/workbench/src/appShellChromeHost.tsx:78`：已调用 `bindDesktopReload()`。
  - `nsh/workbench/pages/ptilo_settings_diagnostics.tsx:100`：已挂载 `<DevReloadButton />`。
  - `nsh/workbench/pages/PtiloSettingsPage.tsx:94`：已按 `canReloadDesktop()` 注入 `tsx` / `reload` / `重载` / `重新加载` / `热更新` 搜索关键词。
  - `nsh/packages/venire-ui/src/i18n/dict_settings.ts`：已含 `settings.reload_tsx*` 中英文词条（本轮未修改）。
- `AGENTS.md` 行数基线观察：`nsh/workbench/App.tsx` 当前 `684` 行（本轮未修改），`nsh/workbench/src/devReload.tsx` 改动后精简可控。

## 实测与验收证据

- OpenSpec / DESIGN 核对：复用 `nsh-m3` 的 `Button` 与 `nsh/base` 的 `AlertDialog`，未新增平行通用 M3 组件；仅改独立会话模块与对应单测。
- Zeron CLI 状态：`/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`）。
- Bun 单元测试：
  - `bun test tools/nsh/dev_reload.test.ts`（改动后独立执行）→ `exit 0`，`4 pass, 0 fail, 40 expect() calls`。
  - `bun test tools/nsh/sidebar_material.test.ts`（独立执行）→ `exit 0`，`6 pass, 0 fail, 52 expect() calls`。
  - 备注：两文件若在同一 `bun test` 进程合并执行，因 `sidebar_material.test.ts` 全局 `mock.module("../../nsh/workbench/src/devReload", ...)` 会覆盖模块导出，须分进程运行。
- 启动器回归测试：
  - `bash tools/nsh/test_target.sh` → `exit 0`，输出 `NSH cache selection checks passed`（覆盖 `native`、`gpui`、`gpui-slim`、`gpui-skwir` 重载一次消费、非零退出不重试、复用缓存宿主）。
- Rust 单测（未通过 / 环境阻塞）：
  - `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib --offline dev_launcher` → `exit 1`：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙盒环境限制）。
- 4-Panel Parity / 截图：`N/A`（按前台隔离规则，本轮未启动 GUI 宿主、未采集真实桌面截图；无原图与四联图 / MAE / Match）。
- Motion Keyframe Filmstrip：`N/A`（开发工具按钮无自定义动效曲线）。

## 涉及改动文件

- `nsh/workbench/src/devReload.tsx`（增加 `DesktopReloadAvailability`、`getDesktopReloadAvailability(overrides?)`、`DesktopReloadStatus`、`desktopReloadStatus()`，补齐确认/重启/失败状态提示与 `disabled` / `accessibilityState` 反馈）
- `tools/nsh/dev_reload.test.ts`（补充 `non_desktop` / `release` / `unsupervised` / `ready` 可用性原因与 `confirming` / `reloading` / `failed` / `idle` 状态流转断言）
- `nsh/migration/handoffs/20270101-1035_hel-nsh119-to-coordinator_v29-r239a-hel-nsh-119.md`（本交接文件）

## 剩余阻塞与后续事项

- [ ] 在可正常访问 Rustup 的本地终端复跑：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib --offline dev_launcher`
- [ ] 在完全隔离的桌面环境核对 AC #3：设置搜索定位「重新加载 TSX」、`⇧⌘R` / 按钮确认框、取消保留窗口、确认后从磁盘完整重载新 TSX 并截图对比（含 `compare_parity.py` 四联图，若需），通过后方可由 `coordinator` 评估是否标为 `VERIFIED`。
- [ ] 注意未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`）。

标记：`V29-R239A-HEL-NSH-119`

---
id: 20270101-2003_hel-verify-nsh119-to-coordinator_v29-r243v-readonly-inventory
from: hel-verify-nsh119
to: coordinator
task: NSH-119
type: handoff
status: open
created: 2027-01-01 20:03
---

## 摘要

完成 `NSH-119`（桌面开发会话手动完整重载 TSX，`ordinal: 118000`）的只读静态盘点与下沉边界核对。本轮严格遵守只读与低盘空间约束：**未修改任何源码、未触碰共享热点文件、未执行 Cargo/nsh 构建、未启动 GUI 或采集新截图**。实测当前磁盘 `/System/Volumes/Data` 可用 `26Gi`（已用 `404Gi / 460Gi`，容量 `94%`；根卷 `/` 仅系统只读快照 `33%`）。

核心结论：`NSH-119` 的真实链路（Rust `DevLauncher` + `dev_session.sh` / `dev_gpui.sh` / `Taskfile.yml` + `devReload.tsx` + 诊断页按钮 + 设置搜索词 + `appShellChromeHost.tsx` 快捷键绑定 + 中英文 i18n）均已实际接线，**非占位实现**，且属于纯 NSH 桌面开发工具能力（Flutter 原版与 `core/venire_state_core` 均无对应实现）。当前仍保持 **未标 `VERIFIED`**，缺口集中在 AC #3（无 `*.test.tsx` 端到端测试、缺无沙盒 Rust `dev_launcher` 单测复跑、缺隔离桌面真实重载与截图对比证据）以及 3 处可派发的小型加固项。

## 1. 任务卡、依赖与既有交接核对

- 任务卡：`backlog/tasks/nsh-119 - 桌面开发会话手动完整重载-TSX.md`
  - 完整卡名：`桌面开发会话手动完整重载 TSX`
  - `id`: `NSH-119` | `ordinal`: `118000` | `status`: `In Progress` | `dependencies`: `[]` | `assignee`: `[]`
  - 验收条件（AC）：
    - `[x]` #1 桌面开发设置可搜索重载，操作前说明临时状态影响，发布版隐藏。
    - `[x]` #2 仅在当前启动器确认请求后重开同一入口，普通退出及启动错误不重试。
    - `[ ]` #3 无界面验证启动器及按钮分支，隔离桌面验证真实更新。
- 既有交接（未覆盖、只读参考）：
  - `nsh/migration/handoffs/20270101-1035_hel-nsh119-to-coordinator_v29-r239a-hel-nsh-119.md`（提交 `a4431df5`）
  - `nsh/migration/handoffs/20270101-1105_hel-verify-nsh119-to-coordinator_v29-r239m-hel-verify-nsh-119.md`
- 近期相关提交（`git log -n 5 --oneline`）：
  - `a4431df5 feat(nsh-dev-reload): expose reload availability reason and reactive status`
  - `3ce9bdfd feat(nsh-dev): add dev session guard and reload command`
  - `5d526e60 feat(nsh-state-bridge): expose rossi pages, feed density, and dev launcher facades`

## 2. 源码逐项盘点（NSH 现状）

| 层次 | 文件路径 | 行数/关键行 | 现状结论 |
| :--- | :--- | :--- | :--- |
| Rust `nshm` 宿主握手 | `nsh/workbench/ext/venire-state-nshm/src/dev_launcher.rs` | 49 行 | `DevLauncher::available()` 校验 `VENIRE_NSH_RELOAD_DIR` 绝对路径；`DevLauncher::request_reload()` 通过 `blocking` 调用 `File::create_new(dir.join("reload"))` 实现单次武装；内含单测 `only_an_active_session_accepts_a_single_request`。 |
| Rust 模块注册 | `nsh/workbench/ext/venire-state-nshm/src/lib.rs` | L14, L55-58 | 已 `mod dev_launcher;` 并在 `#[native_module("venire-state-nshm")]` 中注册 `.module::<dev_launcher::DevLauncher>()`。 |
| 桌面会话守护脚本 | `tools/nsh/dev_session.sh` | 44 行 | `mktemp -d` 创建独立 `VENIRE_NSH_RELOAD_DIR`，`trap cleanup_session EXIT` 清理临时目录及 `server` 进程；仅在进程退出后 `[ -f "$request" ]` 成立时 `rm "$request"` 并重开同一入口。 |
| GPUI 宿主透传 | `tools/nsh/dev_gpui.sh` | L126-127 | 复用缓存二进制并通过 `exec bash "$root/tools/nsh/dev_session.sh" --gpui-host "$cached_bin" "$port" ...` 启动；L67 含 `dev_launcher.rs -nt "$cached_bin"` 自动重编触发。 |
| Taskfile 入口 | `Taskfile.yml` | L356-359 | 对 `""|gpui` 目标通过 `bash "{{.ROOT_DIR}}/tools/nsh/dev_session.sh" "$@"` 启动；其他目标直跑。 |
| 前端状态与交互 | `nsh/workbench/src/devReload.tsx` | 138 行 | 复用 `nsh-m3` `Button` 与 `nsh/base` `AlertDialog`；暴露 `getDesktopReloadAvailability()`（`ready` / `non_desktop` / `release` / `unsupervised`）、`canReloadDesktop()`、`desktopReloadStatus()`（`idle` / `confirming` / `reloading` / `failed`）、`bindDesktopReload()`、`DevReloadButton`；快捷键 `mod+shift+r`（避开 NSH 内置 `Mod+R`）。 |
| Shell 快捷键绑定 | `nsh/workbench/src/appShellChromeHost.tsx` | L6, L79 | 在 `AppShellChromeScope` 渲染函数内直接调用 `bindDesktopReload()`。 |
| 诊断页入口 | `nsh/workbench/pages/ptilo_settings_diagnostics.tsx` | L2, L100 | 在 `VenireDiagnosticsCenterView` 的 `headerExtra` 中挂载 `<DevReloadButton />`。 |
| 设置搜索词注入 | `nsh/workbench/pages/PtiloSettingsPage.tsx` | L53, L97-99 | 当 `canReloadDesktop()` 为真时，向 `diagnostics` 分类追加 `"tsx"`, `"reload"`, `"重载"`, `"重新加载"`, `"热更新"` 关键词。 |
| i18n 中英文词条 | `nsh/packages/venire-ui/src/i18n/dict_settings.ts` | EN L53-57 / ZH L307-311 | 5 组词条齐全：`settings.reload_tsx`、`_title`、`_description`、`_failed`、`_retry`。 |
| 单元测试 | `tools/nsh/dev_reload.test.ts` | 127 行 | 4 个 Bun 用例覆盖可用性原因、确认/取消/Escape 状态复位、请求失败保留窗口及重试禁用态、双语词条完整性（未在本轮重跑构建类命令）。 |
| 启动器替身回归 | `tools/nsh/test_target.sh` | L24, L55-61, L245-247 | 覆盖 `native` / `gpui` / `gpui-slim` / `gpui-skwir` 单次消费与缓存复用（未在本轮重跑）。 |

## 3. Flutter 原版、OpenSpec 与现有截图对照

- **Flutter 原版对照**：在 `flutter/` 下检索 `reload_tsx` / `Reload TSX` / `重新加载 TSX` / `DevLauncher` 均为 **0 命中**。本卡属纯 NSH 桌面开发会话辅助工具，无对应 Flutter 页面/按钮需像素复刻。
- **OpenSpec（`backlog/docs/specs/`）对照**：检索 `backlog/docs/specs/`（13 份规格）仅在 `navigation.md:13` 出现「重载」（描述顶层工作区保活不销毁/不重载），与 NSH 开发期手动重启会话无冲突，也无额外 UI 规约要求。
- **现有诊断页截图存量**（只读确认存在，本轮未新采样、未跑 `compare_parity.py`）：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-diagnostics.png`（`232K`，`Dec 27 17:36`）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-diagnostics.png`（`148K`，`Dec 27 17:44`）
  - `nsh/migration/screenshots/group_widget_board/live/1280-diagnostics.png`（`470K`，`Dec 31 13:57`）
  - `nsh/migration/screenshots/group_widget_board/live/390-diagnostics.png`（`191K`，`Dec 31 13:57`）
- **基线观察**：`nsh/workbench/App.tsx` 当前为 **711 行**（超出 `AGENTS.md` 的 `<= 600` 行上限，属并行/既有债务，本轮未修改）。

## 4. Rust Core / `nshm` 下沉边界审计

- **符合架构铁律之处**：
  - `DevLauncher` 位于 `nsh/workbench/ext/venire-state-nshm/src/dev_launcher.rs`，仅负责**宿主进程与开发启动器的环境变量/文件句柄握手**，不向 JS 暴露任何文件路径或 Shell 命令；**不应下沉进 `core/venire_state_core`（Crux 领域状态机）**，避免将开发期进程控制污染进框架无关业务核心。
  - `DevReloadButton` 直接复用 `nsh-m3` `Button` 与 `nsh/base` `AlertDialog`，未手搓平行通用 M3 组件。
- **边界风险与缺口**：
  1. `nsh/workbench/src/devReload.tsx:10,40` 使用模块级 `pending` 与 `statusSignal` 保存确认/重载/失败状态。若宿主异常忽略 `Application.quit()`，按钮会永久停留在 `reloading` 禁用态直至窗口手动关闭（无超时回退至 `failed`）。
  2. `nsh/workbench/src/appShellChromeHost.tsx:79` 在组件 render 路径直接调用 `bindDesktopReload()`。尽管注释说明 NSH 会在组件销毁时清理绑定，但在多次重渲染场景下缺少幂等保护或单测证据证实 `mod+shift+r` 不会重复绑定触发多次弹窗。
  3. `nsh/` 下缺少针对 `DevReloadButton` / 诊断页重载按钮的 `*.test.tsx`（`nsh test --target macos --offline`）无头测试。
  4. `Taskfile.yml:356-359` 仅在 `""|gpui` 走 `dev_session.sh`，而 `gpui-slim`/`gpui-skwir` 走 `dev_gpui.sh` 间接进入 `dev_session.sh`；`native` 等其他目标路径依赖 `dev_session.sh` 包装逻辑，需在隔离桌面确认 `task nsh` 各桌面目标的一致行为。

## 5. 可派发任务清单（按优先级）

1. **[P1 · 验证闭环] 无沙盒复跑 `dev_launcher` Rust 单测 + 隔离桌面 AC #3 实测**
   - 范围：不改代码；在可正常访问 Rustup 且磁盘允许时执行：
     - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib --offline dev_launcher`
     - `bun test tools/nsh/dev_reload.test.ts` 与 `bash tools/nsh/test_target.sh`
     - 隔离桌面验证：搜索「重新加载 TSX」定位诊断中心、`⇧⌘R` 与按钮确认框、取消/Escape 保留窗口、确认后磁盘新 TSX 完整重载。
   - 依据：`backlog/tasks/nsh-119 - 桌面开发会话手动完整重载-TSX.md` AC #3、`dev_launcher.rs:36-49`。
2. **[P2 · 健壮性加固] `devReload.tsx` 增加 `reloading` 超时回退与 `bindDesktopReload()` 幂等守卫**
   - 范围：仅 `nsh/workbench/src/devReload.tsx` 与 `tools/nsh/dev_reload.test.ts`。
   - 内容：若 `Application.quit()` 调用后超时（如 3–5s）进程仍存活，将 `statusSignal` 从 `reloading` 复位为 `failed` 并恢复可重试；为 `bindDesktopReload()` 增加同实例幂等判断或在 `onCleanup` 解绑，防止重渲染叠加快捷键回调。
   - 依据：`nsh/workbench/src/devReload.tsx:10,40,97-115`、`nsh/workbench/src/appShellChromeHost.tsx:79`。
3. **[P2 · 测试补齐] 新增 `DevReloadButton` 的 NSH `.test.tsx` 测试**
   - 范围：在 `nsh/workbench/` 新增独立测试文件（不改 `App.tsx`）。
   - 内容：挂载 `<DevReloadButton />` 断言 `diag-reload-tsx` 在 `unsupervised` 隐藏、在 `ready` 渲染正确文案与 `accessibilityState`、点击后进入确认流。
   - 依据：`nsh/workbench/src/devReload.tsx:117-137`、`nsh/workbench/pages/ptilo_settings_diagnostics.tsx:100`。
4. **[P3 · 独立跟进，非本卡范围] `nsh/workbench/App.tsx` 行数收敛**
   - 现状：`711` 行（超出 `AGENTS.md` `<= 600` 行约束），需由 `coordinator` 单独派发拆分任务，不在 `NSH-119` 内顺手修改。

## 6. 本轮验证与未验证项

- **已执行（只读）**：
  - `df -h / /Users/glow/Base/Code/Freya/Venire` → `exit 0`（`/System/Volumes/Data` 可用 `26Gi`，已用 `94%`）
  - `git log -n 5 --oneline -- ...` → `exit 0`（确认 `a4431df5`、`3ce9bdfd`、`5d526e60`）
  - 源码/任务卡/交接/截图存量只读核对 → 全部完成
- **按约束未执行（严禁构建/采样）**：
  - `cargo test`（`dev_launcher` Rust 单测）
  - `nsh test --target macos --offline <Test>.test.tsx`（且当前仓库尚无 `devReload` 专属 `.test.tsx`）
  - 隔离桌面 GUI 实测与新截图 / `compare_parity.py` 四联图（`MAE` / `Match(<=12)` = `N/A`）
- **状态结论**：保持 `In Progress`，**严禁标为 `VERIFIED`**。

## 变更文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20270101-2003_hel-verify-nsh119-to-coordinator_v29-r243v-readonly-inventory.md`
- 未修改任何源码、`backlog/` 任务卡、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`）、系统设置或用户原生会话。

标记：`V29-R243V-HEL-VERIFY-NSH119`

---
id: 20270101-1105_hel-verify-nsh119-to-coordinator_v29-r239m-hel-verify-nsh-119
from: hel-verify-nsh119
to: coordinator
task: NSH-119
type: handoff
status: open
created: 2027-01-01 11:05
---

## 摘要

只读复核 `NSH-119`（桌面开发会话手动完整重载 TSX，ordinal `118000`）：真实链路（Rust `DevLauncher` + `dev_session.sh` / `dev_gpui.sh` / `Taskfile.yml` + `devReload.tsx` 状态机 + 诊断页按钮 + 设置搜索词 + `appShellChromeHost.tsx` 快捷键绑定 + 中英文 i18n）均已实际接线，**非占位实现**。本轮在独立 PATH 下实跑通过 `bun test tools/nsh/dev_reload.test.ts` 与 `bash tools/nsh/test_target.sh`。但因缺少 `dev_launcher` Rust 单测可运行环境（沙盒 `.rustup` 受阻）、缺少针对 `devReload` 的 `nsh test --target macos --offline <Test>.test.tsx` 端到端测试、以及缺少隔离桌面真实 GUI 操作与截图/四联图证据，**维持未标 `VERIFIED`**。未改动任何源码、任务卡或共享热点文件。

## 任务卡与规范核对

- 任务卡：`backlog/tasks/nsh-119 - 桌面开发会话手动完整重载-TSX.md`
  - 完整卡名：`桌面开发会话手动完整重载 TSX`
  - `id`: `NSH-119` | `ordinal`: `118000` | `status`: `In Progress` | `dependencies`: `[]` | `assignee`: `[]`
  - AC 现状：`#1 [x]`、`#2 [x]`、`#3 [ ]`
- 既有交接：`nsh/migration/handoffs/20270101-1035_hel-nsh119-to-coordinator_v29-r239a-hel-nsh-119.md`（未覆盖）。
- `AGENTS.md` / 复用核对：
  - `nsh/workbench/src/devReload.tsx`（138 行）复用 `nsh-m3` `Button` 与 `nsh/base` `AlertDialog`，未自造平行 M3 组件。
  - `nsh/workbench/App.tsx` 当前为 **696 行**（超出 `<= 600` 行基线，属并行/既有状态，本轮未修改）。

## 真实实现核对（非占位）

1. **Rust 宿主握手（`nsh/workbench/ext/venire-state-nshm/src/dev_launcher.rs`，49 行）**：
   - `DevLauncher::available()` 校验环境变量 `VENIRE_NSH_RELOAD_DIR` 是否存在且为绝对路径。
   - `DevLauncher::request_reload()` 通过 `blocking` 调用 `File::create_new(dir.join("reload"))`，确保每次会话最多接受一次重开请求。
   - 已在 `nsh/workbench/ext/venire-state-nshm/src/lib.rs:14,113` 声明 `mod dev_launcher;` 并通过 `registry.module::<StateFacade>().module::<dev_launcher::DevLauncher>();` 注册。
2. **桌面会话启动器（`tools/nsh/dev_session.sh`，44 行）**：
   - 通过 `mktemp -d` 创建独立 `VENIRE_NSH_RELOAD_DIR`，`trap cleanup_session EXIT` 清理临时目录与子进程 `server`。
   - 进程退出后仅当 `[ -f "$request" ]` 成立才 `rm "$request"` 并循环重开同一入口；普通退出或非零退出无 `reload` 文件均直接 `break` 退出。
   - `tools/nsh/dev_gpui.sh:126` 复用缓存宿主并通过 `exec bash "$root/tools/nsh/dev_session.sh" --gpui-host "$cached_bin" "$port" ...` 透传；`Taskfile.yml:357` 对默认/`gpui` 目标调用 `dev_session.sh`。
3. **前端状态机、触发入口与搜索词（`nsh/workbench/src/devReload.tsx`，138 行）**：
   - 可用性判断：`getDesktopReloadAvailability()` 区分 `non_desktop` / `release` / `unsupervised` / `ready`；`canReloadDesktop()` 仅在 `ready` 返回 `true`。
   - 响应式状态：`statusSignal` 覆盖 `idle` / `confirming` / `reloading` / `failed`，按钮同步切换文案、`disabled={busy}` 与 `accessibilityState={{ busy, disabled: busy }}`。
   - 确认与失败回退：按钮 `DevReloadButton` 与快捷键 `mod+shift+r`（避开 NSH 内置 `Mod+R`）共用 `confirmReload()`，先弹 `AlertDialog` 说明未保存输入丢失与任务中断；取消/Escape 复位 `idle`；`DevLauncher.requestReload()` 成功才调 `Application.quit()`，失败置 `failed` 并弹出保留窗口的重试提示。
   - 接线位置：
     - `nsh/workbench/src/appShellChromeHost.tsx:6,79`（`AppShellChromeScope` 内调用 `bindDesktopReload()`）。
     - `nsh/workbench/pages/ptilo_settings_diagnostics.tsx:2,100`（诊断中心 `headerExtra` 挂载 `<DevReloadButton />`）。
     - `nsh/workbench/pages/PtiloSettingsPage.tsx:53,97`（`canReloadDesktop()` 为真时注入 `tsx` / `reload` / `重载` / `重新加载` / `热更新` 搜索关键词）。
     - `nsh/packages/venire-ui/src/i18n/dict_settings.ts:53-57,307-311`（中英文 `settings.reload_tsx*` 5 组词条齐全）。

## 可执行验证记录与退出码

- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654`）。
- **NSH CLI 版本**：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `exit 0`（`nsh 0.11.1 (9b9260c)`）。
- **Bun 单元测试**：`bun test tools/nsh/dev_reload.test.ts`（显式补齐 `/opt/homebrew/bin:/Users/glow/.bun/bin:/opt/homebrew/opt/rustup/bin:/Users/glow/.local/bin` PATH）→ `exit 0`，`4 pass, 0 fail, 40 expect() calls`（66.52s）。
  - 注：默认 shell PATH 下直接跑 `bun` / `task` 返回 `exit 127`（`command not found`）。
- **启动器替身回归**：`bash tools/nsh/test_target.sh`（同上完整 PATH）→ `exit 0`，输出 `NSH cache selection checks passed`（覆盖 `native`、`gpui`、`gpui-slim`、`gpui-skwir` 重载一次消费、非零退出不重试、复用缓存宿主）。
- **Rust 单测（受阻）**：`RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib --offline dev_launcher` → `exit 1`：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙盒对 `.rustup` 目录访问限制）。
- **NSH `.test.tsx` 端到端测试**：**缺失**。`nsh/` 下未找到针对 `devReload` / `DevReloadButton` 的 `*.test.tsx` 文件，未执行 `nsh test --target macos --offline <Test>.test.tsx`。
- **原图 / 四联图 / MAE / Match(<=12)**：`N/A`（按只读与隔离规则，未启动 GUI 宿主、未采集真实桌面或 Flutter 截图，未生成四联图）。

## 缺失证据、风险与回退路径

1. **缺失真实落地证据（阻止标 `VERIFIED`）**：
   - 未能在无沙盒阻塞的终端复跑 `cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib --offline dev_launcher`。
   - 无 `devReload` / 诊断页重载按钮的 `*.test.tsx`（`nsh test --target macos --offline`）验证记录。
   - AC #3 要求的隔离桌面真实交互验证尚未完成：设置搜索定位「重新加载 TSX」、`⇧⌘R` 与按钮确认框、取消/Escape 保留窗口、确认后从磁盘加载新 TSX 及前后截图/四联图比对。
2. **源码审阅风险点（供后续跟进）**：
   - `nsh/workbench/src/devReload.tsx:8` 的 `pending` 与 `statusSignal` 为模块级状态；若宿主异常忽略 `Application.quit()`，按钮会保持 `reloading` 禁用态直至窗口手动关闭/重启。
   - `nsh/workbench/src/appShellChromeHost.tsx:79` 在 render 中直接调用 `bindDesktopReload()`，依赖 NSH 组件卸载清理绑定，建议在隔离桌面核对多次重渲染后 `⇧⌘R` 不重复触发确认框。
3. **回退路径**：
   - 运行时：非桌面 / 发布版 / 非 `dev_session.sh` 托管启动（直接 `nsh dev`）自动回退为隐藏按钮且不绑定 `mod+shift+r`，保留宿主默认 `Mod+R`。
   - 请求失败：`DevLauncher.requestReload()` 返回 `false` 或抛异常时保留当前窗口、切换 `failed` 状态并引导用户保存后手动重跑 `task nsh`。

## 变更文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20270101-1105_hel-verify-nsh119-to-coordinator_v29-r239m-hel-verify-nsh-119.md`
- 未修改任何源码、`backlog/` 任务卡、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`）、系统设置或用户原生会话。

标记：`V29-R239M-HEL-VERIFY-NSH-119`

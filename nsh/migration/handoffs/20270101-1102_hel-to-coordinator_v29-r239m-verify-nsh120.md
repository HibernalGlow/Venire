---
id: 20270101-1102_hel-to-coordinator_v29-r239m-verify-nsh120
from: hel
to: coordinator
task: NSH-120
type: handoff
status: open
created: 2027-01-01 11:02
---

# V29-R239M-HEL-VERIFY-NSH-120 · NSH-120 只读防返工复核交接

- **任务标记**：`V29-R239M-HEL-VERIFY-NSH-120`
- **任务卡**：`backlog/tasks/nsh-120 - Skwir-侧栏切换时保留搜索会话和结果.md`（ordinal: `119000`，依赖：无，状态保持 `In Progress`，AC #1/#2 `[x]`，AC #3 `[ ]`）
- **前置交接核对**：`nsh/migration/handoffs/20270101-1035_hel-to-coordinator_v29-r239a-nsh120-skwir-keepalive.md`
- **只读边界**：未修改任何源码、任务卡或共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未触碰 Telegram / Quill 会话。

## 摘要

已完成对 NSH-120 现有 TSX 与原生桥接代码的只读复核并复跑可执行单测。侧栏保活挂载、事件隔离、有界缓存策略（500 条上限）及超预算最小粒度目录重列均为真实实现（非占位）；但发现 1 处 `boot()` 竞态风险及多项未验证阻塞（`nsh-latest` 0.11.1 与 `nsh-m3` 0.12.0 版本冲突、沙箱隔离 `~/.rustup`/`~/.nsh/bin`、原生 `setSuspended` 内部逻辑未在本轮核验、缺 AC #3 图形截图与四联图）。**结论：维持 `In Progress`，不得标为 `VERIFIED`。**

## 代码级只读复核结论

### 1. 真实实现核对（非占位）
- **懒挂载与保活生命周期**（`nsh/workbench/src/AppWorkspacePages.tsx` + `nsh/workbench/WulfperlSkwirTabView.tsx`）：
  - `createSkwirMount` 以 `computed(previous => routes.skwirEnabled() && (previous || active()))` 实现首次访问挂载，侧栏切走（`active() === false`）保持实例存活，仅 `skwirEnabled() === false` 时卸载。
  - 外层通过 `display: active() ? undefined : "none"` 与 `pointerEvents` 隐藏/隔离；内层 `suspended = () => !active() || !!launch() || readerLayerVisible()`。
  - `onScroll`、`onOpen` 均由 `if (suspended()) return;` 守卫；`onLocation` 仅在 `isNavigableSkwirPath(loc)` 时更新 `currentDir`（避免 `query:...` 虚拟搜索位置覆盖真实目录），且 `siteChrome?.reset()` 与回调均由 `if (active())` 守卫。
- **有界缓存与最小粒度刷新**（`nsh/workbench/src/skwirSessionCache.ts`，75 行，零 `nsh`/native 依赖）：
  - 定义 `SKWIR_MAX_PAUSED_FALLBACK_ENTRIES = 500`。
  - 原生模式（`nativeMode === true`）：清空备用浏览器 `entries`、`tagIndex`、`pendingDirectory`，重置 `booted = false`，避免双份缓存。
  - 隐藏期间（`!nativeMode && suspended`）：阅读器打开或 `entryCount <= 500` 时完整保留 `entries`、`tagIndex`、`booted` 与 `pendingDirectory`；超 500 条且无阅读器打开时释放大列表与标签索引，保留 `booted = true` 与 `pendingDirectory = pendingDirectory ?? (currentDir || null)`，返回时仅按目录粒度重列当前目录（传 `restore = true` 保留 `selectedTag` 与 `searchQuery`），不重拉根目录列表。
- **原生桥接**（`nsh/workbench/ext/venire-skwir-native/src/lib.rs`）：
  - `set_prop("suspended", ...)` 调用 `self.view.setHidden(suspended)` 并下发 `setSuspended` 命令，不销毁 `SkwirNativeView` 实例。

### 2. 发现的潜在缺陷 / 边界风险
- **`boot()` 竞态（低中风险）**：`WulfperlSkwirTabView.tsx` 中 `boot()` 在 `fetchAvailableRoots()` 返回前就置位 `booted = true`。若用户在根目录列表尚未返回时立即切走侧栏，`effect` 会递增 `dirSeq++` 丢弃回包；再次返回时因 `booted` 已为 `true` 且 `pendingDirectory` 仍为 `null`，不会自动重试拉取根目录。
- **文件行数核对（AGENTS.md 基线）**：`nsh/workbench/App.tsx` 当前 697 行（既有共享热点超 600 行基线，本轮只读未改动）；`nsh/workbench/WulfperlSkwirTabView.tsx` 730 行；`skwirSessionCache.ts` 75 行；`wulfperlSessionKeepAlive.test.ts` 160 行。

## 实测与验收证据

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (pid 69143), mode `synced`；`IPC: not listening on 127.0.0.1:27654` |
| `/opt/homebrew/bin/bun test src/wulfperlSessionKeepAlive.test.ts src/wulfperlHistorySync.test.ts` | `0` | **11 pass, 0 fail, 120 expect() calls**（17.96s；含 `skwirSessionCache` 6 项 + 100 次侧栏往返零额外根目录/目录请求 + `wulfperlHistorySync` 5 项） |
| `ls -la .../nsh-latest/bin/nsh && .../nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`；`/Users/glow/.nsh/bin/` 在当前沙箱内 `Operation not permitted` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WulfperlSkwirNative.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `CARGO_TARGET_DIR=... cargo test --manifest-path nsh/workbench/ext/venire-skwir-native/Cargo.toml --offline` | `1` | 沙箱 `HOME` 指向 `/Users/glow/.gemini/users/user1`，离线无法拉取 toolchain |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=... cargo test ... --offline` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙箱边界限制） |

- **4-Panel Parity（`compare_parity.py`）**：缺失（无 Flutter/NSH 同尺寸同主题同状态原图，无四联图，无 MAE / `Match(<=12px)`）。
- **Motion Keyframe Filmstrip**：`N/A`（侧栏切换无动效帧序列采集）。

## 缺失证据与阻塞项（不得标为 VERIFIED）

1. **AC #3 未验收**：缺少隔离图形环境下原生 Skwir 搜索中切走、结果返回、键盘焦点恢复的真实运行验证与四联图。
2. **原生 dylib 内部核验缺口**：本轮未关联 `/Users/glow/Base/Code/Freya/Wulfperl/embed/skwir-macos-view`，无法直接确认 `setSuspended` 在 dylib 内是否完整保留进行中搜索与焦点状态。
3. **工具链与沙箱阻塞**：`nsh-latest`（0.11.1）与 `nsh-m3`（要求 `nsh 0.12.0`）不匹配；`~/.rustup` 与 `~/.nsh/bin` 在当前 `client:run_command` 沙箱不可访问；`zeron` IPC 未监听。

## 涉及改动文件

- `nsh/migration/handoffs/20270101-1102_hel-to-coordinator_v29-r239m-verify-nsh120.md`（仅新增本独立交接文件，零源码改动）

## 需要对方处理的事项

- [ ] 在具备 `nsh 0.12.0`、可访问 `~/.rustup` 且具备隔离图形环境的宿主机上复跑 `WulfperlSkwirNative.test.tsx`、`SkwirOpenContract.test.tsx` 与 `venire-skwir-native` Rust 单测。
- [ ] 在关联 `Wulfperl/embed/skwir-macos-view` 后核对 `setSuspended` 命令实现是否保留进行中搜索会话与键盘焦点。
- [ ] 补采 Flutter 与 NSH 同尺寸同主题同状态原图，使用 `compare_parity.py` 生成四联图并记录 MAE / `Match(<=12px)` 后再评估 AC #3 验收。
- [ ] （可选加固）修复 `boot()` 在首次 `fetchAvailableRoots()` 返回前被 `dirSeq++` 取消后 `booted` 仍为 `true` 不重试的边缘竞态。

任务唯一标记：`V29-R239M-HEL-VERIFY-NSH-120`

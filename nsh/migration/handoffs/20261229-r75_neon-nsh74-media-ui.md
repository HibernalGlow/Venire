---
id: 20261229-r75_neon-nsh74-media-ui
from: r75-neon
to: coordinator
task: NSH-74
type: handoff
status: open
created: 2026-12-29 04:15
depends_on: 20261229-r72_neon-nsh74-mpv-player
---

# NSH-74 M3E 播放控制契约与纯状态模块交付（承接 r72）

## 1. 本轮新增产物（零共享热点修改）

1. **`nsh/packages/venire-ui/src/components/media/media_player_controls_contract.ts`**（887 行，`<= 1000` 行红线）
   - **`nsh-m3 0.3.3` 组件与 Token 契约镜像（零运行时耦合）**：逐字对齐 `nsh/workbench/.nsh/types/nsh-m3.d.ts` 导出的 `Slider` / `Toolbar` / `Card` / `ButtonGroup` / `Menu` / `List` / `Dialog` / `CircularProgressIndicator` / `Tooltip` props 与 `M3EMotionToken`（`defaultSpatial`）、`M3EMediaColorRole`（`theme().colors.*`，零硬编码 UI 十六进制色值，仅保留 5 个用户可选字幕前景色预设）。
   - **三档路由分流（承接 r72 §2）**：`resolveMediaRoute()` 实现 `L1_NSH_VIDEO`（无自定义头、无外挂字幕/高级控制、无失败回退的 MP4/MOV/M4V）、`L2_LIBMPV_NSHM`（MKV/非轻量容器/HTTP Header/外挂字幕/滤镜/A-B/L1 失败降级）与 `L3_WEBVIEW_FALLBACK`（`libmpv` 不可用或 DRM/网页强依赖兜底），并输出对应 `MediaBackendCapabilities`。
   - **UI 线程隔离纯状态机（零桥接/Crux 拖拽风暴）**：
     - `beginScrub` / `updateScrubDraft` / `commitScrub` / `cancelScrub`：拖拽过程 `updateScrubDraft` 严守返回空 `commands: []`，仅在 `commitScrub` 时派发单次 `{ type: "seek", positionMs }`；`computeScrubSliderProps` 自动映射 `nsh-m3` `Slider` 的 `wavy`（播放且非 `reduceMotion` 且 `animateWave`）与 `playing`（拖拽/暂停/减动效时自动置 `false`）。
     - `shouldAutoHideControls`：在 `pinned`、暂停、拖拽、任意面板展开、缓冲、以及 `opening`/`prerolling`/`failed` 阶段均抑制自动隐藏。
     - `resolvePanelPresentation`：按 `720px` 断点自动映射桌面 `popover` / 宽屏 `sideSheet`（播放列表/历史）/ 窄屏 `bottomSheet` / `dialog`（媒体信息）。
     - **A-B 循环三态机**：`tapAbLoop` / `clearAbLoop`（设 A → 设 B 激活区间 → `now <= A` 防倒挂清除 → 清空），与 Flutter `ReaderVideoController.tapAbLoop()` 1:1 对齐。
     - **调参、滤镜与字幕映射**：倍速步进与 `1x ⇄` 切换（`0.25..16.0`，步长 `0.25`，预设 `[0.5, 1.0, 1.5, 2.0]`）、音量（`0..100%` / `0..130%` boost 与静音联动）、循环模式（`list -> single -> none`）、纯音频模式、滤镜（`0..200 -> -100..100` `toMpvFilterDelta`）、字幕延迟（`-500/-100/0/+100/+500ms`）与样式（`toMpvSubPos = 100 - bottomPercent`、`toMpvSubBackColor` `#AARRGGBB`）。
     - **自适应浮动岛工具栏布局**：`computeAdaptiveToolbarLayout()` 移植 Flutter `_AdaptiveVideoToolbar` 三档布局（`singleRow` / `twoRow` / `wrapped`）及**防孤岛规则**（窄屏折行若末行仅 1 项且前一行 `> 2` 项，自动下移 1 项保证每行 `>= 2` 项）。
     - **更多菜单与键盘快捷键**：`buildMoreMenuEntries()`（按 `MediaBackendCapabilities` 自动置灰不支持项并附带 `nsh-i18n` key 与快捷键标签）及 `resolveMediaKeyboardAction()`。

2. **`nsh/packages/venire-ui/src/components/media/media_player_controls_contract.test.ts`**（467 行）
   - 使用 `node:test` + `node:assert/strict` 编写 8 组单元测试，覆盖 `nsh-m3 0.3.3` 绑定、L1/L2/L3 路由、拖拽零 `seek` 隔离与 `wavy`/`playing` 投影、自动隐藏抑制、响应式面板形态、A-B 循环三态与倒挂防护、倍速/音量/循环/滤镜/字幕 MPV 映射、自适应工具栏防孤岛折行、更多菜单能力降级、章节/悬停气泡坐标、续播/完成判定及键盘映射。

## 2. 边界与共享热点核查

- **零修改共享热点**：未触碰 `nsh/packages/venire-ui/src/index.ts`、`nsh/theme.json`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`（保持 437 行 `<= 600`）、`nsh/packages/venire-ui/src/components/x/` 与 `vendor/`。
- **未执行 `git commit`**。

## 3. 自主验证命令、退出码与结果（不标 VERIFIED）

- **当前验收状态**：`UNIT_TESTED_PENDING_HOST_NSH_CHECK`（因沙箱拦截 `~/.nsh/bin/nsh`，尚未在宿主机运行 `nsh check --offline` / `nsh test`，**不标为 `VERIFIED`**）。

| # | 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :---: | :--- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`；`Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| 2 | `/Users/glow/.nsh/bin/nsh --version 2>&1 \|\| true` | `0`（兜底） | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截，待宿主复跑） |
| 3 | `wc -l nsh/packages/venire-ui/src/components/media/media_player_controls_contract.ts nsh/packages/venire-ui/src/components/media/media_player_controls_contract.test.ts nsh/workbench/App.tsx` | `0` | `887` / `467` / `437` 行（全部满足行数红线） |
| 4 | `/opt/homebrew/bin/node --test nsh/packages/venire-ui/src/components/media/media_player_controls_contract.test.ts` | `0` | `tests 8, pass 8, fail 0`（`197.2ms`，全部通过） |

## 4. 待宿主复跑与后续衔接建议

1. **宿主机复跑项**：在宿主机终端（或非沙箱环境）进入 `nsh/workbench/` 执行 `nsh check --offline` 与 `nsh test`，确认新模块通过 NSH TypeScript 严格校验。
2. **后续 Helium UI 装配**：基于 `media_player_controls_contract.ts` 直接编写 `MediaScrubBar.tsx`、`MediaControlOverlay.tsx`、`MediaControlPanels.tsx`（全部使用 `nsh-m3 0.3.3` 原生组件，不手搓 M3 控件）及无头 TSX 测试；待 TSX 组件落地后再由 `coordinator` 统一导出到 `nsh/packages/venire-ui/src/index.ts` 并更新 `nsh/migration/ledger/`。

---
id: 20261229-r77_hel-nsh74-media-test
from: r77-hel
to: coordinator
task: NSH-74
type: handoff
status: open
created: 2026-12-29 06:40
depends_on: 20261229-r75_neon-nsh74-media-ui
---

# NSH-74 `workbench` 纯契约单测交付（承接 r75）

## 1. 本轮新增产物（不改源码、零共享热点修改）

1. **`nsh/workbench/MediaPlayerControlsContract.test.ts`**（316 行，`<= 1000` 行红线）
   - 遵循 `nsh/workbench/Nsh71I18nSymmetry.test.ts` 约定，使用 `import { expect, test } from "nsh/test";` 直接引用 `../packages/venire-ui/src/components/media/media_player_controls_contract`（未改源码、未改共享热点）。
   - 新增 6 组纯契约单测：
     - `resolveMediaRoute`：覆盖 L1 轻量 MP4/MOV（含 query/hash 剥离与 `mimeType: "video/mp4"`）、L2 `libmpv`（自定义 header、高级控制、外挂字幕、MKV、L1 失败降级）、L3 `WebView` 兜底（`libmpvAvailable: false` 与 `requiresWebViewDrm: true`）。
     - `beginScrub` / `updateScrubDraft` / `commitScrub`（含 `cancelScrub` 与 `computeScrubSliderProps`）：验证起拖、按 `fraction` 与 `positionMs` 拖拽及越界 clamp 全程返回 `commands: []` 且不改写已提交 `positionMs`，拖拽期间 `playing: false`，仅 `commitScrub` 派发单次 `{ type: "seek", positionMs }`；零时长禁用滑块且提交不派发 `seek`。
     - `shouldAutoHideControls`：验证仅播放且 `ready` 无阻塞态返回 `true`，在 `pinned`、暂停、缓冲、拖拽、任意面板展开以及 `opening`/`prerolling`/`failed` 阶段均抑制自动隐藏。
     - `tapAbLoop` / `clearAbLoop`：验证三态机（设 A → `now <= A` 等值/倒挂防护清除 → `now > A` 激活区间 → 已激活态重设 A → `clearAbLoop` 清空），并校验 `computeAbLoopFractionRange` 边界值。
     - `toMpvFilterDelta`：验证中性值 `100 -> 0`、端点 `0 -> -100` / `200 -> 100`、越界 clamp、四舍五入及 `NaN`/`Infinity -> 0`。
     - `computeAdaptiveToolbarLayout`：验证空组、`singleRow`、`twoRow` 及窄屏防孤岛规则（贪心折行 `[4, 1]` 自动均衡为 `[3, 2]` 且每行 `>= 2` 项；前一行仅 2 项时 `[2, 1]` 不强行下移）。

## 2. 边界与共享热点核查

- **零源码与共享热点改动**：`git status --short` 确认 `nsh/packages/venire-ui/src/components/media/media_player_controls_contract.ts` 未改动，`nsh/workbench/App.tsx`（437 行 `<= 600`）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 均无变动。
- **未修改 `vendor/`**（`? vendor/ptilo` 与 `m vendor/rossi` 为既有子模块状态）。
- **未执行 `git commit`**。

## 3. 自主验证命令、退出码与结果（不标 VERIFIED）

- **当前验收状态**：`UNIT_TESTED_PENDING_HOST_NSH_CHECK`（因沙箱拦截 `/Users/glow/.nsh/bin/nsh`，退出码 `126`，待宿主复跑 `nsh check --offline` 与 `nsh test`，**不标为 `VERIFIED`**）。

| # | 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :---: | :--- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`；`Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| 2 | `/Users/glow/.nsh/bin/nsh --version 2>&1; echo "EXIT=$?"` | `0`（内部 `EXIT=126`） | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截，待宿主复跑） |
| 3 | `wc -l nsh/workbench/MediaPlayerControlsContract.test.ts nsh/packages/venire-ui/src/components/media/media_player_controls_contract.ts nsh/workbench/App.tsx && /opt/homebrew/bin/node --test nsh/packages/venire-ui/src/components/media/media_player_controls_contract.test.ts` | `0` | `316` / `887` / `437` 行；既有 `node:test` 8/8 通过（`275.99ms`） |
| 4 | `/opt/homebrew/bin/node --input-type=module -e '<nsh/test shim>'`（直接执行 `nsh/workbench/MediaPlayerControlsContract.test.ts`） | `0` | `TOTAL: 6/6` 全部 PASS（含 `resolveMediaRoute`、`beginScrub/updateScrubDraft/commitScrub`、`shouldAutoHideControls`、`tapAbLoop/clearAbLoop`、`toMpvFilterDelta`、`computeAdaptiveToolbarLayout`） |
| 5 | `git status --short nsh/workbench/App.tsx nsh/workbench/MediaPlayerControlsContract.test.ts nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ nsh/packages/venire-ui/src/components/media/media_player_controls_contract.ts vendor/` | `0` | 仅新增 `?? nsh/workbench/MediaPlayerControlsContract.test.ts`（`media_player_controls_contract.ts` 与既有 `vendor/` 状态未动，零热点改动） |

## 4. 待宿主复跑项

1. 在宿主机终端进入 `nsh/workbench/` 执行 `nsh check --offline` 与 `nsh test MediaPlayerControlsContract.test.ts`，确认在真实 NSH 运行时与 TypeScript 检查下通过。

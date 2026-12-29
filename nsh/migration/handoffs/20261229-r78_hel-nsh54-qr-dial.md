# NSH-54 R78 — Quick Review Control Dial Unification (`radialActions` / `"none"` / `config`)

- **Task**: `V29-R78-HEL-NSH54-QR-DIAL`
- **Card**: `backlog/tasks/nsh-54 - 回顾功能-Quick-Review-完整功能复原-含可自定义轮盘操作.md`
- **Predecessor**: `nsh/migration/handoffs/20261229-r76_hel-nsh54-qr-ui.md` §5.3
- **Date**: `2026-12-29`
- **Mode**: Helium (`--neon-limited`)，严守 `AGENTS.md`（未改 `PtiloQuickReviewPageAdapter.tsx`、`App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，未执行 `git commit`）
- **Status**: `PARTIAL`（源码统一与单测新增已完成；因沙箱拦截 `/Users/glow/.nsh/bin/nsh` 返回 `exit 126 Operation not permitted` 且 Zeron IPC 未监听 `127.0.0.1:27654`，未实跑 `nsh check --offline` / `nsh test`，**待宿主机复跑通过后方可标 `VERIFIED`**）

## 1. 改动摘要（单一事实源收敛）

| 文件 | 行数 | 改动 |
| --- | --- | --- |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts` | `690` | 新增 `QuickReviewDialVisibleSlot`、`QuickReviewDialResolvedLayout` 与共享纯函数 `resolveQuickReviewDialLayout(config, isPhone)`，统一 `placement` 解析、`isDial` / `isRight`、`radialActions`（1..8）右锚点反转、`"none"` 过滤（含 `tapAction === "none"` 与隐藏扇叶）、`justifyContent` 及 `showIconOnly`（仅条形模式下 `barDisplayMode === "iconOnly"`）。 |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial.tsx` | `725` | `Tree_PtiloQuickReviewControlDial_build` 改用 `resolveQuickReviewDialLayout(config, isPhone)`，移除重复计算逻辑；既有 `qr-dial-slot-*` `testID` 与渲染行为保持一致。 |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewChromeAdapter.tsx` | `509` | `PtiloQuickReviewControlDialAdapter` 改用 `resolveQuickReviewDialLayout(cfg(), props.isPhone())`：<br>1. `config` prop 放宽为 `() => PtiloQuickReviewControlConfig \| undefined` 并通过 `props.config?.() ?? DEFAULT_QUICK_REVIEW_CONTROL_CONFIG` 透传；<br>2. 动态渲染 `radialActions`（1..8），不再写死旧版 5 槽；<br>3. 过滤 `"none"`（含 `tapAction` 与隐藏扇叶）；<br>4. 同步右锚点反转、`justifyContent` 对齐、`barDisplayMode === "iconOnly"` 单字缩短与 `accessibilityLabel`；<br>5. 保留既有未提交的 `placement` 标题判断（`bar_` / `dial_bottom_left` / 右侧悬浮轮盘）；<br>6. 经 `originalIndex` 为 `0..3` 保留旧 `testID`（`qr-dial-horizontal` / `diagonal` / `up` / `extra`），为 `4..7` 生成 `qr-dial-radial-{i}`，兼容历史 `LaneG.test.tsx` / `LaneGWave2.test.tsx` 用例。 |
| `nsh/workbench/QuickReviewDial.test.tsx` | `430` | 新增 `resolveQuickReviewDialLayout` 单测，覆盖 6 槽 `radialActions`、`"none"` 过滤（含 `tapAction === "none"`）、右锚点反转、桌面居中条 `justifyContent: "center"` 及 `showIconOnly` 仅在非轮盘模式生效。 |

## 2. 未改动项与遗留缺口

1. **`PtiloQuickReviewPageAdapter.tsx`（本任务明文禁止修改）**：目前仍未向 `PtiloQuickReviewControlDialAdapter` 透传 `config` prop（会回落到 `DEFAULT_QUICK_REVIEW_CONTROL_CONFIG`）。后续任务需在 `PtiloQuickReviewPageAdapterProps` 新增可选 `config?: () => PtiloQuickReviewControlConfig | undefined` 并透传至 `PtiloQuickReviewControlDialAdapter`（以及 `PtiloScopedQuickReviewAdapter`）。
2. **历史 `lanes/G` 用例兼容性**：`nsh/migration/ptilo_ast/lanes/G/LaneG.test.tsx` 与 `LaneGWave2.test.tsx` 仍引用 `qr-dial-tap` / `qr-dial-up` / `qr-dial-diagonal` / `qr-dial-extra`；当前通过 `LEGACY_RADIAL_SLOT_NAMES` 按 `originalIndex` 映射保持兼容。
3. **`barDisplayMode === "selectedLabel"`**：本轮仅统一了 `iconOnly` 在双实现间的一致判断，`selectedLabel` 的选中态展开 UI 留待后续视觉精修与四联图阶段。

## 3. 约束核对与命令记录

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`；`Mode: synced`；`Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.nsh/bin/nsh --version` | `126` | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱未放行 `~/.nsh/bin`） |
| `wc -l nsh/workbench/App.tsx ...` | `0` | `App.tsx`: **437**（`<= 600`）；`PtiloQuickReviewChromeAdapter.tsx`: `509`；`ptilo_quick_review_control_dial.tsx`: `725`；`ptilo_quick_review_models.ts`: `690`；`QuickReviewDial.test.tsx`: `430`；`PtiloQuickReviewDeadButtons.test.tsx`: `84` |
| `git diff --stat ...`（4 个改动文件） | `0` | `4 files changed, 148 insertions(+), 44 deletions(-)` |
| `git status --short PtiloQuickReviewPageAdapter.tsx App.tsx theme.json venire-ui/src/index.ts ledger/` | `0` | 无输出（均未触碰） |

## 4. 待宿主机复跑项（缺证据不标 `VERIFIED`）

1. `cd nsh/workbench && nsh check --offline`
2. `cd nsh/workbench && nsh test QuickReviewDial.test.tsx PtiloQuickReviewDeadButtons.test.tsx`
3. 后续独立任务：在 `PtiloQuickReviewPageAdapter.tsx` 增加可选 `config` prop 并透传给 `PtiloQuickReviewControlDialAdapter`，同时补齐 UI 渲染单测。
4. 启动 Zeron / NSH 引擎采集桌面与移动端截图后运行 `compare_parity.py`，确认 `Match(<=12) >= 95%`。

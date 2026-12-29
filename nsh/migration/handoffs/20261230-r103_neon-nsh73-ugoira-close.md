---
id: 20261230-r103_neon-nsh73-ugoira-close
from: neon
to: coordinator
task: NSH-73
type: handoff
status: open
created: 2026-12-30
---

# V29-R103-NEON / NSH-73 Ugoira Player + AI Compare Viewer 闭环

- **任务编号**：`V29-R103-NEON-NSH73-UGOIRA-CLOSE`
- **承接上游**：`20261229-r78_hel-nsh73-ugoira-slice.md`、`20261230-r95_hel-nsh73-ugoira-test.md`、`20261230-r96_hel-nsh73-ugoira-test.md`
- **边界与约束遵守**：
  - 严守 `AGENTS.md`：未触碰 `PtiloDetailSidebarModes.tsx`、`DesktopDetailSidebarHost.tsx`、`nsh/workbench/App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/venire-ui/src/components/detail/index.ts`、`nsh/migration/ledger/`。
  - **未执行 `git commit`**；**未写 `done_queue.jsonl`**。
- **环境警示与测试状态**：
  - 宿主机 `/Volumes/BOX` 当前已满（仅剩 `4.9Mi`），本轮严格遵守环境警示，**未执行**任何会写入 `/Volumes/BOX` 的 `cargo build/check/test`、`nsh build/check/test` 或大文件复制，仅完成精确源码改动、纯 TS/TSX 单测新增与只读静态自检。
  - **待宿主清盘后复跑验证**（本 handoff 不标为 `VERIFIED`）。

---

## 1. 组件闭环改动明细

### 1.1 `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx`（661 行）

- **纯契约常量与函数导出**（与 `r78`/`r95`/`r96` 完全对齐）：
  - `UGOIRA_SPEED_OPTIONS`（`[0.5, 1, 1.5, 2]`）、`UGOIRA_DEFAULT_FRAME_DELAY_MS`（`100`）、`UGOIRA_TIMETABLE_FALLBACK_DELAY_MS`（`60`）、`UGOIRA_MIN_DELAY_MS`（`10`）、`UGOIRA_MAX_DELAY_MS`（`5000`）
  - `clampUgoiraFrame`、`stepUgoiraFrame`、`nextUgoiraLoopFrame`、`computeUgoiraFrameDelayMs`、`cycleUgoiraSpeed`、`buildUgoiraTimetable`、`resolveUgoiraPlaybackTick`、`createUgoiraRetryState`
- **真实播放、生命周期与异常恢复闭环**：
  - 接入 `gifPath` / `onResolveGif` 真实 `<Image>` 渲染与占位回退（保留 `fallback` 插槽）。
  - 通过 `effect` + `cleanup` 驱动逐帧定时推进，支持 `visible?.() === false` 自动暂停与卸载回调 `onDispose`。
  - 失败态点击 `重试加载动图` 调用 `createUgoiraRetryState()` 复位 `{ failed: false, playing: true, speed: 1, frame: 0 }` 并重触发解析与 `onRetry`。
  - 支持 `overlay`（叠于画内）与 `below`（置于下方）两种进度控制栏布局。
- **动态主题 token 与完整交互/无障碍闭环**：
  - 全量使用 `useVenireExpressiveTheme()` 语义色令牌（`surfaceContainerLow`/`High`/`Highest`、`primaryContainer`/`onPrimaryContainer`、`secondaryContainer`/`onSecondaryContainer`、`tertiaryContainer`/`onTertiaryContainer`、`errorContainer`/`onErrorContainer`、`outlineVariant`），零硬编码 `#RRGGBB`。
  - 完整交互控件：播放/暂停（`ugoira_play_toggle`）、上一帧（`ugoira_prev_frame`）、下一帧（`ugoira_next_frame`）、帧计数状态（`ugoira_frame_counter`）、循环倍速按钮（`ugoira_speed_cycle`）、`0.5x/1x/1.5x/2x` 倍速单选组（`ugoira_speed_*`）与重试按钮（`ugoira_retry_button`）。
  - 补齐 `role`（`region` / `toolbar` / `button` / `status` / `radiogroup` / `radio` / `alert`）、`accessibilityLabel`、`accessibilityState`（`pressed` / `disabled` / `selected` / `checked`）与 `testID`。
  - 完整保留兼容别名：`Tree_ptiloDetailPreview`、`Tree__PtiloDetailUgoiraPlayerState_build`、`Tree__PtiloDetailUgoiraPlayerState__layout`。

### 1.2 `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer.tsx`（599 行）

- **纯契约常量与函数导出**（与 `r78`/`r95`/`r96` 完全对齐）：
  - `AI_COMPARE_SPLIT_MIN`（`0.05`）、`AI_COMPARE_SPLIT_MAX`（`0.95`）、`AI_COMPARE_SPLIT_DEFAULT`（`0.5`）、`AI_COMPARE_SPLIT_PRESETS`（`[0.25, 0.5, 0.75]`）、`AI_COMPARE_PRESET_TOLERANCE`（`0.03`）、`AI_COMPARE_DIVIDER_WIDTH`（`3`）、`AI_COMPARE_HANDLE_SIZE`（`36`）
  - `clampAiCompareSplit`、`computeAiCompareSplitFromDrag`、`computeAiCompareGeometry`、`matchActiveAiComparePreset`
- **`taskLabel` 徽章与动态主题闭环**：
  - `CompareBadge` 新增可选 `tone?: "inverse" | "primary" | "tertiary"`、`testID`、`accessibilityLabel`（向后兼容 `{ label }`）。
  - 标题栏支持 `props.taskLabel` 语义徽章（`ai_compare_task_badge`，使用 `tertiaryContainer`/`onTertiaryContainer`），右侧画布角标联动显示 `AI · ${taskLabel}`。
  - 全量使用 `useVenireExpressiveTheme()` 语义色令牌，零硬编码 `#RRGGBB`。
- **真实双图裁切、拖拽手势与完整交互/无障碍闭环**：
  - 底层渲染 `enhancedUrl` 全幅，顶层按 `split()` 百分比裁切叠加 `originalUrl`，配合 `3px` 中央分割线（`ai_compare_divider`）与 `36px` 圆形拖拽手柄（`ai_compare_handle`）。
  - 拖拽全程更新本地 signal（零逐帧 RPC），松手、预设切换、微调及复位时回调 `onPersistSplit`。
  - 完整交互控件：复位按钮（`ai_compare_reset_button`）、关闭按钮（`ai_compare_close_button`）、左右 5% 微调按钮（`ai_compare_nudge_left` / `ai_compare_nudge_right`）及 `25% / 50% / 75%` 快捷预设按钮（`ai_compare_preset_*`）。
  - 补齐 `role`（`region` / `header` / `adjustable` / `toolbar` / `button`）、`accessibilityLabel`、`accessibilityValue`（`min: 5, max: 95, now, text`）、`accessibilityState`（`selected`）与 `testID`。
  - 完整保留兼容别名：`Tree_showPtiloAiCompareDialog`、`Tree__PtiloAiCompareViewerState_build`、`Tree__CompareBadge_build`。

---

## 2. 新增零 `node:*` 单测

| 文件 | 行数 | 导入检查 | 覆盖范围 |
| --- | ---: | --- | --- |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailUgoiraPlayer.test.tsx` | 201 | `ZERO_NODE_IMPORTS`（仅 `nsh/test` 与相对路径） | `clampUgoiraFrame`、`stepUgoiraFrame`、`nextUgoiraLoopFrame`、`computeUgoiraFrameDelayMs`、`cycleUgoiraSpeed`、`buildUgoiraTimetable`、`resolveUgoiraPlaybackTick`、`createUgoiraRetryState`、`ptiloUgoiraOverlayKey`、`PtiloUgoiraControlsOverlay`、`PtiloUgoiraSettings`、`Tree_*` 别名、零硬编码 hex、交互与无障碍钩子、动态主题深浅色快照 |
| `nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx` | 138 | `ZERO_NODE_IMPORTS`（仅 `nsh/test` 与相对路径） | `clampAiCompareSplit`、`computeAiCompareSplitFromDrag`、`computeAiCompareGeometry`、`matchActiveAiComparePreset`、`CompareBadge`、`PtiloAiCompareViewer`、`Tree_*` 别名、`taskLabel` 徽章与无障碍/交互钩子、零硬编码 hex、动态主题深浅色快照 |

---

## 3. 只读静态自检记录

- `wc -l`：`ptilo_detail_ugoira_player.tsx`（661 行）、`ptilo_ai_compare_viewer.tsx`（599 行）、`PtiloDetailUgoiraPlayer.test.tsx`（201 行）、`PtiloAiCompareViewer.test.tsx`（138 行）。
- 零 `node:*` / `require(` 检查：`grep -nE 'node:|require\(' PtiloDetailUgoiraPlayer.test.tsx PtiloAiCompareViewer.test.tsx` → `ZERO_NODE_IMPORTS`。
- 零硬编码 hex 检查：`grep -nE '#[0-9a-fA-F]{6}' ptilo_detail_ugoira_player.tsx ptilo_ai_compare_viewer.tsx` → `ZERO_HARDCODED_HEX`。

---

## 4. 待宿主清盘 `/Volumes/BOX` 后复跑命令

> 请先清理 `/Volumes/BOX` 磁盘空间，再执行以下校验与单测（严禁在磁盘满状态下触发构建）：

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
/Users/glow/.nsh/bin/nsh check --offline
/Users/glow/.nsh/bin/nsh test --offline ../packages/venire-ui/src/components/detail/PtiloDetailUgoiraPlayer.test.tsx
/Users/glow/.nsh/bin/nsh test --offline ../packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx
/Users/glow/.nsh/bin/nsh test --offline Nsh73UgoiraContract.test.ts
```

## 5. 待 `coordinator` 统一合入项

- [ ] 如需对外暴露上述导出，按 `20261229-r78_hel-nsh73-ugoira-slice.md` 切片 H3 统一合入 `nsh/packages/venire-ui/src/components/detail/index.ts` 与 `nsh/packages/venire-ui/src/index.ts`（本轮未修改共享热点文件）。

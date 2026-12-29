---
id: 20261230-r96_hel-nsh73-ugoira-test
from: helium
to: coordinator
task: NSH-73
type: handoff
status: open
created: 2026-12-29 08:25
---

## 摘要

承接 `20261229-r78_hel-nsh73-ugoira-slice.md`，新增纯契约单测 `nsh/workbench/Nsh73UgoiraContract.test.ts`（333 行，零 `node:*` 导入，仅使用 `nsh/test` 的 `expect`/`test`，不修改任何源码），锁定 Ugoira 帧播放时长/循环与 AI Compare 双图对比滑块边界契约。未执行 `git commit`，未写 `done_queue.jsonl`。

## 实测与验收证据

- `AGENTS.md` / 约束检查：
  - `nsh/workbench/App.tsx` 行数：`437` 行（符合 `<= 600` 行红线，未修改）。
  - `nsh/workbench/Nsh73UgoiraContract.test.ts` 行数：`333` 行；`grep -n 'from "node:' Nsh73UgoiraContract.test.ts` 返回 `ZERO_NODE_IMPORTS`。
  - `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 及所有现有业务源码：均未修改。
  - `git commit`：未执行。
- Zeron CLI 状态：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）
  - 输出：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- 测试执行状态：
  - 命令：`/Users/glow/.nsh/bin/nsh test Nsh73UgoiraContract.test.ts`（`Cwd: nsh/workbench`）
  - 结果：当前会话沙盒拦截 `/Users/glow/.nsh/bin/nsh`（`exit_code: 126`，`Operation not permitted`），无法在此会话直接运行 `nsh test`；待宿主复跑 `nsh test Nsh73UgoiraContract.test.ts`。

## 契约覆盖清单（8 个纯 `nsh/test` 用例）

### 1. Ugoira 帧播放时长、时间表与循环契约
对齐 `core/ptilo_rust/crates/ptilo-engine/src/p1_domains.rs`、`vendor/ptilo/flutter/lib/features/detail/ptilo_detail_ugoira_player.dart`、`nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx`、`ptilo_context_menu_and_ugoira.tsx`、`ptilo_ugoira_settings.tsx`：

1. 时间表延迟钳位：`delay`/`delayMs` 缺失默认 `60ms`，数值钳位至 `10..5000ms`，正确累加 `startMs` 与 `totalDurationMs`，空数组返回零帧零时长。
2. 倍速时长缩放：`SPEED_OPTIONS = [0.5, 1, 1.5, 2]`；`<= 0` 或 `NaN` 延迟回退 `100ms` 再除以倍速；非法倍速（`<= 0`、`Infinity`）回退 `1x`。
3. 帧索引与循环：`clampUgoiraFrame` 边界（负数、浮点、越界、`frameCount <= 0`、`NaN`）；`stepUgoiraFrame` 单帧步进钳位 `[0, safeTotal - 1]`；`nextUgoiraLoopFrame` 末帧回绕到 `0`。
4. 控制与生命周期：`cycleUgoiraSpeed` 循环（`0.5 -> 1 -> 1.5 -> 2 -> 0.5`）；`resolveUgoiraPlaybackTick` 在 `visible=false` / `playing=false` / 无帧时不调度定时器；重试复位 `{ failed: false, playing: true, speed: 1 }`；锁定 `ptiloUgoiraOverlayKey = "ptiloExtensions.detail.ugoiraProgressOverlay"`。

### 2. AI Compare 双图对比滑块边界契约
对齐 `vendor/ptilo/flutter/lib/features/detail/ptilo_ai_compare_viewer.dart` 与 `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer.tsx`：

5. 分屏比例钳位：锁定 `AI_COMPARE_SPLIT_MIN = 0.05`、`AI_COMPARE_SPLIT_MAX = 0.95`、`AI_COMPARE_SPLIT_DEFAULT = 0.5`，`NaN`/`±Infinity` 回退 `0.5`。
6. 拖拽计算：`computeAiCompareSplitFromDrag` 覆盖正常拖移、左右越界钳位、`width <= 0` 或 `NaN` 安全回退 `0.5`。
7. 几何边界：`3px` 分割线居中对齐 `splitX`，`36px` 手柄 `handleLeft` 钳位在 `[0, containerWidth - 36]`，`clipWidth` 与钳位后比例一致。
8. 快捷预设：`[0.25, 0.5, 0.75]` 预设匹配容差 `< 0.03` 边界校验。

## 备注

- 因 Neon 切片 N2/N3 尚未在 `ptilo_detail_ugoira_player.tsx` 与 `ptilo_ai_compare_viewer.tsx` 中导出 `clampUgoiraFrame` / `computeUgoiraFrameDelayMs` / `clampAiCompareSplit` / `computeAiCompareSplitFromDrag`，本单测以纯引用契约形式锁定上述常量与边界公式，零源码修改、零 `node:*` 与 UI 运行时依赖，待 N2/N3 完成后可直接对齐校验或复用。

## 涉及改动文件

- 新增：`nsh/workbench/Nsh73UgoiraContract.test.ts`（333 行）
- 新增：`nsh/migration/handoffs/20261230-r96_hel-nsh73-ugoira-test.md`

## 需要对方处理的事项

- [ ] 宿主复跑：`/Users/glow/.nsh/bin/nsh test Nsh73UgoiraContract.test.ts`（`Cwd: nsh/workbench`）。
- [ ] 待 Neon N2/N3 合入后，由后续测试或导出统一对接实际组件函数。

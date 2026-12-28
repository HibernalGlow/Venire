# NSH-54 R56 — Quick Review Control Dial Editor & `~/.freya/` Consistency Handoff

- **Task**: `backlog/tasks/nsh-54`（`NSH-54` 回顾功能 Quick Review 完整功能复原，含可自定义轮盘操作 Control Dial）
- **Round**: `V28-R56-NSH54-REVIEW-DIAL-EDITOR`
- **Date**: `2026-12-28`
- **Baseline Reference**: `vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_control_dial.dart` & `flutter/packages/venire_design_system/lib/src/ui/venire_control_dial*.dart`（只读未改动）
- **Status**: `PARTIAL`（模型与编辑器增强、`bun test` 6/6 单测通过；本机当前环境未在 PATH / `~/.local/bin` / `~/.nsh/bin` 找到 `nsh` CLI，未跑 `nsh check` 与实时 NSH 截图四联图对比，故不标 `VERIFIED`）

## 1. 本轮增量完善内容

| 能力项 | R51 状态 | R56 完善内容 |
| --- | --- | --- |
| **动作绑定（直选 + 轮换）** | 仅点击按钮按数组顺序逐个轮换（最多点 8 次） | 保留「切换」轮换按钮，同时点击主绑定胶囊（`qr-dial-slot-bind-{i}`）可展开内联 9 动作直选面板（`qr-dial-slot-picker-{i}` / `qr-dial-slot-{i}-pick-{action}`），一键直选绑定 |
| **显隐开关（记忆恢复）** | 隐藏写 `"none"`，重新显示硬编码恢复为 `open_settings` | 增加组件内 `hiddenActionMemory` signal，隐藏前记录原动作，再显示时精准恢复原动作；持久化到 `~/.freya/` (`quickReview.controlConfig`) 仍写入 `"none"`，100% 兼容老版 Flutter |
| **顺序调整（记忆联动）** | `↑` / `↓` 调整槽位顺序 | 增加 `moveDialSlotMemory` 纯函数，槽位上移/下移时同步迁移隐藏记忆与当前展开选择器索引 |
| **灵敏度预设与统一钳位** | 仅 `-4/+4`、`-2/+2`、`-20/+20` 分散按钮 | 新增 `QUICK_REVIEW_SENSITIVITY_PRESETS`（`sensitive` 90ms / `balanced` 140ms / `careful` 240ms）、`resolveQuickReviewSensitivityPreset`、`applyQuickReviewSensitivityPreset`、`computeDialSensitivityLabel`、`updateDialTuning`（统一钳位 `radius: 72..128`、`buttonSize: 42..64`、`longPressDelayMs: 60..400`）与 UI 灵敏度预设条（`qr-dial-sensitivity-{id}`）及状态徽章 |
| **`~/.freya/` 字段一致单测** | 基础 round-trip 与别名测试 | 扩展 `nsh/workbench/QuickReviewDial.test.tsx`：覆盖灵敏度预设与标签、调参边界钳位、隐藏→移动→恢复记忆、完整 12 键（含兼容旧版 4 槽）与精简 8 键 schema 精确键集合校验、非法 JSON/空串/数组兜底 |

## 2. 本轮变更文件与行数

1. `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts`（`605` 行，`<= 1000`）
2. `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial.tsx`（`745` 行，`<= 1000`；沿用现有 `type JSX` + `.map(...)` 风格）
3. `nsh/workbench/QuickReviewDial.test.tsx`（`306` 行，`<= 1000`）

合规检查：
- `nsh/workbench/App.tsx`: `403` 行（`<= 600`），本轮未改动。
- 未改动 `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- 未执行 `git commit`。
- 复用了现有 `nsh-m3 0.3.3` 组件（`Badge`、`Button`、`Card`、`Chip`、`Divider`）。

## 3. 执行与验证记录

- `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Mode: synced`，`Engine: running (pid 47117)`，`IPC: listening on 127.0.0.1:27654`。
- `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" bun test`（临时脚本映射 `bun:test` 到 `ptilo_quick_review_models.ts` 与 `FREYA_PTILO_DEFAULTS`，exit `0`）：
  - `6 pass`, `0 fail`, `49 expect() calls`（`112.00ms`）
  - 覆盖：`FREYA_PTILO_DEFAULTS` schema round-trip、legacy aliases & clamping、auto placement & inward angles、sensitivity presets & tuning clamping、hidden slot memory + reorder + Flutter `"none"` compat、`~/.freya/` exact key schema & malformed JSON fallback。

## 4. 阻塞与剩余验证项

1. **阻塞**：`nsh` CLI 不在当前环境 `PATH`、`/Users/glow/.local/bin`、`~/.nsh/bin` 中，无法直接运行 `nsh check --offline`、`nsh test QuickReviewDial.test.tsx` 及采集新 NSH 截图。
2. **本地 DB 状态**：`~/.freya/projects/ptilo/` 当前仅见 `downloads/`，未见 `database/ptilo_rust.db`，单测基于 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`（`FREYA_PTILO_DEFAULTS.quickReview`）字段快照完成对齐。
3. **剩余步骤（宿主机装有 `nsh` 后执行）**：
   - `cd nsh/workbench && nsh check --offline`
   - `cd nsh/workbench && nsh test QuickReviewDial.test.tsx`
   - 采集桌面与移动端真实 NSH `quickReview` 截图并执行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_4panel.png> "NSH-54 QuickReview"`（输出 MAE 与 Match(<=12)）。

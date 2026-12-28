# NSH-54 R61 — Quick Review & Control Dial `~/.freya/` Key Parity Audit Handoff

- **Task**: `backlog/tasks/nsh-54`（`NSH-54` 回顾功能 Quick Review 完整功能复原，含可自定义轮盘操作 Control Dial）
- **Round**: `V28-R61-NSH54-REVIEW-FREYA-KEYS`
- **Date**: `2026-12-28`
- **Baseline Reference**:
  - `vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_control_dial.dart`（只读未改动）
  - `vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_presentation.dart`（只读未改动）
  - `vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_page_actions.dart`（只读未改动）
  - `flutter/packages/venire_design_system/lib/src/ui/venire_control_dial.dart`（只读未改动）
  - `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`（`~/.freya/projects/ptilo/database/ptilo_rust.db` 非敏感键名快照）
- **Status**: `PARTIAL`（全量键名/枚举/取值逻辑核对、差异修正与 `bun test` 11/11 单测 103 assertions 通过；本机当前环境未在 `/Users/glow/.nsh/bin`、`/Users/glow/.local/bin` 或 `PATH` 访问到 `nsh` CLI，且 Zeron IPC 未监听 `127.0.0.1:27654`，未跑 `nsh check --offline` 与实时 NSH 截图四联图，故不标 `VERIFIED`）

## 1. 全量键名与枚举核对矩阵

### 1.1 Rust SQLite `ptilo_settings_kv` 顶层键（6/6 一致）

| KV 键名 | Flutter / Dart 真源 | NSH `QUICK_REVIEW_STORAGE_KEYS` | 结论 |
| --- | --- | --- | --- |
| `quickReview.controlConfig` | `ptilo_quick_review_control_dial.dart:191` | `controlConfig` | ✅ 一致 |
| `quickReview.presentation` | `ptilo_quick_review_presentation.dart:6` | `presentation` | ✅ 一致 |
| `quickReview.layout` | `ptilo_quick_review_presentation.dart:18`, `control_dial.dart:269` | `legacyLayout` | ✅ 一致 |
| `ptiloExtensions.quickReviewUseStackMode` | `ptilo_quick_review_presentation.dart:28` | `legacyUseStackMode` | ✅ 一致 |
| `ptiloExtensions.completeBatchAdvances` | `ptilo_settings_store.dart:17` | `autoAdvance` | ✅ 一致 |
| `quickReview.autoEnterReview` | `ptilo_quick_review_page_actions.dart:5`, `control_dial.dart:262` | `autoEnterReview` | ✅ 一致 |

### 1.2 旧版 `SharedPreferences` 兜底键（4/4 已显式固化）

| 键名 | Dart (`ptilo_quick_review_control_dial.dart:192-195`) | NSH `QUICK_REVIEW_LEGACY_PREFS_KEYS` | 结论 |
| --- | --- | --- | --- |
| `ptilo.quick_review.control_config.v1` | `_prefsKey` | `controlConfig` | ✅ 已补齐常量 |
| `ptilo.quick_review.auto_advance.v1` | `_autoAdvanceKey` | `autoAdvance` | ✅ 已补齐常量 |
| `ptilo.quick_review.auto_enter_review.v1` | `_autoEnterReviewKey` | `autoEnterReview` | ✅ 已补齐常量 |
| `ptilo.quick_review.feed_layout.v1` | `_feedLayoutKey` | `feedLayout` | ✅ 已补齐常量 |

### 1.3 `quickReview.controlConfig` JSON 字段与范围

- 规范 8 键（`QUICK_REVIEW_CONTROL_CONFIG_KEYS`，对齐 `VenireControlDialBindings.toJson`）：
  `placement`, `tap`, `radialActions`, `radius` (`72..128`, 默认 `92.0`), `buttonSize` (`42..64`, 默认 `52.0`), `longPressDelayMs` (`60..400`, 默认 `140`), `hapticsEnabled` (默认 `true`), `barDisplayMode` (`expanded` / `iconOnly` / `selectedLabel`, 默认 `selectedLabel`)。
- 兼容旧版 4 槽键（`QUICK_REVIEW_CONTROL_CONFIG_LEGACY_KEYS`，对齐 `PtiloQuickReviewControlConfig.toJson`）：
  `horizontal`, `diagonal`, `up`, `extra`（读取时兼容废弃键 `longPress`，`extra` 优先）。
- **本轮发现并修正的差异**：
  1. `parseQuickReviewControlConfig` 中 `longPressDelayMs` 由 `Math.round(...)` 修正为 `Math.trunc(...)`，与 Dart `(map['longPressDelayMs'] as num?)?.toInt()` 向零截断行为 1:1 一致。
  2. 导出 `QUICK_REVIEW_LEGACY_PREFS_KEYS`、`QUICK_REVIEW_CONTROL_CONFIG_KEYS`、`QUICK_REVIEW_CONTROL_CONFIG_LEGACY_KEYS` 供单测与下游统一引用。
- 枚举校验：
  - `QuickReviewDialAction` 9/9 一致：`complete_batch`, `next_batch`, `previous_batch`, `open_bubbles`, `end_batch`, `toggle_layout`, `open_settings`, `open_emoji_reaction`, `none`。
  - `VenireControlDialPlacement` 6/6 一致：`auto`, `dial_bottom_right`, `dial_bottom_left`, `bar_bottom_center`, `bar_bottom_left`, `bar_bottom_right`（并兼容旧别名 `left_dial`/`right_dial`/`bottom_bar`）。
  - `barDisplayMode` 3/3 一致：`expanded`, `iconOnly`, `selectedLabel`。

### 1.4 `~/.freya/` 现场核对说明

- 本地 `~/.freya/projects/ptilo/database/ptilo_rust.db` 检查结果：`DB exists: False`（未在当前目录树发现 `.json`/`.db`）。
- 本轮已基于 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`（`FREYA_PTILO_DEFAULTS.quickReview`）及 `nsh/migration/docs/freya_defaults_mapping.md` 完成精确键集合与字段语义校验。

## 2. 本轮变更文件

1. `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts`
2. `nsh/workbench/QuickReviewDial.test.tsx`
3. `nsh/migration/handoffs/20261228-r61_nsh54-review-keys.md`

合规检查：
- 未改动 `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- `nsh/workbench/App.tsx` 未改动（`421` 行，`<= 600`）。
- 未执行 `git commit`。

## 3. 验证记录与退出码

- `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Mode: synced`, `Engine: running (pid 47117)`, `IPC: not listening on 127.0.0.1:27654`。
- `bun test /tmp/r61_quick_review_dial.test.ts`（`nsh/workbench/QuickReviewDial.test.tsx` 将 `nsh/test` 映射至 `bun:test`，exit `0`）：
  - `11 pass`, `0 fail`, `103 expect() calls`（`219.00ms`）
  - 含新增用例：`vendor/ptilo & venire_control_dial exact key/enum parity & precedence`（覆盖 8+4 键名、4 兜底键、9 动作、6 停靠位、3 显示模式、`longPressDelayMs: 140.9 -> 140` 截断、`extra` vs `longPress` 优先级、`radialActions` vs 旧 4 槽优先级）。

## 4. 阻塞与剩余步骤（未标 `VERIFIED`）

1. 当前执行沙箱提示 `/Users/glow/.nsh/bin` 与 `/Users/glow/.local/bin` 无法访问（`Operation not permitted`），故无法运行 `nsh check --offline` 与 `nsh test QuickReviewDial.test.tsx`。
2. `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，未采集新 NSH 桌面/移动端 `quickReview` 截图及 `compare_parity.py` 四联图（MAE / Match(<=12) 暂缺）。
3. 宿主机剩余命令：
   - `cd nsh/workbench && nsh check --offline`
   - `cd nsh/workbench && nsh test QuickReviewDial.test.tsx`
   - 启动 Zeron / NSH harness 采集桌面与移动端 `quickReview` 截图后运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_4panel.png> "NSH-54 QuickReview"`

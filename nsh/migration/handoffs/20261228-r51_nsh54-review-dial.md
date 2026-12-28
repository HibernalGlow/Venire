# NSH-54 R51 — Quick Review & Control Dial Parity Handoff

- **Task**: `backlog/tasks/nsh-54`（`NSH-54` 回顾功能 Quick Review 完整功能复原，含可自定义轮盘操作 Control Dial）
- **Round**: `V28-NEW-NSH54-REVIEW-DIAL-R51`
- **Date**: `2026-12-28`
- **Baseline Reference**: `vendor/ptilo` (`venire`, `27bc6bf9c` — read-only, untouched)
- **Status**: `PARTIAL`（源码与单测已落地，本机沙箱环境未检测到 `nsh` / `node` CLI 与运行中的 Zeron IPC，故未标 `VERIFIED`）

## 1. 原版 Dart vs NSH 逐项差异与补齐清单

| 能力项 | 原版 Flutter / Dart (`vendor/ptilo` + `venire_design_system`) | NSH 旧状态 | 本轮 R51 状态 |
| --- | --- | --- | --- |
| 停靠位置 `placement` | `VenireControlDialPlacement` **6 项**：`auto` / `dial_bottom_right` / `dial_bottom_left` / `bar_bottom_center` / `bar_bottom_left` / `bar_bottom_right`；`auto` 手机→`dial_bottom_left`、桌面→`bar_bottom_center` | 仅 4 项（`auto`/`bottom_bar`/`left_dial`/`right_dial`），手机 `auto` 误解析为 `right_dial` | ✅ 已 1:1 对齐 6 项与 `auto` 解析，并兼容旧别名 |
| 动态扇叶 `radialActions` | `1..8` 个动态槽位，`computeVenireDialInwardAngles(count)` 计算角度；旧键 `horizontal`/`diagonal`/`up`/`extra`/`longPress` 兼容读取 | 写死 4 个固定槽位，无 `radialActions` | ✅ 已补齐 `radialActions`（1..8）、角度公式与旧 4 槽位双向同步 |
| 动作绑定/顺序/显隐 | 9 种 `QuickReviewDialAction`（含 `none` 自动隐藏）、上下移动重排、增删槽位（1..8） | 仅能改 `tapAction` 前 5 个动作，无排序/显隐/增删 | ✅ 自定义器已完整支持绑定、上下重排、隐藏/显示（`none`）、增删槽位 |
| 操作条显示模式 `barDisplayMode` | `expanded` / `iconOnly` / `selectedLabel`（默认 `selectedLabel`） | 缺失 | ✅ 已补齐模型字段、序列化与 UI 切换 |
| 手感参数 | `radius` (`72..128`), `buttonSize` (`42..64`), `longPressDelayMs` (`60..400`), `hapticsEnabled` | 仅只读 Badge 展示 | ✅ 已补齐交互式步进调节与触觉开关 |
| 键盘快捷键映射 | 桌面端快捷键触发已绑定动作 | 缺失 | ✅ 新增 `resolveQuickReviewKeyboardAction`（仅触发非 `none` 已绑定动作） |
| 持久化 KV 键 | `quickReview.controlConfig` / `quickReview.presentation` / `ptiloExtensions.completeBatchAdvances` / `quickReview.autoEnterReview`（含旧键 `quickReview.layout` 与 `ptiloExtensions.quickReviewUseStackMode` 兜底） | 无 `FreyaSharedStore` 接线 | ✅ 已通过独立 `PtiloQuickReviewShellPage.tsx` 接通读写，字段与原版完全一致 |
| 主壳层接入 | `App.tsx` 点击 `onOpenQuickReview` 进入回顾页 | `PtiloShellNavId` 缺 `"quickReview"`，点击被回落到 `recommend` | ✅ 已最小化接入 `App.tsx`（仅路由委托至独立 `PtiloQuickReviewShellPage.tsx`） |
| 信息流卡片「保留」动作 | 支持详情/收藏/保留 | 仅详情/收藏 | ✅ 已补齐 `qr-card-keep-*` 按钮并接线 `onToggleKeep` |

## 2. `~/.freya/` 持久化字段对照

- `quickReview.controlConfig` (JSON string):
  ```json
  {
    "placement": "dial_bottom_right",
    "tap": "complete_batch",
    "radialActions": ["previous_batch", "open_bubbles", "end_batch", "next_batch"],
    "horizontal": "previous_batch",
    "diagonal": "open_bubbles",
    "up": "end_batch",
    "extra": "next_batch",
    "radius": 92.0,
    "buttonSize": 52.0,
    "longPressDelayMs": 140,
    "hapticsEnabled": true,
    "barDisplayMode": "selectedLabel"
  }
  ```
- `quickReview.presentation`: `"stack" | "masonry" | "grid" | "social"`（读取兼容 `quickReview.layout` 与 `ptiloExtensions.quickReviewUseStackMode`）
- `ptiloExtensions.completeBatchAdvances`: `boolean`
- `quickReview.autoEnterReview`: `boolean`

默认快照源自 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`（`FREYA_PTILO_DEFAULTS.quickReview`）。

## 3. 本轮变更文件

1. `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts`（515 行）
2. `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial.tsx`（657 行）
3. `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_page.tsx`（345 行）
4. `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx`（新增，182 行）
5. `nsh/workbench/App.tsx`（仅最小化路由委托 `"quickReview"` → `PtiloQuickReviewShellPage`）
6. `nsh/workbench/QuickReviewDial.test.tsx`（新增，214 行）
7. `backlog/tasks/nsh-54 - 回顾功能-Quick-Review-完整功能复原-含可自定义轮盘操作.md`

未改动 `vendor/`、`flutter/`、`*.gen.ts`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。

## 4. 验证记录与阻塞说明

- `zeron status`（exit `0`）：`Mode: local only`、`Engine: not running`、`IPC: not listening on 127.0.0.1:27654`；`ipc-token` 提示 `Operation not permitted`。
- 静态行数与角度公式 Python 校验（exit `0`）：全部新增/修改业务文件均 `<= 657` 行；`computeQuickReviewDialInwardAngles(1..8)` 与 Dart 源码 1:1 一致。
- **阻塞项（需宿主机执行）**：
  1. 当前沙箱 `PATH` 未暴露 `nsh` / `node` / `bun` / `tsc` 可执行文件，无法在本轮直接运行 `nsh check --offline` 与 `nsh test QuickReviewDial.test.tsx`。
  2. `/Users/glow/.freya/projects/ptilo/database/ptilo_rust.db` 在当前挂载视角下返回 `exists: False`（仅见 `downloads/`）；已按 `FREYA_PTILO_DEFAULTS.quickReview` 快照对齐。
  3. 因无运行中 NSH / Zeron 引擎，本轮无法生成新 NSH 截图与 `compare_parity.py` 四联图（已有 Flutter 基准位于 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/tab-quickReview.png`、`settings-quickReview.png`、`settings-stackReview.png`）。
- **剩余验证命令（宿主机直接执行）**：
  1. `cd nsh/workbench && nsh check --offline`
  2. `cd nsh/workbench && nsh test QuickReviewDial.test.tsx`
  3. 启动 Zeron / NSH harness 采集桌面与移动端 `quickReview` 截图后运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_4panel.png> "NSH-54 QuickReview"`

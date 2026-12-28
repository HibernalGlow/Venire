---
id: 20261228-1253_group-page-discover-to-coordinator_v28-nsh40-nol-r3
from: group-page-discover
to: coordinator
task: V28-NSH40-NOL-R3
type: handoff
status: open
created: 2026-12-28 12:53
---

## 摘要

按 NSH-40 巡检清单完成全部 6 个目标组件中的 `numberOfLines` 清理（共 **20 处**：8 处 JSX `numberOfLines={N}` + 12 处 `style={{ numberOfLines: N }}`），统一替换为 NSH 0.11 官方文档标注的 `class="line-clamp-N"`。说明：任务单所列 `cards/PtiloTagActionMenuRow.tsx`、`widgets/VenireWidgetCardShell.tsx`、`widgets/VenireWidgetInspector.tsx` 在仓库实际路径分别为 `dialogs/` 与 `widget_board/`，已一并定位并清理完成。未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 重要类型事实补充（`nsh 0.11.1` `types.d.ts`）

- 核对 `nsh/migration/screenshots/group_page_discover/.nsh/types/nsh/types.d.ts`：
  - `numberOfLines?: number` **仅属于 `TextStyle`**, 不属于 `TextHostProps`（因此 JSX prop `numberOfLines={N}` 为无效属性，而 `class="line-clamp-*"` 为官方推荐写法）。
  - 按本轮指令要求，已将 JSX prop 与 `style.numberOfLines` 一并迁移为 `class="line-clamp-1"` / `class="line-clamp-2"`（保留原有 `textOverflow: "ellipsis"`）。

## 实测与验收证据

- 清理后全量复核（6 文件均 0 残留）：
  - `grep -n "numberOfLines"` 命中数：`0`
- `nsh/packages/venire-ui/src/components/settings/`（3 文件，`nsh check --offline` 退出码 `1`，均为既有缺失 `import type { JSX }` 导致的 `TS2503`，**0** 处 `numberOfLines` / `class` 错误）：
  - `PtiloCardsSettingControls.tsx`：5 处（L103, L164, L348, L681, L871）→ `class="line-clamp-1"`
  - `PtiloSettingsLeafInputs.tsx`：2 处（L329, L444）→ `class="line-clamp-1"`
  - `PtiloSettingsLeafSections.tsx`：1 处（L249）→ `class="line-clamp-2"`
- 实际路径下其余 3 文件（`nsh check --offline` 退出码 `1`，`PtiloTagActionMenuRow.tsx` **0** 错误；`VenireWidgetCardShell.tsx` / `VenireWidgetInspector.tsx` 仅为 `group_page_discover/nsh-m3-bridge.d.ts` 未收录部分图标名引发的 `TS2305`，**0** 处 `numberOfLines` / `class` 错误）：
  - `nsh/packages/venire-ui/src/components/dialogs/PtiloTagActionMenuRow.tsx`：4 处（L227, L283, L296 → `class="line-clamp-1"`；L310 → `class="line-clamp-2"`）
  - `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetCardShell.tsx`：6 处（L245, L266, L319, L329, L354, L453 → `class="line-clamp-1"`）
  - `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetInspector.tsx`：2 处（L139, L206 → `class="line-clamp-1"`）
- `git diff --stat`（4 个已追踪文件）：`4 files changed, 12 insertions(+), 12 deletions(-)`（另外 2 个 `widget_board/` 文件为未追踪 `??` 状态）。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/settings/PtiloCardsSettingControls.tsx`（5 处）
- `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafInputs.tsx`（2 处）
- `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafSections.tsx`（1 处）
- `nsh/packages/venire-ui/src/components/dialogs/PtiloTagActionMenuRow.tsx`（4 处）
- `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetCardShell.tsx`（6 处）
- `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetInspector.tsx`（2 处）
- 新增（本交接单）：`nsh/migration/handoffs/20261228-1253_group-page-discover-to-coordinator_v28-nsh40-nol-r3.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 如需消除 `settings/` 两个文件中的既有 `TS2503: Cannot find namespace 'JSX'`，建议在后续批次补齐 `import type { JSX } from "nsh"`。
- [ ] 在具备 `cargo` 与完整 `nsh-m3@0.3.3` 图标类型的宿主环境运行 `nsh test --offline --target macos` 复核截断视觉表现。

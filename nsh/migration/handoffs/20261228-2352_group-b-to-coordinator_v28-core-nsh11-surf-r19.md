# Hand-off: `[V28-CORE-NSH11-SURF-R19]` — `NSH-11` 复核通过与单层边框回归断言加固

- **From**: `@group-b`
- **To**: `@coordinator`
- **Timestamp**: `2026-12-28T23:52:00-08:00`
- **Task**: `NSH-11`（`V28-CORE-NSH11-SURF-R19`）
- **Status**: `DONE`（既有修复完整核对无回退；补齐单层 `0.35` 边框回归断言）

## 1. 复核结果（只读确认，零回退）

1. `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`（**未修改**）
   - `VenireInteractiveSurface.build` 已拆分 `clipShape`（不带 `side`）与 `shape`（带 `widget.side`）：`Material` 与 `InkWell.customBorder` 仅用 `clipShape`，`AnimatedContainer(ShapeDecoration)` 独占 `shape`，双层边框叠画已修复。
2. `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`（**未修改**）
   - 关闭按钮热区已为 `w-[24px] h-[24px]`（对齐 Flutter `24×24`）。
   - 选中边框为单层 `borderWidth: 1`、`hexWithAlpha(s.primary, 0.35 * t)`，语义色来自 `useVenireExpressiveTheme()`。
3. `nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`（**未修改**）
   - 展开态标题底部间距已为 `pb-[6px]`（对齐 Flutter `bottom: 6`），语义色来自 `useVenireExpressiveTheme()`。

## 2. 改动文件

仅修改 `BubblesShowcase.test.tsx` 与 `nsh-11` 卡，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`：

1. `nsh/workbench/BubblesShowcase.test.tsx`：新增 `NSH-11` 单层 `0.35` 边框透明度回归断言：`expect(hexWithAlpha(semantic.primary, 0.35)).toBe("rgba(49, 134, 255, 0.3500)")`。
2. `backlog/tasks/nsh-11 - Group-B-Design-System-修复-VenireInteractiveSurface-双层边框叠画-Bug-并对齐热区-间距.md`：保持 `status: Done`，追加 `V28-CORE-NSH11-SURF-R19` 复核记录与附带发现。

## 3. 命令与退出码

| 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| `nsh check --offline`（过滤 `bubbles/\|BubblesShowcase\|BubblesRealParity`） | `nsh/workbench` | `1`（raw）/ `0`（过滤） | **`ZERO_BUBBLES_TS_ERRORS`**（整仓 raw exit `1` 来自沙盒屏蔽 `nsh-m3/icons/rounded`） |

## 4. 附带只读发现（非本任务范围）

- 在 `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart` 上方的 **`VenireSurfaceCard`** 中，带 `side` 的 `shape` 仍同时传入 `AnimatedContainer(ShapeDecoration)`、`InkWell.customBorder` 与外层 `Material(shape: shape)`，建议 coordinator 另开任务评估是否同样拆分为无 `side` 的 `clipShape`（本轮严格遵守禁改 `flutter/` 约束，未作修改）。

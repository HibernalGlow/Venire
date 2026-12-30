# V29-R177-HEL-SPLIT-TOPBAR Handoff

- **日期**: 2026-12-30
- **任务**: 【P1 瘦身】拆分 `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`（原 716 行 → `<450` 行）
- **状态**: 已完成文件拆分与再导出；未执行编译/测试/提交（交由宿主机 AGY 兜底）

## 变更文件

1. **新增** `nsh/packages/venire-ui/src/components/chrome/PtiloTopBarParts.tsx`（约 370 行）
   - 迁移类型：`PtiloTopBarActionPlacement`、`PtiloTopBarBubblePlacement`、`PtiloTopBarItemRuleLike`、`PtiloTopBarZoneConfigLike`、`PtiloTopBarActionItem`、`ResolvedActionEntry`、`ActionShapeRun`
   - 迁移辅助逻辑：`resolveConfiguredActions`、`partitionActionRuns`、`CHROME_GLYPH_ICON_MAP`
   - 迁移子组件：`ChromeGlyphSlot`、`PtiloConnectedActionGroup`、`PtiloInlineSearchPillView`、`PtiloBubbleSlotPill`
2. **更新** `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`（约 350 行）
   - 保留 `PtiloTopBarProps` 与 `PtiloTopBar` 主组件
   - 通过 `export type { ... } from "./PtiloTopBarParts"` 完整再导出既有全部类型，确保零调用方破坏
3. **新增** 本回执 `nsh/migration/handoffs/20261230-r177_hel-split-topbar.md`

## 合规核对

- 仅使用 `view_file` / `write_to_file`；未调用 `run_command` / `grep_search` / `list_dir`
- NSH TSX 类型硬规：`style` / `accessibilityLabel` 均非箭头函数；未使用 `accessibilityState` / `numberOfLines` / `accessibilityRole`；未使用 `errorContainer` / `outline`
- 既有全部 `export` 均已在 `PtiloTopBar.tsx` 完整保留/再导出
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码及 `done_queue.jsonl`

## 宿主机待办

- 运行 TypeScript / NSH 类型检查与构建验证
- 确认 `PtiloTopBar` 桌面端与移动端渲染及溢出菜单交互正常后提交

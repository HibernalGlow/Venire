# R156 `WulfperlSkwirTabView.tsx` 主题 Token 落地回执

- **Task**: `V29-R156-HEL-CODE-WULF-THEME`
- **Date**: `2026-12-29`
- **Status**: CODE APPLIED（未运行测试/构建/提交，交宿主机 AGY 兜底；未写 `done_queue.jsonl`）
- **Reference Diff**: `nsh/migration/handoffs/20261230-r148_hel-wulf-theme-diff.md`
- **Target**: `nsh/workbench/WulfperlSkwirTabView.tsx`

## 变更摘要

1. 在 `VenireGlyph` 导入后新增：
   ```ts
   import { VENIRE_EXPRESSIVE_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
   ```
2. 在 `const dark = () => props.isDark();` 后新增：
   ```ts
   const palette = () => (dark() ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light);
   ```
3. 原 L123–129（现 L125–131）硬编码色值替换为 `palette().*`：
   - `bg` → `palette().canvas`
   - `cardBg` → `palette().surfaceLow`
   - `panelBg` → `palette().sidebarBg`
   - `borderColor` → `palette().outlineHairline`
   - `surfaceHigh` → `palette().surfaceHigh`
   - `textPrimary` → `palette().onSurface`
   - `textMuted` → `palette().onSurfaceVariant`
4. 原 L130–131（现 L132–133）按 **方案 B** 保留 Skwir 品牌绿（`accent` / `accentSoft` 原值不动），未触碰 `skwirOpenContract.ts`。

## 约束自检

- 未调用 `run_command` / `grep_search` / `list_dir`
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`skwirOpenContract.ts`
- 未写入 `done_queue.jsonl`
- 消费端 `WulfperlSkwirReaderPane.tsx` 字段名不变，零改动兼容

## 宿主机 AGY 待办

- 执行类型检查、构建及明暗双主题目测（重点留意暗色 `textMuted` 对比度与 `entryBadge` / 错误横幅）

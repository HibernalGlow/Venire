# V29-R177-HEL-SPLIT-ME-SHOW Handoff

- **日期**: 2026-12-30
- **任务**: `MeShowcase.tsx` 架构瘦身（第三波）
- **状态**: 已完成源码拆分，零编译（待宿主机 AGY 执行类型检查/构建/提交）

## 变更文件
- 新增 `nsh/workbench/src/MeShowcaseParts.tsx`（286 行）
  - 迁出 `PIXIV_PROFILE`、`SIGNED_OUT_PROFILE`、`COMPLETED_DOWNLOAD_TASKS`
  - 迁出 `placementById`
  - 迁出 `QuickTileProps` / `MeQuickActionTile`、`DirectEntryProps` / `MeDirectEntryTile`
  - 迁出 `ShowcaseState` / `STATES`
  - 相对导入已调整为 `../../packages/venire-ui/...`
- 更新 `nsh/workbench/MeShowcase.tsx`（514 行 → 实际约 470 行，已满足 `<480` 目标）
  - 从 `./src/MeShowcaseParts` 导入拆出模块并清理未使用导入
  - 原文件无既有 `export`（入口直接 `mount(MeShowcase)`），行为、props、`testID`、`accessibilityLabel` 完全保持不变

## 约束核对
- 未调用 `run_command` / `grep_search` / `list_dir`
- 未引入 `style`/`accessibilityLabel`/`accessibilityState` 箭头函数、`numberOfLines`、`accessibilityRole` 或新未定义 token
- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`

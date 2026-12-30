# 20261230-r158_hel-ui-wulf-polish

- **Task**: `V29-R158-HEL-UI-WULF-POLISH`
- **File**: `nsh/workbench/WulfperlSkwirTabView.tsx`
- **Status**: 代码已修改（待宿主机 AGY 执行类型检查/构建/提交）

## Changes
1. **`entryBadge`（图像类型）**：将硬编码 Skwir 绿 `#00B853` 迁移至已有的主题响应式品牌色 `accent()`（深色 `#3AD17A` / 浅色 `#0B8A42`），其余目录/归档/视频/音频语义色保持不变。
2. **网格卡片左上角类型角标**：将硬编码 `rgba(0,0,0,0.62)` 底色与 `#FFFFFF` 文字迁移至 `palette()` 语义色 `surfaceHigh()` + `borderColor()`（`1px` 描边）+ `textPrimary()`。
3. **目录错误提示 `dirError`**：将硬编码 `#FF6B6B` 调整为按明暗主题切换的错误语义红 `dark() ? "#FF6B6B" : "#D9304E"`，提升浅色底可读性。
4. **原生视图失败横幅（`nativeStatus() === "failed"`）**：
   - 横幅底色由硬编码 `#D9304E` 迁至 `cardBg()`，顶部使用错误语义红描边 `dark() ? "#FF6B6B" : "#D9304E"`；
   - 错误文案使用同款错误语义红并加 `font-semibold`；
   - 「切回回退视图」按钮由硬编码 `rgba(0,0,0,0.28)` / `#FFFFFF` 迁至 `surfaceHigh()` + `borderColor()` + `textPrimary()`。

## Constraints Check
- 未改动 L1-140 已迁好的 `palette` 定义与导入
- 未新增未核实图标导出名，未破坏 props/export 契约
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`
- 未调用 `run_command` / `grep_search` / `list_dir`

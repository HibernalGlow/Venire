# 20261230-r161_hel-ui-wulf-sidebar

- **任务 ID**: `V29-R161-HEL-UI-WULF-SIDEBAR`
- **目标文件**: `nsh/workbench/WulfperlSkwirTabView.tsx`（仅修改 `renderSidebarPane` 侧栏模式/卷/标签区段，未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`）

## 改动摘要

1. **模式切换按钮**：为「原版 Skwir」与「Wulfperl 阅读器」补齐 `accessibilityLabel`（切换为原版 Skwir 视图 / 切换为 Wulfperl 阅读器视图）与 `accessibilityState={{ selected: nativeMode() / !nativeMode() }}`。
2. **位置与卷切换按钮**：为 `roots()` 列表项补齐 `accessibilityLabel`（`打开归档/打开目录 ${root.label}`）与 `accessibilityState={{ selected: active }}`。
3. **标签筛选与清除按钮**：
   - 清除按钮将 `accessibilityLabel` 统一为 `清除标签筛选 #${selectedTag()}` 并补齐 `accessibilityState={{ disabled: false }}`。
   - 每个 `SkwirTagFacet` 标签芯片补齐 `accessibilityLabel`（`标签筛选 #${tagLabel}，${facet.count} 项`）与 `accessibilityState={{ selected: active }}`，并复用局部 `tagLabel`。
4. **空标签提示可读性**：使用现有 `cardBg()`、`borderColor()`、`textPrimary()`、`textMuted()` 令牌封装空态卡片，拆分为「暂无本地标签」标题与简洁引导说明，提升对比度与层次感。

## 契约与验证边界

- 无新增导入，未变更 `WulfperlSkwirTabViewProps` 或组件导出契约。
- 按工具约束未在本地运行构建/测试/提交，待宿主机 AGY 执行类型检查、渲染与提交流程。

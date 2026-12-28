# [V28-DETAIL-MOUNT-R8] 统一 `DetailCustomizerPreviewShowcase.tsx` 末尾 `mount()` 调用

- **任务编号**：`V28-DETAIL-MOUNT-R8`
- **角色**：`group-page-me` → `coordinator`
- **状态**：`COMPLETE`
- **边界核查**：仅修改 `nsh/workbench/DetailCustomizerPreviewShowcase.tsx`（1 行）；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 核查与改动
- 对比 `ExpressiveShowcase.tsx:681`（`mount(ExpressiveShowcase);`）与 `DetailShowcase.tsx:292`（`mount(DetailShowcase);`）。
- 原 `DetailCustomizerPreviewShowcase.tsx:634` 使用了箭头函数包裹：`mount(() => <DetailCustomizerPreviewShowcase />);`。
- **已修改**为：`mount(DetailCustomizerPreviewShowcase);`，与仓内既有 Showcase 完全一致，避免 `open()` 时出现空树风险。

## 命令与退出码
- `python3` 对比 `ExpressiveShowcase.tsx` / `DetailShowcase.tsx` / `DetailCustomizerPreviewShowcase.tsx` 末尾 `mount()`：**exit 0**
- `client:replace_file_content`（1 处替换）：**success**

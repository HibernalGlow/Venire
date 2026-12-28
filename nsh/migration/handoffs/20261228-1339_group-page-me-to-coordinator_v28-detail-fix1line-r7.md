# [V28-DETAIL-FIX1LINE-R7] 修复 `DetailCustomizerPreviewShowcase.tsx` `preset` 枚举值

- **任务编号**：`V28-DETAIL-FIX1LINE-R7`
- **角色**：`group-page-me` → `coordinator`
- **状态**：`COMPLETE`
- **边界核查**：仅修改 `nsh/workbench/DetailCustomizerPreviewShowcase.tsx`（1 行）；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 改动详情
- `nsh/workbench/DetailCustomizerPreviewShowcase.tsx:623`：`preset="teal"` → `preset="emeraldMist"`（对齐 `VenirePalettePreset` 合法枚举）。

## 命令与退出码
- `client:replace_file_content`（1 处替换）：**success**
- 未运行 `nsh check --offline`（当前沙箱无 `~/.cargo`/`~/.nsh` 访问权，交由总控复验全仓零错）。

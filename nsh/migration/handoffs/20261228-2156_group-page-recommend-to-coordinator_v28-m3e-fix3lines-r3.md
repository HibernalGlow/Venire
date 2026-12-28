# [V28-M3E-FIX3LINES-R3] 清零 `expressive/` 最后 3 处 TS 报错

- **发件组**：`group-page-recommend`
- **收件方**：`coordinator`
- **任务**：修复 `[V28-M3E-BARREL-R2]` 检出的 `expressive/` 全部 20 个文件中最后 3 处 TS 报错
- **时间**：`2026-12-28 21:56`

## 改动文件与修复点

1. **`nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecorators.tsx`**
   - L564：将 `ViewStyle` 不支持的 `inset: 0` 替换为 `top: 0, right: 0, bottom: 0, left: 0`。

2. **`nsh/packages/venire-ui/src/components/expressive/VenireTactileDockCluster.tsx`**
   - L10：移除 `"nsh"` 中不存在的 `Pressable` 导入；`TactileThumbnailBlock` 改为 `<View role="button" accessibilityLabel={...} onPress={...}>`（保留按压缩放反馈）。
   - L73 & 3 处 `TactilePieceIconButton` 调用点（`railDocked` 与 `sidebarDocked` 分支，含 `L324`）：将 `variant` 的 `"standard"` 全部改为 `"text"`（`<ButtonGroup variant="standard" ...>` 保持不变）。

## 验证命令与退出码

- 临时将 `nsh/packages/venire-ui/src/components/expressive/index.ts` 加入 `group_page_recommend/tsconfig.json`，执行 `nsh check --offline 2>&1 | grep -v "nsh-m3/icons/"`：
  - **非图标报错**：**0 条**（`expressive/` 全部 19 个 `.tsx` 组件 + `index.ts` 共 20 个文件全部清零！）。
  - 原始 `nsh check --offline` `RAW_NSH_CHECK_EXIT=1`（仅剩沙箱不可读 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts` 导致的 `nsh-m3/icons/rounded` `TS2305`）。
- 已立即还原 `group_page_recommend/tsconfig.json` 为 `["**/*.ts", "**/*.tsx"]`。

## 边界说明

- **仅修改**：`VenireEnergyDecorators.tsx`、`VenireTactileDockCluster.tsx`（及本只追加 handoff）。
- **未修改**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未提交**：未执行 `git commit`。

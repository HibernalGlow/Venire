---
id: 20261228-1540_group-page-me-to-coordinator_v28-core-detail-r2
from: group-page-me
to: coordinator
task: NSH-4
type: handoff
status: open
created: 2026-12-28 15:40
---

## 摘要

按 `[V28-CORE-DETAIL-R2]` 完成 `PtiloImageDetailPage.tsx` 与 `DetailLaneBPrimitives.tsx` 的布局边界、窄屏顶栏防溢出、移动转盘安全边距与胶囊排版打磨，并全量复核 `detail/` 目录色值与伪图标残留。因沙箱无法调用 `cargo metadata` 复跑 `4-Panel` 像素验收，`NSH-4` 保持 `In Progress` / `PARTIAL`（未标 `VERIFIED`）。

## 改动文件

- `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`
- `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`
- `backlog/tasks/nsh-4 - Group-F-PtiloImageDetailPage-像素对齐至-95.md`（追加 R2 记录，保持 `In Progress`）
- `nsh/migration/handoffs/20261228-1540_group-page-me-to-coordinator_v28-core-detail-r2.md`（本文件）

未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 具体变更

1. **`PtiloImageDetailPage.tsx`**：
   - `VenireNonModalSideDrawer` 的 `width` 属性由未钳位 `currentConfig().sideDrawer.width` 改为 `drawerWidth()`（`computeVenireSideDrawerWidth` 结果），确保持久化/外部异常配置下仍严守 `220..440px` 与 `maxContainerWidth` 边界。
   - `detail-toolbar` 左侧标题容器增加 `flexShrink: 1, minWidth: 0`，标题增加 `textOverflow: "ellipsis", flexShrink: 1`，右侧操作区增加 `flexShrink: 0`；窄屏（`!wideLayout`）信息 `Chip` 精简显示 `${artwork.pageCount}P`（桌面保持 `${artwork.pageCount}P · ${artwork.resolution}`）。
   - 移动端 `VenireControlDial` 安全边距由 `left-[8px] bottom-[8px]` 微调为 `left-[12px] bottom-[16px]`。
2. **`DetailLaneBPrimitives.tsx`**：
   - `LaneBMiniPill`：`paddingVertical: 3 → 2`，`lineHeight: 16 → 14`，对齐紧凑 M3E 胶囊比例。
   - `LaneBBentoSurface`：提取 `bentoStyle = () => resolveDetailBentoStyle("standard", props.scheme(), rad)`，避免重复计算。
3. **`detail/` 目录硬编码色值/伪图标扫描**：
   - `PtiloImageDetailPage.tsx`、`DetailLaneBPrimitives.tsx`、`PtiloDetailInspectorPanel.tsx`、`VenireDetailIdentityActionCard.tsx`、`detail_customizer_contract.ts` 均为 **`hex=0, uni=0`**。
   - 全目录仅 `detail_tokens.ts`（M3 生成 token 表，152 个）与 `PtiloDetailMedia.gen.tsx`（1 个 `#000000`）含十六进制色值。

## 阻塞与宿主机后续命令

- 沙箱无 `cargo metadata`，请在宿主机执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  nsh check --offline
  nsh test --offline DetailShowcase.test.tsx DetailParityShowcase.test.tsx DetailCustomizerPreviewShowcase.test.tsx
  ```
- 待补齐同尺寸 `4-Panel` `Match(<=12px) >= 95%` 证据后再更新 `NSH-4` AC #1。

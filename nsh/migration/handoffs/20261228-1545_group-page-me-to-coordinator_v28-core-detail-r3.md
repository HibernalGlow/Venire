---
id: 20261228-1545_group-page-me-to-coordinator_v28-core-detail-r3
from: group-page-me
to: coordinator
task: NSH-4
type: handoff
status: open
created: 2026-12-28 15:45
---

## 摘要

按 `[V28-CORE-DETAIL-R3]` 对 `nsh/packages/venire-ui/src/components/detail/` 下除 `PtiloImageDetailPage.tsx` 外的核心子组件（`VenireDetailIdentityActionCard.tsx`、`VenireDetailTagChip.tsx`、`VenireDetailBentoSurface.tsx`、`DetailLaneBPrimitives.tsx`）完成 `nsh-m3@0.3.3` 原语替换与暗/亮对比度及窄屏截断边界加固。严格仅修改 `detail/` 目录。

## 改动文件

- `nsh/packages/venire-ui/src/components/detail/VenireDetailIdentityActionCard.tsx`
- `nsh/packages/venire-ui/src/components/detail/VenireDetailTagChip.tsx`
- `nsh/packages/venire-ui/src/components/detail/VenireDetailBentoSurface.tsx`
- `nsh/migration/handoffs/20261228-1545_group-page-me-to-coordinator_v28-core-detail-r3.md`（本文件）

未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 具体变更

1. **`VenireDetailIdentityActionCard.tsx`**：
   - 将手搓「+ 关注 / 已关注」胶囊迁移至 `nsh-m3@0.3.3` `<Button>`（`variant={isFollowed ? "tonal" : "filled"}`, `size="small"`, `shape={isFollowed ? "square" : "round"}`, `radius={isFollowed ? 10 : 999}`）。
   - 将手搓「翻译 / 原文」胶囊迁移至 `nsh-m3@0.3.3` `<Button>` + `<Icon source={TAG} />`（`variant={isTranslated ? "tonal" : "outlined"}`, `size="small"`, `shape="round"`）。
   - 为标题 `minWidth: 0`、来源徽章、作者头像、`P` 跳转按钮、关注按钮补充 `flexShrink: 0`，并为系列胶囊增加 `maxWidth: "100%", overflow: "hidden"` 与文本 `flexShrink: 1, minWidth: 0`，防止长标题/长系列名在窄屏溢出或挤压按钮。
2. **`VenireDetailTagChip.tsx`**：
   - 根容器增加 `maxWidth: "100%"`，前缀 `prefixText` 加 `flexShrink: 0`，标签文本加 `flexShrink: 1, minWidth: 0`，修正超长标签截断边界；保持选中态 `2px` 前景边框对比度。
3. **`VenireDetailBentoSurface.tsx`**：
   - `VenireDetailMiniPill` 与 `VenireDetailBentoSectionHeader` 的 `countText` 徽章均增加 `flexShrink: 0`，防止长节标题挤压操作胶囊或数量徽章。
4. **`DetailLaneBPrimitives.tsx`**：
   - R2 已完成 `hex=0, uni=0`、`LaneBMiniPill` 紧凑行高与 `LaneBBentoSurface` 样式收敛，本轮复核无新增越界或硬编码问题。

## 阻塞与宿主机后续命令

- 沙箱无 `cargo metadata`，请在宿主机执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  nsh check --offline
  nsh test --offline DetailShowcase.test.tsx DetailParityShowcase.test.tsx
  ```
- 待 `4-Panel` `Match(<=12px) >= 95%` 实测完成前，`NSH-4` 保持 `In Progress` / `PARTIAL`。

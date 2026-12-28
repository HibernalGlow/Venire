---
id: NSH-40
title: '[细节打磨] 跨页小细节缺陷巡检与修复（图标/圆角/截断/间距/状态一致性）'
status: In Progress
assignee:
  - group-polish-audit
created_date: '2026-12-28T12:39:00Z'
labels:
  - polish
  - ui-audit
  - bugfix
priority: medium
ordinal: 40000
dependencies: []
references:
  - backlog/decisions/nsh-m3-vanilla-design-system.md
---

## Description

对已迁至 `nsh-m3@0.3.3` 的页面与组件做一轮跨页小细节缺陷巡检与修复：包括不支持的 `svg` 警告（`warn svg: unsupported source`）、文字溢出/省略号截断、窄屏重叠、按钮/徽标垂直居中对齐、图标大小不一致、暗/亮主题残留硬编码颜色等。

## Scope

- 重点清理 `App.test.tsx` 中刷屏的 `warn svg: unsupported source`（Heart 图标等）。
- 巡检 `ConnectedButtonGroup` / `PtiloTopBar` / 各页面中的对齐、间距、硬编码颜色与 `numberOfLines` 兼容问题。
- 产出问题清单、最小修复 diff（仅改无冲突独立文件，热点文件只给变更单）及 handoff。

## Acceptance Criteria

- [x] 产出按严重度分级的跨页小细节缺陷清单与定位（文件:行号）。
- [x] 修复无并发冲突的高优先级细节问题并记录验证命令/退出码（页面侧内联 SVG、`numberOfLines`、硬编码绿色均已清零；宿主已确认 `nsh check --offline` `0 errors, 0 warnings`）。
- [x] 新增只追加 handoff md，禁止 `git commit`。

## Progress Report (R1 → R11 → R14, `2026-12-28`)

最终只读复扫范围：`nsh/workbench/pages/` 与 `nsh/packages/venire-ui/src/components/`，共 **518** 个 `.ts/.tsx` 文件（R11 为 514；R1 基线含 `nsh/workbench/` 非递归与 showcase 共 548）。

| 指标 | R1 基线 | R11 实测 | R14 最终实测 | 总变化（R1→R14） | 说明 |
| --- | ---: | ---: | ---: | ---: | --- |
| 内联 `<svg>` / `data:image/svg+xml` 资产 | 57（8 文件） | 0 资产（1 处守卫） | **0 实际资产**（1 处守卫） | **-100%** | 仅 `ConnectedButtonGroup.tsx:86` 为 `icon.trimStart().startsWith("<svg")` 守卫判断 |
| `numberOfLines={...}` JSX prop | 8（3 文件） | 0（0 文件） | **0**（0 文件） | **-100%** | 已全部清零 |
| `style={{ numberOfLines }}` | 106（35 文件） | 35（23 文件） | **3**（3 个 `.gen.tsx`） | **-97.2%** | **手写源码 0 残留（-100%）**；仅剩 `PtiloDetailMedia.gen.tsx:66`、`MeTinyBadge.gen.tsx:15`、`PtiloSearchArtistScopeBar.gen.tsx:25` |
| 硬编码 `#6B8E42` | — | 0（0 文件） | **0**（0 文件） | — | 已全量清零 |
| 硬编码 `#5D7A44` | 多处 | 3（1 文件） | **3**（1 文件） | 收敛至真源 | 仅 `expressive_theme.tsx:50,92,137`（主题 preset 种子定义真源） |
| 硬编码 `#ACD28B` | 多处 | 9（8 文件） | **9**（8 文件） | 收敛 | 6 个 token 文件（7 处）+ 2 个 sidebar 组件（2 处） |

详见只追加 handoff：
- `nsh/migration/handoffs/20261228-2201_group-polish-audit-to-coordinator_nsh40-audit-r11.md`
- `nsh/migration/handoffs/20261228-2215_group-polish-audit-to-coordinator_nsh40-finalcheck-r14.md`

## V28-CORE-NSH40-POLISH-R20 核心目录巡检与无障碍修复（2026-12-28）

- 见 handoff `20261228-1515_group-polish-audit-to-coordinator_v28-core-nsh40-polish-r20.md`。
- **巡检范围**：`nsh/packages/venire-ui/src/components/{expressive,sidebar,bubbles}/`。
- **零残留确认**：
  - `numberOfLines`：**0**
  - 内联 `<svg>` / `<Svg>`：**0**
  - 硬编码 `#6B8E42`：**0**
  - 硬编码 `#ACD28B`：**0**（该三目录内）
  - `#5D7A44`：**3**（仅 `expressive/expressive_theme.tsx:50,92,137` 预设种子定义真源，保留不改）
- **最小修复（5 处 `accessibilityLabel`）**：
  1. `sidebar/VenireSidebarWorkspaceHeader.tsx:46` → `accessibilityLabel={props.workspace().name}`
  2. `sidebar/VenireSidebarWorkspaceQuickStrip.tsx:101` → `accessibilityLabel="管理工作区"`
  3. `bubbles/VenireWorkspaceSwitcherPopover.tsx:366` → `accessibilityLabel="关闭工作区切换面板"`
  4. `expressive/VenireEnergyDecorators.tsx:876` → `accessibilityLabel="切换交叠偏移"`
  5. `expressive/VenireMetaphorSegmentedSlider.tsx:386` → `accessibilityLabel={stop.label}`
- **保留未改（通用容器无专属标签 prop）**：`expressive/VenireActionGlowLayer.tsx:1203`、`expressive/VenireEnergyDecorators.tsx:540`。
- **验证结果**：Zeron CLI（`glow-air`）`cd nsh/workbench && nsh check --offline` → **`exit 0`**（`7138 ms`，`No type errors in .`）。

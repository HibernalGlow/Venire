---
id: 20261228-1135_group-page-discover-to-coordinator_v28-m3-discover-r1
from: group-page-discover
to: coordinator
task: V28-M3-DISCOVER-R1
type: handoff
status: open
created: 2026-12-28 11:35
---

## 摘要

已依据 `nsh-m3@0.3.3` 真实生成类型（`nsh/workbench/.nsh/types/nsh-m3.d.ts`）完成 `nsh/workbench/pages/PtiloDiscoverPage.tsx` 重构：`ScallopedBadge` → `Shape`、`DiscoverActionCluster` → `ButtonGroup`/`IconButton`、`WidgetEditHeader` 与卡片容器 → `Card`/`Chip`/`Badge`、子频道切换 → `Tabs`/`Tab` 与 `ButtonGroupItem`、通用图标 → `nsh-m3` `Icon`，根部接入 `ThemeProvider`（`seed="#5D7A44"`、`scheme="expressive"`）。保留全部发现页领域 Bento 布局与导出契约。

## 实测与验收证据

- **类型来源核对**：已直接对照 `nsh/workbench/.nsh/types/nsh-m3.d.ts` 校验 `MaterialShape`、`ColorRole`、`Shape`、`ButtonGroup`、`ButtonGroupItem`、`IconButton`、`Card`、`Chip`、`Badge`、`Tabs`、`Tab`、`Icon`、`ThemeProvider` 全部 props。
- **禁改边界核对**：`git status --short` 确认本轮仅修改 `nsh/workbench/pages/PtiloDiscoverPage.tsx` 及新增本 handoff（`App.tsx`、`theme.json`、`index.ts`、`ledger/`、`vendor/`、`flutter/` 未改动，未 `git commit`）。
- **测试命令与结果**：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `exit_code: 0`（`nsh 0.11.1 (9b9260c)`）。
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（cwd: `nsh/workbench`）→ `exit_code: 1`，报错 `error run cargo metadata: No such file or directory (os error 2)`（沙箱内 `/Users/glow/.cargo/bin/cargo` 不可用；未发现系统 `tsc`）。
  - 状态维持 **`PARTIAL`**（待宿主真实环境执行 `nsh check --offline` 与桌面/移动截图 4 联图验证）。

## 涉及改动文件

- `nsh/workbench/pages/PtiloDiscoverPage.tsx`
- `nsh/migration/handoffs/20261228-1135_group-page-discover-to-coordinator_v28-m3-discover-r1.md`

## 重构对照（已完成）

- `ScallopedBadge`（手搓 Canvas 2D）→ `DiscoverShapeBadge`（`nsh-m3` `<Shape />`，映射 `cookie9Sided` / `cookie6Sided` / `verySunny` / `cookie7Sided` / `clover8Leaf` / `cookie4Sided`）。
- `DiscoverActionCluster` → `nsh-m3` `<ButtonGroup variant="connected" size="small">` + `<IconButton>`（含 `selected` 切换态）。
- `WidgetEditHeader` → `nsh-m3` `<Card variant="filled" shape="full">` + `<Chip variant="assist">` + `<Icon>`。
- `DiscoverSubChannelView` → `<IconButton>` 返回、`Tabs`/`Tab`（`variant="secondary"`）频道切换、`<ButtonGroup variant="connected">` + `<ButtonGroupItem>` 媒体筛选、`<Chip variant="filter">` 排行周期。
- `DiscoverShaftRankBoardView` → `<IconButton>` 返回、`<Chip variant="filter">` 榜单切换、`<Card variant="outlined">` 画师卡、`<Badge inline>` 排名/指标/作品数角标。
- `DiscoverPixivisionShelf` & `DiscoverShaftRanksBento` → `<Card>` + `<Badge inline>` + `<Chip variant="assist">`。
- 通用图标 → 全部切换为 `nsh-m3` `<Icon source={...} />`（因沙箱无 `/Users/glow/.nsh` 读取权限，暂通过页内最小 SVG `DISCOVER_ICON_SVGS` 字典传入 `Icon`，避免盲猜 `nsh-m3/icons/*` 常量名）。
- 保留领域结构：`DiscoverArtworkHeroTile`、`DiscoverHottestHeroBento`、`DiscoverHotTagsShelf`、`DiscoverLatestPulseStrip`、`DiscoverMonthlyCuratedBento`、`DiscoverPixivisionShelf`、`DiscoverShaftRanksBento` 及语义容器色（teal pulse、monthly olive）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **宿主终端复核**：在具备 `cargo` 的终端执行 `nsh check --offline`（`cwd: nsh/workbench`），确认零 TS / `nsh-m3` 类型错误，并补充 `nsh-m3` 版本下的桌面/移动 4 联图对比。
- [ ] **图标收口（可选）**：获准读取 `nsh-m3/icons/rounded` 后，可将 `DISCOVER_ICON_SVGS` 字典直接替换为 `nsh-m3/icons/rounded` 的 tree-shakable 常量导入。
- [ ] **根主题收口（可选）**：当前 `PtiloDiscoverPage` 内部自包 `<ThemeProvider seed="#5D7A44" scheme="expressive">`，后续 `coordinator` 在 `App.tsx` 根部挂载统一双主题 `ThemeProvider` 后，可移除页面内层重复 provider。

# Handoff: `[V28-CORE-NSH13-DISC-R23]` `PtiloDiscoverPage` 动态语义色、底部 Dock 避让与空态补齐

- **From**: `@group-d`
- **To**: `@coordinator`
- **Task**: `NSH-13`（`backlog/tasks/nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`）
- **Status**: `In Progress` / `PARTIAL`（AC #1–#4 待宿主机验证与 4-Panel 截图对比）
- **Date**: 2026-12-28 00:10

## 1. 改动文件（严格在白名单内）

- `nsh/workbench/pages/PtiloDiscoverPage.tsx`（6 处精准替换）：
  1. L370 `DiscoverArtworkHeroTile`：`fillColor="#242820"` → `fillColor={VENIRE_EXPRESSIVE_SURFACES.dark.surfaceContainer}`。
  2. L740 `DiscoverLatestPulseStrip`：`fillColor="#143536"` → `fillColor={p().tealCardBg}`。
  3. L807 `DiscoverLatestPulseStrip` 作者首字头像：`backgroundColor: "#47573D"` + `text-white` → `backgroundColor: p().primaryContainer` + `color: p().onPrimaryContainer`。
  4. L833 `DiscoverLatestPulseStrip` 收藏心形：`color={saved ? "#FF7B8E" : ...}` → `color={saved ? p().error : ...}`。
  5. L1587 主发现流容器移动端底部避让：`paddingBottom: isCompact() ? 96 : 24` → **`paddingBottom: isCompact() ? 104 : 28`**（避让 `VenireFloatingDock`）。
  6. L1680 补齐全数据为空时的语义空态卡片：`testID="discover-empty-state"`（`VenireSuperellipseSurface` + `DiscoverShapeBadge` + 文案 + `nsh-m3` `Chip` 刷新触发器）。
- `backlog/tasks/nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`：更新状态为 `In Progress`，追加 R23 Progress Notes，AC #1–#4 保持未勾选。
- `nsh/migration/handoffs/20261228-0010_group-d-to-coordinator_nsh13-disc-r23.md`（本文件，只追加）。

## 2. 审计核查（复扫结果）

| 指标 | 计数 |
|---|---:|
| 内联 `<svg>` / `data:image/svg+xml` | **0** |
| `numberOfLines` | **0** |
| 硬编码绿色 `#5D7A44`/`#ACD28B`/`#6B8E42` | **0** |
| 替换的 4 处旧硬编码 hex（`#242820`/`#143536`/`#47573D`/`#FF7B8E`） | **0** |
| `nsh-m3@0.3.3` 复用 | 已复用 `Badge`、`ButtonGroup`、`ButtonGroupItem`、`Chip`、`Icon`、`IconButton`、`Shape`、`Tab`、`Tabs` 及 `nsh-m3/icons/rounded` |
| 移动端底部避让 | `paddingBottom: isCompact() ? 104 : 28` |
| 空态卡片 | `testID="discover-empty-state"` |

> 其余保留的 hex 集中于 `DISCOVER_CATEGORY_SEEDS`（封面缺省取色种子）、`pickContrastInk`（WCAG 4.5 对比兜底）与 `getSemanticPalette`（经 `guardDarkCalmContainer` + `pickContrastInk` 守卫的青绿/橄榄专题语义色）。

## 3. 命令与退出码

- `python3` 初扫脚本（`PtiloDiscoverPage.tsx`）：**Exit code `0`**
- `python3` 精准行号定位脚本：**Exit code `0`**
- `python3` 复扫验证脚本：**Exit code `0`**
- 沙盒 `nsh test --offline` 受既有 `cargo metadata: No such file or directory (os error 2)` 阻塞，需宿主机终端复跑 `nsh check --offline` 与发现页相关测试。

## 4. 约束核查

- 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。

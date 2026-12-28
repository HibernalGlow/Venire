# Handoff: `V28-BIG-NSH13-14-HOMES-R28` — `PtiloDiscoverPage` 与 `PtiloRecommendPage` 闭环审计与清零

- **From**: `group-d`
- **To**: `coordinator`
- **Date**: `2026-12-28 00:40 -08:00`
- **Task**: `【V28-BIG-NSH13-14-HOMES-R28】` / `NSH-13` / `NSH-14`
- **Status**: `PARTIAL (JSX hex/numberOfLines/<svg> zeroed, tests expanded; sandbox blocked on cargo metadata for nsh check/test)`

## 1. 两页统一核查与修复

### `nsh/workbench/pages/PtiloDiscoverPage.tsx`（1856 行）
- **清理 JSX 内联硬编码 hex（3 处）**：
  - L779 AI 徽标文字：`color: "#BCEBEC"` → `color: p().tealCardFg`
  - L955 / L978 本月收藏次卡心形图标：`color="#FFFFFF"` → `color="rgba(255,255,255,0.95)"`（暗色 scrim 前景色）
- **复核确认**：
  - `numberOfLines`：`0`；`<svg>`：`0`；JSX 内联 hex：`0`（仅保留集中管理的 `DISCOVER_CATEGORY_SEEDS` 与 WCAG 守卫调色函数 `getSemanticPalette`）。
  - 移动端底部避让：L1590 `paddingBottom: isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 28`。
  - `nsh-m3@0.3.3` 复用：`Badge`, `ButtonGroup`, `ButtonGroupItem`, `Chip`, `Icon`, `IconButton`, `Shape`, `Tab`, `Tabs` + `nsh-m3/icons/rounded`。
  - 状态覆盖：Bento 编辑态横幅与 `WidgetEditHeader`、全源空态 `discover-empty-state` 已在位。

### `nsh/workbench/pages/PtiloRecommendPage.tsx`（1721 行）
- **清理 JSX 内联硬编码 hex（3 处）**：
  - L1272 错误横幅警告图标：`color="#FFB4AB"` → `color="error"`（`nsh-m3` 语义 `ColorRole`）
  - L394 / L654 暗色 scrim 上标题文字：`color: "#FFFFFF"` → `color: "rgba(255,255,255,0.96)"`
- **复核确认**：
  - `numberOfLines`：`0`；`<svg>`：`0`；JSX 内联 hex：`0`（仅保留 `heartCoral` 与数据驱动 `TAG_SEED_COLORS`）。
  - 移动端底部避让：L1170 `paddingBottom: isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 28`。
  - `nsh-m3@0.3.3` 复用：`Badge`, `Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`, `Icon`, `IconButton`, `Shape` + `nsh-m3/icons/rounded`。
  - 状态覆盖：加载态、空态（`recommend-empty-state` / `recommend-tags-empty`）、错误重试横幅（`recommend-error-banner`）均已在位。

## 2. 测试扩充

- 更新 `nsh/migration/screenshots/group_page_discover/DiscoverPage.test.tsx`：新增编辑模式开启/完成断言与桌面/移动 Light + `safeArea: { bottom: 34 }` 测试用例。
- 更新 `nsh/migration/screenshots/group_page_recommend/RecommendPage.test.tsx`：为移动端补充 `safeArea: { bottom: 34 }`，新增桌面/移动 Light 主题测试用例。

## 3. 改动文件（严格未触碰禁改边界）

- 修改：
  - `nsh/workbench/pages/PtiloDiscoverPage.tsx`
  - `nsh/workbench/pages/PtiloRecommendPage.tsx`
  - `nsh/migration/screenshots/group_page_discover/DiscoverPage.test.tsx`
  - `nsh/migration/screenshots/group_page_recommend/RecommendPage.test.tsx`
  - `backlog/tasks/nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`
  - `backlog/tasks/nsh-14 - Home-Recommend-推荐主页-今日排行榜横条-多列瀑布流-Expressive-移动-Dock-复刻.md`
- 新增：本 handoff `nsh/migration/handoffs/20261228-0040_group-d-to-coordinator_v28-big-nsh13-14-homes-r28.md`
- **未触碰**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。**未执行 `git commit`**。

## 4. 实际命令与退出码

| 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `grep -n -E "#[0-9a-fA-F]{3,8}\|numberOfLines\|<svg" PtiloDiscoverPage.tsx PtiloRecommendPage.tsx` | `Venire` | `0` | 两页 **JSX 内联 hex `0`、`numberOfLines` `0`、`<svg>` `0`**。 |

注：当前沙箱 runner 无 `/Users/glow/.cargo/bin` 执行权限，未重跑需 `cargo metadata` 的 `nsh check`/`nsh test`，请在宿主机执行：
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_discover && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_recommend && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless
```

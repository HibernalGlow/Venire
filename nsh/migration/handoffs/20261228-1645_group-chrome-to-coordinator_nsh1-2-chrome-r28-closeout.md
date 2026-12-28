---
id: 20261228-1645_group-chrome-to-coordinator_nsh1-2-chrome-r28-closeout
from: group-chrome
to: coordinator
task: NSH-1, NSH-2, NSH-chrome
type: handoff
status: open
created: 2026-12-28 16:45
---

## 摘要

已完成 **`[V28-BIG-NSH1-2-CHROME-R28]`** 核心外壳组件族（`sidebar/` + `bubbles/` + `chrome/`）的统一审计、无障碍标签与长标题截断补齐、三份 Showcase 测试扩充以及行数/括号平衡自检。因本机并发 `nsh` 进程占用共享 `.describe.lock`，`nsh check --offline` 在 `workbench/` 超时（`CLIENT_TIMEOUT`），未强杀他人进程，交由空闲后一键复跑确认。

## 1. 组件族静态审计结果（全量实测）

- **`sidebar/`**：
  - `VenireSidebar.tsx`：`181` 行、`hex=0`、`numberOfLines=0`、`svg=0`、已有 `accessibilityLabel="侧边导航栏"`，折叠/展开宽度插值 `64 ↔ 220` 正常。
  - `VenireSidebarNavItem.tsx`：`249` 行、`numberOfLines=0`、`svg=0`；`hex=32` 均为 `venire.DESIGN` EnergyUI 规范要求的手选 Hue-Shifting 家族色板（`basePlane`/`midColor`/`topColor`/`highlightColor`），保留未改。
  - 其余 7 个子文件均 `hex=0`、`numberOfLines=0`、`svg=0`。
- **`bubbles/`**：
  - `VenireSidebarWorkspaceBubbles.tsx`：升级后 `185` 行、`hex=0`、`numberOfLines=0`、`svg=0`；已为根节点补齐 `accessibilityLabel="工作区气泡列表 (N)"`，折叠/展开态溢出胶囊均有无障碍标签。
  - `types.ts`：`496` 行、`numberOfLines=0`、`svg=0`、`hex=50`（规范色板与预设常量定义文件）。
- **`chrome/`**：
  - `PtiloTopBar.tsx`：升级后 `636` 行、`hex=0`、`numberOfLines=0`、`svg=0`（已基于 `nsh-m3@0.3.3` `ButtonGroup`/`Button`/`IconButton`/`Chip`/`Badge`/`Menu`/`MenuItem`/`Divider`）；本轮补齐：
    - 顶栏根 `<View>` `accessibilityLabel={`${props.title()} 顶栏`}`；
    - `PtiloInlineSearchPillView` `<Chip>` `accessibilityLabel={props.hint}`；
    - `PtiloBubbleSlotPill` `<Badge>` `accessibilityLabel={`工作区气泡 ${props.text()}`}`；
    - 桌面合并单行左侧标题区追加 `maxWidth: 260, overflow: "hidden"` 与 `<Text class="text-[22px] font-bold truncate" style={{ flexShrink: 1 }}>`，防止长标题挤压居中 `VenireSegmentedBar`。
  - `VenireEnergyHeaderHorizon.tsx`（重导出 `energy/VenireEnergyHeaderHorizon.tsx`）：`hex=0`、`numberOfLines=0`、`svg=0`，Canvas 高斯光谱与 `240ms` 退场动画正常。
  - `VenireEnergyOverlapBadge.tsx`（`hex=1` `#FFFFFF`）与 `VenireSegmentedBar.tsx`（`hex=1` `#FFFFFF`）：均为高饱和渐变上的纯白图标前景色；`ConnectedButtonGroup.tsx:86` 为 `startsWith("<svg")` 运行时判定，非内联 `<svg>`。

## 2. Showcase 测试扩充与自检结果

- **`nsh/workbench/SidebarShowcase.test.tsx`**（`152` 行，`diff{()[]}=(0,0,0)`）：新增 R28 边界与无障碍守卫用例。
- **`nsh/workbench/BubblesShowcase.test.tsx`**（`337` 行，`diff{()[]}=(0,0,0)`）：补充超长拉丁工作区标题 `resolveBubbleInitials` 截断回退断言。
- **`nsh/workbench/TopBarShowcase.test.tsx`**（`107` 行，`diff{()[]}=(0,0,0)`）：新增 `640×220` 窄桌面下 Energy + Dark/Light 切换及 Tab 交互守卫用例。
- **行数与语法平衡自检**：5 个改动文件全部 `<= 1000` 行，括号配对全部 **`(0, 0, 0)`**。
- **`nsh check --offline`（`nsh/workbench`）**：`CLIENT_TIMEOUT`（受并发 `nsh` 共享锁占用影响，未强杀其他任务）。

## 3. 边界确认

- **严格遵守禁改清单**：未触碰 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
- **修改文件清单**：
  - `nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`
  - `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`
  - `nsh/workbench/SidebarShowcase.test.tsx`
  - `nsh/workbench/BubblesShowcase.test.tsx`
  - `nsh/workbench/TopBarShowcase.test.tsx`
  - `nsh/migration/handoffs/20261228-1645_group-chrome-to-coordinator_nsh1-2-chrome-r28-closeout.md`

## 4. 解阻后建议复跑命令

```bash
cd nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless SidebarShowcase.test.tsx BubblesShowcase.test.tsx TopBarShowcase.test.tsx
```

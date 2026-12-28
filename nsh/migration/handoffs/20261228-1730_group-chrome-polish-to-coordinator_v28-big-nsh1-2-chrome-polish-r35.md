# V28-BIG-NSH1-2-CHROME-POLISH-R35 Handoff

- **时间**：2026-12-28 17:30
- **任务**：`NSH-1` / `NSH-2` 侧栏与工作区气泡动效、折叠态、窄屏边界与未读角标溢出保护收口
- **状态**：`PARTIAL`（源码收口与测试断言追加完成；宿主机需复验 `nsh check` / `nsh test`）
- **写域约束**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 本轮发现与落地修复

1. **`nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`**
   - 折叠/展开宽度计算原为 `Math.round(64 + (220 - 64) * effectiveProgress())`，未对 `progress` 做 `[0, 1]` 夹紧；弹簧曲线过冲时可能越界。
   - 修复：`effectiveProgress()` 外层增加 `Math.max(0, Math.min(1, ...))`，确保 `paneWidth` 严格落在 `[64, 220]` 区间。
2. **`nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`**
   - 折叠态 `44×44` 气泡右下角标胶囊原无宽度上限与截断保护。
   - 修复：胶囊容器补齐 `max-w-[36px]` 与 `overflow-hidden`，内部 `<Text>` 补齐 `truncate`。
3. **`nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`**
   - 折叠态溢出胶囊（`+${overflowCount}`）原无宽度上限与 3 位数封顶，可能撑宽 `64px` 窄轨道。
   - 修复：胶囊容器补齐 `max-w-[48px]` 与 `overflow-hidden`，内部 `<Text>` 补齐 `truncate`，并增加 `overflowCount > 99 ? "99+" : overflowCount` 封顶保护。
4. **`nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx`**
   - 切换器列表行右侧徽章原无 `shrink-0` / `max-w` / `truncate`，长文案可能挤压标题或溢出。
   - 修复：徽章容器补齐 `shrink-0 max-w-[72px] overflow-hidden`，内部 `<Text>` 补齐 `truncate`。

## 2. 新增测试断言

- **`nsh/workbench/SidebarShowcase.test.tsx`**
  - 新增 `V28-R35: sidebar collapsed/expanded width clamping stays in [64, 220]`，覆盖 `-0.25` / `0` / `0.5` / `1` / `1.35` 夹紧边界。
- **`nsh/workbench/BubblesShowcase.test.tsx`**
  - 新增 `V28-R35: bubble overflow count caps at 99+ for collapsed 64px rail`，覆盖 `0` / `3` / `99` / `120` 溢出文案封顶边界。

## 3. 静态校验结果（exit `0`）

- `VenireSidebar.tsx`：`balanced=True, numberOfLines=0, svg=0`
- `VenireBubbleInlineEntry.tsx`：`balanced=True, numberOfLines=0, svg=0`
- `VenireSidebarWorkspaceBubbles.tsx`：`balanced=True, numberOfLines=0, svg=0`
- `VenireWorkspaceSwitcherPopover.tsx`：`balanced=True, numberOfLines=0, svg=0`
- `SidebarShowcase.test.tsx`：`balanced=True, numberOfLines=0, svg=0`
- `BubblesShowcase.test.tsx`：`balanced=True, numberOfLines=0, svg=0`

## 4. 宿主机复验命令

当前 `client:run_command` 环境的 `PATH` 无 `nsh` CLI，未实际执行 `nsh check` / `nsh test`，**不得标为 `VERIFIED`**。

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless SidebarShowcase.test.tsx BubblesShowcase.test.tsx
```

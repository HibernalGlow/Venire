# V28-IMPL-NSH1-2-KEYNAV3-R42 Handoff

- **时间**：2026-12-28 18:40
- **任务**：`NSH-1` / `NSH-2` 完善 `VenireSidebar.tsx` 与 `VenireSidebarWorkspaceBubbles.tsx` 的折叠态无障碍提示与空工作区保护/占位，同步更新 `SidebarShowcase.test.tsx` / `BubblesShowcase.test.tsx`
- **状态**：`PARTIAL`（实作与静态校验完成；宿主机需运行 `nsh check` / `nsh test`）
- **写域约束**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 本轮实作修改

1. **`nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`**
   - 根容器 `accessibilityLabel` 升级为动态折叠/展开提示：`effectiveProgress() >= 0.5 ? "侧边导航栏（已展开）" : "侧边导航栏（已收起）"`。
   - `VenireSidebarWorkspaceHeader` 增加空工作区守卫（`props.workspaces.length > 0`），避免空列表异常渲染。
   - `sidebar-toggle-expand` 容器补齐 `accessibilityLabel={effectiveProgress() >= 0.5 ? "收起侧边导航栏" : "展开侧边导航栏"}`。
2. **`nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`**
   - 新增可选属性 `readonly emptyLabel?: string`（默认未传时保持 `return null` 兼容行为）。
   - 传入 `emptyLabel` 且 `items` 为空时渲染动态语义色占位（展开态显示 `emptyLabel` 并 `truncate`，折叠态显示 `"空"`）。
   - 列表容器 `accessibilityLabel` 升级为：``工作区气泡列表 (${props.items.length})，${props.sidebarExpanded() ? "已展开" : "已收起"}``。
3. **同步更新测试**
   - `nsh/workbench/SidebarShowcase.test.tsx`（共 9 条）：新增 `V28-R42: sidebar collapsed/expanded a11y hints and empty workspace guard`。
   - `nsh/workbench/BubblesShowcase.test.tsx`（共 13 条）：新增 `V28-R42: bubble empty placeholder and collapsed/expanded a11y label`。

## 2. 静态校验结果（exit `0`）

- `VenireSidebar.tsx`：`balanced=True, numberOfLines=0, svg=0`
- `VenireSidebarWorkspaceBubbles.tsx`：`balanced=True, numberOfLines=0, svg=0`
- `SidebarShowcase.test.tsx`：`balanced=True, numberOfLines=0, svg=0`
- `BubblesShowcase.test.tsx`：`balanced=True, numberOfLines=0, svg=0`

## 3. 宿主机复验命令

当前 `client:run_command` 环境的 `PATH` 无 `nsh` CLI，未实际运行 `nsh check` / `nsh test`，**不得标为 `VERIFIED`**。

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless SidebarShowcase.test.tsx BubblesShowcase.test.tsx TopBarShowcase.test.tsx
```

# Handoff: 【V28-CORE-NSH2-BUBBLES-R22】`NSH-2` 工作区气泡审计、主题上下文包装与边界测试补充

- **From**: `worker`
- **To**: `coordinator`
- **Task**: `NSH-2`（保持 **`In Progress` / `PARTIAL`**，未达 95% 不虚标 `VERIFIED`）
- **Timestamp**: `2026-12-28T16:55`

## 1. 改动文件（严格遵循写入边界）
- `nsh/workbench/BubblesShowcase.tsx`
- `nsh/workbench/BubblesShowcase.test.tsx`
- `backlog/tasks/nsh-2 - Group-B-SidebarWorkspaceBubbles-真实基线复核与验收.md`
- `nsh/migration/handoffs/20261228-1655_worker-to-coordinator_core-nsh2-bubbles-r22.md`（本文件，只追加）

未触碰：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 审计与改动详情
1. **组件目录静态审计（`nsh/packages/venire-ui/src/components/bubbles/`）**：
   - `VenireBubbleInlineEntry.tsx` / `VenireSidebarWorkspaceBubbles.tsx` / `VenireWorkspaceBubbleAvatar.tsx` / `VenireWorkspaceSwitcherPopover.tsx` / `index.ts`：**`code_hex=0, banned_green=0, nol=0, svg=0`**，全部已通过 `useVenireExpressiveTheme()` 消费动态语义色。
   - `types.ts`：保留中性 EnergyUI 回退常量 `VENIRE_ENERGY_BUBBLE_SCHEME_{DARK,LIGHT}` 与徽章对比色回退 `#101318`/`#FFFFFF`，**零硬编码橄榄绿/苔绿**。
2. **`nsh-m3@0.3.3` 复用评估**：
   - 为保护既有 `95.37%` Light / `94.32%` Dark 4-Panel 基线几何（`60/62px` 行高、`12px` 居中 `1px` 分割线、`24×24` 关闭按钮），未强行替换为自带最小触摸内边距的 `IconButton`；后续若宿主侧接受轻微几何重排并重采 4-Panel，可按需切至 `nsh-m3` `Divider` / `IconButton`。
3. **动态语义主题包装**：
   - `nsh/workbench/BubblesShowcase.tsx` 外包 `<VenireExpressiveThemeProvider preset="energy" appearanceOverride={isDark() ? "dark" : "light"}>`，补齐主题上下文且不影响默认 Energy 像素。
4. **边界测试补充**：
   - `nsh/workbench/BubblesShowcase.test.tsx` 新增 `active state, unread badge & empty list boundaries (NSH-2 R22)`：
     - 活跃态：单层 `0.35 * t` 选中边框透明度（`t=0` / `t=1`）；
     - 未读角标：`itemCount=9` / `128` 展示、`itemCount=0` 与 `custom` 隐藏、`instanceOrdinal=3` 覆盖 `itemCount`；
     - 空列表边界：空标题 `subtitle` / `initials` 回退 `'P'` 与空数组 `[]` 安全断言。

## 3. 退出码与阻塞
- `python3` 静态审计与校验：**`exit 0`**。
- 阻塞：沙箱无 `nsh` CLI（`nsh_not_on_path`），未伪造 `nsh check` / `nsh test`；待宿主侧复跑测试与重采 Dark/Light 4-Panel（目标均 `>= 95%`）。

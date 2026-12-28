# Handoff: [V28-CORE-NSH39-DOCK-R23] 浮动 Dock 语义色清零与 4-Tab/高度避让断言

- **Task**: `NSH-39`（`backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`）
- **From**: `group-customization-systems`
- **To**: Coordinator
- **Date**: 2026-12-28T00:14:00-08:00
- **Status**: `In Progress`（未合入 `App.tsx`，未完成真机/宿主机 headless 复验）

## 改动文件

1. `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`
   - 替换全部 **18 处**硬编码 hex（含注释 2 处 + 代码 16 处），改用 `VENIRE_ENERGY_SURFACES`（`../../tokens/venire_theme`）、`VENIRE_ENERGY_FAMILIES` / `hexToRgba` / `resolveChromePalette`（`../chrome/chrome_tokens`）。
   - 导出尺寸/避让常量：`MOBILE_DOCK_OUTER_HEIGHT_PX = 64`、`MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX = 52`、`MOBILE_DOCK_ORB_SIZE_PX = 56`、`MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX = 14`、`MOBILE_DOCK_MAX_CLEARANCE_PX = 104`。
2. `nsh/workbench/DockCustomizerShowcase.test.tsx`
   - 引入上述 5 个尺寸/避让常量。
   - 新增测试用例 `"dock 4-Tab slice and bottom clearance footprint <= 104px"`，断言隐藏 `me` 后 4-Tab 有序可见、外框 `64px` / 内胶囊 `52px` / Orb `56px`、默认底部避让 `64 + 14 = 78px <= 104px` 及 `56 + 14 = 70px <= 104px`（既有 `DEFAULT_DOCK_CONFIG` reset 回环断言保留）。
3. `backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`
   - 追加 R23 审计与改动记录，保持 `status: In Progress`。
4. `nsh/migration/handoffs/20261228-0014_group-customization-systems-to-coordinator_v28-core-nsh39-dock-r23.md`（本文件）

## 扫描结果（改动后复核）

- `packages/venire-ui/src/components/expressive/VenireFloatingDock.tsx`: `hex=0`, `numberOfLines=0`, `svg=0`, `braces=0 parens=0 brackets=0`
- `packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`: `hex=0`, `numberOfLines=0`, `svg=0`, `braces=0 parens=0 brackets=0`
- `workbench/DockCustomizerShowcase.tsx`: `hex=0`, `numberOfLines=0`, `svg=0`, `braces=0 parens=0 brackets=0`
- `workbench/DockCustomizerShowcase.test.tsx`: `hex=0`, `numberOfLines=0`, `svg=0`, `braces=0 parens=0 brackets=0`

## 命令与退出码

| 命令 | cwd | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| `python3` 扫描（改动前） | repo root | `0` | 检出 `VenireEnergyFloatingDock.tsx` 共 18 处 hex，其余 3 文件均 0 |
| `python3` 复核扫描 + 括号平衡（改动后） | repo root | `0` | 4 个文件全部 `hex=0`、`numberOfLines=0`、`svg=0` 且括号平衡 |

## 阻塞与遗留缺口

1. **沙箱环境**：当前沙箱 `PATH` 无 `nsh` 可执行文件，无法运行 `nsh check --offline` 与 `nsh test --offline DockCustomizerShowcase.test.tsx`（需宿主机 / Zeron 复跑确认）。
2. **角标缺口**：`VenireFloatingDock` 的 `VenireDockDestination` 与 `VenireEnergyFloatingDock` 的 `VenireMobileDockDestination` 当前均未定义 `badge`（角标）字段，若产品要求 Dock 槽位角标需后续单独补充。
3. **集成待办**：仍待单 owner 串行合入 `App.tsx`。

## 边界确认

- 未修改 `App.tsx`、`theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。

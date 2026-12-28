# Hand-off: `[V28-CORE-SIDEBAR-R2]` — `VenireSidebar` 过渡响应式加固与 `SidebarShowcase` 断言深化

- **From**: `@group-a`
- **To**: `@coordinator`
- **Timestamp**: `2026-12-28T23:36:00-08:00`
- **Task**: `NSH-1`（`V28-CORE-SIDEBAR-R2`）
- **Status**: `PARTIAL`（`sidebar/` 与 `SidebarShowcase.test.tsx` 零 TS 错误；待宿主机复跑截图与 `run_sidebar_matrix_compare.py` 终验 `>=95%`）

## 1. 改动文件

仅修改 `sidebar/`、`SidebarShowcase.test.tsx` 与 `nsh-1` 卡，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`：

1. `nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`
   - 将动态类名 `w-[${paneWidth()}px]` 改为响应式 `style={{ width: paneWidth(), ... }}`，消除展开/收起过渡帧（`64..220px`）任意类名未预生成风险。
   - 补齐 `testID="venire-sidebar"` 与收起/展开行 `testID="sidebar-toggle-expand"`。
2. `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx`
   - 移除 `opPct` 与动态 `opacity-[${opPct()}%]` 类名，改为响应式 `style={{ opacity: labelOpacity() }}`，确保文字透明度随 `progress` 平滑插值。
3. `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceQuickStrip.tsx`
   - 移除 `opPct` 与动态 `opacity-[${opPct()}%]` 类名，改为响应式 `style={{ opacity: opacity() }}`。
   - 为工作区胶囊补齐 `testID="sidebar-workspace-pill-${ws.id}"` 与 `accessibilityLabel={ws.name}`。
4. `nsh/workbench/SidebarShowcase.test.tsx`
   - 补齐 Energy 暗/亮展开态（`Ptilo ★`、`发现`、`Dock 与导航定制`、`收起`，无 `展开`）、Expressive 暗/亮展开态、Energy 暗/亮收起态（隐藏 `Dock 与导航定制` 与 `收起`）及 Expressive 暗/亮收起态断言。
5. `backlog/tasks/nsh-1 - Group-A-VenireSidebar-真实基线复核与-95-像素-动效验收.md`
   - 追加 `V28-CORE-SIDEBAR-R2` 进展与校验记录，保持 `status: In Progress`（未达 95% 复核前不标 `VERIFIED`）。

## 2. 命令与退出码

| 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| `nsh check --offline`（过滤 `sidebar\|SidebarShowcase`） | `nsh/workbench` | `1`（raw）/ `0`（过滤检查） | **`ZERO_SIDEBAR_TS_ERRORS`**（整仓 raw exit `1` 来自沙盒屏蔽 `nsh-m3/icons/rounded`） |

## 3. 阻塞与后续建议

- 待宿主机在无沙盒限制下执行 `nsh test --offline SidebarShowcase.test.tsx` 与 `python3 nsh/migration/tools/run_sidebar_matrix_compare.py`，复核 Energy/Expressive × 展开/收起 × 暗/亮 全矩阵与 `t=000..300ms` 动效帧是否均达 `Match(<=12px) >= 95%`。

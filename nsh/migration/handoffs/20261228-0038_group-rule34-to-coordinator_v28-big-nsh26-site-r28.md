# Handoff: [V28-BIG-NSH26-SITE-R28] Rule34 多站点 UI 升级、三主题与空/错/分页闭环

- **Task**: `NSH-26`（`backlog/tasks/nsh-26 - 多站点适配-Rule34-UI-适配与基准截图验收.md`）
- **From**: `@group-rule34`
- **To**: Coordinator
- **Date**: 2026-12-28T00:38:00-08:00
- **Status**: `In Progress`（未达 95% 真实对照阈值：`flutter_latest/rule34/{desktop,mobile}/` 均为 **0 PNG**，未虚标 `VERIFIED`/`Done`）

## 改动文件

1. `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`
   - 替换 L156 硬编码 `"#FFFFFF"` 为 `VENIRE_EXPRESSIVE_SURFACES.light.onPrimary`（`hex=0`）。
   - 补齐 6 处 `accessibilityLabel`（工作区徽章、桌面 Rail Tab、顶栏 Feed Tab、搜索、布局切换、移动 Dock Tab）。
2. `nsh/migration/screenshots/group_multisite_rule34_real/Rule34RealParity.tsx`
   - 升级为 `VenireExpressiveThemeProvider` + `nsh-m3@0.3.3`（`Badge`, `Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`, `NavigationBar`, `NavigationRail`）。
   - 替换硬编码 `accentColor: "#AAE5A4"` 为 `VENIRE_EXPRESSIVE_SURFACES.dark.primary`（`hex=0, numberOfLines=0, svg=0`）。
   - 补齐 **Dark / Light / Energy** 三主题切换、**桌面 / 移动**布局切换、**空态**、**错误态 + 重试恢复**、**分页（上一页 / 下一页 / 页码）** 及全部交互控件 `accessibilityLabel`。
3. `nsh/migration/screenshots/group_multisite_rule34_real/Rule34RealParity.test.tsx`
   - 扩充覆盖 Desktop（`960x604` @2x → `1920x1208`）& Mobile（`390x806`）、固定 2-Tab（`最新` / `最高分`，无 `日榜`/`周榜`/`月榜`/`随机`/`日期`）、Booru 语义标题、分页、空态/错误态恢复、Light/Energy 切换及三主题 token 区分度断言。
4. `backlog/tasks/nsh-26 - 多站点适配-Rule34-UI-适配与基准截图验收.md`
   - 状态由 `To Do` 更新为 `In Progress`，记录 R28 进展。
5. `nsh/migration/handoffs/20261228-0038_group-rule34-to-coordinator_v28-big-nsh26-site-r28.md`（本文件）

## 命令与退出码

| 命令 | cwd | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| `python3` 初始扫描 | repo root | `0` | 检出 `PtiloSiteHomeView.tsx` 与 `Rule34RealParity.tsx` 各 1 处 hex，且均 `a11y=0` |
| `python3` 升级后复核 + 括号平衡 | repo root | `0` | 3 个改动文件全部 `hex=0, nol=0, svg=0`，括号平衡（`braces=0 parens=0 brackets=0`） |

## 阻塞与遗留

1. **缺失真实 Flutter 基准截图**：`nsh/migration/screenshots/flutter_latest/rule34/desktop/` 与 `mobile/` 均为空目录（0 PNG），暂无法生成真实 4-Panel 像素对比与 `Match(<=12px)`。
2. **沙箱环境 & 独立 harness 依赖**：当前沙箱 `PATH` 无 `nsh` 可执行文件；且 `group_multisite_rule34_real/nsh.json` 尚未锁定 `nsh-m3@0.3.3`，需在宿主机 / Zeron 复核并补齐依赖配置后跑 `nsh check --offline` 与 `nsh test --offline`。

## 边界确认

- 未修改 `App.tsx`、`theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。

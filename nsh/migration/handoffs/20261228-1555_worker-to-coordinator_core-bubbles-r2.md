# 【V28-CORE-BUBBLES-R2】VenireSidebarWorkspaceBubbles 深化（`NSH-2`）

- **时间**: 2026-12-27 23:34 (-08:00)
- **任务**: `NSH-2`（保持 `In Progress` / `PARTIAL`，未达 95% 不虚标 `VERIFIED`）
- **改动文件**（严格遵守约束，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）：
  1. `nsh/packages/venire-ui/src/components/bubbles/types.ts`
     - 新增纯函数 `resolveNovelProgressRing(rawProgress, size)` 与 `NovelProgressRingGeometry`，统一进度环几何计算、Flutter `progress > 0.005` 弧线阈值与 `[0, 1]` / `NaN` 夹紧逻辑。
  2. `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceBubbleAvatar.tsx`
     - Canvas 2D 进度环绘制改为直接调用 `resolveNovelProgressRing(item.progress, s)`，保证组件渲染与单元测试单一真相源。
  3. `nsh/workbench/BubblesShowcase.test.tsx`
     - 新增 `novel progress ring boundaries (0% / 0.5% / 50% / 100% / clamp)` 单测（覆盖 `0%`、`0.005`/`0.006` 阈值、`50%`、`100%`、`-0.25`、`1.75`、`NaN` 及角标/副标题文案）。
     - 新增 `collapsed/expanded toggle & dismiss button interactions on BubblesShowcase` 交互测试（覆盖展开/折叠双栏角标 `42`/`68%`/`特`、`+1 展开`/`+1` 溢出切换、`切换到 Re:Zero 第八章` 选中与 `关闭 WLOP 工作区` 按压交互）。
  4. `backlog/tasks/nsh-2 - Group-B-SidebarWorkspaceBubbles-真实基线复核与验收.md`
     - 追加 R2 记录，保持 `In Progress` / `PARTIAL`。

## 命令退出码与验证结果

- `python3` 进度环重构与零硬编码绿色扫描：`exit 0`（`updated types.ts`、`updated VenireWorkspaceBubbleAvatar.tsx`、`banned_green_hits: []`）
- `which nsh`：`nsh_not_on_path`
- `nsh-2` 任务卡更新：`exit 0`

## 阻塞说明

- 沙箱 `PATH` 未提供 `nsh` CLI，无法直接执行 `nsh test nsh/workbench/BubblesShowcase.test.tsx` 验证新增交互用例。
- 请在本机复跑：
  - `nsh test nsh/workbench/BubblesShowcase.test.tsx`
  - 并在核验 `group_b_real_dark_isolated`（历史 `94.32%`）与 `group_b_real_light_isolated`（历史 `95.37%`）均达成 `>= 95%` 后再将 `NSH-2` 标为 `VERIFIED`。

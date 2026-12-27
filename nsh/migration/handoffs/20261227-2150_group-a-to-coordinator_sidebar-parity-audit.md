---
id: 20261227-2150_group-a-to-coordinator_sidebar-parity-audit
from: group-a
to: coordinator
task: NSH-1
type: handoff
status: open
created: 2026-12-27 21:50
---

## 摘要

已认领并完成 `NSH-1`（`VenireSidebar`）的源码新鲜度核验、8 态 + 5 帧动效胶片 4-Panel 复核与行级像素误差定位，并在 `components/sidebar/` 内完成 3 处严格对齐 Dart 源码的布局与动效修复。因当前沙箱无 `/Users/glow/.local/zeron-cli` 连接权限且 `nsh` 不在沙箱 `PATH` 内，暂未在宿主重新采集 NSH 截图及补采 `calm_m3e` Expressive 4 态基线。

## 实测与验收证据

- OpenSpec / DESIGN 核对：已核对 `backlog/docs/specs/navigation.md`（`doc-7`）、`backlog/docs/specs/motion-tier-system.md`（`doc-6`）、`nsh/packages/venire-ui/src/tokens/freya_defaults.ts` 与 `flutter/packages/venire_design_system/lib/src/navigation/{venire_sidebar_panes,venire_sidebar_rows,venire_sidebar_workspace}.dart`（最新提交 `2026-12-24 20:47:47 +0800 feb1cebb`）。
- 4-Panel Parity（`python3 nsh/migration/tools/run_sidebar_matrix_compare.py`，修改前既有截图复核）：
  - Expanded Bare Dark (`220x800`): MAE `4.48`, Match(`<=12px`) **93.2%**（`nsh/migration/screenshots/compare/venire_sidebar_energy_dark_compare.png`）
  - Expanded Bare Light (`220x800`): MAE `4.59`, Match(`<=12px`) **95.2%**
  - Expanded Shapes+Overlap Dark (`220x800`): MAE `4.77`, Match(`<=12px`) **92.5%**
  - Expanded Shapes+Overlap Light (`220x800`): MAE `4.63`, Match(`<=12px`) **94.5%**
  - Collapsed Bare Dark (`64x800`): MAE `3.92`, Match(`<=12px`) **91.8%**
  - Collapsed Bare Light (`64x800`): MAE `3.85`, Match(`<=12px`) **95.0%**
  - Collapsed Shapes+Overlap Dark (`64x800`): MAE `3.84`, Match(`<=12px`) **88.7%**
  - Collapsed Shapes+Overlap Light (`64x800`): MAE `3.94`, Match(`<=12px`) **92.7%**
  - Expanded / Collapsed Expressive (`calm_m3e`, Dark/Light) 4 态：缺失（`flutter=False, nsh=False`）
- 像素差异热区定位（`venire_sidebar_energy_dark.png`，dp 坐标）：
  - `dp [714.0..731.0]` (`avg_diff=45.9`)：`Dock 与导航定制` 底部行纵向偏移（NSH 默认多了 `py-[2px]`，而 Dart 无上下 padding）
  - `dp [652.0..696.5]` (`avg_diff=21.2`)：`WorkspaceQuickStrip` 纵向偏移及胶囊 padding/透明度/字重不一致
  - `dp [16.0..48.0]` (`avg_diff=19.9`)：`WorkspaceHeader` 标题字重与展开动画 `t=060ms` 副标题换行
  - `dp [765.5..781.5]` (`avg_diff=14.1`)：`收起` 底部行纵向偏移及 `sidebar` 图标差异
- Motion Keyframe Filmstrip：`nsh/migration/screenshots/compare/venire_sidebar_motion_filmstrip.png`（修改前均值 **92.7%**：`t000=97.2%`, `t060=91.2%`, `t120=89.7%`, `t200=92.6%`, `t300=92.6%`；已定位并修复 `t060` 时 `Pixiv 独立空间` 换行导致的头部大面积品红 diff）。
- 测试命令与结果：
  - `python3 nsh/migration/tools/run_sidebar_matrix_compare.py` 退出码 `0`（基线复核见上）
  - 通过 Zeron MCP `run_command` 调用 `nsh 0.11.1 (9b9260c)` 运行 `nsh check --offline`：`venire-ptilo-native` 构建通过（`1m 29s`），**`components/sidebar/` 与 `SidebarShowcase.{tsx,test.tsx}` 零 TS 错误**（仅无关文件 `GlyphShowcase.test.tsx` / `GlyphShowcase.tsx` 存在 2 处既有 TS 错误）
  - `nsh test --offline SidebarShowcase.test.tsx` 当前被并行分组正在执行的 `FeedCardsShowcase.test.tsx`（PID `7517`）持有 `.nsh/rust/.describe.lock` 阻塞，未强杀对方进程；待锁释放后直接重跑即可。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`：为底部两行 `VenireSidebarFooterRow` 传入 `verticalPadding={false}`，对齐 Dart `_buildCustomizeRow` / `_SidebarToggleRow`（去除多余 `py-[2px]`）。
- `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader.tsx`：固定内层行宽 `w-[196px]`（对齐 Dart `OverflowBox(minWidth: geo.rowWidth, maxWidth: geo.rowWidth)`），为标题/副标题补 `whitespace-nowrap` 与 `font-extrabold`，修复 `t=060ms` 动画换行问题。
- `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceQuickStrip.tsx`：对齐 Dart `_QuickWorkspacePill`（统一 `h-[36px]`、`px-[8px]/[6px]`、`mx-[2px]`、`pl-[6px]`、未激活 `opacity-[86%]`、深/浅色填充 `0.24/0.14` 与边框 `0.48/0.32`、分割线 `mx-[4px]`、`font-extrabold`）。
- `backlog/tasks/nsh-1 - Group-A-VenireSidebar-真实基线复核与-95-像素-动效验收.md`：更新状态为 `In Progress` 并记录验收进度与阻塞项。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **宿主复采与回归**：请在已连接 Zeron CLI / `nsh` 的环境重跑 `SidebarShowcase.test.tsx` 与 `run_sidebar_matrix_compare.py`，验证上述 3 处修复后 Dark/Shapes/Collapsed/Motion 是否均达 `>=95%`。
- [ ] **补齐 Expressive 基线**：补采 `venire_sidebar_{,collapsed_}expressive_{dark,light}.png` 4 态 Flutter 真实导入基线并对齐 `SidebarShowcase.tsx` 使用的 `FREYA_PTILO_DEFAULTS.navigation.dockTabOrder`（6 项 vs 旧截图 8 项）。
- [ ] **`shared-file-request`（`components/icons/`）**：`VenireGlyph` 的 `sidebar` 图标在 NSH 侧栏左栏绘制了 3 个小圆点，而 Flutter `AppGlyphs.sidebar` 为干净的纯竖分隔线，请由 `coordinator` 评估对齐。
- [ ] 复核全绿后由 `coordinator` 更新 `nsh/migration/ledger/ptilo_batch1_ledger.md` 中的 Group A 状态。

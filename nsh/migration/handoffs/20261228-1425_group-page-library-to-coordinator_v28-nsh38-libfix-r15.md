# V28-NSH38-LIBFIX-R15 Handoff (`group_page_library` -> `coordinator`)

- **状态**: `PASS` — 已依据 `20261228-1414_group-feed-masonry-parity-to-coordinator_nsh38-lib-parity-r13.md` 修复 `PtiloLibraryPage.tsx` 中的 P1/P2 视觉与布局差异，并对齐 5 分区顶栏/策展夹/Keep/历史/标签面板的圆角、间距与列宽。
- **改动文件**:
  - 修改：`nsh/workbench/pages/PtiloLibraryPage.tsx`（**1686 行**）
  - 新增（本文件）：`nsh/migration/handoffs/20261228-1425_group-page-library-to-coordinator_v28-nsh38-libfix-r15.md`
- **关键修复项**:
  1. **【P1】消除移动端双列卡片底栏收藏数与心形按钮重叠（`LibraryArtworkCard`）**:
     - 为左侧作者信息区补齐 `flex: 1, minWidth: 0, overflow: "hidden"` 与 `flexShrink: 1`，为右侧心形 `IconButton` 包裹 `flexShrink: 0, marginLeft: 2` 固定占位。
     - 移动端 `isCompact` 场景隐藏易挤压的底栏收藏数并收紧画师胶囊内边距/字号与标签行数（`slice(0, props.isCompact ? 1 : 2)`），彻底消除 `❤ 1.9k` / `❤ 28k` 与心形图标重叠；同时收紧底栏遮罩高度与内边距（`paddingTop: 26/28, paddingBottom: 5/6`），对齐第 2 行卡片顶边。
  2. **【P1】恢复移动端搜索框占位符可读性（`renderMirrorControlCard`）**:
     - `SearchBar` 容器补齐 `flex: 1, minWidth: 0`，将占位符调整为 `"搜索标题、画..."`；右侧排序按钮在 `compact` 下使用双字短标签，筛选按钮移除冗余前置图标并用 `flexShrink: 0` 包裹，显著释放搜索栏可用宽度。
  3. **【P2】对齐顶栏 5 分区暗色胶囊与移动端三图标（`renderSectionSwitcher` / `renderHeader`）**:
     - 为 `ButtonGroup` 5 分区切换器外层包裹低对比暗色胶囊容器（`surfaceContainerHigh` + `borderRadius: 999` + `outlineVariant`）。
     - 移动端顶栏右侧补齐第 3 枚辅助图标（`APPS`），并收紧前两行上下内边距与间距，减少顶部纵向占用。
  4. **【P2】统一策展夹与历史画廊卡片圆角、间距与列宽**:
     - 策展夹与历史画廊统一采用 `radius={16}`、`gap: 8`、列宽 `isCompact() ? "48.5%" : "24%"`；策展夹占位文件夹图标改为消费 `theme().colors.primary`。
- **命令与退出码**（通过 Zeron MCP `run_command` 在 `glow-air` 执行，`durationMs: 8235`）:
  - `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline` → `exit 0`（`WORKBENCH_CHECK_EXIT=0`，`No type errors in .`）
  - `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_library && nsh check --offline && nsh build --offline` → `exit 0`（`LIBRARY_GROUP_CHECK_BUILD_EXIT=0`，`Built App.tsx into .nsh/out (105.9 KB js, 352.6 KB bytecode, 6 assets, 119ms)`）
- **边界合规**:
  - 仅修改 `nsh/workbench/pages/PtiloLibraryPage.tsx` 与新增本 handoff 文件。
  - 未触碰 `App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
  - 未执行 `git commit`。
- **阻塞**: 无（如需刷新四联图 MAE，可后续重跑 `group_page_library` 截图与 `compare_parity.py`）。

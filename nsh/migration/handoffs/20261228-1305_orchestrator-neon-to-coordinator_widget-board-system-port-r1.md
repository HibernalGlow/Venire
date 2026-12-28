---
id: 20261228-1305_orchestrator-neon-to-coordinator_widget-board-system-port-r1
from: orchestrator-neon
to: coordinator
task: NSH-37
type: handoff
status: open
created: 2026-12-28 13:05
---

## 摘要

按用户优先级要求，完成 Venire 统一小组件系统与 Settings Bento 排版引擎在独立目录 `nsh/packages/venire-ui/src/components/widget_board/` 的完整移植（8 个模块 + 局部 barrel），并附独立 `WidgetBoardShowcase.tsx` harness、8 项 headless + macOS 单测及 7 张双主题/桌面/移动端截图验证。严格复用 `nsh-m3 0.3.3` 与只读 `../expressive/` 能力，未修改任何受保护或并行会话文件，当前状态为 **`PARTIAL`**（待消费页接入、指针拖拽手柄与同尺寸 Flutter golden 4-Panel 对账）。

## Flutter → NSH 模块映射

| Flutter 真源 | NSH 产物 | 说明 |
| --- | --- | --- |
| `flutter/packages/venire_widget_board/lib/src/widget_contract.dart` | `nsh/packages/venire-ui/src/components/widget_board/widget_contract.ts`（544 行） | `WidgetSpan`、5 档外观、3 档顶栏、2 档展示形态、无损 `extra` JSON 往返、Freya `__widget_boards__` 辅助、2/4 列响应式度量 |
| `flutter/packages/venire_widget_board/lib/src/grid_layout.dart` + `board_layout.dart` | `nsh/packages/venire-ui/src/components/widget_board/grid_layout.ts`（492 行） | `packGridSlots`、`packWidgetSlots` 单调阅读序打包、`resolveWidgetDragTargetIndex`、`WorkspaceBoardLayout` 记账与 JSON 往返 |
| `flutter/packages/venire_settings_kit/lib/src/venire_settings_bento_layout.dart` + `vendor/ptilo/flutter/lib/features/settings/ptilo_widget_board_defaults.dart` | `nsh/packages/venire-ui/src/components/widget_board/settings_bento_layout.ts`（573 行） | 权重估算、不重复形状分配、舞台环绕分区、末行防孤儿平衡、48dp 量子、舞台/占位同步及 5 套官方默认目录（Discover 6 / Me 9 / Stats 12 / Following 1 / Search 5） |
| `venire_widget_board.dart` 状态逻辑 + `VenireEditHistory` | `nsh/packages/venire-ui/src/components/widget_board/board_state.ts`（328 行） | 堆叠聚合、孤儿组清理、静态隐藏 vs `setting:*` 删除、随机换形、40 步撤销/重做栈 |
| `flutter/packages/venire_widget_grid/lib/src/venire_widget_card_shell.dart` | `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetCardShell.tsx`（583 行） | 5 档容器外观（`tinted` `<Shape>` 水印、`expressiveShape` 1:1 居中、`VenireSuperellipseSurface radius={24}`）、3 档顶栏（Layer 2 `ambient` 悬浮药丸）、体部拦截与 `onContextMenu` |
| `flutter/packages/venire_widget_grid/lib/src/venire_widget_stack.dart` | `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetStack.tsx`（227 行） | 受控/非受控 `activeIndex`、30dp 胶囊导航条（横向 `<Scroll horizontal>`）、临界阻尼 `navTab` 布局弹簧 |
| `flutter/packages/venire_widget_grid/lib/src/venire_widget_inspector.dart` | `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetInspector.tsx`（617 行） | 宽屏 `nsh-m3` `<Dialog>` / 窄屏 `<BottomSheet>`；外观、35 枚+随机形状预览、`ButtonGroup variant="connected"` 顶栏、`setting:*` 展示形态、列/行/`Slider`（108..564，step 12）、堆叠与移除/完成 |
| `flutter/packages/venire_widget_grid/lib/src/venire_widget_board.dart` | `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetBoard.tsx`（680 行） | 标题栏、编辑条、响应式 2/4 列绝对定位防重叠画布、`BoardEditHistory` 撤销栏、隐藏恢复栏、常驻单实例 Inspector、跨编辑态保留堆叠页签 |
| — | `nsh/packages/venire-ui/src/components/widget_board/index.ts`（13 行） | 局部 barrel |

## 实测与验收证据

- OpenSpec / DESIGN 核对：严格遵守 `AGENTS.md`（不重复手搓通用 M3 控件，复用 `nsh-m3 0.3.3` `<Dialog>`/`<BottomSheet>`/`<Slider>`/`<Chip>`/`<Button>`/`<IconButton>`/`<ButtonGroup>`/`<Shape>`/`<Switch>` 及只读 `../expressive/` 的 `VenireExpressiveThemeProvider`/`VenireMotionScope`/`configureVenireLayoutSpring`/`VENIRE_EXPRESSIVE_SHAPES`/`VenireSuperellipseSurface`）。所有 11 个新增文件均 `< 1000` 行（最大 741 行）。
- 4-Panel Parity：待同尺寸 Flutter golden 基线采集与对账（当前 **`PARTIAL`**）。
- Motion Keyframe Filmstrip：`N/A`（已接入 `configureVenireLayoutSpring("surfaceCard" | "navTab", ...)`，遵循 `VenireMotionScope` + `reduceMotion()`）。
- 测试命令与退出码（最终一轮视觉修复后实测）：
  - `cd nsh/workbench && nsh test --offline WidgetBoardShowcase.test.tsx` → **exit 0**，`8 passed, 0 failed`（2.8s；仅 `nsh-m3` `Dialog` 内部 1 条 `warn unknown classes: focus-visible:outline-m3-secondary`）。
  - `cd nsh/workbench && nsh check --offline --format json` → **exit 1**；全部 11 个新增文件 **0 errors / 0 warnings**，仅存并行会话文件 `TopBarMultiStateShowcase.tsx` 的 2 处错误（行 10 `ScrollView`、行 223 `ThemeProvider` `colorScheme`）。
  - `cd nsh/workbench && nsh test --offline --target macos --headless WidgetBoardShowcase.test.tsx` → **exit 0**，`8 passed, 0 failed`（25.6s）。
- 实机 macOS 截图（`nsh/migration/screenshots/group_widget_board/`，7 张均已 `read_file` 目视确认）：
  - `widget_board_discover_dark.png`（1040×860）：4 列 Bento、`tinted` 水印与 `borderless` / `card` 层次清晰。
  - `widget_board_discover_edit_dark.png`（1040×860）：编辑描边、Layer 2 悬浮药丸、隐藏恢复栏可见。
  - `widget_board_discover_light.png`（1040×860）：`setColorScheme` 同步亮色主题无残留深色控件。
  - `widget_board_inspector_dark.png`（1040×860）：单标题无重复，`异形`+`宝石`+`完整标题`+列/行芯片渲染清晰。
  - `widget_board_settings_dark.png`（1040×820）：撤销栏、堆叠切换 `2/2`（`形状轮换`）、`卡片标题（原样）`、`悬停缩放` 底对齐无重叠。
  - `widget_board_mobile_dark.png` / `widget_board_mobile_light.png`（390×844，`reducedMotion: true`）：2 列排版，顶栏按钮完整换行无右侧裁切。
- 实施期间发现并修复的真实缺陷：
  1. `buildVenireLayoutSpring("cardExpand", ...)` 运行时崩溃 → 改用合法角色 `"surfaceCard"`。
  2. `<Scroll axis="horizontal">` 无效、`pointerEvents` 需置于 `style`、`e.bounds.size.width`、`height` 表达式类型与 `effect()` 内写信号警告 → 全部修复，新增代码 0 警告。
  3. `VenireWidgetCardShell` 编辑态点击遮罩覆盖 `header`/`minimal` 控制条 → 将拦截按钮下沉至 `renderContent()` 内部，保证控制条与悬浮药丸均可直接点击。
  4. `VenireWidgetStack` 切换编辑态时重置页签 → 提升 `stackActiveIndices` 至 `VenireWidgetBoard`。
  5. 移动端首帧 `cols=4` → 改用 `windowSize().width` + `onLayout` 实测宽度回退，首帧即正确 `cols=2`。
  6. 视觉修复：移动端顶栏 `flexShrink: 0` 导致 `浅色`/`深色` 裁切、Inspector 标题重复、`setting:hover_zoom` 缺中文元数据。

## 涉及改动文件

- 新增 `nsh/packages/venire-ui/src/components/widget_board/{widget_contract.ts,grid_layout.ts,settings_bento_layout.ts,board_state.ts,VenireWidgetCardShell.tsx,VenireWidgetStack.tsx,VenireWidgetInspector.tsx,VenireWidgetBoard.tsx,index.ts}`
- 新增 `nsh/workbench/WidgetBoardShowcase.tsx`、`nsh/workbench/WidgetBoardShowcase.test.tsx`
- 新增截图目录 `nsh/migration/screenshots/group_widget_board/`（7 张 PNG）
- 新增 `backlog/tasks/nsh-37 - 小组件系统-VenireWidgetBoard-与-Settings-Bento-引擎移植.md`
- 未改动：`vendor/`、`flutter/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/venire-ui/src/components/expressive/`、`nsh/migration/ledger/`、`AGENTS.md`、锁文件；未执行 `git commit`。

## 下游页面接入指南（Discover / Settings / Me / Following / Stats）

1. 导入路径：`from "../packages/venire-ui/src/components/widget_board"`（待 coordinator 统一导出到 `venire-ui/src/index.ts`）。
2. 在外层包裹 `VenireExpressiveThemeProvider`、`VenireMotionScope`、`VenireShapeScope`。
3. 持久化加载：使用 `boardPlacementsFromFreyaJson(payload, boardKey) ?? DEFAULT_*_WIDGET_PLACEMENTS`；保存使用 `boardPlacementsToFreyaJson(prev, boardKey, next)`（无损保留 `extra` 字段及兄弟看板）。
4. Settings 实时预览：先用 `venireBuildBentoMetrics` + `venireSyncPreviewBoardPlacements` 生成/合并 `__venire_preview_stage__` 与 `setting:*` 布局，再交由 `VenireWidgetBoard` 渲染；`scope.presentation === "native"` 时切回原表单控件。
5. 编辑态与撤销：`VenireWidgetBoard` 已内置单实例 Layer 3 检查器、撤销栏与隐藏恢复栏，页面仅需管理 `placements` 与 `isEditing` 信号。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 由 `coordinator` 在 `nsh/packages/venire-ui/src/index.ts` 统一 re-export `./components/widget_board`。
- [ ] Discover（`NSH-13`）、Settings、Me、Following、Stats 分组接入对应默认目录与 Freya `__widget_boards__` 持久化读写。
- [ ] 后续迭代：补齐指针拖拽重排与右下角自由高度拖拽手柄、精简 `1×1` `ambient` 槽位编辑态悬浮药丸以避免轻度遮挡顶部内容边缘、采集同尺寸 Flutter golden 4-Panel 像素对账基线。

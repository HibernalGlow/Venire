---
id: NSH-37
title: '[小组件系统] VenireWidgetBoard、Layer 3 检查器、堆叠容器与 Settings Bento 引擎移植'
status: In Progress
assignee: []
created_date: '2026-12-28T13:05:00Z'
labels:
  - widget-board
  - bento
  - settings
  - discover
  - foundation
priority: high
ordinal: 37000
dependencies:
  - NSH-36
references:
  - backlog/tasks/nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md
  - backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md
  - nsh/migration/handoffs/20261228-1305_orchestrator-neon-to-coordinator_widget-board-system-port-r1.md
---

## Description

按用户优先级要求，将 Venire 统一小组件系统（`venire_widget_board`、`venire_widget_grid`、`venire_settings_bento_layout` 与 `ptilo_widget_board_defaults`）移植至独立目录 `nsh/packages/venire-ui/src/components/widget_board/`，为 Discover、Settings、Me、Following 与 Stats 页面提供共享底座。严格复用 `nsh-m3 0.3.3` 控件与只读 `../expressive/` 能力（不修改 `expressive/`、`venire-ui/src/index.ts`、`App.tsx`、`nsh/theme.json`、`vendor/`、`flutter/`）。

## 本轮已落地范围（`PARTIAL`）

- 纯引擎层（`nsh/packages/venire-ui/src/components/widget_board/`）：
  - `widget_contract.ts`（544 行）：`WidgetSpan`、`WidgetSizeClass`、`WidgetAccentRole`、`WidgetSurfaceStyle`（5 档）、`WidgetChromeMode`（3 档）、`WidgetPresentation`（`widget`/`native`）、`VenireWidgetPlacement` 无损 `extra` JSON 往返与区间夹紧（`cols 1..4`、`rows 1..6`、`customHeightDp 96..720`）、Freya `__widget_boards__` 读写辅助、响应式 2/4 列度量（`<680 → 2`，`>=680 → 4`）。
  - `grid_layout.ts`（492 行）：`WorkspaceGridBand`、`resolveCrossAxisCellCount`、`packGridSlots` 二维贪心前沿打包、`packWidgetSlots` 单调阅读序打包、`resolveWidgetDragTargetIndex` 与 `WorkspaceBoardLayout` 泳道面板记账 + JSON 往返。
  - `settings_bento_layout.ts`（573 行）：`venireEstimateBentoWeight`、`venireBuildBentoMetrics`（复用 `assignUniqueRandomShapeTokens`）、`venirePartitionStageAroundBento`、`venirePackBentoRows`（含末行防孤儿借位）、48dp 垂直量子（`1×2`/`2×2`/`2×3`/`2×4`）、`__venire_preview_stage__` / `__venire_preview_spacer__` 同步，以及 5 套 Ptilo 官方默认目录（Discover 6 / Me 9 / Stats 12 / Following 1 / Search 5）。
  - `board_state.ts`（328 行）：`buildBoardSlots` 堆叠聚合、`cleanupSingletonGroups`、静态隐藏 vs `setting:*` 动态删除、`assignUniqueRandomShapes`、`cycleWidgetSpan` / `move` / `stack` / `unstack` / `resizeFree` 与 40 步上限 `BoardEditHistory`。
- UI 组件层与局部 barrel：
  - `VenireWidgetCardShell.tsx`（583 行）：5 种 `surfaceStyle`（`card`/`tinted` 右下 `<Shape>` 水印/`borderless`/`transparent`/`expressiveShape` 1:1 等比居中）、`VenireSuperellipseSurface radius={24}`、3 种 `chromeMode`（Layer 2 `ambient` 悬浮编辑药丸零重排叠加）、编辑态体部拦截与右键 `onContextMenu` 检查器触发。
  - `VenireWidgetStack.tsx`（227 行）：支持受控/非受控 `activeIndex`、30dp 胶囊导航条（`CHEVRON_LEFT`、横向 `Scroll` 药丸标签、`active+1/len`、`CHEVRON_RIGHT`）与 `configureVenireLayoutSpring("navTab", ...)`。
  - `VenireWidgetInspector.tsx`（617 行）：Layer 3 检查器，宽屏（`>=600`）托管于 `nsh-m3` `<Dialog>`、窄屏托管于 `<BottomSheet>`；涵盖 5 档外观 `Chip`、35 枚 + `随机形状` 20px `<Shape>` 预览网格、`ButtonGroup variant="connected"` 顶栏形态、`setting:*` 条件展示形态、`列宽`/`行高`/`Slider`（108..564，步进 12）+ 快捷跨度、堆叠成员/目标管理与移除/完成底栏。
  - `VenireWidgetBoard.tsx`（680 行）：`VenireWidgetEditControls`、`VenireWidgetBoardHeader`、`VenireWidgetBoard`（响应式 2/4 列绝对定位防重叠画布、`windowSize`/实测宽度驱动、`BoardEditHistory` 撤销栏 `widget-board-undo`、隐藏恢复栏 `widget-board-hidden-restore-bar`、常驻单实例 `<VenireWidgetInspector>`、跨编辑态保留堆叠页签）。
  - `index.ts`（13 行）：局部 barrel。
- 独立 Harness 与单测：
  - `nsh/workbench/WidgetBoardShowcase.tsx`（741 行，无 `LoadingIndicator`）：发现看板 ↔ 设置 Bento 切换、深浅色（直呼 `setColorScheme`）、`ptiloSage`/`energy` 切换、实时状态遥测。
  - `nsh/workbench/WidgetBoardShowcase.test.tsx`（391 行）：4 组纯引擎单测 + 4 组拆分的桌面/移动端交互测试。

## 实测验证结果

- `cd nsh/workbench && nsh test --offline WidgetBoardShowcase.test.tsx` → **exit 0**，`8 passed, 0 failed`（2.8s；仅 1 条来自 `nsh-m3` `Dialog` 内部样式 `warn unknown classes: focus-visible:outline-m3-secondary`）。
- `cd nsh/workbench && nsh check --offline --format json` → **exit 1**，但全部 11 个新增文件 **0 errors / 0 warnings**；仅存并行会话文件 `TopBarMultiStateShowcase.tsx` 的 2 处错误（第 10、223 行）。
- `cd nsh/workbench && nsh test --offline --target macos --headless WidgetBoardShowcase.test.tsx` → **exit 0**，`8 passed, 0 failed`（25.6s）。
- 实机 macOS 截图（`nsh/migration/screenshots/group_widget_board/`，7 张均已人工目视检查）：
  - `widget_board_discover_dark.png`（1040×860）
  - `widget_board_discover_edit_dark.png`（1040×860）
  - `widget_board_discover_light.png`（1040×860）
  - `widget_board_inspector_dark.png`（1040×860）
  - `widget_board_settings_dark.png`（1040×820）
  - `widget_board_mobile_dark.png`（390×844，`reducedMotion: true`）
  - `widget_board_mobile_light.png`（390×844，`reducedMotion: true`）

## Acceptance Criteria

- [x] 完成 `venire_widget_board`、`venire_widget_grid`、`venire_settings_bento_layout` 与 `ptilo_widget_board_defaults` 的 NSH 独立移植与局部 barrel（全部 11 个文件 < 1000 行）。
- [x] 纯引擎单测覆盖 5 套官方默认目录 2/4 列零重叠、`extra` JSON 无损往返、Freya 载荷往返、末行防孤儿、堆叠/清理、删除语义差异与 40 步撤销栈上限。
- [x] Headless 与 macOS headless 测试全部通过，并修复视觉巡检发现的 3 处问题（移动端顶栏换行防裁切、`setting:hover_zoom` 元数据缺失与底对齐、Inspector 重复标题去除）。
- [x] 新增只追加 handoff，未提交、未改受保护共享文件。
- [ ] 各消费页接入与持久化联动（**保持 `PARTIAL`**）：
  - [x] Discover（`NSH-13`）接入 `VenireWidgetBoard` + `DEFAULT_DISCOVER_WIDGET_PLACEMENTS`
  - [x] Settings 实时预览与 Bento 布局接入 `settings_bento_layout` + `VenireWidgetBoard`
  - [x] Me / Following / Stats 接入对应默认目录与真实 Freya `__widget_boards__` 读写桥接
  - [x] 拖拽重排指针手势与右下角自由高度拖拽手柄（Rust 解析拖放和自由尺寸手势，保留原有按钮和 Slider）
  - [x] 1×1 `ambient` 窄槽位采用单行横向工具栏。520 点宽度下实测五个操作都在同一行内，点击尺寸操作可恢复宽卡片。
  - [ ] 同尺寸 Flutter golden 4-Panel 像素对账（`>=95%` Match(<=12)）与 coordinator 合入 `nsh/packages/venire-ui/src/index.ts`。

## 2026-12-30 生产接线与共享状态（NSH-51 看板子项）
- 外观、尺寸、分组、隐藏、动态项、拖动与历史由同一份框架无关布局契约驱动。载入后编辑只合并当前看板，失败不覆盖其他布局。
- 发现、我的、动态、搜索、统计与设置使用同一看板。设置引线按语义 ID 匹配已挂载的目标和编辑器，窄屏按号对应，画布可移动、缩放、适配、重置。
- 动效清单：重排使用 surfaceCard，切换堆叠使用 navTab，均可打断并遵循系统减弱动效。画布拖动和引线随指针直接更新，不插值。

### 实时舞台与设置条目验收范围（2026-12-30，进行中）
- 修改设置时保持当前画布视点与手动布局。真实目标与编辑器双侧、单侧或编号对应，直接开关不绘制引线。切换分区清除旧锚点。画布可通过拖动、键盘方向键、缩放与适配操作，交互期间按帧更新位置与同色轮廓，不给手势叠加动画。
- 固定设置、最近与常用设置遵守 ADR-0029。编辑入口使用 M3 按钮、开关与选择控件的按下、悬停及焦点反馈，内容变更沿用看板 surfaceCard，异步出错保留重试入口。减弱动效下不增加过渡。
- 看板拖放及尺寸计算由 Rust 解释宿主提供的实际矩形，错位、取消、无效输入与小幅抖动不改变历史。

### 2026-12-31 工作台接入与可移植性

- [x] `core/venire_state_core/src/widget_protocol.rs` 为宿主公共入口。默认 5 套看板共 33 项，编辑与历史在 Crux 中处理，手势只传位移和矩形。独立宿主可回放相同请求。NSH 模块保留运行时锁、转发和序列化。其他看板损坏时拒绝整份导入。
- [x] 发现、我的、动态、统计、搜索和设置使用共享布局桥接。设置支持固定、最近/常用、原生控件和卡片两种呈现。页顶目标含发现、动态、收藏和搜索。列表支持分区独立布局，保护预览舞台。
- [x] 发现子频道按需读取推荐和关注接口，五个周期由榜单接口排序。Rust 按来源顺序筛选去重，UI 保留图像对象。实测菜单触发器交由 M3 控制，避免一次点击重复切换。
- [x] 20 个设置分区按分区标识挂载。画布独立变换节点，支持适配、聚焦、复位、拆层、拖动、滚轮平移、按住 Ctrl 或 Command 缩放及触控板缩放。拆层复用实测子视图边界，不重复挂载活动播放器。权限分区只读检查配置和系统通知状态，不推断整个文件系统可写。
- [ ] 继续核对 Flutter 的所有设置编辑项、真实数据下的五套看板和持久化、视频宿主、手势设备、主题矩阵和动效关键帧。AppKit 测试使用独立内存配置，未写用户数据库。保持 `PARTIAL`，本轮五套看板 0/5 和设置分区 0/20 VERIFIED。

### 2026-12-31 持久化、实机回归与截图诊断

- `CARGO_TARGET_DIR` 全部指向仓库内的 `nsh/workbench/target`。AppKit 使用独立内存配置，`WidgetStageCapture.test.tsx` 在 390 与 1280 点通过 2/2。引线、画布、拆层、列表共 8 张实际截图在 `nsh/migration/screenshots/group_widget_board/live/`。
- 独立 Python 进程通过已安装的 `libptilo_uniffi.dylib` 和 `ptilo_vendor_pixiv_dispatch_json` 验证读写。使用临时 HOME、禁用 Freya 并指定临时 `PTILO_RUST_DB_PATH`，先确认空库，随后写入五套默认看板、设置舞台及固定项，第二个进程重开，用导出结果和 SQLite 的 `__widget_boards__` 逐条核对。6 份布局共 35 项通过，覆盖六行扩展、分组、自定义高度和未知字段。该测试独立于联网账号和云端同步。
- 对比 `flutter_latest/ptilo/{desktop,mobile}/settings-cards.png`，四图对照见 `live/compare/{desktop,mobile}-4panel.png`。桌面 MAE 37.19、Match(<=12) 31.5%，窄屏 MAE 34.47、Match(<=12) 35.1%。Flutter 有外层壳，NSH 用隔离配置与离线示例，比较器对尺寸进行了重采样。两者都低于 95%，仅作差异诊断。
- 工作区切换器改用 `nsh/base` 的 `Input` 及 `focusable`，实测输入、筛选、选择和清空。GPUI 内嵌 Skwir 读取 M3 的 CSS RGBA 后剥离末尾透明度，避免把 `#1a1111ff` 转为 `#1111FF`。macOS 融合标题栏接入既有安全区，实测工作区卡片相对侧栏顶部为 40 点。

### 2026-12-31 完整宿主复测与最新截图

- 纯 Rust `venire_state_core` 测试 47/47，`venire-state-nshm` 测试 12/12。两进程用隔离 SQLite 验证 6 份看板共 35 项的导入、重开与导出。编辑与尺寸轮换、手势判定、来源筛选去重和文档验证均在 core。
- NSH 无界面回归覆盖 12 个文件，98/98 通过。AppKit 离屏宿主 390 和 1280 点各通过一次，截图在 `nsh/migration/screenshots/group_widget_board/live/{390,1280}-{callout,canvas,layers,list}.png`。工作区切换器使用 `nsh/base` 的 Input，GPUI 配色和顶部安全区实拍在同目录的 `gpui-palette.png` 与 `gpui-wulfperl.png`。
- 完整 GPUI 宿主在无热重载时复现了写视图模式后回到外观分区。页面重建仅保留同一 store 和当前工作区的分区、窄屏详情开合与画布视点、图层和位移。显式指定分区的独立页面不复用。用空白临时 HOME 和独立数据库实测画框与卡片 → 拆层并缩至 42% → 列表 → 引线 → 切换收藏数缩写并调大圆角 → 画布。每次只挂载一份 cards，appearance 为零，恢复拆层和 42%。未登录的热门标签请求返回 401，未据此验收在线内容。
- 装配复用 `CardFieldControls`。标题、收藏数、缩写、头像、关注对勾、关注底色和角标使用同一组设置键。实测在发现页原样小组件关闭缩写后，卡片预览从 4.1k 变为 4100。收藏页测试入口显式挂载并验证设置按钮只导航一次。
- 最新四图对照覆盖旧诊断结果。桌面 MAE 37.04，Match(<=12) 31.3%，窄屏 MAE 34.97，35.4%。见 `live/compare/{desktop,mobile}-4panel.png`。Flutter 完整外壳与 NSH 离线独立页面的导航、主题、内容及缩放不同。此数据只用于诊断，未通过 95% 门槛。
- `nsh build --offline App.tsx` 打包成功。全项目 TypeScript 仍报 111 项，包含 Rossi、详情、阅读器及 Telegram 等文件。旧 CMP → Flutter 账本两套严格检查均为 0 错误、1 个 Kotlin 源文件缺失警告，0/483 VERIFIED。本轮 NSH 看板 0/5、设置分区 0/20 VERIFIED，保持 PARTIAL。

交接见 [20261231-0208_widget-board-to-coordinator_live-scenes](../../nsh/migration/handoffs/20261231-0208_widget-board-to-coordinator_live-scenes.md)。

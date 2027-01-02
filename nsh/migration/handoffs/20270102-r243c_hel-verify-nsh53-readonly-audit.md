---
id: 20270102-r243c_hel-verify-nsh53-readonly-audit
from: group-hel-nsh53-r243c
to: coordinator
task: NSH-53
type: audit
status: open
created: 2027-01-02 10:30
tag: V29-R243C-HEL-VERIFY-NSH53
---

# [V29-R243C-HEL-VERIFY-NSH53] NSH-53 只读静态盘点：详情侧边栏常驻全形态复原、全局轮播图、横纵图自适应响应式与返回互动细节闭环

## 1. 环境与边界核验

- **任务卡**：`backlog/tasks/nsh-53 - 详情侧边栏常驻全形态复原-全局轮播图-横纵图自适应响应式与返回互动细节闭环.md`（ID `NSH-53`，`status: In Progress`，`priority: high`，`dependencies: NSH-4, NSH-42`，AC #1-#5 均未勾选）。
- **仓库 HEAD**：
  - `Venire`：`57a0e9bb`（`2027-01-02 10:29:51 +0800`，`feat/nsh-ui-migration`）
  - `vendor/ptilo`：`ac43ba8b3`（`2027-01-01 21:18:12 +0800`，`venire`）
  - 受检目录 `nsh/packages/venire-ui/src/components/detail`、`carousel`、`core/venire_state_core/src/domain/detail_panel` 工作区干净（无未提交改动）。
- **磁盘空间（`df -h / /Users/glow`，退出码 `0`）**：
  - `/System/Volumes/Data`：总量 `460Gi`，已用 `427Gi`，**可用 `4.9Gi`（`99%`）** — 严格遵守 `<5Gi` 保护约束，本轮**未执行任何 Cargo/nsh 构建、单测编译或截图采样**。
- **Zeron CLI 状态（`/Users/glow/.local/zeron-cli/zeron status`，退出码 `0`）**：
  - `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- **共享热点与隔离边界**：未修改任何源码、未触碰 `App.tsx` / `nsh/theme.json` / `nsh/packages/venire-ui/src/index.ts` / `nsh/migration/ledger/` / `vendor/` / `flutter/` / Telegram 或 Quill 会话；仅追加本独立交接文件。
- **状态结论**：保持 **`In Progress`**，**严禁标为 `VERIFIED`**（缺可用磁盘下的实机四联对照图、`MAE`、`Match(<=12)` 及 Rust/NSH 回归重跑证据）。

## 2. 最新规格、Flutter 原版源码与现有截图基线

- **已迁移 OpenSpec（`backlog/docs/specs/`）**：
  - `navigation.md`（`doc-7`）：顶层工作区保活切换、13 个主导航 Tab、紧凑布局滚动隐藏、`Rossi` 普通详情当前页全屏。
  - `motion-tier-system.md`（`doc-6`）：四级动效等级（`off` / `reduced` / `standard` / `rich`）零挂载降级、`appearance.motionTier` / `appearance.reducedMotion` 兼容。
- **Flutter 原版关键源码**：
  - 详情侧边栏 / 布局 / 手势 / 评论 / 定制：`vendor/ptilo/flutter/lib/features/detail/`（`ptilo_detail_illust_layout.dart`、`ptilo_detail_illust_gestures.dart`、`ptilo_detail_illust_modes.dart`、`ptilo_detail_spatial_dock.dart`、`ptilo_detail_comments_pane.dart`、`ptilo_detail_module_order_editor.dart`、`ptilo_side_detail_settings.dart`、`ptilo_live_detail_tabs.dart`、`ptilo_detail_tag_auto_pack.dart`、`ptilo_detail_presentation.dart`）。
  - 返回策略：`vendor/ptilo/flutter/lib/shell/ptilo_structural_back_policy.dart`。
  - 全局轮播：`flutter/packages/venire_design_system/lib/src/ui/venire_carousel.dart`、`venire_carousel_physics.dart`、`flutter/packages/venire_bento_detail/lib/src/centered_media_carousel.dart`。
- **现有真实 Flutter 基线截图（`nsh/migration/screenshots/flutter_latest/ptilo/`）**：
  - 桌面端 `1920x1209`（12 张）：`detail-{center,comments,customize,dockedLeft,dockedRight,dome,floatingLeft,floatingRight,following,ranking,recommend,search}.png`。
  - 移动端 `585x1209`（2 张）：`detail-comments.png`、`detail-ranking.png`（**缺**移动端详情侧栏形态基线，如 `detail-dockedRight.png` / 窄屏回退截图）。
  - 最新隔离零依赖 Harness（前序 `r239x` 已补齐 `Carousel` / `CarouselItem` shim 导出并通过 `13/13` 契约测试）：`nsh/migration/screenshots/r239x_hel_nsh53_detail/`（`nsh/` 与 `compare/` 仍为空，待磁盘空间释放且隔离 GUI 宿主可用时采图）。

## 3. NSH 五大核心域现状、Rust Core/nshm 边界与缺口盘点

### 3.1 文件卫生基线

- 受检的 `venire-ui` 详情/轮播/返回共 24 个核心文件均 **`<= 1000` 行、`hex=0`**：
  - `PtiloDetailSidebarModes.tsx` (`433`)、`PtiloDetailSidebarTabsAndOrder.tsx` (`591`)、`PtiloDetailSidebarResizeHandle.tsx` (`575`)、`PtiloDetailSidebarModeSwitcher.tsx` (`210`)、`detail_sidebar_modes_contract.ts` (`400`)、`detail_customizer_contract.ts` (`974` — 接近 `1000` 行红线)、`side_detail_shell_parity.tsx` (`520`)、`side_detail_media_parity.tsx` (`698`)。
  - `VenireGlobalCarousel.tsx` (`922` — 接近 `1000` 行红线)、`VenireExpressiveCarousel.tsx` (`364`)、`PtiloMediaCarousel.tsx` (`47`)、`venire_carousel_layout.ts` (`250`)、`VenireGlobalCarouselShowcase.tsx` (`109`)。
  - `PtiloResponsiveMediaLayout.ts` (`546`)、`PtiloResponsiveMediaStage.tsx` (`178`)、`PtiloDetailSpatialLayout.tsx` (`339`)、`PtiloDetailSpatialMetrics.ts` (`59`)。
  - `VenireFloatingBackButton.tsx` (`245`)。
  - `PtiloDetailTagGroups.tsx` (`405`)、`PtiloDetailTagGroupsParts.tsx` (`580`)、`PtiloDetailCommentsAndSwipe.tsx` (`420`)、`PtiloDetailCommentsParts.tsx` (`452`)、`ptilo_detail_comments_pane.tsx` (`196`)、`detail_gestures.ts` (`137`)。
- 共享热点告警：`nsh/workbench/App.tsx` 为 **`711` 行、`4` 处 hex**，超出 `AGENTS.md` `<=600` 行约束。

### 3.2 逐项 AC 现状与 Rust Core (`core/venire_state_core`) / `venire-state-nshm` 下沉边界

| AC 域 | NSH 现状与复用 | 已下沉 Rust Core / `nshm` | 缺口与未接线问题（源码依据） |
| --- | --- | --- | --- |
| **AC #1 常驻侧边栏全形态 + 带图多标签 + 模块顺序自定义** | `PtiloDetailSidebarModes.tsx`、`PtiloDetailSidebarResizeHandle.tsx`、`PtiloDetailSidebarModeSwitcher.tsx`、`PtiloDetailSidebarTabsAndOrder.tsx` 均已就位并接入 `DesktopDetailSidebarHost.tsx`。`App.tsx` 已透传 `viewportHeight` (`595`/`626`)、`sidebarWidth` (`598`/`629`)、`moduleOrderJson` (`397`)、`onSelectArtworkId` (`417`)。 | `core/venire_state_core/src/domain/detail_panel/`: `layout.rs`（7 形态 `Position`、zone 归一化、Legacy 迁移、模块/工具栏排序显隐）、`tabs.rs`（按 scope 隔离有界 `12` 个标签栈、`resume/open/page/select/close/others/right/move/clear`）、`drag.rs`、`actions.rs`、`download.rs`。`nshm` 经 `detail_panel.rs` 暴露，由 `src/detailPanel.ts` 与 `src/detailTabs.ts` 调用。 | 1) **自由悬浮位置未持久化透传**：`App.tsx` 未向 `DesktopDetailSidebarHost` 传入 `floatingPosition` 与 `onChangeFloatingPosition`，拖拽位置仅存 `DesktopDetailSidebarHost` 本地 `localFloatingPos` 信号；2) **旧版 `onSaveModuleOrderJson` 回调未透传**（现改走 `editZone` -> `detailPanel({op:"edit"})` 持久化，但旧 prop 仍悬空）；3) `detail_customizer_contract.ts` (`974` 行) 接近 1000 行上限；4) 宽度拖拽 clamp / 悬浮吸附判定仍在 TSX (`PtiloDetailSidebarModes.tsx`) 而非 `detail_panel/layout.rs`。 |
| **AC #2 全局轮播图 (`VenireGlobalCarousel`)** | `VenireGlobalCarousel.tsx` 已挂接 `onWheel` / `onTouch*` / `onKeyDown` / `onPress*`，已在 `PtiloDetailMediaModules.tsx` / `PtiloDetailMediaModulesParts.tsx` 与 `VenireGlobalCarouselShowcase.tsx` 复用；`VenireExpressiveCarousel.tsx` 另在 `ptilo_discover_page_bento.tsx`、`ptilo_discover_page_shelves.tsx`、`ptilo_recommend_page_sections_parts.tsx` 复用。 | **未下沉**（`VenireGlobalCarousel.tsx`、`venire_carousel_layout.ts` 对 `StateFacade` 引用数为 `0`）。 | 1) 轮播索引 clamp、预加载邻域、键盘/滚轮防抖状态机仍在 TSX/TS（`VenireGlobalCarousel.tsx` 已达 `922` 行）；2) 与原版 `venire_carousel_physics.dart` 连续像素滚动相比，目前 NSH 离散翻页仍依赖防抖吸收惯性（见 `r239x` 与 `group-f` 手势交接）；3) 缺与 Flutter 基线的实机四联图验证。 |
| **AC #3 横纵图自适应响应式** | `PtiloResponsiveMediaLayout.ts` 已在 `DesktopDetailSidebarHost.tsx` 用于计算推荐侧栏宽度 `mediaLayout().recommendedSidebarWidth`。 | **未下沉**（`PtiloResponsiveMediaLayout.ts` 对 `StateFacade` 引用数为 `0`）。 | 1) **`PtiloResponsiveMediaStage.tsx` 未挂载到生产宿主**（全仓仅被自身及 `PtiloResponsiveMediaLayout.test.tsx` 引用）；2) `portrait` / `landscape` / `square` / `panorama` 舞台占比与避让边距计算仍在 TS，未下沉 Crux Core；3) `DesktopDetailSidebarHost` 当前 `userResized \|\| props.sidebarWidth !== undefined` 逻辑会因为 `App.tsx` 始终传入 `sidebarWidth={presentation.width}` 而覆盖自适应推荐宽度 `mediaLayout().recommendedSidebarWidth`（需确认是否符合预期）。 |
| **AC #4 移动端 Predictive Back 与桌面悬浮返回按钮** | 移动端 `predictiveBackPolicy.ts` 与 `appMobileShell.ts` 对齐 `ptilo_structural_back_policy.dart` 并接入 `App.tsx` `bindAppRootBackHandler`；`VenireFloatingBackButton.tsx` 已在 `PtiloReaderDetailAdapter.tsx` 与 `PredictiveBackShowcase.tsx` 复用。 | 返回栈消费顺序仍在 TS (`predictiveBackPolicy.ts`)，未下沉 Crux Core。 | 1) **`VenireFloatingBackButton` 未接入 `DesktopDetailSidebarHost.tsx` / 主详情壳**（仅在阅读器适配器与 Showcase 出现）；2) 桌面/移动预测性返回真实过渡帧与四联对照图尚未采样。 |
| **AC #5 标签分组、评论区与左右滑动手势** | `PtiloDetailTagGroups.tsx` / `Parts.tsx`、`PtiloDetailCommentsAndSwipe.tsx` / `Parts.tsx` 均已就位，手势事件已挂接（`onTouch*` / `onKeyDown` / `onPress*`）。 | **已部分下沉**：`detail_panel/tags.rs`（经 `src/detailTagActions.ts`）、`detail_panel/comments.rs`（分页/去重/游标，经 `detailPanel`）、`detail_gesture.rs`（每实例独立 Crux 会话，经 `detail_gestures.ts` + `nshm` 暴露 `create/sample/dispatch/dispose`）。 | 1) `PtiloDetailCommentsAndSwipe.tsx` 内部局部滑动状态与 `detail_gesture.rs` 双轨并存，需核查是否完全收敛至单一 Crux 会话；2) 缺 `detail_gesture` 与评论/标签态的真机触控/滚轮与四联图核验。 |

## 4. 可派发任务清单（按优先级与并行边界拆分）

1. **【P0 · 基础设施阻塞】释放磁盘空间（可用从 `4.9Gi` 提至 `>= 15Gi`）并在非沙盒 GUI 宿主恢复 Zeron IPC (`127.0.0.1:27654`)**
   - 依据：`df -h` 实测 `4.9Gi` 可用（`99%`），Zeron `IPC: not listening`。解锁前严禁并行派发 Cargo/nsh 构建或截图任务。
2. **【P1 · 独立组件 · `group-detail-media`】接线或收口 `PtiloResponsiveMediaStage.tsx` 并核查 `sidebarWidth` 覆盖推荐宽度的交互**
   - 范围：`nsh/packages/venire-ui/src/components/detail/PtiloResponsiveMediaStage.tsx`、`PtiloResponsiveMediaLayout.ts`；如需改 `DesktopDetailSidebarHost.tsx`（第 344 行 `userResized || props.sidebarWidth !== undefined`），提交 `shared-file-request` 由 `coordinator` 处理。
   - 目标：让横/纵/方/全景图舞台占比与侧栏让位真正生效，并补齐单测。
3. **【P1 · 独立组件 · `group-carousel`】将 `VenireGlobalCarousel.tsx`（922 行）拆分瘦身并下沉轮播状态机至 Rust Core**
   - 范围：`core/venire_state_core/src/domain/detail_panel/`（或独立 `carousel.rs` slice）+ `nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarousel.tsx`。
   - 目标：消除 `>900` 行风险，对齐 `venire_carousel_physics.dart` 边界/预加载/滚轮惯性行为。
4. **【P1 · 共享热点 · `coordinator`】`App.tsx` 瘦身（当前 `711` 行 / `4` hex）与悬浮位置/悬浮返回按钮接线**
   - 范围：`nsh/workbench/App.tsx`、`nsh/workbench/src/DesktopDetailSidebarHost.tsx`。
   - 目标：透传 `floatingPosition` / `onChangeFloatingPosition` 并持久化至 `~/.freya/`；评估接入 `VenireFloatingBackButton`；消除 `App.tsx` 中 `4` 处硬编码 hex 并压至 `<=600` 行。
5. **【P2 · 架构收敛 · `group-detail-gestures`】收敛 `PtiloDetailCommentsAndSwipe.tsx` 滑动状态至 `detail_gesture.rs` + 下沉 `predictiveBackPolicy.ts`**
   - 范围：`core/venire_state_core/src/domain/detail_gesture.rs`、`nsh/packages/venire-ui/src/components/detail/PtiloDetailCommentsAndSwipe.tsx`、`nsh/workbench/src/predictiveBackPolicy.ts`。
   - 目标：遵守 Crux 单一真相源，禁止 TSX 保留平行业务状态机。
6. **【P2 · 验收闭环 · 磁盘解除后】补采移动端侧栏 Flutter 基线并执行 `r239x_hel_nsh53_detail` 四联对照图与单测**
   - 复跑命令（待磁盘 `>= 5Gi` 后执行）：
     - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --locked --manifest-path core/venire_state_core/Cargo.toml --lib detail_gesture`
     - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh53ContractRunner.test.ts`（cwd: `nsh/migration/screenshots/r239x_hel_nsh53_detail`）
     - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh53DetailParity.test.tsx`
     - `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <4panel.png> "<title>"`

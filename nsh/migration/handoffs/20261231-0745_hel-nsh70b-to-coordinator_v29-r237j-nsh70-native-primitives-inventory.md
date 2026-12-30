---
id: 20261231-0745_hel-nsh70b-to-coordinator_v29-r237j-nsh70-native-primitives-inventory
from: hel-nsh70b
to: coordinator
task: NSH-70
type: handoff
status: open
created: 2026-12-31 07:45
marker: V29-R237J-HEL-NSH-70B
---

## 摘要

完成 `NSH-70`（采纳 NSH 0.11.1 原生能力替代手搓层：缩放、吸顶、下拉刷新、拖放、DockArea 与 `nsh/base`）的无冲突只读盘点。因前置依赖 `NSH-36`（`In Progress`）与 `NSH-69`（`To Do`）均未完成，本轮未修改任何源码、未动共享热点文件、未重启应用、未宣称 `VERIFIED`。

## 任务卡与依赖核对

- 目标任务卡：`backlog/tasks/nsh-70 - 采纳-NSH-原生能力替代手搓层-缩放-吸顶-下拉刷新-拖放-DockArea-与-nsh-base.md`
  - `status`: `To Do`，`priority`: `high`，`ordinal`: 未设置（frontmatter 无 `ordinal` 字段）
  - `dependencies`: `NSH-36`（`In Progress` / `PARTIAL`）、`NSH-69`（`To Do`，`0.3.3 -> 0.4.1`）
  - 重复 ID 提示：`backlog/tasks/` 同时存在另一张 `NSH-70`（`nsh-70 - Rosier-阅读器分级高清解码与分层合成架构落地-NSH-Reader-8K-视口局部裁剪-分层-Image-管线-纹理防串色.md`），建议 `coordinator` 在后续波次统一重编号消歧。
- 架构依据：`backlog/decisions/nsh-three-layer-architecture-and-native-primitives.md`（已采纳，2026-12-29）。
- 红线核查：`nsh/workbench/App.tsx` **555 行**（`<= 600`），`nsh/workbench/pages/PtiloSettingsPage.tsx` **584 行**（`<= 1000`），`nsh/workbench/nsh.json` 锁定 `nsh-m3: "0.3.3"`，`nsh/workbench/nsh.lock`（1950 B）存在。

## NSH 0.11.1 (`9b9260c`) 原生能力 `.d.ts` 实测核验

扫描路径：`nsh/workbench/.nsh/types/{nsh,nsh-m3}/`（共核验 `nsh/index.d.ts`、`nsh/types.d.ts`、`nsh/base.d.ts`、`nsh-m3.d.ts`）：

| 能力 | 实际导出位置（NSH 0.11.1） | 关键签名 / 属性 | `nsh-m3 0.3.3` 状态 |
| --- | --- | --- | --- |
| 原生缩放与平移 | `nsh/types.d.ts` | `minimumZoomScale`、`maximumZoomScale`（L1270）、`zoomTo(options: { scale: number; x?: number; y?: number; animated?: boolean }): void`（L1816-1817） | 无封装 |
| 分组吸顶与可见性 | `nsh/types.d.ts` / `nsh/index.d.ts` | `stickyHeaderIndices?: number[]`（L1312）、`List` 原生 `viewability` 计算（`index.d.ts` L899） | 无封装 |
| 原生下拉刷新 | `nsh/types.d.ts` | `Scroll`/`List` 原生 `refreshing?: boolean`（L1282, L1300）、`onRefresh?: () => void`（L1290, L1328） | `RefreshIndicator` **未在 `0.3.3` 导出**（需等 `NSH-69` 升级 `0.4.1`） |
| 通用拖放原语 | `nsh/types.d.ts` | `dragValue?: unknown`（L1046）、`canDrop?: (value: unknown) => boolean`（L1050）、`onDrop?: (e: { value; x; y; width; height }) => void`（L1098） | 无封装 |
| 分栏与停靠 | `nsh/base.d.ts` | `DockArea`（L4305）、`ResizablePanelGroup`（L5153） | 无封装 |
| `nsh/base` 行为控件 | `nsh/base.d.ts` / `nsh/index.d.ts` | `ColorPicker`（L3377）、`TextView`（L5854）、`Toast`（L5931）、`ToastStack`（L5949）、`Notifications`（`nsh/index.d.ts` L456） | 已有 37 个文件直接 `import ... from "nsh/base"` |

## 逐项盘点与替换清单（扫描 `nsh/packages` + `nsh/workbench` 共 1,222 个文件）

### 1. 通用图片缩放（`Scroll` 原生缩放 + `zoomTo`）
- **现状统计**：`nsh/packages/venire-ui/src` 与 `nsh/workbench/pages` 中 `<Scroll>` 使用 126 个文件，`<List>` 使用 4 个文件；尚无一处接入 `Scroll` 的 `minimumZoomScale`/`maximumZoomScale`/`zoomTo`。
- **现有实现**：
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailMedia.tsx`：当前使用 `nsh/base` `<Carousel>` + 手动 `transform: [{ rotate }, { scale: p.zoom?.() ?? 1 }]` + `event.clickCount === 2 && p.onDoubleTap` 实现缩放。→ **替换目标**：普通单图/详情预览态外层包 `<Scroll minimumZoomScale={1} maximumZoomScale={4}>`，双击通过 `scrollRef.zoomTo({ scale, x, y, animated: true })` 居中缩放，保留 `Carousel` 负责多图翻页。
  - `nsh/packages/venire-ui/src/components/settings/SettingsLiveScene.tsx:348`（387 行）：手写 `onPinch` + `manualCamera` 相机缩放与平移。→ **建议**：画布节点编辑器涉及自由连线/坐标系，暂**保留**自定义相机，不强行改用 `Scroll` 缩放。
  - `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx:204` 及 `rossi_native_session.ts:32`：Rossi 专属阅读器 `zoomTo` 接口（对应 `.nsh/types/venire-reader.d.ts`）。→ **保留**在 `reader-kit` 与 Rust/GPU 层（符合决策文档第 1、4 条）。
  - `nsh/packages/venire-ui/src/components/library/ptilo_similarity_page.tsx`：仅传递 `onZoom` 回调打开大图，无需改写列表项。

### 2. 分组吸顶与可见性（`List.stickyHeaderIndices` + `viewability`）
- **现状统计**：全仓 **0 处**使用 `stickyHeaderIndices` 或 `viewability`；唯一 `sticky` 命中为 `nsh/packages/venire-ui/src/components/settings/settings_kit_search_parity.tsx:670,702`（`setting-sticky-outline-pill` 浮动目录胶囊）。
- **替换目标**：
  - 设置页分组列表（`PtiloSettingsPage.tsx` 及 `ptilo_settings_page_visuals_parts.tsx`）与库页分组视图逐步从 `<Scroll>` 迁至 `<List stickyHeaderIndices={[...]}>`，并接入 `viewability` 替代手写可见性监听。

### 3. 原生下拉刷新（`Scroll` / `List` `refreshing` + `onRefresh`）
- **现状统计**：全仓 **0 处**接入 `<Scroll>` / `<List>` 的原生 `refreshing` + `onRefresh` 属性；现有 `onRefresh` 均为手动按钮回调（如 `ptilo_discover_page`、`ptilo_ranking_and_search_views.tsx:23,180`、`ptilo_recommended_artists_store.tsx:19,149`、`ptilo_bulk_download_manager.tsx:69,72`、`ptilo_novel_download_studio.tsx:46,123`、`ptilo_permission_center_pane.tsx:195`）。
- **替换目标**：
  - `nsh/workbench/pages/PtiloDiscoverPage.tsx:96`（已有 `refreshing = signal(false)` 和 `handleRefresh` 节流）→ 优先在 `<Scroll class="flex-1">` 上挂载 `refreshing={resolvedLoading()}` 与 `onRefresh={handleRefresh}`。
  - 推荐/关注/排行榜/库离线面板（`ptilo_offline_and_cache_panel.tsx:11` 已有 `refreshing?: boolean`）同步挂载原生属性。
  - 视觉指示器待 `NSH-69` 升级 `nsh-m3 0.4.1` 后评估接入 `RefreshIndicator`。

### 4. 通用拖放重排（`dragValue` / `canDrop` / `onDragOver` / `onDrop`）
- **现状统计**：全仓 **0 处**使用 `dragValue`、`canDrop`、`onDragOver`；仅 `ptilo_native_drag.tsx:45` 声明了未接入原生事件的 `onDrop?: (payload: string) => void` props。
- **逐项替换清单**：
  - `nsh/packages/venire-ui/src/core/ptilo_native_drag.tsx`（79 行）：`Tree_wrapArtworkDrag` / `Tree_wrapDownloadDrag` / `Tree_PtiloSearchDrop_build` 当前仅用 `onPress` 模拟。→ **直接接入** `dragValue` + `canDrop` + `onDrop`。
  - `nsh/packages/venire-ui/src/components/detail/ptilo_artist_and_tag_badges.tsx:53`（382 行）：`draggable?: boolean` 标签拖拽 → 接入 `dragValue`。
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx:423`（460 行）与 `PtiloDetailSidebarResizeHandle.tsx:268`（575 行）及 `nsh/workbench/src/DesktopDetailSidebarHost.tsx:498`：悬浮侧栏拖拽与停靠边缘吸附 → 可保留连续像素拖动，或与第 5 项 `DockArea` 统筹评估。
  - `nsh/packages/venire-ui/src/components/chrome/venire_window_chrome_parity.tsx:631`（723 行）：窗口标题栏/标签拖拽接口 → 仅薄适配，保留原生窗口拖动。
  - 业务重排 RPC（`search.presets.reorder`、`curation.folders.reorder`、Dial 槽位排序）：保持「UI 线程拖拽即时反馈 → 松手后一次性提交 Rust Core 校验持久化」边界。

### 5. `DockArea` / `ResizablePanelGroup` 与 Rossi `plat` 语义对照表
- **现状统计**：`nsh/packages` 与 `nsh/workbench` 当前 **0 处**引用 `DockArea`、`ResizablePanelGroup`、`SplitPane`、`multi_split_view`。

| 语义 / 行为 | `nsh/base` `DockArea` / `ResizablePanelGroup` | 需保留在 Rust Core（`core/*` / `plat`） |
| --- | --- | --- |
| 左右/上下分栏与拖动调整比例 | `ResizablePanelGroup` 直接替代 | 无（最终比例落盘 `~/.freya/` 或 Crux Snapshot） |
| 面板停靠、标签组、拖拽停靠区预览 | `DockArea` 直接替代 | 业务面板注册表与持久化布局 schema |
| 浮动窗口（`fullFloating` / `floatingCenter`） | 需核实 `DockArea` 浮动语义；当前 `PtiloDetailSidebarModes.tsx` 仍可保留过渡 | 多屏边界钳制与窄屏自动回退策略 |
| 撤销 / 重做（Undo/Redo）与布局快照 | NSH 原语不内置业务级快照栈 | **必须保留在 Rust Core** |
| 跨会话/跨设备同步命令 | NSH 原语不负责同步 | **必须保留在 Rust Core** |

### 6. `nsh/base` 行为控件复用核验
- **已采纳**：37 个文件已从 `nsh/base` 导入 `Button`、`Input`、`Slider`、`Menu`、`MenuItem`、`MenuSeparator`、`Checkbox`、`Tooltip`、`Popover`、`Switch`、`Carousel`。
- **已采纳系统通知**：`nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx:7` 已从 `"nsh"` 导入 `Notifications` 调用 `Notifications.permission()`。
- **待替换/核验**：
  - `Toast` / `ToastStack`（`nsh/base.d.ts` L5931, L5949）：`nsh/packages/venire-ui/src/components/web_media/PtiloBrowserBubbleAdapter.tsx:42,147` 存在手搓 `toastMessage` 状态与提示条；`ptilo_detail_bento_cards.tsx:69` 接收 `toastMessage?: string`。→ 待解阻后迁至 `nsh/base` `Toast` / `ToastStack`。
  - `ColorPicker`（`nsh/base.d.ts` L3377）：当前无引用；后续主题/设置自定义色板可直接复用 `nsh/base` `ColorPicker`。
  - `TextView`（`nsh/base.d.ts` L5854）：当前无引用；后续作品简介/更新日志 Markdown 渲染可直接复用 `nsh/base` `TextView`。

## 实测与验收证据

- **Zeron 状态**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 结果：`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`
- **NSH 版本**：
  - 命令：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`
  - 退出码：`0`
  - 结果：`nsh 0.11.1 (9b9260c)`
- **离线类型检查（阻塞记录）**：
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target .../nsh check --offline --format json` → `EXIT=1`（默认 `PATH` 无 `cargo`：`run cargo metadata: No such file or directory`）
  - 补充 `PATH="/opt/homebrew/opt/rustup/bin:$HOME/.cargo/bin:$PATH"` → `EXIT=1`（沙箱 `HOME=/Users/glow/.gemini/users/user1` 下尝试联网同步 nightly 通道失败）
  - 补充 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo HOME=/Users/glow` → `EXIT=1`（`File exists (os error 17)`）
- **四联图与截图**：本轮为前置依赖未完成下的只读盘点，未修改 UI、未生成新截图、未跑 `compare_parity.py`。**不得宣称 `VERIFIED`。**

## 解阻后的实施与验收步骤（待 NSH-36 / NSH-69 完成）

1. 按上述清单分小切片落地（不改 `App.tsx` 与热点 `index.ts`，由 `coordinator` 统一合入）：
   - 切片 A：`PtiloDiscoverPage.tsx` 与离线/排行页接入 `Scroll`/`List` 原生 `refreshing`/`onRefresh`；
   - 切片 B：`PtiloDetailMedia.tsx` 接入 `Scroll` 原生缩放 + `zoomTo`；
   - 切片 C：`ptilo_native_drag.tsx` 接入 `dragValue`/`canDrop`/`onDrop`；
   - 切片 D：设置/库页分组列表评估接入 `List.stickyHeaderIndices`；
   - 切片 E：`PtiloBrowserBubbleAdapter.tsx` 迁移至 `nsh/base` `Toast`/`ToastStack`，按需引入 `ColorPicker`/`TextView`。
2. 统一在真实宿主机环境（含 `/opt/homebrew/opt/rustup/bin` 与真实 `HOME`）运行：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline <Test>.test.tsx`
3. 桌面与移动端同尺寸同主题同状态截图，使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> <title>` 生成四联图，记录 `MAE` 与 `Match(<=12)`（门槛 `>=95%`）。

## 涉及改动文件

- 仅新增本只读盘点交接文件：`nsh/migration/handoffs/20261231-0745_hel-nsh70b-to-coordinator_v29-r237j-nsh70-native-primitives-inventory.md`
- 未修改任何源码、`nsh.json`、`nsh.lock`、`App.tsx` 或共享热点文件。

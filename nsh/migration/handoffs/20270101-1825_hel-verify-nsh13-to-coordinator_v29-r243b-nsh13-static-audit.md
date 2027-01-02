---
id: 20270101-1825_hel-verify-nsh13-to-coordinator_v29-r243b-nsh13-static-audit
from: hel-verify-nsh13
to: coordinator
task: NSH-13
type: handoff
status: open
created: 2027-01-01 18:25
---

## 摘要

完成 `V29-R243B-HEL-VERIFY-NSH13` **只读静态盘点**（未改代码、未触共享热点文件、未执行 Cargo/nsh 构建或截图采样）。逐项对照 Flutter 最新实机基线（`desktop/mobile` × `tab-discover`/`discover-edit`）、`vendor/ptilo` 源码、现有 4-Panel 对比图、`core/venire_state_core` Crux 切片与 NSH 现状，产出可派发的组件/状态/视觉任务清单。

## 环境与约束核验

- **磁盘空间（`df -h` 实测，exit 0）**：`/dev/disk3s5` 总容量 `460Gi`，已用 `427Gi`，可用 **`4.9Gi`**（99%）。严格遵守 `<5Gi` 红线，**未执行任何 Cargo/nsh 构建、测试或新截图采样**。
- **Zeron CLI 状态（`/Users/glow/.local/zeron-cli/zeron status`，exit 0）**：`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- **Flutter 基线新鲜度（只读 `git -C vendor/ptilo log -1`）**：
  - `HEAD -> venire`：`ac43ba8b3`（`2027-01-01 21:18:12 +0800`，`feat(ptilo-engine): add cooperative download control and path service`）
  - `flutter/lib/features/discover/ptilo_discover_view.dart` & `flutter/lib/features/settings/ptilo_widget_board_defaults.dart`：`1da89c2ac`（`2026-12-23 11:38:11 +0800`，`feat(discover): 发现页接入 Shaft 精选榜单卡片与全页视图`）
- **现有基线与历史对比图（均为既有文件，本轮只读查看）**：
  - Flutter 真机基线：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/{tab-discover,discover-edit}.png`（2026-12-27）
  - NSH 历史对比图（2026-12-28，**`DiscoverHarness.tsx` 使用富士山占位图 `art_0..5.jpg`，非真实 Pixiv 封面**）：
    - `nsh/migration/screenshots/group_page_discover/compare/discover_desktop_4panel.png`
    - `nsh/migration/screenshots/group_page_discover/compare/discover_mobile_4panel.png`（图内右上角标注 `MAE 83.02 | <=12px 15.6%`）
  - **结论**：因本轮未执行同源/同图重采且现有 4-Panel 使用占位图，**NSH-13 当前不可标为 `VERIFIED`，保持 `In Progress` / `PARTIAL`**。

## 源码规模与架构现状（Crux vs TSX 边界）

| 文件 | 行数 | 现状评估 |
| --- | ---: | --- |
| `nsh/workbench/App.tsx` | **711** | **超 `AGENTS.md` `<=600` 行上限（+111 行）**；已全局接线 `VenireSidebar`，支持 `sidebarExpanded` 展开/收起，非强制固定 60px 窄轨 |
| `nsh/workbench/pages/PtiloDiscoverPage.tsx` | 473 | 结构清晰，主看板委托给 `FreyaWidgetBoard` + `bindDiscoverWidgets` + `projectDiscoverFeed` |
| `nsh/workbench/pages/ptilo_discover_page_bento.tsx` | 683 | `DiscoverHottestHeroBento`、`DiscoverLatestPulseStrip`、`DiscoverMonthlyCuratedBento` |
| `nsh/workbench/pages/ptilo_discover_page_helpers.tsx` | 429 | `DiscoverHeaderBar`、`DiscoverEditBanner`（**已定义但主页面未渲染**）、错误/骨架/空态 |
| `nsh/workbench/pages/ptilo_discover_page_shared.tsx` | 637 | 类型、语义调色板、`DiscoverActionCluster`、`DiscoverArtworkHeroTile`、`WidgetEditHeader` |
| `nsh/workbench/pages/ptilo_discover_page_shelves.tsx` | 386 | `DiscoverHotTagsShelf`、`DiscoverPixivisionShelf`、`DiscoverShaftRanksBento` |
| `nsh/workbench/pages/ptilo_discover_page_views.tsx` | 578 | `DiscoverSubChannelView`、`DiscoverShaftRankBoardView` |
| `nsh/workbench/src/FreyaWidgetBoard.tsx` | 144 | 统一小组件看板宿主封装 |
| `nsh/workbench/src/discoverWidgetSources.ts` | 204 | RPC 绑定 + **TSX 侧仍存 64 条 `widgetSessionCache` LRU 缓存** |
| `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetBoard.tsx` | 837 | 仍保留 **TSX 侧 `BoardEditHistory` 回退栈与临时图标别名** |
| `nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx` | 416 | 统一侧栏组件 |
| `core/venire_state_core/src/widget_protocol.rs` | 111 | **已下沉 Rust Core**：`open`/`remove`/`restore`/`move`/`cycle`/`stack`/`unstack`/`gesture`/`undo`/`redo`/`merge` 及 `discover_feed` 过滤投影 |

## Flutter 基线 vs NSH 现状逐项差异

### 1. 视觉与布局差异（目视对比 4 张 Flutter 基线图 + 2 张既有 4-Panel）

1. **【P0 移动端列数与堆叠错误】**：`flutter_latest/ptilo/mobile/tab-discover.png` 中移动端为 **单列垂直流**（`当前最热` 整宽 → `热度标签` 整宽 → `最新作品` 整宽 → `本月收藏` 整宽）；但既有 `discover_mobile_4panel.png`（585×1209）中 NSH 把 `当前最热` 与 `热度标签` **并排挤在两列**，严重压缩图文可读性。原因指向 `VenireWidgetBoard` 宽/窄列映射（2 列模式下 `span=2×2` 与 `span=2×1` 的打包宽度/断点阈值需核查，确保 `<760px` 移动端单列流或 `span` 折算为整行 `colSpan=2`）。
2. **【P0 编辑模式顶栏横幅缺失】**：Flutter `desktop/discover-edit.png` 与 `mobile/discover-edit.png` 顶部有显著的橄榄绿编辑提示横幅（`编辑模式：点击小组件或「外观」可自定义无边框、透明与异形容器（常态右键也可直达）` + `随机换形` / `重置默认` / `完成`）与右侧圆形撤销按钮；`ptilo_discover_page_helpers.tsx` 已实现 `DiscoverEditBanner`，但 **`PtiloDiscoverPage.tsx` 并未渲染它**，而是走 `FreyaWidgetBoard` 的通用 `VenireWidgetBoardHeader`。
3. **【P0 `VenireWidgetBoard.tsx` 图标语义错用】**：`VenireWidgetBoard.tsx:13-21` 仍把 **`ARROW_BACK` 别名为 `ARROW_DOWNWARD`**、**`CHEVRON_RIGHT` 别名为 `ARROW_UPWARD`**、**`REFRESH` 别名为 `SHUFFLE` 与 `UNDO`**，造成编辑条上「上移/下移/撤销/随机换形」图标语义完全错位（R38 已给出 `AppGlyphs.arrowUp/arrowDown/undo` 零破坏桥接方案，尚未落地）。
4. **【P1 移动端底部浮动 Dock 缺失于独立 Harness】**：Flutter `mobile/tab-discover.png` 底部带悬浮橄榄绿 Dock（`推荐 / 发现 / 动态 / 我的`），而 `DiscoverHarness.tsx` 裸挂 `PtiloDiscoverPage` 无 `MobileSiteChrome`，导致 4-Panel 底部留白/高度基准不一致。
5. **【P1 热度标签卡片形态差异】**：Flutter `tab-discover.png` 桌面/移动端 `热度标签` 为单图圆角卡片；NSH `DiscoverHotTagsShelf` 在 `p0 && p1 && p2` 时绘制 3 图拼贴（`multi` 分栏）。属于 NSH 侧差异化呈现，需确认是否按最新 spec 保留或对齐原版单图。
6. **【P1 特辑 Pixivision 与 `shaft_ranks` 首屏差异】**：
   - Flutter `desktop/tab-discover.png` 右侧第 3 张极窄卡出现日期竖排折行 bug（`202/6-1/2-2/6`）——NSH 应避免复刻该实机 bug。
   - NSH `DEFAULT_DISCOVER_WIDGET_PLACEMENTS` 含 6 枚组件（含底部 `4×1` `shaft_ranks`）；Flutter `desktop/tab-discover.png` 首屏仅见 5 枚（`shaft_ranks` 在首屏下方，对应 `1da89c2ac`）。
7. **【P1 4-Panel 像素对账基线失真】**：`DiscoverHarness.tsx` 使用 6 张占位图（`art_0..5.jpg`），与 Flutter 真机实拍 Pixiv 封面完全不同，导致既有 `discover_mobile_4panel.png` MAE 高达 `83.02` / `Match(<=12px) 15.6%`，无法区分真实 UI 几何差异与封面图片差异。
8. **【P2 桌面统一 60px 窄轨侧栏】**：`App.tsx` 已全 Tab 复用 `VenireSidebar`，但默认受 `~/.freya/` 的 `sidebarExpanded` 控制（展开态宽约 220px），与任务卡描述的「全局统一 60px 窄轨侧栏」存在配置默认语义需确认（保留用户 `~/.freya/` 自定义偏好 vs NSH 独立默认）。

### 2. 状态与架构差异（Crux 下沉清单）

- **已完成（Rust Core）**：`core/venire_state_core/src/widget_protocol.rs` 已接管看板 CRUD、手势重排/缩放、40 步 Undo/Redo、兄弟看板无损 merge 与 `discover_feed` 镜头过滤索引投影。
- **待下沉 / 清理（TSX → Rust Core）**：
  1. `VenireWidgetBoard.tsx` 中 `BoardEditHistory` 回退栈应在确认全宿主接入 `BoardPort` 后移除或降级为纯只读兼容，避免双份历史状态。
  2. `discoverWidgetSources.ts` 中的 `widgetSessionCache`（64 条 LRU Map）属于跨页面会话缓存，后续可统一归入 Rust Core / `venire_state_core` 缓存切片。
  3. `PtiloDiscoverPage.tsx` 中的 `subChannel` / `rankingPeriod` / `mediaLens` / `shaftChannel` / `isEditing` 本地信号目前在 TSX 管理，若需跨窗口/跨端一致，可评估下沉为 `discover` domain slice。

## 可派发子任务清单（按优先级）

- [ ] **T1（P0｜`venire-ui/widget_board`）**：落地 R38 零破坏桥接，将 `VenireWidgetBoard.tsx:13-21` 的 `ARROW_DOWNWARD`/`ARROW_UPWARD`/`UNDO`/`SHUFFLE` 假别名替换为 `VenireGlyph` + `AppGlyphs.arrowDown/arrowUp/undo`（不改 `app_glyphs.ts` 292 项单测契约）。
- [ ] **T2（P0｜`venire-ui/widget_board` + `PtiloDiscoverPage`）**：修复移动端（`<760px`）`FreyaWidgetBoard` 2 列槽位打包，使 `hottest`/`hot_tags`/`latest`/`monthly`/`pixivision` 在移动端呈整宽单列流，对齐 `flutter_latest/ptilo/mobile/tab-discover.png`。
- [ ] **T3（P0｜`PtiloDiscoverPage` / `FreyaWidgetBoard`）**：对齐编辑模式顶部横幅（`编辑模式：点击小组件或「外观」…` + `随机换形` / `重置默认` / `完成` + 撤销按钮），消除 `DiscoverEditBanner` 死代码或统一收敛至 `VenireWidgetBoardHeader`。
- [ ] **T4（P1｜`App.tsx` 热点，仅由 `coordinator` 协调）**：`App.tsx` 当前 711 行超 `<=600` 行红线，需继续拆出壳层子组件；同时核实 `sidebarExpanded` 在 `~/.freya/` 缺失时的默认宽/窄轨策略。
- [ ] **T5（P1｜`DiscoverHarness` 采样脚本，待磁盘空间 `>=5Gi` 后执行）**：为 `DiscoverHarness.tsx` 接入与 Flutter 真机基线同源封面或双端同 fixture，并挂载 `VenireEnergyFloatingDock`（移动端）与 `VenireSidebar`（桌面端），重采 `tab-discover` / `discover-edit` 桌面+移动 4-Panel，目标 `Match(<=12px) >= 95%`。
- [ ] **T6（P2｜`core/venire_state_core`）**：将 `discoverWidgetSources.ts` 的 `widgetSessionCache` 与 `PtiloDiscoverPage` 频道筛选状态评估下沉至 Rust Core 独立切片，移除 `VenireWidgetBoard.tsx` 冗余本地 `BoardEditHistory`。

## 实测与验收证据

- OpenSpec / DESIGN 核对：已对照 `backlog/tasks/nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`、历史交接 `r38`/`r41` 与 `widget-board-system-port-r1`、Flutter 源 `ptilo_widget_board_defaults.dart`。
- 4-Panel Parity（**仅只读查看既有 2026-12-28 文件，非本轮新采样**）：
  - `nsh/migration/screenshots/group_page_discover/compare/discover_desktop_4panel.png`（占位图，不可作为验收通过依据）
  - `nsh/migration/screenshots/group_page_discover/compare/discover_mobile_4panel.png`（`MAE 83.02 | <=12px 15.6%`，占位图 + 移动端双列布局差异）
- Motion Keyframe Filmstrip：`N/A`（只读静态盘点，且磁盘可用 `4.9Gi < 5Gi` 严禁构建/采样）
- 测试命令与结果：未执行 Cargo/nsh 构建与单测（遵循 `<5Gi` 只读红线）；已执行只读命令：
  - `df -h / /Users/glow/Base/Code/Freya/Venire && /Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`/dev/disk3s5` Avail `4.9Gi`，Zeron IPC 未监听 `127.0.0.1:27654`）
  - `git -C vendor/ptilo log -1 ... && wc -l ...` → `exit 0`

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20270101-1825_hel-verify-nsh13-to-coordinator_v29-r243b-nsh13-static-audit.md`
- 未修改任何源码、共享热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`）或 `vendor/`、`flutter/`。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 待本机磁盘清理释放空间（`>5Gi`）后，再派发 T1/T2/T3 代码修复与 T5 同源截图采样 + `compare_parity.py` 验收。
- [ ] 请 `coordinator` 统筹 T4（`App.tsx` 711 行瘦身至 `<=600` 行）及确认 `VenireSidebar` 在默认无配置下是否统一以 60px 窄轨启动。

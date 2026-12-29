# 【V29-R78-HEL-NSH61-ROSSI-DIFF】NSH-61 Rossi 顶栏/底栏 UI 与手势交互剩余差异只读核对 + 逐文件修复清单

- **日期**：2026-12-29
- **模型通道**：Helium（`--neon-limited`，当前 5h Neon 额度 0%，00:57 重置）
- **关联任务卡**：`NSH-61`（`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`）、联动 `NSH-62`
- **承接前序交接**：`nsh/migration/handoffs/20261229-r71_neon-nsh61-rossi-audit.md`
- **核对范围（只读）**：
  - NSH 源码：`nsh/packages/reader-kit/src/rossi/{RossiReaderTopBar.tsx,RossiReaderBottomBar.tsx,RossiReaderSurface.tsx,RossiReaderView.tsx,RossiReaderWithDetail.tsx,rossi_reader_contract.ts}`、`nsh/packages/reader-kit/src/posture.ts`
  - 对照基准：`vendor/rossi/lib/page/comic_read/widgets/chrome/{reader_toolbar_rows_part.dart,bottom_controls_layout_part.dart,reader_bottom_toolbar.dart}`、`nsh/workbench/.nsh/types/nsh-m3.d.ts`、`nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx`
  - 截图 Harness：`nsh/migration/screenshots/r65_neon_nsh61_reader/RossiReaderParityHarness.test.tsx`
- **红线核对**：未执行 `git commit`；未修改任何源码、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`。

---

## 1. 环境与自主验证状态

| 检查项 | 命令 / 对象 | 结果 |
| --- | --- | --- |
| Zeron CLI 连接 | `/Users/glow/.local/zeron-cli/zeron status` | `exit 0`；`Mode: synced`、`Engine: running (pid 695)`、**`IPC: not listening on 127.0.0.1:27654`**（无法经 IPC 转发宿主机命令） |
| 沙箱 `nsh` CLI | `/Users/glow/.nsh/bin/nsh --version \|\| /Users/glow/.local/bin/nsh --version` | `Operation not permitted`（`NSH_BLOCKED`，`nsh check --offline` 与 `nsh test --target macos` **待宿主机终端复跑**） |
| `AGENTS.md` 行数与约束 | `AGENTS.md`（35 行） | 通用 M3 复用 `nsh-m3 0.3.3`；自有源码 `<= 1000` 行；`App.tsx <= 600` 行；业务状态与排序/手势下沉 Rust (`core/venire_state_core` + `nshm`) |

---

## 2. 对 `r71` 结论的关键复核与纠偏

- **✅ 关闭 `r71` P1 #2（`IconButton` `children` vs `icon` prop 风险为误报）**
  - 核对 `nsh/workbench/.nsh/types/nsh-m3.d.ts:1102-1131`：`IconButtonProps` **不存在 `icon` prop**，仅定义 `children?: JSX.Element;`。
  - 核对 `nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx:135,175,421`：同样使用 `<IconButton ...><Icon ... /></IconButton>`。
  - **结论**：`RossiReaderTopBar.tsx` / `RossiReaderBottomBar.tsx` / `RossiReaderSurface.tsx` 的 `IconButton` 写法完全符合 `nsh-m3@0.3.3` 类型契约，无需改动。
- **⚠️ 确认并保留 `r71` P1 #1**：`syncRestoredViewport()` 未包 `effect()`，且新增确认 `dispatchPrefetchFor(currentPage())` 同样未监听 `props.epoch` 切换。
- **🆕 新发现交互冲突（P1）**：`RossiReaderSurface.tsx` 阅读区点击事件冲突——外层 `onPress={props.onToggleChrome}` 会被内层 `renderPageTile` 的 `onPress={() => triggerImageDetail(pageIndex)}` 吞掉，导致点击页面任意位置直接打开详情而非切换顶底栏或翻页。

---

## 3. 逐文件修复清单（含行号与推荐模型分层）

> 分层原则：`Helium` 适合机械化/低风险/局部 TSX 与单测补齐；`Neon` 适合跨组件响应式接线、复杂手势状态机与契约/布局重构；`宿主终端` 负责 `nsh check`、`nsh test --target macos` 截图与 `compare_parity.py`。

### 3.1 `nsh/packages/reader-kit/src/rossi/RossiReaderView.tsx`

| 优先级 | 行号 | 剩余差异 / 缺陷 | 修复要求 | 推荐模型 |
| --- | --- | --- | --- | --- |
| **P1** | `114-129`, `189` | `syncRestoredViewport()` 在组件顶层直调，未包 `effect()`；NSH 细粒度响应式下详情返回/跳页递增 `restoreRequestId` 后不会触发 `currentPage` / `rotationDeg` 写回 | 用 `effect(() => syncRestoredViewport())` 包裹，确保 `restoredViewport` 与 `restoreRequestId` 变化时同步并派发预加载 | **Neon** |
| **P1** | `191` | `dispatchPrefetchFor(currentPage())` 仅 mount 执行一次，未响应 `props.epoch` 切换 | 增加 `effect` 监听 `epoch()`，切换章节时清空 `requestedKeys` 并重派预加载窗口 | **Neon** |
| **P2** | `219`, `232-246` | 顶栏 `sortOrder` 切换仅改 signal，未重排 `pages`，也未暴露 `onSortOrderChange` / `onLayoutModeChange` / `onFitModeChange` / `onOpenDownload` / `onToggleFullscreen` / `onTogglePinTopBar` | 补齐受控/非受控回调并向 Rust `nshm` 或上层透传排序与窗口控制事件 | **Helium** |
| **P2** | `264-269` | 向 `RossiReaderBottomBar` 未传入 `viewportHeight` 与章节切换/回首页/钉住底栏回调，无法触发 Rossi 横屏紧凑分支与底栏完整工具集 | 透传 `viewportHeight={viewportHeight()}` 及 `onPrevChapter` / `onNextChapter` / `onOpenChapterList` / `onTogglePinBottomBar` / `onGoHome`（可选） | **Helium** |

### 3.2 `nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx`

| 优先级 | 行号 | 剩余差异 / 缺陷 | 修复要求 | 推荐模型 |
| --- | --- | --- | --- | --- |
| **P1** | `86-98` | `syncRestoredViewport()` 在函数顶层直调，未包 `effect()`；详情返回后无法还原隔离信号 `zoom` / `panX` / `panY` | 引入 `effect` 包裹 `syncRestoredViewport()` | **Neon** |
| **P1** | `155-158`, `254-260` | **点击事件冲突**：`renderPageTile` 整页 `role="button"` `onPress={() => triggerImageDetail(pageIndex)}` 覆盖了外层 `onPress={props.onToggleChrome}`，点击页面任意处直接弹详情，既不能显隐顶底栏也不能点按翻页 | 保留右下角独立详情按钮（`190-209`）作为显式详情入口，将整页点按改为 Rossi 三区热区（左/右翻页受 `rtl` 镜像、中间切换 chrome；双击缩放/显式按钮进详情） | **Neon** |
| **P2** | `293-336` | 仅提供左下角 `- / % / + / 复位` 按钮，缺失拖拽平移（Pan）、双指捏合缩放（Pinch）、双击放大/还原手势 | 补齐指针拖拽更新 `panX`/`panY`（`zoom > 1` 时生效并夹紧边界），并预留手势识别下沉 `nshm` 接口 | **Neon** |
| **P2** | `266-286` | 条漫模式 `onScroll` 与 `virtualSlice()` 重复调用 `computeVirtualizedViewport` | 抽为 `computed` 或在 `onScroll` 中复用同一结果，避免滚动帧双重计算 | **Helium** |

### 3.3 `nsh/packages/reader-kit/src/rossi/RossiReaderTopBar.tsx`

对照 `vendor/rossi/lib/page/comic_read/widgets/chrome/reader_toolbar_rows_part.dart`：

| 优先级 | 行号 | 剩余差异 / 缺陷 | 修复要求 | 推荐模型 |
| --- | --- | --- | --- | --- |
| **P2** | `88-104` | 返回岛仅含单个 `ARROW_BACK`，缺失 Rossi (`reader_toolbar_rows_part.dart:12-88`) 的 `jumpHistoryBack`/`jumpHistoryForward` 与 `switchBook`（上一本/下一本）`ButtonGroup` 扩展 | 无扩展回调时保持圆形单钮；有扩展回调时切为 `ButtonGroup variant="connected"` | **Helium** |
| **P2** | `160-233` | 工具岛为散装 `IconButton` + `gap-[2px]`，未按 Rossi (`reader_toolbar_rows_part.dart:108-199`) 用 `ButtonGroup variant="connected"` 收束视图组（`zoom`/`rotate`/`layout`/`download`）与窗口组（`fullscreen`/`pinTopBar`），且宽屏缺少独立 `settings` 按钮（`495-510`） | 按 `视图组` + `窗口组` + `增强/翻译 Chip` + `overflow` + `settings` 重组工具岛，使用 `nsh-m3` `ButtonGroup variant="connected"` | **Helium** |
| **P2** | `370-405` | 窄屏 (`< 520`) 与 `usesSpaciousSplitRow` 合并为左对齐 `Scroll`，未像 Rossi (`309-399`) 在宽分屏时居中 `Wrap`；窄屏第一行右上角缺少 `more_vert` 溢出按钮（仅 `settings` 钮，对照 `339-374`） | 拆分 `isMobile`（横向滚动）与 `usesSpaciousSplitRow`（居中折行），窄屏第一行右侧补齐 `[overflow, settings]` 双按钮岛 | **Helium** |
| **P3** | `333-351` | `slideshow` 与 `magnifier` 二级面板仍为静态占位文案 | 接入最小播放/暂停、间隔秒数与放大镜倍率控制回调（或标注待 Crux/`nshm` 接入） | **Helium** |

### 3.4 `nsh/packages/reader-kit/src/rossi/RossiReaderBottomBar.tsx`

对照 `vendor/rossi/lib/page/comic_read/widgets/chrome/bottom_controls_layout_part.dart` 与 `reader_bottom_toolbar.dart`：

| 优先级 | 行号 | 剩余差异 / 缺陷 | 修复要求 | 推荐模型 |
| --- | --- | --- | --- | --- |
| **P2** | `86-254` | **视觉层级与结构倒置**：当前将「缩略图条 + 进度条 + 工具栏」全部装进单个 `surfaceContainerHigh` 卡片；Rossi 常规态 (`bottom_controls_layout_part.dart:118-206`) 为**上层独立工具栏胶囊（间距 `8dp/12dp`）+ 下层融合 `[缩略图条 + 1px 分割线 + 进度条]`**（`surfaceContainerLow`, `radius: 28`） | 拆分为上下两层：`工具栏胶囊` 在上，`融合缩略图+分割线+进度条卡片` 在下 | **Neon** |
| **P2** | `94-190` | **缺失垂直滑动手势**：Rossi (`bottom_controls_layout_part.dart:141-159`) 支持下滑（`vy > 220`）收起缩略图条、上滑（`vy < -220`）展开缩略图条 / 再上滑打开总览 | 为融合进度/缩略图容器绑定纵向拖拽手势并回调 `onToggleThumbnailStrip` / `onOpenOverview` | **Neon** |
| **P2** | `57-61`, `86-254` | **缺失紧凑横屏分支**：Rossi (`bottom_controls_layout_part.dart:210-303`) 在 `width >= 600 && height <= 600` 时按钮与进度条同排、缩略图独立浮条 | 新增 `viewportHeight?: number` prop，命中横屏条件时切至同排紧凑布局 | **Helium** |
| **P2** | `194-250` | **底栏按钮集合差异**：缺失 Rossi (`reader_bottom_toolbar.dart:93-224`) 的 `prevChapter` / `chapterList` / `nextChapter`、`pinBottomBar`、`goHome`、`more` 溢出菜单（信息面板 + 自定义工具栏），且高亮设置钮应位于连接组左侧（`primaryContainer`） | 对齐 Rossi 按钮顺序与可选章节/钉住/回首页/溢出菜单槽位 | **Helium** |
| **P2** | `64-67`, `94-142` | **缩略图条未虚拟化**：500+ 页一次挂载全部节点；`displayPages()` 每次调用均复制反转数组 | 对 `rtl` 列表做缓存/索引映射，并按 `currentPage` 邻域或可视窗口虚拟化渲染 | **Helium** |

### 3.5 `nsh/packages/reader-kit/src/rossi/RossiReaderWithDetail.tsx`

| 优先级 | 行号 | 剩余差异 / 缺陷 | 修复要求 | 推荐模型 |
| --- | --- | --- | --- | --- |
| **P3** | `41-69` | `initialDetailOpen` 分支手工拼装 payload，未复用 `buildReaderDetailImagePayload` | 改调 `buildReaderDetailImagePayload` 消除重复字段映射 | **Helium** |
| **P3** | `144` | `<RossiReaderView {...props} ... />` 将 `isPhone`、`initialDetailMode`、`onDetailStateChange` 等扩展字段透传给 `RossiReaderView` | 解构剔除扩展 prop 后再透传 | **Helium** |

### 3.6 `nsh/migration/screenshots/r65_neon_nsh61_reader/RossiReaderParityHarness.test.tsx`

| 优先级 | 行号 | 剩余差异 / 缺陷 | 修复要求 | 推荐模型 |
| --- | --- | --- | --- | --- |
| **P2** | `4-35` | 标题写 `desktop dark/light` 但**漏测 `appearance="light"`**；未覆盖 `vertical` 条漫、双页 RTL、顶栏二级面板展开态、移动全屏详情态；样本页无真实 `src`/`thumbnailUrl` | 补全浅色/条漫/双页/面板展开/移动全屏详情用例，并挂本地测试图资源 | **Helium** |

---

## 4. 推荐分波次执行顺序

1. **波次 A（Neon，P1 核心接线与交互冲突）**：`RossiReaderView.tsx`（`effect` 监听 `restoreRequestId` + `epoch`）、`RossiReaderSurface.tsx`（`effect` 还原视口 + 修复整页点击吞掉 `onToggleChrome` + 拖拽平移/双击缩放）。
2. **波次 B（Neon/Helium 并行，UI 结构对齐 Rossi）**：`RossiReaderBottomBar.tsx`（双层结构倒置修复 + 上下滑手势 + 缩略图虚拟化）、`RossiReaderTopBar.tsx`（`ButtonGroup` 分组 + 宽分屏居中/窄屏溢出钮）。
3. **波次 C（Helium，收口与测试补齐）**：`RossiReaderWithDetail.tsx`（去冗余与 props 过滤）、`RossiReaderParityHarness.test.tsx`（补齐浅色/条漫/移动详情矩阵）及对应 Bun 单测。
4. **波次 D（宿主机终端，非沙箱）**：
   - `export PATH="$HOME/.nsh/bin:$HOME/.local/bin:$HOME/.cargo/bin:/opt/homebrew/bin:$PATH" && export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`
   - `(cd nsh/workbench && nsh check --offline)`
   - `(cd nsh/migration/screenshots/r65_neon_nsh61_reader && nsh test --target macos RossiReaderParityHarness.test.tsx)`
   - 补齐 `nsh/migration/screenshots/rossi_latest/macos/` 真实 Rossi Flutter 基准图后，运行 `nsh/migration/tools/compare_parity.py` 达成 **`Match(<=12) >= 95%`** 再由总控更新 `ledger/` 与 `NSH-61` 为 `VERIFIED`。

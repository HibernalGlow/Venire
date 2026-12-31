---
id: 20261231-1015_hel-nsh70-to-coordinator_v29-r238i-nsh70-native-primitives-inventory
from: hel-nsh70
to: coordinator
task: NSH-70
type: handoff
status: open
created: 2026-12-31 10:15
marker: V29-R238I-HEL-NSH-70
---

## 摘要

完成 `[V29-R238I-HEL-NSH-70]` 只读盘点与独立交接：在 `nsh 0.11.1 (9b9260c)` / 锁定 `nsh-m3 0.3.3` 下，复核 `nsh/packages/venire-ui/src/` 与 `nsh/workbench/pages/`（共扫描 **774** 个 `.ts`/`.tsx` 文件）的手搓层现状与原生原语能力对照，给出逐项替换映射、风险与不影响现有测试的增量迁移清单。本轮**未修改任何源码、未动共享热点文件、未宣称 `VERIFIED`**。

> 与前序 `20261231-0745_hel-nsh70b-to-coordinator_v29-r237j-nsh70-native-primitives-inventory.md` 保持只追加独立关系，不覆盖并行工作。

## 1. 任务卡、依赖与红线核对

- **任务卡**：`backlog/tasks/nsh-70 - 采纳-NSH-原生能力替代手搓层-缩放-吸顶-下拉刷新-拖放-DockArea-与-nsh-base.md`
  - `status`: `To Do` | `priority`: `high` | `ordinal`: 未设置（frontmatter 无 `ordinal` 字段）
  - `dependencies`:
    - `NSH-36`（`In Progress` / `PARTIAL`，`ordinal: 36000`）
    - `NSH-69`（`To Do`，`nsh-m3 0.3.3 -> 0.4.1`，无 `ordinal`）
- **重复 ID 提示**：`backlog/tasks/` 同时存在两张 `NSH-70`（另一张为 `nsh-70 - Rosier-阅读器分级高清解码与分层合成架构落地-NSH-Reader-8K-视口局部裁剪-分层-Image-管线-纹理防串色.md`）以及两张 `NSH-69`（另一张为 `Rosier-缩略图调度与内存预算引擎接入`），建议 `coordinator` 统一重编号消歧。
- **架构依据**：`backlog/decisions/nsh-three-layer-architecture-and-native-primitives.md`（已采纳，2026-12-29）。
- **锁定依赖与红线**：
  - `nsh/workbench/nsh.json`：`"nsh-m3": "0.3.3"`（未变更）
  - `nsh/workbench/App.tsx`：**555 行**（符合 `<= 600` 行红线）
  - `nsh/workbench/pages/PtiloSettingsPage.tsx`：**584 行**
  - `nsh/workbench/pages/PtiloDiscoverPage.tsx`：**474 行**

## 2. 本轮实测扫描汇总（774 个 `.ts`/`.tsx` 文件）

扫描范围：`nsh/packages/venire-ui/src` + `nsh/workbench/pages`（注：下列 1–2 个命中若标注 `.d.ts`，均为 `nsh/packages/venire-ui/src/components/detail/.nsh/types/` 下自动生成的类型声明，**业务 TSX 实际接入数为 0**）。

| 原语 / API | 实际业务 TSX 接入文件数 | 备注 |
| --- | --- | --- |
| `<Scroll>` / `<List>` | 127 / 4 | `List` 仅在 `VenireSettingsToggleList.tsx`、`media_player_extra_views*.tsx`、`ptilo_settings_page_visuals_parts.tsx` 使用 |
| `minimumZoomScale` / `maximumZoomScale` / `zoomTo` | **0** | 仅类型声明命中 |
| `stickyHeaderIndices` / `viewability` | **0** | 仅类型声明命中 |
| `refreshing` / `onRefresh`（原生属性） | **0** | `refreshing` 命中的 2 个业务文件为信号/props（`ptilo_offline_and_cache_panel.tsx`、`PtiloDiscoverPage.tsx`），55 个 `onRefresh` 为按钮回调 |
| `RefreshIndicator`（`nsh-m3`） | **0** | `nsh-m3 0.3.3` 未导出，需等 `NSH-69` 升级 `0.4.1` |
| `dragValue` / `canDrop` / `onDragOver` | **0** | 仅类型声明命中 |
| `onDrop`（原生事件） | **0** | 仅 `ptilo_native_drag.tsx` 声明了未绑定原生事件的 props |
| `DockArea` / `ResizablePanelGroup` | **0** | 仅 `base.d.ts` 命中 |
| `ColorPicker` / `TextView` / `Toast` / `ToastStack` | **0** | 仅 `base.d.ts` / `test.d.ts` 命中 |
| `Notifications` | 2 | `ptilo_settings_page_visuals_parts.tsx`、`ptilo_settings_bento_interaction_tiles.tsx` |
| `from "nsh/base"` | 28 | 已复用 `Button`/`Input`/`Slider`/`Menu`/`Checkbox`/`Tooltip`/`Popover`/`Switch`/`Carousel` 等 |

## 3. 逐项替换映射与风险评估

| 域 | 现有手搓文件（实测行数） | 现状 | NSH 原生 / `nsh-m3` 替代方案 | 风险与保留边界 |
| --- | --- | --- | --- | --- |
| **1. 通用图片缩放** | `nsh/packages/venire-ui/src/components/detail/PtiloDetailMedia.tsx`（386L） | 单图/详情用 `<Carousel>` + 手动 `transform: [{ rotate }, { scale: p.zoom?.() ?? 1 }]` + `event.clickCount === 2 && p.onDoubleTap` | 普通单图预览外层包 `<Scroll minimumZoomScale={1} maximumZoomScale={4}>`，双击改调 `scrollRef.zoomTo({ scale, x, y, animated: true })`；多图翻页保留 `Carousel` | **中风险**：需处理缩放态与 `Carousel` 横滑手势冲突（缩放 > 1 时禁用或拦截翻页）。`SettingsLiveScene.tsx`（387L）的自由画布相机及 `reader-kit/src/rossi/RossiNativeReader.tsx` 的 GPU 分层阅读器**保留** |
| **2. 分组吸顶与可见性** | `nsh/workbench/pages/PtiloSettingsPage.tsx`（584L）、`ptilo_settings_page_visuals_parts.tsx`、库页分组视图 | 普遍用 `<Scroll>` 手动排布分组；无 `stickyHeaderIndices` / `viewability` | 逐步将定高/分组列表迁至 `<List stickyHeaderIndices={[...]}>` 并接入 `viewability` | **中高风险**：`List` 与 `Scroll` 在自动高度与 `FreyaWidgetBoard` 嵌套场景下布局语义不同，须先在单一分组列表页验证后再扩面 |
| **3. 原生下拉刷新** | `nsh/workbench/pages/PtiloDiscoverPage.tsx`（474L，已有 `refreshing = signal(false)` 与 `handleRefresh`）、`ptilo_offline_and_cache_panel.tsx`（已有 `refreshing?: boolean`） | 主 `<Scroll class="flex-1">` 未挂 `refreshing`/`onRefresh`，仅靠手动刷新按钮触发 | 在主 `<Scroll>` / `<List>` 挂载原生 `refreshing={resolvedLoading()}` + `onRefresh={handleRefresh}`；保留 `handleRefresh` 节流与手动按钮作为桌面兜底 | **低风险**（属性为可选增量）；`RefreshIndicator` 视觉组件须待 `NSH-69` 升级 `nsh-m3 0.4.1` 后接入 |
| **4. 通用拖放重排** | `nsh/packages/venire-ui/src/core/ptilo_native_drag.tsx`（78L）、`ptilo_artist_and_tag_badges.tsx`（382L） | `Tree_wrapArtworkDrag` / `Tree_wrapDownloadDrag` 仅绑定 `onPress`；`Tree_PtiloSearchDrop_build` 仅渲染高亮遮罩，未挂原生拖拽 | 接入 `dragValue` / `canDrop` / `onDragOver` / `onDrop`；UI 线程即时视觉反馈，松手后一次性提交 Rust Core RPC 持久化 | **低风险**（`ptilo_native_drag.tsx` 体积小、独立边界清晰）；`PtiloDetailSidebarModes.tsx`（460L）/ `PtiloDetailSidebarResizeHandle.tsx`（575L）的连续像素拖动暂保留 |
| **5. 分栏与停靠 (`DockArea`)** | `PtiloDetailSidebarModes.tsx`（460L）、`PtiloDetailSidebarResizeHandle.tsx`（575L） | 未接入 `DockArea` / `ResizablePanelGroup` | 基础左右/上下分栏与拖动调比由 `ResizablePanelGroup` 承担；停靠区与标签组评估接入 `DockArea` | **高风险**：业务级撤销/重做（Undo/Redo）、布局快照栈、多屏边界钳制与跨设备同步**必须保留在 Rust Core（`core/*` / `plat`）** |
| **6. `nsh/base` 行为控件** | `nsh/packages/venire-ui/src/components/web_media/PtiloBrowserBubbleAdapter.tsx`（182L，手搓 `toastMessage` 状态条） | `Toast` / `ToastStack` / `ColorPicker` / `TextView` 业务引用为 **0** | 优先将 `PtiloBrowserBubbleAdapter.tsx` 的下载反馈条迁至 `nsh/base` `Toast` / `ToastStack`；后续自定义色板复用 `ColorPicker`，Markdown 简介复用 `TextView` | **低风险**：迁 `Toast` 需保留现有 `testID="ptilo_browser_download_toast"` 语义或同步断言 |

## 4. 不影响现有测试的增量迁移清单（解阻后执行）

1. **Slice A（低风险，零破坏）**：`PtiloDiscoverPage.tsx` 主 `<Scroll>` 增量挂载 `refreshing` / `onRefresh`，保留现有节流与按钮回调。
   - 回归验证：`DiscoverShowcase.test.tsx`
2. **Slice B（低风险，零破坏）**：`ptilo_native_drag.tsx` 接入原生 `dragValue` / `canDrop` / `onDragOver` / `onDrop`，保留 `onDragStart` / `onDrop` props 兼容。
   - 回归验证：`App.test.tsx` + 新增拖拽单测
3. **Slice C（低风险，保持 testID）**：`PtiloBrowserBubbleAdapter.tsx` 接入 `nsh/base` `Toast` / `ToastStack`（保留状态断言兼容）。
   - 回归验证：`BubblesShowcase.test.tsx`
4. **Slice D（中风险，隔离单图分支）**：`PtiloDetailMedia.tsx` 单图态包裹 `<Scroll minimumZoomScale={1} maximumZoomScale={4}>` + `zoomTo`，多图 `Carousel` 分支不变。
   - 回归验证：`DetailImageSession.test.tsx`、`DetailShowcase.test.tsx`
5. **Slice E（高风险，单页试点）**：选取单一分组列表页试点 `List.stickyHeaderIndices` 与 `viewability`；`DockArea` / `ResizablePanelGroup` 仅在独立 harness 试点并与 Rust `plat` 快照接口对齐。
6. **Slice F（依赖 `NSH-69`）**：`nsh-m3 0.3.3 -> 0.4.1` 完成后再评估接入 `RefreshIndicator` 等新增组件。

## 5. 本轮实测命令、退出码与环境阻塞

| 检查项 | 命令 | 退出码 | 结果 / 错误摘要 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，**`IPC: not listening on 127.0.0.1:27654`** |
| NSH 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| 静态扫描（774 文件） | `python3` 只读扫描 `nsh/packages/venire-ui/src` + `nsh/workbench/pages` | `0` | 见第 2 节实测统计 |
| 基线单测（尝试 1） | `PATH="/opt/homebrew/opt/rustup/bin:/Users/glow/.cargo/bin:$PATH" CARGO_TARGET_DIR=.../nsh/workbench/target RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo .../nsh test --target macos --offline DetailImageSession.test.tsx` | `1` | `error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml: error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| 基线单测（尝试 2） | 同上，追加 `HOME=/Users/glow` | `1` | `error File exists (os error 17)` |
| 截图与四联图 | `compare_parity.py` | 未运行 | 本轮为前置依赖未完成下的只读盘点，且 `nsh test` / Zeron IPC 在当前执行环境受阻，**未产生新截图、MAE/Match 与四联图** |

## 6. 结论与状态

- **状态**：只读盘点与增量迁移方案已完成；**不得标为 `VERIFIED`**（缺真实 `nsh test` 通过输出及桌面/移动端四联图 `MAE` / `Match(<=12)`）。
- **剩余阻塞与建议下一步**：
  1. 由调度者在真实宿主机终端（或恢复 Zeron IPC `127.0.0.1:27654` 后）执行 Slice A–D 前后的 `nsh check --offline` 与 `nsh test --target macos --offline`。
  2. 先推进 `NSH-36` 收口与 `NSH-69`（`nsh-m3 0.3.3 -> 0.4.1`），并由 `coordinator` 统一处理重复 `NSH-70` / `NSH-69` 编号。
- **变更文件**：仅新增本独立交接文件 `nsh/migration/handoffs/20261231-1015_hel-nsh70-to-coordinator_v29-r238i-nsh70-native-primitives-inventory.md`；未触碰任何源码、`nsh.json`、`nsh.lock`、`App.tsx` 或共享热点文件。

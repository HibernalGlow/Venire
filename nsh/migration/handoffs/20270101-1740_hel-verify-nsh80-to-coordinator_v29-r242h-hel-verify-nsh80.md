# 20270101-1740_hel-verify-nsh80-to-coordinator_v29-r242h-hel-verify-nsh80

- **Unique Marker**: `[V29-R242H-HEL-VERIFY-NSH80]`
- **Task / Card**: `NSH-80`（`backlog/tasks/nsh-80 - 视觉对照修复-详情右停靠侧栏握把失效顶栏裁切与徽标遮挡.md`，`ordinal: 80000`, `priority: high`, `dependencies: []`, `status: To Do`）
- **Mode**: **严格只读静态核查**（未改任何产品/测试/热点/任务卡代码，避免与并行 `NSH-40` 写冲突；未执行任何 Cargo/nsh 构建或截图采样）
- **Disk (`df -h /`)**: `Avail: 4.3Gi`（`Used: 13Gi / Size: 460Gi / Capacity: 75%`），满足「严禁 Cargo/nsh 构建或截图采样」红线。
- **Zeron Status**: `Engine: running (pid 69143)` / `IPC: not listening on 127.0.0.1:27654`（仅只读调用 `zeron status`，exit `0`）。
- **Status Verdict**: **STATIC AUDIT COMPLETE / NOT VERIFIED**（缺同轮真实构建/单测/同尺寸四联图实测，按铁律严禁标为 `VERIFIED`）。

## 1. 核查对象与源码版本锚点

- **Flutter 原版基准源码**: `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_presentation.dart`（`vendor/ptilo` HEAD: `a14a63b58 feat(flutter): 更新详情/发现/搜索/阅读器缩略图同步与卡片体验`）
- **NSH 现状源码**:
  - `nsh/packages/venire-ui/src/components/detail/detail_sidebar_modes_contract.ts`
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarResizeHandle.tsx`
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModeSwitcher.tsx`
  - `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`（L722 `VenireControlDial` 门禁）
  - `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPageParts.tsx`（L400-585 `PtiloDetailQuickStripToolbar`）
  - `nsh/workbench/src/DesktopDetailSidebarHost.tsx`（最近提交 `85ac50e4`）
  - `nsh/workbench/src/DesktopDetailSidebarHostParts.tsx`
  - `nsh/workbench/App.tsx`（L567-635 `VenireSidebar.onRestoreDetail` 与 `DesktopDetailSidebarHost` 挂载）
  - `nsh/workbench/DesktopDetailSidebarHost.test.ts`（6 条断言）
- **已查现有截图（仅只读读取，未重采）**:
  - Flutter 桌面基线: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png`（`1920x1209`, `853,313 B`）
  - Flutter 桌面基线: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedLeft.png`（`1920x1209`, `2,816,429 B`）
  - **历史交接漏查发现 — `r237b` 已有 3 张 NSH 截图**（`r237m` 仅查看了空的 `r215/nsh/`）：
    - `nsh/migration/screenshots/r237b_hel_nsh80_detail_sidebar/nsh/nsh80_desktop_dockedRight_dark.png`（`3420x1952`, `346,040 B`，对应 `1710x976` @2x）
    - `nsh/migration/screenshots/r237b_hel_nsh80_detail_sidebar/nsh/nsh80_desktop_dockedRight_collapsed_dark.png`（`3420x1952`, `168,288 B`）
    - `nsh/migration/screenshots/r237b_hel_nsh80_detail_sidebar/nsh/nsh80_mobile_585x1209_dark.png`（`1170x1952`, `253,499 B`，**实测高度 1952px=976×2，与文件名 `585x1209` 不一致**）

## 2. 逐项核对矩阵（尺寸 / 手势 / 裁切 / 层级）

| 维度 | Flutter 原版源码 / 基线 | NSH 现状源码 / 现有截图 | 差异判定与风险 |
| --- | --- | --- | --- |
| **握把命中与胶囊尺寸** | `ptilo_detail_presentation.dart:382-391`：`14×∞` 热区，`4×52` 圆角 `999` 胶囊，静止透明度 `0.35`（`onSurfaceVariant`） | `PtiloDetailSidebarResizeHandle.tsx:221-246`：`14×100%` 热区，`4×52`（拖拽中 `5×64` + `primary` 高亮），静止透明度 dark `0.66` / light `0.74` | 尺寸 **1:1 一致**；静止对比度高于原版（可接受或后续对齐至 `0.35`） |
| **握把层级与布局占位** | `ptilo_detail_presentation.dart:437-452`：`Stack(fit: StackFit.expand)` 悬浮叠加在 `detail` 左/右边缘（不扣减 `detail` 内容宽度） | `DesktopDetailSidebarHost.tsx:644,815-821`：`flexDirection: row / row-reverse` 同级兄弟节点，从 `metrics().width` 中实际扣减 `14px` | **结构差异**：内容区比原版窄 `14px`，但无被内容子视图遮挡风险 |
| **握把桌面拖拽手势** | `ptilo_detail_presentation.dart:360-380`：`GestureDetector(opaque)`，`6px` 阈值区分拖拽与轻点收起 | `PtiloDetailSidebarResizeHandle.tsx:180-219`：`createSidebarResizeDragController`（阈值 `6px`）已接通 `onPress*` + `onTouch*` + `onMouseMove`/`Up`/`Leave` | **隐患（高）**：桌面端 `onMouseMove`/`onMouseUp` 仅绑定在 `14px` 宽的握把 `<View>` 上，且 `onMouseLeave` 会直接触发 `controller.end()` —— **快速横向拖拽时指针一旦离开 `14px` 细条就会中断调宽** |
| **停靠宽度钳制常量** | `min=280`, `max=820`, `default=420`, `minBgWidth=560`, `minBgReserve=160` | `detail_sidebar_modes_contract.ts:52-63` 完全相同 | **1:1 一致** |
| **收起态表现（与旧交接差异）** | 有占位模式时渲染 `PtiloIllustInspectorPlaceholder`；否则 `SizedBox.shrink()` | **重要源码演进**：当前 HEAD `DesktopDetailSidebarHostParts.tsx:46-52` 已**移除 `collapsedEdgePill`**，仅返回 `"hidden" \| "expandedPanel"`；恢复入口迁至 `App.tsx:579-582` `VenireSidebar.onRestoreDetail` | 旧交接 `r215`/`r219c`/`r237m` 及 `r237b` 截图（右侧绿色 `< 展开` 胶囊）均已**落后于当前源码**；`DesktopDetailSidebarHost.test.ts:104-109` 已同步断言不含 `DesktopDetailCollapsedEdgePill` |
| **顶栏裁切（默认路径已切换）** | `detail-dockedRight.png`（`1920x1209`）实际呈现为**宽屏居中双栏浮层**，无左侧竖条握把；顶部为 `作者·推荐 >` + 右侧工具组 + `阅读` + `收起 v` + `⋮` | 当前 HEAD `DesktopDetailSidebarHost.tsx:517,702,777` 默认 `showLegacyDockedHeader: false` 并透传 `useQuickStripToolbar={true}`；旧顶栏 `DesktopDetailDockedHeader`（`flex-wrap` + `<460px` `iconOnly` + `flexShrink: 0`）仅在显式开启时渲染 | **`r237b` 桌面截图 (`401px`)** 中旧顶栏 4 图标 + `收起` + `模块排序` + `关闭` 均完整无裁切，但**下方同时又渲染了一行 `← 作品详情 | 8P` 旧内栏**，形成双顶栏；当前 HEAD 默认走 `PtiloDetailQuickStripToolbar` 已消除旧顶栏 |
| **`QuickStrip` 窄宽裁切检查** | 单行左 `作者·推荐 >`、中图标、右 `阅读` / `收起 v` / `⋮` | `PtiloImageDetailPageParts.tsx:498-578`：`author-pill` 限制 `maxWidth: min(124, width*0.24)` 且 `<330px` 仅保留图标；中间 `window-group` 为横向 `<Scroll>`（`flex: 1, minWidth: 0`）；右 `split-group` 与 `⋮` 为 `shrink-0` | **无硬裁切风险**；但在停靠侧栏中 `stage.side() === true` 使 `canExpand()` 为 `false`，`收起` 被收纳进 `⋮` 溢出菜单而非常驻外露 |
| **居中浮层最大宽度** | `ptilo_detail_presentation.dart:647-670`：`center` 仅留四周 `14px` padding，无 `maxWidth` 上限 | `detail_sidebar_modes_contract.ts:61,316`：`DETAIL_CENTER_MAX_WIDTH = 1040` | 在 `1920px` 宽屏下 NSH 居中浮层显著窄于原版铺满效果 |
| **画师头像左下角锯齿心形徽标遮挡** | `detail-dockedRight.png` 中画师行 `小行星 >` 头像干净无浮动徽标遮挡 | `DesktopDetailSidebarHost.tsx:776` 显式传入 `showMobileControlDial={false}`，`PtiloImageDetailPage.tsx:722` 双重门禁 `!props.wideLayout && props.showMobileControlDial === true` | **源码级已修复**；`r237b` 桌面/移动两张截图均未出现左下角青色锯齿心形转盘遮挡 |
| **现有 `r237b` 截图额外视觉差异** | 正常图片与双栏布局 | 1. 桌面/移动图均停留在 `图片加载中...` 占位且右侧露出第 2 页边条，右下角有图层角标；<br>2. 移动图顶部标题 `NSH-80 右停靠详情侧栏...` 被圆角上缘半裁切；<br>3. 移动图选中的是 `居中` 而非 `右停靠`（窄宽 `<980px` 自动回退符合策略） | 属于隔离 harness 的 mock/布局瑕疵，需在后续宿主重采时修正 |

## 3. 建议修复点（供后续非冲突写轮次执行）

1. **[P1 · 手势可靠性]** `PtiloDetailSidebarResizeHandle.tsx`：移除 `onMouseLeave` 中直接 `controller.end()` 的逻辑，改为依赖 window/global pointer capture（或由父容器 `DesktopDetailSidebarHost` 外层接管拖拽期间的 `onMouseMove`/`onMouseUp`），避免桌面快速拖拽脱离 `14px` 握把时丢失调宽。
2. **[P2 · 握把静止透明度]** `PtiloDetailSidebarResizeHandle.tsx:242-244`：对齐 Flutter `0.35` 静止 alpha（当前 `0.66`/`0.74` 偏亮）。
3. **[P2 · 基线与 harness 对齐]**
   - `flutter_latest/ptilo/desktop/detail-dockedRight.png` 实拍内容为**居中双栏浮层**，而非真正带左侧握把的 `dockedRight`；后续视觉验收应确保同状态对照（或分别补采真正的 `dockedRight` 停靠基线与 `floatingCenter` 基线）。
   - `r237b` 移动截图实测 `1170x1952`（高度 `976×2`），与 `flutter_latest/ptilo/mobile/` 的 `585x1209` 不一致，需在后续清盘后按目标尺寸与 `showLegacyDockedHeader: false` 重采并跑 `compare_parity.py`。
4. **[P3 · 文档/验收口径同步]** 在后续可写轮次同步 `backlog/tasks/nsh-80...md` 对 `collapsedEdgePill` 已移除、改由 `VenireSidebar.onRestoreDetail` 恢复的现状说明。
5. **[P3 · 居中浮层宽度核对]** 如需对齐 `1920x1209` 原版 `detail-dockedRight.png` 宽幅铺满视觉，评估 `DETAIL_CENTER_MAX_WIDTH = 1040` 是否放宽或改由响应式策略控制。

## 4. 本轮执行命令与退出码（严格只读）

| 命令 | 退出码 | 说明 |
| --- | ---: | --- |
| `df -h /` | `0` | 可用空间 `4.3Gi`（严守禁构建/禁采样红线） |
| `ls -lt nsh/migration/handoffs \| head -n 25` | `0` | 核对最新交接 |
| `ls -lt nsh/migration/screenshots \| head -n 25` | `0` | 核对并行 `NSH-40` 与现有截图目录 |
| `find nsh/migration/screenshots -maxdepth 2 ...` | `0` | 发现 `r237b_hel_nsh80_detail_sidebar/nsh/` 3 张现有 NSH 截图 |
| `git log -n 8 --oneline -- ...` | `0` | 确认 `DesktopDetailSidebarHost.tsx` 最新提交 `85ac50e4` 及 `vendor/ptilo` `a14a63b58` |
| `python3` PNG IHDR 只读尺寸读取 | `0` | 实测 `detail-dockedRight.png` `1920x1209`、`r237b` 桌面 `3420x1952`、移动 `1170x1952` |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)` / `IPC: not listening` |

**四联图 / MAE / Match(<=12)**: 本轮按任务红线（本机可用磁盘 `4.3Gi`，严禁 Cargo/nsh 构建或截图采样）**未执行构建、未执行 `nsh test`、未采集新截图、未生成四联图**。

## 5. 后续阻塞解除后的宿主机验证步骤

1. 清理磁盘释放构建空间后，执行契约测试：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DesktopDetailSidebarHost.test.ts
   ```
2. 按同状态同尺寸（桌面 `1920x1209`，默认 `showLegacyDockedHeader: false`）采集 NSH 截图并生成四联图：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png \
     <new_nsh_dockedRight_1920x1209.png> \
     <out_nsh80_4panel.png> \
     "NSH-80 Detail dockedRight 1920x1209"
   ```

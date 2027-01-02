# NSH-70 原生能力采纳与闭环修复交接（V29-R244N-HEL-IMP-NSH70B）

- **唯一标记**: `[V29-R244N-HEL-IMP-NSH70B]`
- **发送方**: `hel-imp-nsh70b`
- **接收方**: `coordinator`
- **目标任务卡**: `backlog/tasks/nsh-70 - 采纳-NSH-原生能力替代手搓层-缩放-吸顶-下拉刷新-拖放-DockArea-与-nsh-base.md`（`status: To Do`, `priority: high`, `dependencies: [NSH-36, NSH-69]`）
- **当前状态**: **PARTIAL / NOT VERIFIED**（NSH TSX 3 项改动落地且 `NativePrimitivesHarness.test.tsx` 3/3 通过；Rust 单测被无关切片 `bubbles/tests.rs:436` E0515 编译错误阻塞；四联图已生成并记录实测 MAE/Match，但当前为组件级 harness 对比整页 Flutter 基线，未达 95% 整页视觉一致性门槛，因此不标 `VERIFIED`）
- **环境摘要**:
  - `nsh`: `0.11.1 (9b9260c)`
  - Zeron CLI: `Engine: running (pid 69143)` / `Mode: synced` / `IPC: not listening on 127.0.0.1:27654`（按规范改用独立 Paseo 会话 `V29-R244N-HEL-IMP-NSH70B` 执行测试）
  - 磁盘空间 (`df -h /Users/glow/Base/Code/Freya/Venire`): `460Gi Used 416Gi Avail 13Gi Capacity 98%`
  - 统一构建目录: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`

## 1. 本轮实际代码改动（未触碰共享热点文件、未执行 git commit）

1. **`nsh/packages/venire-ui/src/core/ptilo_native_drag.tsx`**
   - 在 `Tree_PtiloSearchDrop_build` 中补齐原生 `onDragEnter` 与 `onDragLeave` 回调（依据 `nsh/workbench/.nsh/types/nsh/types.d.ts` 第 1096、1100 行），确保拖入后未放下即拖出时 `localDragOver` 悬停状态能够正确清除。
2. **`nsh/packages/venire-ui/src/components/detail/ptilo_detail_bento_cards.tsx`**
   - 引入 `"nsh/base"` 的 `Toast`，在 `Tree__PtiloDetailDragAction_build` 中将手搓 `<Text>{props.toastMessage}</Text>` 替换为原生 `<Toast testID="ptilo_detail_drag_toast" role="status" accessibilityLabel={props.toastMessage} swipeDirection="right" ...>`。
3. **`nsh/packages/venire-ui/src/components/detail/detail_tokens.ts`**（第 54–62 行）
   - 修复嵌套损坏的 `import { VENIRE_ENERGY_SURFACES, import { ... }` 语法错误（该错误此前直接导致 `DetailAndBubbleHarness.tsx` 无法解析）。

## 2. 六项原生能力现状汇总

- **Crux 状态切片**: `core/venire_state_core/src/domain/native_primitives.rs` 已包含 6 项原生原语切片与 6 个单测，并已在 `domain/mod.rs:61` 导出；但**尚未**注册进共享热点 `core/venire_state_core/src/app.rs` 的 `compose!`。
- **NSH TSX 封装与真机 harness 验证**:
  1. 缩放（`<Scroll minimumZoomScale={1} maximumZoomScale={4}>` + `zoomTo`）：已在 `PtiloDetailMedia.tsx` 与 `NativePrimitivesHarness.test.tsx` 渲染并通过（桌面 `2.5x` / 移动 `1.0x`）。
  2. 吸顶分组（`VenireStickyGroupedList`）：桌面与移动端均渲染分组与计数（`今日更新 2 项` / `本周精选 2 项`）。
  3. 下拉刷新（与吸顶组合）：桌面与移动端均渲染刷新状态与计数。
  4. 原生拖放（`dragValue` / `onDrop` / `onDragEnter` / `onDragLeave`）：`ptilo_native_drag.tsx` 补齐 `onDragEnter`/`onDragLeave`，桌面与移动端拖放源/目标渲染正常。
  5. DockArea 与 SplitView（`VenireDockLayoutView`）：`目录`/`阅读器`/`画廊`/`属性检查器` 与 `左侧导航`/`右侧详情` 分栏在桌面与移动端均正常渲染。
  6. `nsh/base`（`ColorPicker`、`TextView`、`Toast`）：`ptilo_detail_bento_cards.tsx` 已切换为 `nsh/base` `Toast`；验证面板中 `ColorPicker` (`#6750a4`)、`TextView` 与 `Toast` 均正常渲染。

## 3. 验证命令、退出码与截图/四联图路径

### 3.1 NSH 截图与交互测试（Paseo 终端 `verify-nsh70-ui`）
- **命令**:
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh70_r244n && \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline NativePrimitivesHarness.test.tsx
  ```
- **首次运行（修复 `detail_tokens.ts` 前）**: `NSH_TEST_RC=1`（2 passed, 1 failed — `detail_tokens.ts:56:1 [PARSE_ERROR]`）。
- **修复后复跑**: **`NSH_TEST_RC=0`**（**3 passed, 0 failed**, 7.5s）：
  - `NSH-70 native primitives desktop 1280x760 renders & interacts with all 6 primitives` (3.3s)
  - `NSH-70 native primitives mobile 585x960 renders cleanly` (975ms)
  - `NSH-70 PtiloDetailMedia native zoom & nsh/base Toast desktop + mobile` (3.1s)
  - 注：移动端运行仍有 3 条非致命提示 `warn reveal: view 83/119/127 is not laid out`。

### 3.2 Rust 单测与库检查（Paseo 终端 `verify-nsh70`）
- **命令**:
  ```bash
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --manifest-path core/venire_state_core/Cargo.toml --offline native_primitives
  ```
- **退出码**: **`CARGO_RC=101`**
- **阻塞原因（非 NSH-70 文件，未擅自修改）**:
  - `src/domain/bubbles/tests.rs:436:9`: `error[E0515]: cannot return value referencing temporary value`（`rt.view().data.bubbles.workspaces.iter().map(|w| w.workspace_id.as_str()).collect::<Vec<_>>()`）
  - 另有 1 条无关警告：`src/domain/rossi_video_page_tests.rs:3:9` unused import `super::*`
- **补充检查**: `cargo check --manifest-path core/venire_state_core/Cargo.toml --offline --lib` 在本次结束前仍处于 `Blocking waiting for file lock on build directory`。

### 3.3 隔离输出截图（`nsh/migration/screenshots/nsh70_r244n/`，未覆盖 `nsh70_r240g/`）
- `nsh/migration/screenshots/nsh70_r244n/native_primitives_desktop.png` (110K)
- `nsh/migration/screenshots/nsh70_r244n/native_primitives_mobile.png` (82K)
- `nsh/migration/screenshots/nsh70_r244n/detail_bubble_desktop_1920x1209.png` (61K)
- `nsh/migration/screenshots/nsh70_r244n/detail_bubble_mobile_585x1209.png` (32K)

### 3.4 四联对照图与实测指标（`compare_parity.py`）
- **桌面端** (`DESKTOP_CMP_RC=0`):
  - 命令: `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-center.png nsh/migration/screenshots/nsh70_r244n/detail_bubble_desktop_1920x1209.png nsh/migration/screenshots/nsh70_r244n/parity_detail_desktop_4panel.png "NSH-70 Detail+Toast Desktop (r244n)"`
  - 实测: **`MAE=26.20, Match(<=12)=26.1%`**
  - 输出: `nsh/migration/screenshots/nsh70_r244n/parity_detail_desktop_4panel.png`
- **移动端** (`MOBILE_CMP_RC=0`):
  - 命令: `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/detail-comments.png nsh/migration/screenshots/nsh70_r244n/detail_bubble_mobile_585x1209.png nsh/migration/screenshots/nsh70_r244n/parity_detail_mobile_4panel.png "NSH-70 Detail+Toast Mobile (r244n)"`
  - 实测: **`MAE=15.69, Match(<=12)=88.0%`**
  - 输出: `nsh/migration/screenshots/nsh70_r244n/parity_detail_mobile_4panel.png`
- **目视差异说明**: `detail_bubble_*` 当前仅挂载 `PtiloDetailMedia`（显示 `68% 图片加载中...` 占位状态）与 `nsh/base` `Toast`（`已加入后台下载队列`），而 Flutter 原版基线 `detail-center.png` / `detail-comments.png` 为包含完整作品大图、工具栏、评论区与导航栏的整页真实截图，因此当前 MAE/Match 仅反映最小组件 harness 与整页基线的结构差异，不能作为 `VERIFIED` 依据。

## 4. 需 Coordinator 协调 / 后续跟进事项

1. **共享热点请求**: 在 `core/venire_state_core/src/app.rs` 的 `compose!` 中接入 `domain::native_primitives` 切片。
2. **修复无关编译阻塞**: 请 `bubbles` 切片负责人修复 `core/venire_state_core/src/domain/bubbles/tests.rs:436:9` 的 `E0515`，随后重跑 `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline native_primitives`。
3. **任务板与依赖**: 清理 `backlog/tasks/` 中重复的两张 `nsh-70` 卡片编号，并推进前置依赖 `NSH-69`（`nsh-m3 0.4.1` `RefreshIndicator`）。
4. **整页同态四联对比**: 待整页 Ptilo Detail 接入实时数据/图片与六项原生原语后，按同尺寸同主题同状态同时间重新采样并对比 `>= 95%`。

# Handoff: NSH-13 Home-Discover Bento 小组件看板、编辑模式与统一窄轨侧栏复刻（R244O）

- **任务标记**: `[V29-R244O-HEL-IMP-NSH13]`
- **来源**: `@group-d` -> `coordinator`
- **时间**: 2027-01-01
- **状态**: **IN PROGRESS（未标 VERIFIED）** — 已落地真实 UI/Shim 代码改动并跑通 Paseo 终端实测，但截图对比与 Rust 全量单测仍存在阻塞，严禁伪造 `VERIFIED` 或虚假 MAE/Match。

## 1. 本轮实际代码改动

### 1.1 生产代码（保持纯 Rust Crux 边界，NSH 仅绘制，复用 `nsh-m3 0.3.3`）
- `nsh/workbench/pages/ptilo_discover_page_shared.tsx`
  - 引入 `nsh-m3/icons/rounded` 的 `EDIT`（铅笔）图标并新增 `PtiloDiscoverGlyphName` 的 `"edit"` 映射。
  - 将 `DiscoverActionCluster` 与「更多」菜单中的编辑布局图标从 `"sliders"` 改为 `"edit"`（编辑态仍切换为 `"check"`），对齐 `flutter_latest/ptilo/{desktop,mobile}/{tab-discover,discover-edit}.png`。
- `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetBoard.tsx`
  - 引入 `APPS` 与 `EDIT` 图标；为 `VenireWidgetBoardHeaderProps` 增加可选 `editBannerText?: string`（保持向后兼容）。
  - 在 `isEditing && editBannerText` 时渲染对齐 Flutter `discover-edit.png` 的编辑模式横幅（左侧 `APPS` 图标 + 提示文案，右侧 `随机换形` tonal、`重置默认` text、`完成` filled）。
- `nsh/workbench/src/FreyaWidgetBoard.tsx`
  - 增加可选 `editBannerText?: string` 并透传给 `VenireWidgetBoardHeader`。
- `nsh/workbench/pages/PtiloDiscoverPage.tsx`
  - 向 `FreyaWidgetBoard` 透传 `editBannerText={tr("discover.edit_banner_text")}`。

### 1.2 独立截图 Harness 修复（不覆盖并行任务文件）
- `nsh/migration/screenshots/group_discover_shell_real/nsh-m3-icons.shim.ts`
  - 补齐缺失导出：`MOOD`、`ARROW_DOWNWARD`、`ARROW_UPWARD`、`LOCAL_FIRE_DEPARTMENT`、`CHECK_CIRCLE`。
- `nsh/migration/screenshots/group_discover_shell_real/nsh-m3.shim.tsx`
  - 补齐缺失导出：`LoadingIndicator`、`Carousel`、`CarouselItem`。
- `nsh/migration/screenshots/group_discover_shell_real/venire-reader.mock.ts` & `nsh.json`
  - 新增 `venire-reader` 最小 mock 并注册 alias，解决 `ptiloBackend.ts` 未解析导入。
- `nsh/migration/screenshots/group_discover_shell_real/venire-state-nshm.mock.ts`
  - 补齐 `op === "discover_feed"` 投影实现，解决 `Error: Invalid feed projection`。
- `nsh/migration/screenshots/group_discover_shell_real/DiscoverShellR215Desktop.tsx`
  - 补齐 60px 窄轨 `VenireSidebar`（`compactWidth={60}`, `themeMode={() => "calm_m3e"}`）并为右侧 `PtiloDiscoverPage` 容器显式传入 `height`。
- `nsh/migration/screenshots/group_discover_shell_real/DiscoverShellR244O.test.tsx`
  - 新增独立测试与截图入口，输出到 `nsh/r244o_discover_{desktop,mobile}_{dark,light}_{1920x1209,585x1209}.png`。

## 2. 执行与验证记录（在 Paseo 专用工作区 `NSH-13 Discover Bento Verify` 运行）

- **Zeron 状态检查**:
  - 命令: `/Users/glow/.local/zeron-cli/zeron status`
  - 退出码: `0`（`Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654`, `Mode: synced`）
- **Rust Crux `widget_board` 单测**（终端 `nsh13-verify`）:
  - 命令: `cd /Users/glow/Base/Code/Freya/Venire/core/venire_state_core && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test widget_board`
  - 退出码: `101`
  - 阻塞原因（与 `widget_board` 无关的既有编译错误）:
    - `E0515` at line 436 (`venire_state_core` lib test `bubbles` 模块): `rt.view().data.bubbles.workspaces.iter().map(|w| w.workspace_id.as_str()).collect::<Vec<_>>()` 返回了对临时值 `rt.view()` 的引用。
    - 按认领边界未改动无关的 `bubbles` 测试代码。
- **NSH 截图 Harness**（终端 `nsh13-shot`）:
  - 命令: `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR244O.test.tsx`
  - 退出码: `0`（`2 tests: 2 passed, 0 failed (3.6s)`）
  - **实测截图输出**:
    - `nsh/migration/screenshots/group_discover_shell_real/nsh/r244o_discover_desktop_dark_1920x1209.png`（实际 PNG 尺寸 `2880×1544`；左侧 60px `VenireSidebar` 窄轨已正常渲染，右侧 `PtiloDiscoverPage` 区域为空白 `#11140E`）
    - `nsh/migration/screenshots/group_discover_shell_real/nsh/r244o_discover_desktop_light_1920x1209.png`
    - `nsh/migration/screenshots/group_discover_shell_real/nsh/r244o_discover_mobile_dark_585x1209.png`
    - `nsh/migration/screenshots/group_discover_shell_real/nsh/r244o_discover_mobile_light_585x1209.png`
  - **实测文本日志**: `DESKTOP_TEXTS: ["toggle-theme-0"]`、`MOBILE_TEXTS: ["toggle-theme-0"]`（`PtiloDiscoverPage` 未渲染出正文节点）。

## 3. 未验证项与具体阻塞（待后续收尾）

1. **未产出有效四联图 MAE / Match(<=12)**: 因 `r244o_discover_desktop_dark_1920x1209.png` 右侧 `PtiloDiscoverPage` 在 `nsh-m3.shim.tsx` 环境下渲染为空白 `#11140E`（且实际分辨率 `2880×1544` 与 Flutter 基线 `1920×1209` 不一致），无法用 `compare_parity.py` 生成有意义的像素对齐指标；未伪造 MAE/Match。
2. **Rust `widget_board` 单测未跑完**: 被 `core/venire_state_core` 中既有 `bubbles` 测试 `E0515` 阻塞，需对应模块修复后重跑。
3. **编辑模式截图 (`discover-edit`) 待补采**: 待定位 `PtiloDiscoverPage` 在 `group_discover_shell_real` shim harness 中空白渲染的根因后，一并补采桌面 `1920×1209` 与移动端 `585×1209` 的常态与编辑态截图并生成四联图。
4. **基线文件**: `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/{tab-discover,discover-edit}.png` 已完成目视核对，未改动任何 `flutter/`、`vendor/`、`App.tsx`、`nsh/theme.json` 或 `nsh/migration/ledger/`。

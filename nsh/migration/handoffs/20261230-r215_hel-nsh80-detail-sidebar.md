# 20261230-r215_hel-nsh80-detail-sidebar — NSH-80 详情右停靠侧栏修复与验证回执

- **Batch / Task**: `V29-R215-HEL-NSH80-DETAIL-SIDEBAR` / `NSH-80`
- **Task Card**: `backlog/tasks/nsh-80 - 视觉对照修复-详情右停靠侧栏握把失效顶栏裁切与徽标遮挡.md`（`ordinal: 80000`, `priority: high`, `dependencies: []`, `status: To Do`）
- **Status**: **部分完成 / BLOCKED（缺宿主 GUI 实机 NSH 截图与 4-Panel 对比证据，不得标为 `VERIFIED`）**
- **Git**: 未提交、未暂存。

## 1. 源码核查与修复

### 本轮新增修复（1 处真实缺陷）
- **`nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`**（`+1` 行）
  - 缺陷：L375 在桌面 `floatingCenter` 分支引用 `DETAIL_CENTER_HORIZONTAL_INSET`，但文件顶部未从 `./detail_sidebar_modes_contract` 导入该常量，运行时会触发 `ReferenceError`。
  - 修复：在 `./detail_sidebar_modes_contract` 导入列表中补齐 `DETAIL_CENTER_HORIZONTAL_INSET`。

### 既有关联修复复核（均在当前工作树）
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarResizeHandle.tsx`：已接线 `createSidebarResizeDragController`（超过 `DETAIL_RESIZE_DRAG_THRESHOLD` 调宽不误收起，轻点收起）及 `onPressDown`/`onPressUp`/`onTouchStart`/`onTouchMove`/`onTouchEnd`/`onTouchCancel`/`onMouseMove(e.pagePosition.x)`/`onMouseUp`/`onMouseLeave`。
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModeSwitcher.tsx`：已支持 `iconOnly` 紧凑图标分段与 `收起`/`展开` 短按钮（`size="extraSmall"`）。
- `nsh/workbench/src/DesktopDetailSidebarHost.tsx` & `DesktopDetailSidebarHostParts.tsx`：
  - `resolveDesktopSidebarPresentationState` 在 docked 且 `expanded === false` 时渲染 `desktop_detail_sidebar_collapsed_edge_pill`。
  - `resolveDesktopSidebarHeaderDensity` 在 `< 460px`（含 `1180px * 34% ≈ 401px`）启用 `iconOnlyModeSwitcher`，顶栏 `flex-wrap` 且 `模块排序`/`关闭` 设为 `flexShrink: 0`。
  - `resolveDesktopSidebarActiveWidth` 在用户拖拽后保留手动宽度、不再被方向推荐上限回弹。
  - 向 `PtiloDetailViewHost` 显式传入 `showMobileControlDial={false}`，抑制桌面停靠侧栏左下角青色锯齿心形转盘遮挡画师头像。

### 边界核验
- 未触碰 `ptilo_following_page*.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`backlog/tasks/`、`done_queue.jsonl`。
- 未手搓平行通用 M3 组件；复用 `nsh-m3@0.3.3` `Button` / `Card` 与 `useVenireExpressiveTheme()` 语义 token。

## 2. 隔离零依赖 Harness

新建独立目录（未覆盖 `group_detail_shell_real/` 或其他并行目录）：
- `nsh/migration/screenshots/r215_hel_nsh80_detail_sidebar/`
  - `App.tsx`
  - `Nsh80DetailSidebarParity.tsx`（直接挂载 `DesktopDetailSidebarHost`，默认 `dockedRight`、`1280×800`、`sidebarWidth: 401`、`ptiloSage` 主题，含 Dark/Light、`dockedRight` 展开/握把轻点收起/边缘胶囊重展开及 `floatingCenter` 切换）
  - `Nsh80DetailSidebarParity.test.tsx`
  - 复用 `group_detail_shell_real/` 的零依赖 shim：`nsh.json`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`venire-reader.mock.tsx`、`venire-state-nshm.mock.ts`
  - 预建输出目录：`nsh/`、`compare/`

## 3. 执行命令、退出码与阻塞记录

| 命令 | 退出码 | 结果 / 错误摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `0` (stderr error) | `Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)` |
| `/Users/glow/.local/paseo-cli/paseo --version` | `0` | `/bin/sh: /Users/glow/.local/paseo-cli/paseo: No such file or directory` |
| `/Users/glow/.nsh/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `nsh test --target macos Nsh80DetailSidebarParity.test.tsx`（无网络权限） | `1` | `open("./Nsh80DetailSidebarParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| `nsh test --target macos Nsh80DetailSidebarParity.test.tsx`（含 `RequiresNetworkAccess: true`） | `1` | `the host did not connect in 60 s: IORegisterForSystemPower failed / Error received in message reply handler: Connection invalid / Connection Invalid error for service com.apple.hiservices-xpcservice.`（沙盒阻断 macOS WindowServer GUI 连接） |
| `nsh check --offline`（`nsh/workbench`，默认 sandbox HOME） | `1` | `error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`（尝试联网同步 nightly DNS 失败） |
| `HOME=/Users/glow ... nsh check --offline`（`nsh/workbench`） | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `nsh test src/components/detail/PtiloDetailSidebarModes.test.tsx`（`nsh/packages/venire-ui`） | `1` | `no app around it (an App.tsx or nsh.json)` |
| `nsh check --offline`（隔离 harness 目录） | `1` | `has no tsconfig.json` |
| `git diff -- nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx` | `0` | 仅 `+1` 行补齐 `DETAIL_CENTER_HORIZONTAL_INSET` 导入 |

## 4. 基线与四联图状态

- **已有 Flutter 基线**: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png`（`1920×1209` RGBA，`853,313` bytes）
- **NSH 原图 / 四联图 / MAE / Match(<=12)**: **未生成**（受沙盒阻断 WindowServer 且 Zeron IPC 未监听影响，无法启动 `nsh-macos-host` 完成真截图采集）。

## 5. 宿主侧剩余步骤（调度者/非沙盒环境复跑）

1. 在宿主终端（非沙盒 GUI 会话）执行零依赖截图采集：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r215_hel_nsh80_detail_sidebar
   export PATH="/Users/glow/.nsh/bin:$HOME/.local/bin:$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
   nsh test --target macos Nsh80DetailSidebarParity.test.tsx
   ```
2. 使用 `compare_parity.py` 生成四联图并记录 MAE 与 `Match(<=12)`：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png \
     nsh/migration/screenshots/r215_hel_nsh80_detail_sidebar/nsh/nsh80_floatingCenter_dark.png \
     nsh/migration/screenshots/r215_hel_nsh80_detail_sidebar/compare/nsh80_floatingCenter_dark_4panel.png \
     "NSH-80 Detail Sidebar (floatingCenter Dark)"
   ```
3. 宿主复跑 `nsh check --offline` 与 `DesktopDetailSidebarHost.test.ts`：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 nsh check --offline
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 nsh test DesktopDetailSidebarHost.test.ts
   ```

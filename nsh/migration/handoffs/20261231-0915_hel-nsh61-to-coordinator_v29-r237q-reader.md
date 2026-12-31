---
id: 20261231-0915_hel-nsh61-to-coordinator_v29-r237q-reader
from: hel-nsh61-r237q
to: coordinator
task: NSH-61
tag: V29-R237Q-HEL-NSH-61
type: handoff
status: blocked-on-host-gui-and-baseline
created: 2026-12-31 09:15 +09:00
---

# [V29-R237Q-HEL-NSH-61] NSH-61 Roselle/Rossi Reader 修复、独立截图 Harness 与验证回报

- **状态**：**NOT VERIFIED**（源码 P1 修复与纯契约单测已完成；缺真实 Rossi Flutter 基准图且当前沙箱拦截 `com.apple.hiservices-xpcservice`，未产 4-Panel 对比图）
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **边界核对**：未执行 `git commit`；未触碰 `App.tsx`（555 行 `<= 600`）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`RossiNativeReader.tsx`。

---

## 1. 本轮源码修复（`nsh/packages/reader-kit/src/rossi/`）

1. **`RossiReaderView.tsx`**
   - 从 `"nsh"` 引入 `effect`、`untracked`。
   - 将 `syncRestoredViewport()` 改包 `effect(() => { syncRestoredViewport(); })`，确保从 NSH-62 详情返回或外部递增 `restoreRequestId` 时响应式同步 `currentPage` / `rotationDeg`。
   - 将初始预加载派发改为 `effect(() => { epoch(); untracked(() => dispatchPrefetchFor(currentPage())); })`，支持 `epoch` 切换时自动清理并重派邻页预加载窗口。
2. **`RossiReaderSurface.tsx`**
   - 将 `syncRestoredViewport()` 改包 `effect(() => { syncRestoredViewport(); })`，恢复隔离信号 `zoom` / `panX` / `panY` / `dragX` / `dragY`。
   - 修复阅读区点击冲突：`renderPageTile` 整页 `onPress` 从 `() => triggerImageDetail(pageIndex)` 改为 `props.onToggleChrome`（同步更新 `accessibilityLabel`），保留右下角 `rossi-page-detail-btn-${pageIndex}` 独立详情入口。
   - 条漫模式 `onScroll` 仅在存在 `props.onVisiblePageChange` 时才计算 `computeVirtualizedViewport`，避免无回调时每帧重复计算。
3. **`RossiReaderWithDetail.tsx`**
   - `initialDetailOpen` 分支改复用 `buildReaderDetailImagePayload`，消除重复字段映射。
   - 透传 `<RossiReaderView />` 前解构剔除包装层专用字段（`isPhone`、`safeAreaTop`、`initialDetailMode`、`initialDetailOpen`、`onDetailStateChange`、`onViewportRestored`）。

---

## 2. 独立零依赖截图 Harness（`nsh/migration/screenshots/r237q_hel_nsh61_reader/`）

按 `group_recommend_shell_real` 模板隔离建立本轮目录（不覆盖 `r65_neon_nsh61_reader/`）：
- `nsh.json`（alias `nsh-m3`、`nsh-m3/icons/rounded`、`venire-ptilo-native`、`venire-reader`）
- `App.tsx`、`venire-reader.mock.ts`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`（补齐 8 个缺失图标导出：`CHEVRON_LEFT`、`DASHBOARD`、`OPEN_IN_NEW`、`SWAP_HORIZ`、`REMOVE`、`RESTART_ALT`、`SORT`、`VIEW_AGENDA`）
- `RossiReaderR237qParity.tsx`、`DesktopDark.tsx`（1920×1209 dark）、`DesktopLight.tsx`（1920×1209 light）、`MobileDark.tsx`（585×1209 dark）、`RossiReaderR237qParity.test.tsx`（使用 `nsh/test` 的 `open()` API）

---

## 3. 实测命令、退出码与结果

| 检查项 / 命令 | 退出码 | 结果 / 阻塞说明 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| `bun test`（临时适配 `RossiChromeContract.test.ts`） | `0` | **6 pass, 0 fail, 121 expect() calls [139.00ms]** |
| `bun test`（临时适配 `Nsh61ReaderLayout.test.ts`） | `0` | **8 pass, 0 fail, 107 expect() calls [16.00ms]** |
| `bun test nsh/packages/reader-kit/src/rossi/rossi_reader_bars_theme_contract.test.ts` | `1` | 既有用例断言旧版 `RossiNativeReader.tsx` 标题表达式（并行任务已新增 `comicId/chapterId` 分支，本轮未改动 `RossiNativeReader.tsx`） |
| `nsh test --target macos --offline RossiChromeContract.test.ts`（`nsh/workbench`，显式 `HOME=/Users/glow` + `CARGO_TARGET_DIR=.../nsh/workbench/target`） | `1` | `error File exists (os error 17)`（未指定 `HOME=/Users/glow` 时沙箱重定向至 `~/.gemini/users/user1/.nsh/`） |
| `nsh test --target macos --offline RossiReaderR237qParity.test.tsx`（`r237q_hel_nsh61_reader`，`RequiresNetworkAccess: true`） | terminated | bundler 通过（`123ms`）；启动 `nsh-macos-host` 后因沙箱拦截 `com.apple.hiservices-xpcservice` 60s 未连回：`open("./DesktopDark.tsx"): the host did not connect in 60 s: ... Connection Invalid error for service com.apple.hiservices-xpcservice.` |
| `ls -la nsh/migration/screenshots/rossi_latest/macos` | `0` | **空目录（0 张真实 Rossi Flutter 基线图）** |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` | 未运行 | 缺真实 Flutter 基线图与宿主 NSH 截图，MAE / Match(<=12) 暂缺 |

---

## 4. 变更与新增文件

- 修改：`nsh/packages/reader-kit/src/rossi/RossiReaderView.tsx`
- 修改：`nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx`
- 修改：`nsh/packages/reader-kit/src/rossi/RossiReaderWithDetail.tsx`
- 新增：`nsh/migration/screenshots/r237q_hel_nsh61_reader/{nsh.json,App.tsx,venire-reader.mock.ts,nsh-m3.shim.tsx,nsh-m3-icons.shim.ts,venire-ptilo-native.mock.ts,RossiReaderR237qParity.tsx,DesktopDark.tsx,DesktopLight.tsx,MobileDark.tsx,RossiReaderR237qParity.test.tsx}`
- 新增：`nsh/migration/handoffs/20261231-0915_hel-nsh61-to-coordinator_v29-r237q-reader.md`（本文件）

---

## 5. 待宿主机/总控接续步骤

1. 在非沙箱宿主终端（或 Zeron MCP 环境）运行：
   ```bash
   export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r237q_hel_nsh61_reader
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiReaderR237qParity.test.tsx
   ```
   产出：
   - `nsh/migration/screenshots/r237q_hel_nsh61_reader/nsh/desktop_dark_1920x1209.png`
   - `nsh/migration/screenshots/r237q_hel_nsh61_reader/nsh/desktop_light_1920x1209.png`
   - `nsh/migration/screenshots/r237q_hel_nsh61_reader/nsh/mobile_dark_585x1209.png`
2. 补齐 `nsh/migration/screenshots/rossi_latest/macos/` 真实 Rossi Flutter 同尺寸同主题基线图后，执行：
   ```bash
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_4panel.png> "<title>"
   ```
   达成 `Match(<=12) >= 95%` 后方可更新账本为 `VERIFIED`。
3. 排查 `nsh/workbench` 下的 `error File exists (os error 17)`，并由 `RossiNativeReader.tsx` 负责组更新 `rossi_reader_bars_theme_contract.test.ts` 的 `comicId/chapterId` 断言。
4. 后续 UI 对齐波次仍可按 `r78` 推进 `RossiReaderBottomBar.tsx` 双层结构拆解与 `RossiReaderTopBar.tsx` `ButtonGroup` 分组收束。

唯一标记：`[V29-R237Q-HEL-NSH-61]`

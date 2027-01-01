# [V29-R241C-HEL-FEAT-NSH61] Rossi 顶栏底栏拆分优化、主题契约修复与独立 NSH 截图实测交接

- **任务标记**: `[V29-R241C-HEL-FEAT-NSH61]`
- **关联卡片**: `NSH-61` (`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`)
- **执行端 / 时间**: `hel` -> `coordinator` (`2027-01-01`)
- **状态**: **IN PROGRESS / PARTIAL（未标 `VERIFIED`，缺少真实 Flutter Rossi 基线 PNG）**
- **相关提交**: `27664d91 refactor(reader-kit): extract RossiReaderTopBarPanel from RossiReaderTopBar`（已由并行提交任务入库，本轮未自行执行 `git commit`）

## 1. 代码与测试变更

| 文件 | 变更 | 说明 |
| --- | --- | --- |
| `nsh/packages/reader-kit/src/rossi/RossiReaderTopBarPanel.tsx` | 新增（258 行） | 从 `RossiReaderTopBar.tsx` 拆出二级控制面板（`layout` / `zoom` / `rotate` / `slideshow` / `sort`），复用 `nsh-m3 0.3.3` 与语义 token，零硬编码色值 |
| `nsh/packages/reader-kit/src/rossi/RossiReaderTopBar.tsx` | 修改（1007 -> 827 行） | 消除超 1000 行违反 `AGENTS.md` 的问题；改用 `<RossiReaderTopBarPanel ... />`；清理 `viewConnectedGroup()` 未使用变量 `isFirst`/`isLast`；保留 `<RossiUpscalePopover` 与 `<RossiTranslatePopover` |
| `nsh/packages/reader-kit/src/rossi/rossi_reader_bars_theme_contract.test.ts` | 修改 | 将 `tertiaryContainer` 与 `onTertiaryContainer` 加入允许语义色角色（修复 commit `dad6c203` 引入的 1 个预存失败用例），并将 `RossiReaderTopBarPanel.tsx` 纳入 `COLOR_AUDIT_FILES` |
| `nsh/packages/reader-kit/src/rossi/rossi_reader_posture_gesture.test.ts` | 修改 | 更新断言，校验 `topSrc` 挂载 `<RossiReaderTopBarPanel`，并校验 `RossiReaderTopBarPanel.tsx` 包含 `testID="rossi-topbar-panel-close-btn"` |

未触碰共享热点文件（`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`）。

## 2. 验证环境与实测结果

- **磁盘空间 (`df -h / /Users/glow/Base/Code/Freya/Venire`)**: `/` 与 `/System/Volumes/Data` 可用 `12Gi`（未触发 `<1Gi` 磁盘满阻塞）。
- **Zeron CLI**: `/Users/glow/.local/zeron-cli/zeron status` 返回 `Engine: running (pid 69143)`、`IPC: listening on 127.0.0.1:27654`；但 `zeron tool list` 返回 `HTTP 403: bearer token belongs to a different agent process`，按规则切换至独立 Paseo 会话 `NSH-61 Rossi Bars Verification`（终端 `nsh61-verify`）执行 macOS 截图测试。
- **Bun 单元测试**（目录 `nsh/packages/reader-kit/src/rossi`）:
  - 命令：`/opt/homebrew/bin/bun test ./rossi_reader_bars_theme_contract.test.ts ./rossi_native_session.test.ts ./rossi_reader_contract.test.ts ./rossi_reader_posture_gesture.test.ts ./rossi_reader_detail_contract.test.ts ./rossi_reader_pipeline_integration.test.ts ./rossi_reader_preload_lru.test.ts ./rossi_reader_r65_closed_loop.test.ts ./rossi_tile_crop_planner.test.ts`
  - 结果：**`124 pass, 0 fail, 1560 expect() calls`**（exit `0`，`249.00ms`）
- **NSH macOS 真实截图测试**（目录 `nsh/migration/screenshots/r241c_hel_nsh61_bars`，Paseo 终端 `nsh61-verify`）:
  - 排障记录：入口文件 `BarsDesktopDark.tsx` / `BarsDesktopLight.tsx` / `BarsMobileDark.tsx` / `BarsPanelLayoutDark.tsx` 最初缺少 `mount(...)` 导致 `texts()` 为空；对照 `rossi_reader_settings_parity/SettingsParityApp.tsx` 补齐 `mount(...)` 并清理临时 `Probe*.tsx` 后通过。
  - 命令：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiBarsParity.test.tsx`
  - 结果：**`2 tests: 2 passed, 0 failed (6.6s)`**（exit `0`）
  - 非致命编译告警：`RossiUpscaleModels.tsx:39` 与 `41` 提示 `unknown class text-on-surface`（预存）。

## 3. 实采截图路径（2× Retina）

- `nsh/migration/screenshots/r241c_hel_nsh61_bars/nsh/bars_desktop_dark_1280x800.png`（`2560×1600`，`232K`）
- `nsh/migration/screenshots/r241c_hel_nsh61_bars/nsh/bars_desktop_light_1280x800.png`（`2560×1600`，`246K`）
- `nsh/migration/screenshots/r241c_hel_nsh61_bars/nsh/bars_mobile_dark_585x900.png`（`1170×1800`，`147K`）
- `nsh/migration/screenshots/r241c_hel_nsh61_bars/nsh/bars_panel_layout_1280x800.png`（`2560×1600`，`197K`）

## 4. 视觉自查发现（实图审阅）

1. **桌面深色（`bars_desktop_dark_1280x800.png`）**: 顶栏主标题胶囊、返回/固定/设置按钮、二级浮动工具条（`Pixiv`、`单页`、`左开`、`超分`、`翻译`、下载、更多）及底栏 5 键操作胶囊、RTL 缩略图条（第 3 页高亮）、进度条和 `3 / 12` 胶囊布局完整。
2. **桌面浅色（`bars_desktop_light_1280x800.png`）**: **发现主题对比度问题** — 卡片表面已切换浅色，但根容器背景仍为深色且主标题文字 `Roselle / Rossi Reader NSH-61` 为浅色字落在浅色胶囊上，对比度过低，需核查 `RossiReaderTopBar` 标题色与 `VenireExpressiveThemeProvider` / `ThemeProvider` 的浅色联动。
3. **移动端深色（`bars_mobile_dark_585x900.png`）**: 二级浮动工具条在 `585px` 窄屏下左右边缘轻微裁切，底栏 `"回当前页"` 胶囊正常浮于缩略图条左下角。
4. **布局二级面板（`bars_panel_layout_1280x800.png`）**: `activePanel="layout"` 时已渲染 `RossiReaderTopBarPanel` 外壳及关闭按钮 `×`，但面板主体按钮组在此零依赖 shim 环境下未显示（需核查 `Scroll horizontal` / `ButtonGroup` 在 shim 下的布局约束）。
5. **Shim 图标缺字**: 零依赖 `nsh-m3-icons.shim.ts` 中未包含的图标以 `□` 显示（`AUTO_AWESOME`、`TRANSLATE`、`LAYERS`、`SETTINGS`、`DOWNLOAD`、`TUNE`、`CLOSE` 已正常显示），属 harness shim 限制而非生产图标库缺失。

## 5. 阻塞项与未完成验证（严禁伪造 `VERIFIED`）

- **缺少真实 Flutter Rossi 基线 PNG**：`nsh/migration/screenshots/rossi_latest/` 当前为空（0 个文件），`nsh/migration/screenshots/` 下不存在真实 Flutter Rossi 漫画阅读器顶栏/底栏截图（仅存 Ptilo 相关基线）。
- 因此本轮**未运行** `compare_parity.py`，**未产出**四联对照图、`MAE` 与 `Match(<=12)` 实测值，**不将 `NSH-61` 标为 `VERIFIED`**。
- **下一步建议**：
  1. 补充真实 Flutter Rossi 阅读器桌面（`1280×800` 深/浅色）与移动端（`585×900` 深色）顶栏底栏基线截图至 `nsh/migration/screenshots/rossi_latest/`；
  2. 在 `r241c_hel_nsh61_bars` 排查浅色模式标题对比度与 `activePanel="layout"` 面板主体渲染；
  3. 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联对照图并补录实测 `MAE` / `Match(<=12)`。

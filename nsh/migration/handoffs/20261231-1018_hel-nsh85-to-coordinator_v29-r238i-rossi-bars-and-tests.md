# Handoff: NSH-85 Rossi 顶栏/底栏与 ComicReadPage 迁移验证（V29-R238I-HEL-NSH-85）

- **From**: `hel-nsh85` (`[V29-R238I-HEL-NSH-85]`)
- **To**: `coordinator`
- **Date**: 2026-12-31
- **Task Card**: `backlog/tasks/nsh-85 - Rossi-顶栏底栏-1比1-与-ComicReadPage-全功能迁移.md` (`ordinal: 85000`, `milestone: m-2`, `dependencies: [NSH-84]`)
- **Status**: **PARTIAL**（**未标 `VERIFIED`**——缺少真实 Flutter Rossi 基线截图，且沙盒内 `nsh test` / `cargo metadata` 不可用）

## 本轮改动文件（仅限 `nsh/packages/reader-kit/src/rossi/`）

1. `nsh/packages/reader-kit/src/rossi/rossi_reader_bars_theme_contract.test.ts`
   - 更新过期的 `rossi-44` 标题回退断言，与 `RossiNativeReader.tsx` 实际实现对齐。
2. `nsh/packages/reader-kit/src/rossi/rossi_native_session.test.ts`
   - 保留禁逐帧回调（`onPanMove`/`onPinch`/`onScroll`）断言，并显式断言离散滚轮分发 `onWheel={e => { dispatchInput(wheelEventToInputDescriptor(e)); }}`。
   - 更新 `dismiss` 顺序断言以包含 `radialOpen`（`radialOpen -> popup -> panel -> loupe -> close`）。
3. `nsh/packages/reader-kit/src/rossi/rossi_reader_posture_gesture.test.ts`（第 215 行）
   - 将过期的 `return props.rtl ? base.reverse() : base;` 断言更新为 `inverted={props.rtl}`，与 `RossiReaderBottomBar.tsx` 使用 `<List ... inverted={props.rtl} ... />` 的实际实现对齐。

> 未触碰任何共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`vendor/`、`done_queue.jsonl`）。

## 验证命令与结果

### 1. Rossi Reader 全部 9 个 Bun 单元测试套件（PASS）
- 命令：`/opt/homebrew/bin/bun test ./rossi_reader_bars_theme_contract.test.ts ./rossi_native_session.test.ts ./rossi_reader_contract.test.ts ./rossi_reader_posture_gesture.test.ts ./rossi_reader_detail_contract.test.ts ./rossi_reader_pipeline_integration.test.ts ./rossi_reader_preload_lru.test.ts ./rossi_reader_r65_closed_loop.test.ts ./rossi_tile_crop_planner.test.ts`
- 工作目录：`/Users/glow/Base/Code/Freya/Venire/nsh/packages/reader-kit/src/rossi`
- 退出码：`0`
- 汇总：**111 pass, 0 fail**
  - `rossi_reader_bars_theme_contract.test.ts`: 18 pass
  - `rossi_native_session.test.ts`: 17 pass
  - `rossi_reader_contract.test.ts`: 13 pass
  - `rossi_reader_posture_gesture.test.ts`: 12 pass
  - `rossi_reader_detail_contract.test.ts`: 9 pass
  - `rossi_reader_pipeline_integration.test.ts`: 6 pass
  - `rossi_reader_preload_lru.test.ts`: 14 pass
  - `rossi_reader_r65_closed_loop.test.ts`: 4 pass
  - `rossi_tile_crop_planner.test.ts`: 18 pass
- 后 4 文件复跑验证：`42 pass, 0 fail, 452 expect() calls`（退出码 `0`）。

### 2. NSH 集成测试 `RossiChromeContract.test.ts`（BLOCKED）
- 命令：`PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH" CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiChromeContract.test.ts`
- 工作目录：`/Users/glow/Base/Code/Freya/Venire/nsh/workbench`
- 退出码：`1`
- 错误：`error run cargo metadata: No such file or directory (os error 2)`

### 3. Zeron CLI 状态（已核实）
- `/Users/glow/.local/zeron-cli/zeron status`：退出码 `0`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
- `/Users/glow/.local/zeron-cli/zeron tool list`：报错 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`，当前非 Zeron agent session 环境，无法通过 `zeron tool call run_command` 绕过沙盒执行 `cargo`/`nsh test`。

### 4. 基线截图与文件行数核查
- `nsh/migration/screenshots/rossi_latest/macos/`：**空目录（0 文件）**，无真实 Flutter Rossi 基线 PNG。
- `nsh/migration/screenshots/r65_neon_nsh61_reader/` 与 `nsh/migration/screenshots/r237q_hel_nsh61_reader/`：均无 `.png` 文件。
- 因此本轮**未生成**伪造四联图，**未记录**虚假 `MAE` / `Match(<=12)`。
- `nsh/workbench/App.tsx`：**555 行**（符合 `<= 600` 门禁）；`RossiReaderTopBar.tsx` 465 行、`RossiReaderBottomBar.tsx` 265 行、`RossiNativeReader.tsx` 501 行（均 `<= 1000`）。

## 剩余阻塞与下一步建议

1. 在具备可执行 `cargo` / Zeron agent session 的环境中运行：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiChromeContract.test.ts`
   - `nsh check --offline`（确认零错误）
2. 采集真实 Flutter Rossi 基线截图到 `nsh/migration/screenshots/rossi_latest/macos/`（至少覆盖桌面单行、桌面双行/分栏、移动端双行），并与同尺寸同主题同状态的 NSH 截图执行：
   - `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_png> <title>`
   - 记录真实 `MAE` 与 `Match(<=12)`，达标 `>= 95%` 后再由 `coordinator` 评估是否转为 `VERIFIED`。
3. 如后续需对 `RossiNativeReader.tsx` 中 `nineGridPreview` 的 `#FFFFFF`/`rgba(...)` 做进一步主题令牌对齐，可在独立迭代中处理（当前 `RossiReaderTopBar.tsx` 与 `RossiReaderBottomBar.tsx` 已通过零硬编码颜色审计）。

---
Task Marker: `[V29-R238I-HEL-NSH-85]`

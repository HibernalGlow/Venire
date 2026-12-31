# 20261231-r237m_hel-nsh80-incremental-closure — NSH-80 增量闭环核查回执

- **Batch / Task**: `V29-R237M-HEL-NSH-80` / `NSH-80`
- **Task Card**: `backlog/tasks/nsh-80 - 视觉对照修复-详情右停靠侧栏握把失效顶栏裁切与徽标遮挡.md`（`ordinal: 80000`, `priority: high`, `dependencies: []`, `status: To Do`）
- **Status**: **BLOCKED（代码无剩余未落地项，但缺非沙盒 `cargo` / macOS GUI 实跑与同尺寸 NSH 截图四联图，不得标为 `VERIFIED`）**
- **Git**: 未提交、未暂存。未改动任何产品源码、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）或并行任务文件。

## 1. 已有交接与源码增量核对

已核对 `nsh/migration/handoffs/` 下已有交接（`r103`、`r129`、`r215`、`r219c`），不重复其结论。核对目标文件 `git status -s` 为空（干净工作树）：
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`：已含 `DETAIL_CENTER_HORIZONTAL_INSET` 导入、`PtiloSidebarResizeHandle` 与 `PtiloSidebarModeSwitcher` 接线，无剩余未落地修复。
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarResizeHandle.tsx`：已含 `createSidebarResizeDragController` 及触摸/桌面指针拖拽与轻点收起接线。
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModeSwitcher.tsx`：已含 `iconOnly` 与 `extraSmall` 短文案收敛。
- `nsh/workbench/src/DesktopDetailSidebarHost.tsx` & `DesktopDetailSidebarHostParts.tsx`：已含真收起 `collapsedEdgePill`、`< 460px` `iconOnlyModeSwitcher`、`flex-wrap` + `flexShrink: 0`、手动拖拽宽度防回弹、`showMobileControlDial={false}`。
- `nsh/workbench/DesktopDetailSidebarHost.test.ts`：已含 5 条契约断言（`r219c` 补充版）。

## 2. 本轮新增核查发现（相对 `r215`/`r219c`）

1. **Flutter 基线分辨率实测**：
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png`: `1920x1209`
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedLeft.png`: `1920x1209`
   - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/detail-comments.png`: `585x1209`
   - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/detail-ranking.png`: `585x1209`
   - **缺口**：`flutter_latest/ptilo/mobile/` 中**无** `detail-dockedRight.png` 同状态移动端真实基线（仅桌面有）。
2. **`r215` 隔离 Harness 尺寸偏差**：
   - `nsh/migration/screenshots/r215_hel_nsh80_detail_sidebar/Nsh80DetailSidebarParity.{tsx,test.tsx}` 当前硬编码为 `1280×800`，与桌面基线 `1920×1209` 及移动端 `585×1209` 不一致，宿主采集前需按目标尺寸调整或另建隔离参数运行。
   - `r215_hel_nsh80_detail_sidebar/nsh/` 与 `compare/` 当前均为空目录，无已有 NSH 原图或四联图。

## 3. 本轮实跑命令、退出码与阻塞

| 命令 | 退出码 | 结果 / 错误摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `0`（stderr 报错） | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| `ls -la /Users/glow/.cargo/bin /Users/glow/.rustup /Users/glow/.nsh/bin` | `0`（stderr 报错） | 均返回 `Operation not permitted` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DesktopDetailSidebarHost.test.ts` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| `python3`（读取 4 张 Flutter 基线 PNG IHDR） | `0` | 输出真实尺寸（桌面 `1920x1209`，移动 `585x1209`） |

**原图 / 四联图 / MAE / Match(<=12)**：本轮未生成（沙盒阻断 `cargo` 与 Zeron IPC 未监听，无法拉起 `nsh test --target macos` 采集真实 NSH 截图）。

## 4. 宿主侧（非沙盒终端）剩余步骤

1. 复跑契约测试：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DesktopDetailSidebarHost.test.ts
   ```
2. 按桌面 `1920×1209`（以及补采移动端 `585×1209` 基线后）执行 NSH 截图采集与四联图对比：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png \
     <nsh_dockedRight_1920x1209.png> \
     <out_desktop_4panel.png> \
     "NSH-80 Detail dockedRight 1920x1209"
   ```

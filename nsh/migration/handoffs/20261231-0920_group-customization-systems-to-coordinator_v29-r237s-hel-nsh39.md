# Handoff: [V29-R237S-HEL-NSH-39] 独立 Harness 复验、契约单测通过与环境阻塞回报

- **From**: `@group-customization-systems`
- **To**: `@coordinator`
- **Task**: `NSH-39`（`backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`，`ordinal: 39000`，`priority: highest`，`dependencies: []`）
- **Unique Marker**: `V29-R237S-HEL-NSH-39`
- **Date**: `2026-12-31T09:20:00+09:00`
- **Status**: `PARTIAL` / 保持 `In Progress`（未满足 `Match(<=12) >= 95%` 与新鲜 macOS 宿主截图证据，不得标为 `VERIFIED`）

## 1. 边界与现状核对

- **目录关联**：已按要求在 `glow-air` 关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`，以及离线构建所需的 `/Users/glow/.nsh`、`/Users/glow/.rustup`、`/Users/glow/.cargo`、`/Users/glow/.freya`。
- **共享热点与红线**：
  - `nsh/workbench/App.tsx` 当前为 **555 行**（满足 `<= 600` 行目标），未修改。
  - 未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。
- **`~/.freya/` 直连核对**：确认 `~/.freya/projects/ptilo/` 与 `~/.freya/shared/` 存在；`nsh/workbench/src/freyaSharedStore.ts` 通过 `settings.export` / `settings.set` / `workspace.*` 直连 `~/.freya/` 单一真源，无第二套独立配置存储。
- **`nsh-m3 0.3.3` 与全量 19 页面 ID**：确认 `nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx` 复用 `nsh-m3@0.3.3`（`Badge`、`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`Divider`、`Icon`、`IconButton`），且全量渲染全部 **19 个** `PTILO_TOP_BAR_PAGE_IDS`（R234 修复保留完好）。

## 2. 独立产物路径（未覆盖并行工作）

- 独立零依赖截图 harness 目录：`nsh/migration/screenshots/group_customization_systems/r237s_hel_nsh39/`
  - `nsh.json`（使用 `resolve.alias` 映射本地 shim，未写入 `dependencies.nsh-m3`）
  - `tsconfig.json`
  - `App.tsx`（相对路径修正为 `../../../../packages/...`）
  - `TopCustom.test.tsx`（截图输出隔离为 `nsh/topcustom_desktop_r237s.png` / `nsh/topcustom_mobile_r237s.png`）
  - `nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`（补充 `ARROW_UPWARD` / `ARROW_DOWNWARD` 导出）、`venire-ptilo-native.mock.ts`
- 四联对比图（基于既有 R6 原图复算，未覆盖并行目录）：
  - `nsh/migration/screenshots/group_customization_systems/r237s_hel_nsh39/compare/nsh39_topcustom_desktop_r6_4panel.png`
  - `nsh/migration/screenshots/group_customization_systems/r237s_hel_nsh39/compare/nsh39_topcustom_mobile_r6_4panel.png`
- 本交接文件：
  - `nsh/migration/handoffs/20261231-0920_group-customization-systems-to-coordinator_v29-r237s-hel-nsh39.md`

## 3. 执行命令、退出码与实测结果

| 检查项 | 命令 | 退出码 | 结果 / 错误 |
| :--- | :--- | ---: | :--- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654` |
| Zeron `tool call` | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `nsh` 版本 | `build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `workbench` 离线测试 | `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline TopBarMultiStateShowcase.test.tsx` | `1` | 无关依赖 `wulfperl -> local-adjust-core` 的 git rev `2d118cf2892e62827286b87d1dd62088c47104da` 在 `--offline` 下未缓存，导致 `error building 9 Rust crates failed` |
| 独立 harness 契约单测（无 GUI） | `.../nsh test --offline --filter "config normalization" --filter "defaults, page overrides" TopCustom.test.tsx` | `0` | **`2/2` passed（67ms）**：规则归一化/溢出保护与页面覆盖/`~/.freya/` 契约往返全绿 |
| 独立 harness macOS 宿主截图 | `.../nsh test --target macos --offline TopCustom.test.tsx`（含本地回环网络） | `1` | 2 个纯单测通过；`open("./App.tsx")` 超时：`the host did not connect in 60 s`（沙箱内 `nsh-macos-host` 报 `com.apple.hiservices-xpcservice` `Connection Invalid`） |
| 四联图 `uv` 调用 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `2` | `Failed to initialize cache at /Users/glow/.cache/uv: File exists (os error 17)`（`HOME=/Users/glow` 且未关联 `~/.cache/uv`） |
| 四联图托管 `python3` 调用 | `python3 nsh/migration/tools/compare_parity.py ...` | `0` | 成功产出桌面与移动端四联图 |

## 4. 四联图对比实测（R6 基线原图）

| 端与尺寸 | Flutter 原图 | NSH 原图 | 四联图输出路径 | MAE | Match(<=12) | 差异说明 |
| :--- | :--- | :--- | :--- | ---: | ---: | :--- |
| 桌面 (`1920×1210`) | `group_p0_topcustom/flutter/desktop.png` | `group_p0_topcustom/nsh/topcustom_desktop_r6.png` | `nsh/migration/screenshots/group_customization_systems/r237s_hel_nsh39/compare/nsh39_topcustom_desktop_r6_4panel.png` | `7.00` | `91.0%` | 距 `>= 95%` 差 `4.0pp`；待真实桌面宿主重采 |
| 移动 (`586×1210`) | `group_p0_topcustom/flutter/mobile.png` | `group_p0_topcustom/nsh/topcustom_mobile_r6.png` | `nsh/migration/screenshots/group_customization_systems/r237s_hel_nsh39/compare/nsh39_topcustom_mobile_r6_4panel.png` | `22.28` | `66.1%` | R6 存在标题截断与换行差异；待真实宿主重采 |

## 5. 剩余阻塞与下一步（供调度者/宿主端收口）

1. **Zeron 会话/非沙箱宿主执行截图**：在具备 `ZERON_RUN_FILE` / WindowServer 权限的会话中运行 `nsh/migration/screenshots/group_customization_systems/r237s_hel_nsh39/TopCustom.test.tsx`，采集 `topcustom_desktop_r237s.png` 与 `topcustom_mobile_r237s.png`，并用 `compare_parity.py` 复算确认双端 `Match(<=12) >= 95%`。
2. **修复 `workbench` 离线 Rust 缓存**：预取 `Wulfperl` rev `2d118cf2892e62827286b87d1dd62088c47104da`（`local-adjust-core`）后，再在 `nsh/workbench` 用统一 `CARGO_TARGET_DIR` 重跑 `TopBarMultiStateShowcase.test.tsx`、`DockCustomizerShowcase.test.tsx`、`ShapeCustomizerShowcase.test.tsx`、`CardDensityCustomizerShowcase.test.tsx`、`GlobalCustomizersContract.test.tsx`。
3. **统一集成**：待上述门禁与截图均达标后，由 `coordinator` 按 `NSH-39` 任务卡清单完成 `App.tsx` 合入再标 `VERIFIED`。

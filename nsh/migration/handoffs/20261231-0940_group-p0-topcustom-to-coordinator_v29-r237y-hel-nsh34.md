# Handoff: [V29-R237Y-HEL-NSH-34] NSH-34 顶部自定义区域零依赖 shim 接入与实测阻塞回报

- **From**: `@group-p0-topcustom`
- **To**: `@coordinator`
- **Task**: `NSH-34`（`backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`，`ordinal: 34000`, `dependencies: []`）
- **Unique Marker**: `V29-R237Y-HEL-NSH-34`
- **Date**: `2026-12-31`
- **Status**: `PARTIAL` / 保持 `In Progress`（未宣称 `VERIFIED`）

## 1. 核对结论

- **已有交接与组件边界**：已核对任务卡 `NSH-34` 与最新交接 `20261231-0342_group-p0-topcustom-to-coordinator_v29-r228-hel-nsh34.md`、`20261229-0045_group-p0-topcustom-to-coordinator_v28-big-nsh34-topbar-full-r29.md`。
- **`~/.freya/` 共享配置直连后端核验**：`nsh/workbench/src/freyaSharedStore.ts`（第 425–480 行、第 567 行）直接绑定 `navigation.topBarCustomization` 并导出 `resolveTopBarConfigForPage`，复用单一真源，未建立第二份配置状态。`ptilo_top_bar_editor.tsx` 已复用 `nsh-m3@0.3.3`（`Badge`, `Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`, `Divider`, `Icon`, `IconButton`）。
- **热点隔离**：未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`vendor/`、`flutter/`；未执行 `git commit`。
- **实际运行环境**：`/Users/glow/.local/zeron-cli/zeron status` 返回 `Engine: running (pid 695)`、`IPC: listening on 127.0.0.1:27654`；但 `zeron tool call run_command --stdin` 返回 `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`（退出码 `1`）。当前 `client:run_command` 沙箱中 `HOME` 重定向至 `/Users/glow/.gemini/users/user1`，且访问 `/Users/glow/.freya/projects/ptilo` 返回 `Operation not permitted` / `client.permission_denied`。

## 2. 本轮新增与改动文件（独立 harness 目录）

- `nsh/migration/screenshots/group_p0_topcustom/nsh-m3.shim.tsx`（从 `group_recommend_shell_real/` 复用，零原生依赖 shim）
- `nsh/migration/screenshots/group_p0_topcustom/nsh-m3-icons.shim.ts`（从 `group_recommend_shell_real/` 复用，并补齐 `ARROW_UPWARD`、`ARROW_DOWNWARD` 导出）
- `nsh/migration/screenshots/group_p0_topcustom/nsh.json`（添加 `resolve.alias` 指向上述两个本地 shim，避免 `.describe.lock` 卡死）
- `nsh/migration/screenshots/group_p0_topcustom/TopCustomR7.test.tsx`（独立 R7 截图测试脚本，避免覆盖既有 R6 原图）
- `nsh/migration/handoffs/20261231-0940_group-p0-topcustom-to-coordinator_v29-r237y-hel-nsh34.md`（本文件）

## 3. 执行命令、退出码与实测结果

### 3.1 Zeron CLI 状态与工具调用
- `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654`）
- `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → 退出码 `1`（`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`）
- `/Users/glow/.local/zeron-cli/zeron mcp list` → 退出码 `0`（`No MCP servers yet.`）

### 3.2 `nsh test` 与 `nsh check`
- **补齐 shim 前**（`group_p0_topcustom`）：
  - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TopCustom.test.tsx`
  - 退出码：`1`
  - 结果：2 条纯配置单测通过（`6ms`, `10ms`）；UI 用例报 `[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'` / `'nsh-m3/icons/rounded'`。
- **补齐 shim + `ARROW_UPWARD`/`ARROW_DOWNWARD` 后**（`group_p0_topcustom`）：
  - 打包阶段 **已通过**（`214ms–237ms`）。
  - 无回环端口模式：`open("./App.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（退出码 `1`）。
  - 开启回环端口模式（GUI 与 `--headless` 均实测）：退出码 `1`，`open("./App.tsx"): the host did not connect in 60 s`，底层错误：`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.`（沙箱阻断 macOS WindowServer/XPC，无法拉起 `nsh-macos-host`）。
- **`nsh/workbench` 单测**：
  - 命令：`HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup PATH="/opt/homebrew/opt/rustup/bin:..." CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TopBarMultiStateShowcase.test.tsx`
  - 退出码：`1`（`error File exists (os error 17)`）。
- **`nsh check --offline`**（`group_p0_topcustom`）：
  - 退出码：`0`（stdout 提示尝试离线下载 `@typescript/typescript-darwin-arm64@7.0.2` 失败，DNS 不可达）。

### 3.3 既有原图与四联图尺寸核验（Pillow）
- `flutter/desktop.png`: `1920x1210` RGBA
- `flutter/mobile.png`: `586x1210` RGBA
- `nsh/topcustom_desktop_r6.png`: `1920x1210` RGBA
- `nsh/topcustom_mobile_r6.png`: `586x1210` RGBA
- `compare/topcustom_desktop_r6_recheck_4panel.png`: `7740x1266` RGB（r228 复核：`MAE=7.00`, `Match(<=12)=91.0%`）
- `compare/topcustom_mobile_r6_recheck_4panel.png`: `2404x1266` RGB（r228 复核：`MAE=22.28`, `Match(<=12)=66.1%`；视觉复核确认 R6 移动图标题截断与 `Tab 样式` / `气泡摆位` 未折行是主因，r228 已在 `App.tsx` 修复但尚待非沙箱 macOS host 重采 R7 验证）

## 4. 剩余步骤（需在具备 WindowServer/XPC 的 Zeron 会话执行）

1. 在 Zeron 会话或非沙箱终端执行（`group_p0_topcustom` 目录已备好零依赖 shim 与 `TopCustomR7.test.tsx`）：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TopCustomR7.test.tsx
   ```
2. 使用新产出的 `nsh/topcustom_desktop_r7.png` 与 `nsh/topcustom_mobile_r7.png` 运行：
   ```bash
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     nsh/migration/screenshots/group_p0_topcustom/flutter/desktop.png \
     nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_desktop_r7.png \
     nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_desktop_r7_4panel.png \
     "NSH-34 R7 Desktop (1920x1210)"
   ```
   及移动端对应命令生成 `compare/topcustom_mobile_r7_4panel.png`。
3. 核验 `nsh/workbench` 下 `TopBarMultiStateShowcase.test.tsx` 通过并确认桌面/移动 `Match(<=12) >= 95%` 后，再将 `NSH-34` 标为 `VERIFIED`。

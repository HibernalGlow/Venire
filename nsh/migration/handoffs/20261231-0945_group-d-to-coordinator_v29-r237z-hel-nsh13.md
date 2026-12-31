---
id: 20261231-0945_group-d-to-coordinator_v29-r237z-hel-nsh13
from: group-d
to: coordinator
task: V29-R237Z-HEL-NSH-13
card: NSH-13
type: handoff
status: open
created: '2026-12-31 09:45'
---

# `[V29-R237Z-HEL-NSH-13]` NSH-13 增量核查与交接回执

- **任务卡**: `NSH-13`（`backlog/tasks/nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`）
  - `title`: `[Home / Discover] 发现页 Bento 小组件看板、编辑模式与统一窄轨侧栏复刻（对齐最新实机图）`
  - `status`: `In Progress` | `ordinal`: `13000` | `milestone`: `m-0` | `dependencies`: `[]` | `assignee`: `@group-d`
- **当前判定**: `BLOCKED` / `PARTIAL`（**严禁标为 `VERIFIED`**）
- **写边界**: 仅新增本 append-only 交接文件；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 或并行改动文件；未执行 `git commit`。

## 1. 源码与 `nsh-m3 0.3.3` / 禁用 API 静态审计

- **行数检查（遵守 `AGENTS.md`）**:
  - `nsh/workbench/App.tsx`: `555` 行（`<= 600`）
  - `nsh/workbench/pages/PtiloDiscoverPage.tsx`: `474` 行
  - `nsh/workbench/pages/ptilo_discover_page_bento.tsx`: `521` 行
  - `nsh/workbench/pages/ptilo_discover_page_helpers.tsx`: `383` 行
  - `nsh/workbench/pages/ptilo_discover_page_shared.tsx`: `597` 行
  - `nsh/workbench/pages/ptilo_discover_page_shelves.tsx`: `353` 行
  - `nsh/workbench/pages/ptilo_discover_page_views.tsx`: `485` 行
  - `nsh/workbench/src/FreyaWidgetBoard.tsx`: `84` 行
  - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`: `317` 行
- **禁用 API 扫描**（`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`numberOfLines`、`<svg>`、`errorContainer`、`fit=`）：
  - `PtiloDiscoverPage.tsx` 及全部 5 个 `ptilo_discover_page_*.tsx`、`FreyaWidgetBoard.tsx`、`VenireSidebar.tsx`：**0 命中**。
  - 仅 `ptilo_discover_page_shared.tsx` 有 2 处对比度计算兜底常量：`L232 CONTRAST_FALLBACK_LIGHT = "#F6F8FA"`、`L233 CONTRAST_FALLBACK_DARK = "#121417"`。
- **`nsh-m3 0.3.3` 与结构就绪情况**:
  - AC #1（统一窄轨侧栏）：`VenireSidebar` 折叠宽度默认 `64dp`（展开 `220dp`），已接入 `App.tsx` 桌面壳层，但与最新实机图 `60px` 窄轨及橄榄绿外观仍待真实截图对照。
  - AC #2（5 大 Bento 小组件）：`PtiloDiscoverPage.tsx` 已通过 `FreyaWidgetBoard` 挂载 `hottest`、`hot_tags`、`latest`、`monthly`、`pixivision`、`shaft_ranks`，并复用 `nsh-m3` (`Button`, `Card`, `Chip`, `IconButton`) 与 `VenireExpressiveThemeProvider`。
  - AC #3（编辑模式）：`FreyaWidgetBoard` 已集成 `VenireWidgetBoardHeader`（`随机换形`/`重置默认`/`完成`）与 `VenireWidgetCardShell` 悬浮编辑条；但 `DiscoverShellR215.test.tsx` 尚未包含 `discover-edit` 态截图步骤。
  - 承接交接：`20261231-r220-hel-parity-discover-suite.md`、`20261231-0208_widget-board-to-coordinator_live-scenes.md`、`20261231-r219c-hel-clean-widget-board.md`。

## 2. 本轮实测命令与退出码

1. **`/Users/glow/.local/zeron-cli/zeron status`** → `exit_code=0`
   - `Data dir: /Users/glow/.zeron` | `Mode: synced` | `Engine: running (pid 695)` | `IPC: listening on 127.0.0.1:27654`
2. **`echo '{"command":"echo ok","cwd":"/Users/glow/Base/Code/Freya/Venire"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`** → `exit_code=0`（CLI 打印错误）
   - `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`
3. **`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version && nsh check --offline`**（`cwd`: `nsh/migration/screenshots/group_discover_shell_real`）→ `exit_code=1`
   - `nsh 0.11.1 (9b9260c)`
   - `error /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real has no tsconfig.json`
4. **`CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx`**（`cwd`: `nsh/migration/screenshots/group_discover_shell_real`）→ 超时终止（`exit_code=9`）
   - 失败日志：`open("./DiscoverShellR215Desktop.tsx"): the host did not connect in 60 s:`
   - `IORegisterForSystemPower failed`
   - `Connection Invalid error for service com.apple.hiservices-xpcservice.`
   - `Error received in message reply handler: Connection invalid`
5. **`CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' .../nsh test --offline DiscoverShowcase.test.tsx WidgetBoardShowcase.test.tsx`**（`cwd`: `nsh/workbench`）→ `exit_code=1`
   - 默认 `PATH`：`error run cargo metadata: No such file or directory (os error 2)`
   - 设置 `HOME=/Users/glow` 与 rustup `PATH`：`error File exists (os error 17)`
6. **`CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' .../nsh check --offline`**（`cwd`: `nsh/workbench`，保留沙盒 `HOME`）→ 失败
   - `error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`（沙盒 `HOME` 隔离且离线无法下载 nightly manifest）
7. **Pillow 基线尺寸核验**（`uv run --offline --no-project --with pillow python`）→ `exit_code=0`
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png`: `1920x1209 RGBA`
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/discover-edit.png`: `1920x1209 RGBA`
   - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png`: `585x1209 RGBA`
   - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/discover-edit.png`: `585x1209 RGBA`
   - `nsh/migration/screenshots/group_discover_shell_real/nsh/discover_shell_dark.png`: `1280x800 RGBA`（旧尺寸，不可与 `1920x1209` 混比）
   - `nsh/migration/screenshots/group_discover_shell_real/nsh/discover_shell_light.png`: `1280x800 RGBA`（旧尺寸，不可与 `1920x1209` 混比）
   - 已有旧四联图：`nsh/migration/screenshots/group_discover_shell_real/compare/discover_dark_4panel.png`（未重算）

## 3. 阻塞原因与剩余步骤

- **阻塞原因**:
  1. 当前会话未注入 `ZERON_RUN_FILE` / `ZERON_MCP_URL`，`zeron tool call run_command` 无法转发至宿主机终端。
  2. `client:run_command` 沙盒阻止 macOS WindowServer/XPC（`IORegisterForSystemPower failed`、`com.apple.hiservices-xpcservice` `Connection invalid`），且隔离了 `HOME`（影响 `.nsh/nshms/nsh-m3/0.3.3` 与 `File exists (os error 17)`）。
  3. 桌面/移动 **浅色主题** Discover 真实 Flutter 基线仍缺失；`DiscoverShellR215.test.tsx` 亦未补 `discover-edit` 态采集步骤。
- **剩余步骤（需在具备 GUI WindowServer 的宿主机终端或 Zeron Agent 会话执行）**:
  1. 在 `nsh/workbench` 跑通 `nsh test --offline DiscoverShowcase.test.tsx WidgetBoardShowcase.test.tsx`。
  2. 在 `nsh/migration/screenshots/group_discover_shell_real` 跑 `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx` 采集 `1920×1209` / `585×1209` 暗色/浅色原图，并补充 `discover-edit` 态截图。
  3. 用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 生成同尺寸同主题四联图并记录 MAE 与 `Match(<=12)`。
  4. 达标（`Match(<=12) >= 95%`）且无阻塞后再由总控更新 `NSH-13` 与账本。

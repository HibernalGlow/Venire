---
id: 20261231-0735_r237_hel-to-coordinator_nsh78-search-theme
from: r237_hel
to: coordinator
task: NSH-78
marker: V29-R237-HEL-NSH-78
type: blocker
status: open
created: 2026-12-31 07:35
---

## 摘要

已执行 `V29-R237-HEL-NSH-78`（核对任务卡 `backlog/tasks/nsh-78 - 视觉对照修复-搜索页接入动态主题色消除硬编码橄榄绿青色.md`：`ordinal: 78000`、`dependencies: []`、`priority: high`、`status: To Do`）。

源码核查确认：`nsh/workbench/PtiloSearchBoardView.tsx`（673 行，`<= 1000`）原 13 处硬编码橄榄绿/青色 Hex **已清零**并全部通过 `useVenireExpressiveTheme()` 绑定动态主题色 Token；`nsh/workbench/src/PtiloSearchBoardSections.tsx`（668 行）与 `nsh/workbench/search/` 均 **0 处**硬编码 Hex；`nsh/workbench/App.tsx` 为 555 行（`<= 600`），且未修改 `nsh/theme.json` 等任何共享热点文件。

已使用 `compare_parity.py`（`uv` 不在 PATH 中，回退托管 `python3` 内置 Pillow）产出本轮隔离的桌面与移动暗色四联图（`r237_*`）。因 `client:run_command` 沙盒内无 macOS WindowServer 权限（`com.apple.hiservices-xpcservice`）、无 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 会话环境变量，且 `HOME=/Users/glow` 下 `nsh check --offline` / `Nsh78SearchThemeContract.test.ts` 触发 `os error 17 (File exists)`，同时缺少浅色真实 Flutter 搜索页基线，**严格保持非 `VERIFIED`（`PARTIAL / BLOCKED`）**。

## 1. 源码与动态主题色核查

- `nsh/workbench/PtiloSearchBoardView.tsx`（673 行）：
  - L147–161 已调用 `useVenireExpressiveTheme()`，`c = () => theme().colors`，全部 13 个色槽动态绑定：
    - `rootBg → surface`、`sidePaneBg → surfaceContainerLow`、`pillBg → surfaceContainer`、`pillBorder → outlineVariant`
    - `activePillBg → secondaryContainer`、`activePillText → onSecondaryContainer`
    - `searchCardBg → primaryContainer`、`historyCardBg → tertiaryContainer`
    - `textPrimary → onSurface`、`textSecondary/textMuted → onSurfaceVariant`、`accentGreen → primary`、`catTeal → onTertiaryContainer`
  - Hex 正则扫描（`#[0-9a-fA-F]{3,8}`）：**0 处**。
- `nsh/workbench/src/PtiloSearchBoardSections.tsx`（668 行）：**0 处**硬编码 Hex。
- `nsh/workbench/search/`（`SearchFilterDialog.tsx` 152 行、`SearchIcons.tsx` 224 行、`SearchResultsPane.tsx` 465 行等）：**0 处**硬编码 Hex。
- `git status --short -- nsh/workbench/PtiloSearchBoardView.tsx nsh/workbench/src/PtiloSearchBoardSections.tsx nsh/workbench/search nsh/workbench/Nsh78SearchThemeContract.test.ts nsh/theme.json` → `exit 0`（无未提交改动）。

## 2. 命令与退出码

1. `client:connect_folders(["/Users/glow/Base/Code/Freya/Venire", "/Users/glow/.local/zeron-cli", "/Users/glow/.zeron"])` → 全部 `NEWLY_CONNECTED`。
2. `/Users/glow/.local/zeron-cli/zeron status`（`RequiresNetworkAccess: true`）→ **`exit 0`**：
   - `Data dir: /Users/glow/.zeron`、`Engine: running (pid 695)`、`IPC: listening on 127.0.0.1:27654`
3. `zeron tool call run_command --stdin` → **`exit 1`**：
   - `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`
4. `cd nsh/migration/screenshots/group_g_search_real && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteDesktop.test.tsx` → **`exit 1`**（60s 超时）：
   - `IORegisterForSystemPower failed`
   - `Connection Invalid error for service com.apple.hiservices-xpcservice.`
   - `open("./SearchSuiteDesktop.tsx"): the host did not connect in 60 s`
5. `cd nsh/workbench && PATH="/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:$PATH" CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target .../nsh test --target macos --offline Nsh78SearchThemeContract.test.ts`（默认沙盒 HOME）→ **`exit 1`**：
   - `error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`
6. `cd nsh/workbench && HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo PATH="/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:$PATH" CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target .../nsh test --target macos --offline Nsh78SearchThemeContract.test.ts` → **`exit 1`**：
   - `error File exists (os error 17)`
7. 同上环境变量运行 `nsh check --offline` → **`exit 1`**：
   - `error File exists (os error 17)`
8. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` → `/bin/sh: uv: command not found`，回退托管 `python3` → **`exit 0`**。

## 3. 原图、四联图与 MAE / Match(<=12)

| 场景 | Flutter 原图（尺寸 / 字节） | NSH 原图（尺寸 / 字节） | 四联图（r237 隔离输出） | MAE | Match(<=12) | 备注 |
| --- | --- | --- | --- | ---: | ---: | --- |
| 桌面暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png` (`1920×1209`, 281,246 B) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png` (`2360×1520`, 381,081 B) | `nsh/migration/screenshots/group_g_search_real/compare/r237_search_desktop_dark_4panel.png` | `17.36` | `56.5%` | 复用既有 NSH 暗色原图，非同原生尺寸 |
| 移动暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png` (`585×1209`, 136,971 B) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png` (`780×1548`, 191,958 B) | `nsh/migration/screenshots/group_g_search_real/compare/r237_search_mobile_dark_4panel.png` | `17.65` | `68.8%` | 复用既有 NSH 暗色原图，非同原生尺寸 |
| 桌面/移动浅色 | 缺失（`flutter_latest/ptilo/{desktop,mobile}/*search*` 均为暗色） | `group_g_search_real/nsh/` 当前为空 | 未产出 | N/A | N/A | 不跨主题混比 |

## 4. 视觉差异摘要

- **桌面端**：左侧主搜索卡片、预设卡片、历史与置顶卡片及右侧预览栏在结构上已对应；主要差异来自 Flutter 原图 (`1920×1209`) 与既有 NSH 原图 (`2360×1520`) 的分辨率/纵横比差异，以及历史与置顶卡片真实本地词条数量不同，以及原既有 NSH 暗色截图为旧版 `assembled_demo_search_desktop_dark.png`（非本轮 WindowServer 新采）。
- **移动端**：顶部状态/导航栏与搜索主卡片布局基本一致，差异主要集中在卡片内边距、预设与历史词条内容差异及原图尺寸（`585×1209` vs `780×1548`）。

## 5. 剩余解阻步骤

1. 在具备 macOS WindowServer GUI 权限的宿主终端（或 Zeron agent 会话内）执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh78SearchThemeContract.test.ts

   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteDesktop.test.tsx
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteMobile.test.tsx
   ```
2. 补采 `vendor/ptilo` 浅色桌面/移动真实搜索页基线，并验证双动态种子色（`ptiloSage` 与蓝青系）× 深浅模式同尺寸四联图达 `Match(<=12) >= 95%` 后再标为 `VERIFIED`。

## 6. 变更与边界核查

- **仅新增**：
  - `nsh/migration/screenshots/group_g_search_real/compare/r237_search_desktop_dark_4panel.png`
  - `nsh/migration/screenshots/group_g_search_real/compare/r237_search_mobile_dark_4panel.png`
  - `nsh/migration/handoffs/20261231-0735_r237_hel-to-coordinator_nsh78-search-theme.md`
- 未修改 `nsh/theme.json`、`nsh/workbench/App.tsx`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 或任何生产源码；未执行 `git commit`。

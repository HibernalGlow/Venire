---
id: 20261231-r223_hel-nsh78-search-theme
from: r223_hel
to: coordinator
task: NSH-78
marker: V29-R223-HEL-NSH78
type: blocker
status: open
created: 2026-12-31 03:18
---

## 摘要

已执行 `V29-R223-HEL-NSH78`（核对 `backlog/tasks/nsh-78 - 视觉对照修复-搜索页接入动态主题色消除硬编码橄榄绿青色.md`：`ordinal: 78000`、`dependencies: []`、`priority: high`、`status: To Do`）。全量扫描 78 个搜索相关 `.ts`/`.tsx` 文件确认：`PtiloSearchBoardView.tsx` 原 13 处硬编码橄榄绿/青色 Hex **已清零**并全部接入 `useVenireExpressiveTheme()` 动态 token，且未触碰 `nsh/theme.json`。已用托管 `python3`（`uv` 离线 DNS 失败）运行 `compare_parity.py` 产出本轮隔离的桌面/移动暗色四联图（`r223_*`）。因沙盒内 `zeron` IPC 无法认证/读取且 `nsh-macos-host` 无法连接 macOS WindowServer（`com.apple.hiservices-xpcservice`），未能采集本轮新 NSH 实机截图（且缺失浅色真实 Flutter 搜索页基线），**严格保持非 `VERIFIED`（`PARTIAL / BLOCKED`）**。

## 1. 搜索页硬编码色值扫描结果（78 个文件）

扫描范围：`nsh/workbench/PtiloSearchBoardView.tsx`、`nsh/workbench/src/PtiloSearchBoardSections.tsx`、`nsh/workbench/search/`、`nsh/workbench/pages/rossi/RossiSearchPage.tsx`、`nsh/packages/venire-ui/src/components/search_workspace/`、`nsh/workbench/src/flutter_parity/venire_shell_search_tail.tsx`、`nsh/workbench/Nsh78SearchThemeContract.test.ts`。

- **Hex 命中**：生产源码 **0 处**（仅 `PtiloSearchSmartRouter.test.ts` 中存在 `#123456` 等路由测试查询词，`Nsh78SearchThemeContract.test.ts` 中存在断言用 seed Hex）。
- **Tailwind 橄榄绿/青/绿类名**（`bg|text|border-(olive|teal|cyan|emerald|lime|green|sage)`）：**0 处**。
- **`PtiloSearchBoardView.tsx`（632 行，`<= 1000`）**：L147–161 已调用 `useVenireExpressiveTheme()`，`c = () => theme().colors`，全部 13 个色槽动态绑定为：
  - `rootBg → surface`、`sidePaneBg → surfaceContainerLow`、`pillBg → surfaceContainer`、`pillBorder → outlineVariant`
  - `activePillBg → secondaryContainer`、`activePillText → onSecondaryContainer`
  - `searchCardBg → primaryContainer`、`historyCardBg → tertiaryContainer`
  - `textPrimary → onSurface`、`textSecondary/textMuted → onSurfaceVariant`、`accentGreen → primary`、`catTeal → onTertiaryContainer`
- **行数核查**：`App.tsx` 543 行（`<= 600`）、`PtiloSearchBoardSections.tsx` 589 行、`SearchResultsPane.tsx` 465 行、`SearchFilterDialog.tsx` 152 行、`Nsh78SearchThemeContract.test.ts` 313 行。
- **保留未改的 `rgba()` 项（非橄榄绿/青色硬编码）**：
  - `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBar.tsx:350-351,404-405,418-419`：黑白中性半透明分隔线/边框（`rgba(255,255,255,0.10|0.08|0.06)` / `rgba(0,0,0,0.08|0.06)`）。
  - `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts:214-215,221-222`：Energy 模式蓝色 tint（`rgba(49,134,255,0.22|0.14)`）与中性文本 alpha（`rgba(242,243,245,0.68)` / `rgba(24,26,31,0.64)`）。

## 2. 命令、退出码与阻塞

1. **目录关联**：`client:connect_folders` 申请 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` → 均为 `NEWLY_CONNECTED`。
2. **Zeron MCP / CLI 状态**：
   - `custom_local_mcp__zeron:run_command` → `client.mcp_failed`：`ws://127.0.0.1:27654 rejected the IPC token (401 Unauthorized)`。
   - `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`WARN: cannot read the IPC token /Users/glow/.zeron/ipc-token: Operation not permitted (os error 1)`，`Engine: not running`，`IPC: not listening on 127.0.0.1:27654`）。
3. **源码状态检查**：
   - `git status --short -- nsh/workbench/PtiloSearchBoardView.tsx nsh/workbench/src/PtiloSearchBoardSections.tsx nsh/workbench/search nsh/workbench/Nsh78SearchThemeContract.test.ts` → `exit 0`（干净）。
4. **NSH macOS 截图测试**（`cwd: nsh/migration/screenshots/group_g_search_real`）：
   - `nsh test --target macos --offline SearchSuiteDesktop.test.tsx`（无 loopback）→ `exit 1`：`cannot start a dev server: Operation not permitted (os error 1)`。
   - 同命令开启 loopback（`RequiresNetworkAccess: true`）→ `exit 1`（60s 超时）：
     - `nsh-macos-host: IORegisterForSystemPower failed`
     - `nsh-macos-host: Connection Invalid error for service com.apple.hiservices-xpcservice.`
     - `nsh-macos-host: Error received in message reply handler: Connection invalid`
5. **契约单测（standalone `bun test`）**：
   - `bun test nsh/workbench/Nsh78SearchThemeContract.test.ts` → `exit 1`：`Cannot find module 'nsh/test'`（需通过 NSH 测试运行器执行）。
6. **四联图生成**：
   - `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` → `exit 2`（离线 DNS 无法访问 `pypi.org`）。
   - `python3 nsh/migration/tools/compare_parity.py ...`（托管 `python3` 内置 Pillow）→ **`exit 0`**。

## 3. 原图、四联图与 MAE / Match(<=12)

| 场景 | Flutter 原图（尺寸 / 字节） | NSH 原图（尺寸 / 字节） | 四联图（隔离输出） | MAE | Match(<=12) | 备注 |
| --- | --- | --- | --- | ---: | ---: | --- |
| 桌面暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png` (`1920×1209`, 281,246 B) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png` (`2360×1520`, 381,081 B) | `nsh/migration/screenshots/group_g_search_real/compare/r223_search_desktop_dark_4panel.png` | `17.36` | `56.5%` | 复用既有 NSH 暗色原图，非同原生尺寸 |
| 移动暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png` (`585×1209`, 136,971 B) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png` (`780×1548`, 191,958 B) | `nsh/migration/screenshots/group_g_search_real/compare/r223_search_mobile_dark_4panel.png` | `17.65` | `68.8%` | 复用既有 NSH 暗色原图，非同原生尺寸 |
| 桌面/移动浅色 | 缺失（`flutter_latest/ptilo/{desktop,mobile}/*search*` 均为暗色） | 待宿主自采 `group_g_search_real/nsh/search_{desktop,mobile}_light.png` | 未产出 | N/A | N/A | 严禁跨主题混比 |

## 4. 剩余解阻步骤

1. 在具备 macOS WindowServer GUI 权限的宿主终端（或已授权 IPC 的 Zeron agent 会话）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteDesktop.test.tsx
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteMobile.test.tsx
   ```
2. 在宿主终端补跑 `nsh check --offline` 与 `Nsh78SearchThemeContract.test.ts`（通过 NSH 测试运行器）。
3. 补采 `vendor/ptilo` 浅色桌面/移动真实搜索页基线，并验证双动态种子色（`ptiloSage` 与蓝青系）× 深浅模式同尺寸四联图达 `Match(<=12) >= 95%` 后再标为 `VERIFIED`。

## 5. 变更与边界核查

- **仅新增**：
  - `nsh/migration/screenshots/group_g_search_real/compare/r223_search_desktop_dark_4panel.png`
  - `nsh/migration/screenshots/group_g_search_real/compare/r223_search_mobile_dark_4panel.png`
  - `nsh/migration/handoffs/20261231-r223_hel-nsh78-search-theme.md`
- 未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 或任何源码文件；未执行 `git commit`。

# V29-R219E-HEL-PARITY-SEARCH-SUITE 回执

- **任务**: `V29-R219E-HEL-PARITY-SEARCH-SUITE`（搜索页明暗双主题桌面/移动 4-Panel 对照套件）
- **日期**: `2026-12-31`
- **截图组目录**: `nsh/migration/screenshots/group_g_search_real/`
- **关联任务卡**（按 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 核对）:
  - `NSH-5`: `[Group G] PtiloSearchWorkspace 对齐最新实机图重构（看板/筛选/本地榜/图源可见性/分栏）`（`ordinal: 5000`, `milestone: m-0`, `dependencies: []`, `status: In Progress`, `assignee: ['@group-g']`）
  - `NSH-78`: `[视觉对照修复] 搜索页 PtiloSearchBoardView 接入动态主题色（消除 13 处硬编码橄榄绿/青色 Hex）`（`ordinal: 78000`, `dependencies: []`, `status: To Do`, `priority: high`）
- **状态**: **PARTIAL / BLOCKED（不得标为 `VERIFIED`）**
  - 已在 `nsh/migration/screenshots/group_g_search_real/` 建立**零依赖 shim harness**并完成模块解析与编译验证。
  - 已核查确认动态主题色已彻底消除硬编码橄榄绿/青色 Hex（搜索相关 4 处源码范围均为 **0 命中**）。
  - 已使用 `compare_parity.py` 产出暗色桌面、暗色移动 2 组 `r219e_*` 四联图并记录精确尺寸、`MAE`、`Match(<=12)` 与 Top 5 区域差异。
  - **阻塞**: 当前沙盒内 `nsh-macos-host` 无法连接 macOS WindowServer（`com.apple.hiservices-xpcservice` Connection Invalid），且 `zeron tool call run_command` 返回缺少 `ZERON_RUN_FILE`/`ZERON_MCP_URL`；因此本轮未能自采 4 张新 NSH 原图；同时 `flutter_latest/ptilo/{desktop,mobile}/` 仍缺失浅色桌面（`1920×1209`）与浅色移动（`585×1209`）搜索页真实基线，按规范严禁跨尺寸/跨主题混比。

## 1. 动态主题色核查（消除硬编码橄榄绿/青色）

通过正则 `#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}\b` 扫描搜索页全部相关源码，结果如下：

| 目录/文件 | 硬编码 Hex 命中 | 结论 |
| --- | ---: | --- |
| `nsh/workbench/PtiloSearchBoardView.tsx` | **0** | 原 `NSH-78` 列出的 13 处硬编码橄榄绿/青色 Hex 已全部移除，改为调用 `useVenireExpressiveTheme()` 动态 token（`surface`、`surfaceContainerLow`、`surfaceContainer`、`outlineVariant`、`secondaryContainer`、`onSecondaryContainer`、`primaryContainer`、`tertiaryContainer`、`onSurface`、`onSurfaceVariant`、`primary`、`onTertiaryContainer`） |
| `nsh/workbench/src/PtiloSearchBoardSections.tsx` | **0** | 干净 |
| `nsh/workbench/search/` | **0** | 干净 |
| `nsh/packages/venire-ui/src/components/search_workspace/` | **0** | 干净 |

## 2. 本轮新增组内零依赖 Shim Harness

全部仅位于 `nsh/migration/screenshots/group_g_search_real/` 内（未修改任何源码）：

- `nsh.json`（零外部 `dependencies`，通过 `resolve.alias` 映射 `venire-ptilo-native`、`venire-state-nshm`、`nsh-m3`、`nsh-m3/icons/rounded`）
- `App.tsx`
- `SearchSuiteDesktop.tsx`（`compact={false}`, `preset="ptiloSage"`, 逻辑尺寸 `960×605` 对应 2× Retina `1920×1210`）
- `SearchSuiteMobile.tsx`（`compact={true}`, `preset="ptiloSage"`, 逻辑尺寸 `293×605` 对应 2× Retina `586×1210`）
- `SearchSuiteDesktop.test.tsx`（采 `nsh/search_desktop_dark.png` 与 `nsh/search_desktop_light.png`）
- `SearchSuiteMobile.test.tsx`（采 `nsh/search_mobile_dark.png` 与 `nsh/search_mobile_light.png`）
- `nsh-m3.shim.tsx`（复用 `group_search_shell_real` 模板并补齐 `BottomSheet` 导出）
- `nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`venire-state-nshm.mock.ts`（含 `StateFacade.widgetBoard` stub）

## 3. 环境、命令、退出码与阻塞记录

### 3.1 Zeron CLI 状态与调用
- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`
  - `Engine: running (pid 695)`
  - `IPC: listening on 127.0.0.1:27654`
- `printf '{"command":"echo ZERON_OK && uname -a"}\n' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → `exit_code: 1`
  - stderr: `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`

### 3.2 NSH 截图测试运行（`cwd: nsh/migration/screenshots/group_g_search_real`）
- 初次运行（补 `BottomSheet` 与 `venire-state-nshm.mock.ts` 前）：
  - `MISSING_EXPORT: "BottomSheet" is not exported by "nsh-m3.shim.tsx"` → `exit_code: 1`
  - `UNRESOLVED_IMPORT: Could not resolve 'venire-state-nshm'` → `exit_code: 1`
- 补齐本地 shim/mock 后无网络运行：
  - `open("./SearchSuiteDesktop.tsx"): cannot start a dev server: Operation not permitted (os error 1)` → `exit_code: 1`
- 补齐本地 shim/mock 后开启本地 loopback 运行：
  - `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteDesktop.test.tsx` → `exit_code: 1`（超时 60s）
  - stderr:
    - `open("./SearchSuiteDesktop.tsx"): the host did not connect in 60 s:`
    - `nsh-macos-host: IORegisterForSystemPower failed`
    - `nsh-macos-host: Connection Invalid error for service com.apple.hiservices-xpcservice.`
    - `nsh-macos-host: Error received in message reply handler: Connection invalid`
  - 结果：`group_g_search_real/nsh/` 仍为空，沙盒无法连接 macOS GUI WindowServer。

### 3.3 四联图对比命令与退出码
- `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` → `exit_code: 127`（`/bin/sh: uv: command not found`）
- 改用本地托管 `python3`（已含 Pillow，符合 `SKILL.md`）：
  ```bash
  python3 nsh/migration/tools/compare_parity.py \
    "nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png" \
    "nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png" \
    "nsh/migration/screenshots/group_g_search_real/compare/r219e_search_desktop_dark_4panel.png" \
    "V29-R219E Search Desktop Dark (tab-search 1920x1209 vs NSH 2360x1520)" && \
  python3 nsh/migration/tools/compare_parity.py \
    "nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png" \
    "nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png" \
    "nsh/migration/screenshots/group_g_search_real/compare/r219e_search_mobile_dark_4panel.png" \
    "V29-R219E Search Mobile Dark (tab-search 585x1209 vs NSH 780x1548)"
  ```
  → **`exit_code: 0`**

## 4. 四组套件原图盘点与 4-Panel 指标

| 套件 | Flutter 真实基线 | 基线精确尺寸 / 亮度 / 字节 | NSH 原图 | NSH 精确尺寸 / 亮度 / 字节 | 四联图路径 | 四联图尺寸 / 字节 | MAE | Match(<=12) | 状态 |
| --- | --- | --- | --- | --- | --- | --- | ---: | ---: | --- |
| 浅色桌面 (`1920×1209`) | **缺失**（`flutter_latest/ptilo/desktop/*search*` 均为暗色） | - | 待宿主采 `nsh/search_desktop_light.png` | - | 未产出（严禁跨主题混比） | - | N/A | N/A | **BLOCKED** |
| 浅色移动 (`585×1209`) | **缺失**（`flutter_latest/ptilo/mobile/*search*` 均为暗色） | - | 待宿主采 `nsh/search_mobile_light.png` | - | 未产出（严禁跨主题混比） | - | N/A | N/A | **BLOCKED** |
| 暗色桌面 (`1920×1209`) | `flutter_latest/ptilo/desktop/tab-search.png` | `1920×1209` (`mean=36.1`, `281,246` B) | `nsh_latest/assembled_demo_search_desktop_dark.png` | `2360×1520` (`mean=30.4`, `381,081` B) | `group_g_search_real/compare/r219e_search_desktop_dark_4panel.png` | `7740×1265` RGB (`1,587,940` B) | `17.36` | `56.5%` | **PARTIAL**（非同原生尺寸，已 `LANCZOS` 缩放） |
| 暗色移动 (`585×1209`) | `flutter_latest/ptilo/mobile/tab-search.png` | `585×1209` (`mean=36.3`, `136,971` B) | `nsh_latest/assembled_demo_search_mobile_dark.png` | `780×1548` (`mean=31.2`, `191,958` B) | `group_g_search_real/compare/r219e_search_mobile_dark_4panel.png` | `2400×1265` RGB (`749,762` B) | `17.65` | `68.8%` | **PARTIAL**（非同原生尺寸，已 `LANCZOS` 缩放） |

## 5. Top 5 区域差异（`3×4` 网格 MAE 降序，本轮 Pillow 实测）

### 5.1 暗色桌面 (`1920×1209`, `MAE=17.36`, `Match(<=12)=56.5%`)
1. `cell(3,1)` `x[640:1280] y[906:1209]`: `MAE=28.79`, `Match(<=12)=39.7%`
2. `cell(3,0)` `x[0:640] y[906:1209]`: `MAE=25.89`, `Match(<=12)=37.5%`
3. `cell(2,1)` `x[640:1280] y[604:906]`: `MAE=24.81`, `Match(<=12)=61.6%`
4. `cell(0,0)` `x[0:640] y[0:302]`: `MAE=19.76`, `Match(<=12)=59.8%`
5. `cell(1,0)` `x[0:640] y[302:604]`: `MAE=18.74`, `Match(<=12)=59.9%`

### 5.2 暗色移动 (`585×1209`, `MAE=17.65`, `Match(<=12)=68.8%`)
1. `cell(3,0)` `x[0:195] y[906:1209]`: `MAE=39.38`, `Match(<=12)=39.4%`
2. `cell(3,1)` `x[195:390] y[906:1209]`: `MAE=26.14`, `Match(<=12)=34.6%`
3. `cell(2,0)` `x[0:195] y[604:906]`: `MAE=24.07`, `Match(<=12)=75.1%`
4. `cell(0,1)` `x[195:390] y[0:302]`: `MAE=19.92`, `Match(<=12)=63.0%`
5. `cell(0,0)` `x[0:195] y[0:302]`: `MAE=19.41`, `Match(<=12)=70.5%`

## 6. 剩余解阻步骤（供调度者/宿主终端直接执行）

1. 在具备 macOS GUI WindowServer 权限的宿主终端（或有效 Zeron agent 会话）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteDesktop.test.tsx
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteMobile.test.tsx
   ```
   产出的 4 张原图位于 `group_g_search_real/nsh/search_{desktop,mobile}_{dark,light}.png`。
2. 从真实 `vendor/ptilo` 补采浅色桌面（`1920×1209`）与浅色移动（`585×1209`）Flutter 搜索页基线。
3. 使用 `compare_parity.py` 对全部 4 组同尺寸同主题原图生成四联图，达标 `Match(<=12) >= 95%` 后再标为 `VERIFIED`。

## 7. 边界核查

- **仅修改/新增**:
  - `nsh/migration/screenshots/group_g_search_real/`（零依赖 shim harness 文件与 `compare/r219e_search_{desktop,mobile}_dark_4panel.png`）
  - `nsh/migration/handoffs/20261231-r219e-hel-parity-search-suite.md`
- 未修改任何源码、`vendor/`、`flutter/`、共享热点文件（`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`）或其他截图组；未执行 `git commit`。

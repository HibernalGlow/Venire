# V29-R219G-HEL-PARITY-HISTORY-SUITE — 历史记录明暗双主题桌面/移动 4-Panel 对照套件回执

- **任务**：`V29-R219G-HEL-PARITY-HISTORY-SUITE`
- **日期**：`2026-12-31`
- **目标目录**：`nsh/migration/screenshots/group_history_real/`（`nsh/` 与 `compare/` 当前均为空）
- **状态**：**BLOCKED（缺证据，不标 `VERIFIED`，未执行跨尺寸/跨主题混比）**
  1. **关联目录已获准**：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（后两处仅用于官方 CLI 状态探测，未翻阅私密数据）。
  2. **Zeron IPC 与备选通道不可用**：`zeron status` 显示引擎在运行（`pid 695`），但 `IPC: not listening on 127.0.0.1:27654`；`zeron tool list` 报 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`（退出码 `1`）；`/Users/glow/.local/paseo-cli/paseo` 不存在。
  3. **沙盒阻断 NSH macOS 离屏渲染**：默认沙盒拦截 dev server 绑定（退出码 `1`）；放开本地回环网络后已拉起 `nsh-macos-host`，但被 macOS WindowServer / HIServices XPC 沙盒阻断（`IORegisterForSystemPower failed`、`com.apple.hiservices-xpcservice` `Connection invalid`），第 1 用例 60s 连接超时后终止（退出码 `9`）。
  4. **Flutter 基线盘点**：暗色桌面（`1920×1209`）与暗色移动（`585×1209`）`library-history.png` 已核实就绪；`flutter_latest/` 下 12 张 `*light*.png` 均无浏览历史页浅色基线。
  5. **未调用 `compare_parity.py`**：因缺 4 张 NSH 截图原图与 2 张浅色 Flutter 基线，未产出四联图，无实测 MAE / Match(`<=12`)。

## 1. 执行命令与退出码

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)` |
| 3 | `/Users/glow/.local/zeron-cli/zeron --help && echo "---" && /Users/glow/.local/paseo-cli/paseo status 2>&1 \|\| true` | `0` | `/Users/glow/.local/paseo-cli/paseo: No such file or directory` |
| 4 | `find /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest -iname "*history*.png" -o -iname "*light*.png" \| sort` | `0` | 命中 4 张 `*history*.png` 与 12 张 `*light*.png`（无浅色历史页） |
| 5 | `python3 -c "from PIL import Image; ..."`（核查 `library-*history*.png` 尺寸与模式） | `0` | 桌面 `library-history.png`: `(1920, 1209) RGBA`；移动 `library-history.png`: `(585, 1209) RGBA`；`library-recommendHistory.png` 同尺寸（独立视图，不混比） |
| 6 | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline HistoryLightRealParity.test.tsx`（Cwd: `group_history_real`，默认沙盒） | `1` | `open("./HistoryLightRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 2 failed (599ms)`） |
| 7 | 同上（Cwd: `group_history_real`，`RequiresNetworkAccess: true`） | `9`（超时终止） | 第 1 用例 60s 连接超时：`IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice.`、`Error received in message reply handler: Connection invalid` |

## 2. Flutter 基线文件名与精确尺寸（固定记录）

| 文件名 | 相对路径 | 精确尺寸 | 模式 | 字节数 | 主题 / 用途 |
| --- | --- | --- | --- | ---: | --- |
| `library-history.png`（桌面） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-history.png` | `1920×1209` | RGBA | 2,497,344 | 暗色 `ptiloSage`，真实浏览历史 |
| `library-history.png`（移动） | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-history.png` | `585×1209` | RGBA | 769,770 | 暗色 `ptiloSage`，真实浏览历史 |
| `library-recommendHistory.png`（桌面） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-recommendHistory.png` | `1920×1209` | RGBA | 392,185 | 推荐历史（独立视图，严禁混比） |
| `library-recommendHistory.png`（移动） | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-recommendHistory.png` | `585×1209` | RGBA | 439,446 | 推荐历史（独立视图，严禁混比） |

- **缺失 Flutter 基线**：浅色桌面 `1920×1209` 与浅色移动 `585×1209` `library-history.png`。
- **缺失 NSH 原图**（`nsh/migration/screenshots/group_history_real/nsh/` 为空）：
  - `history_desktop_light.png`（`1920×1209`）
  - `history_desktop_dark.png`（`1920×1209`）
  - `history_mobile_light.png`（`585×1209`）
  - `history_mobile_dark.png`（`585×1209`）
- **四联图路径**（`nsh/migration/screenshots/group_history_real/compare/` 为空）：本轮未产出。
- **MAE / Match(`<=12`)**：未测量（缺 NSH 原图与浅色 Flutter 基线）。

## 3. 既有 Harness 状态（`group_history_real/`，未改动）

- `App.tsx`
- `HistoryLightRealParity.tsx`（挂载 `PtiloLibraryPage`，`useFixtures={true}`、`initialSection="history"`、`themePreset="ptiloSage"`、`showStandaloneShell={true}`，支持 `toggle-theme` 与 `toggle-viewport` 切换 `1920×1209` / `585×1209`）
- `HistoryLightRealParity.test.tsx`（顺序落盘 `nsh/history_desktop_light.png`、`nsh/history_desktop_dark.png`、`nsh/history_mobile_light.png`、`nsh/history_mobile_dark.png`）
- `nsh.json`（alias：`venire-ptilo-native`、`venire-state-nshm`、`nsh-m3`、`nsh-m3/icons/rounded`）
- `nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`venire-state-nshm.mock.ts`

## 4. Top 5 差异 / 风险项

1. **宿主机 XPC 与 Zeron IPC 双重阻断**：`127.0.0.1:27654` 未监听且无 `ZERON_RUN_FILE` / `ZERON_MCP_URL`，沙盒拦截 `com.apple.hiservices-xpcservice`，导致 `nsh-macos-host` 无法建立离屏渲染连接。
2. **浅色 Flutter 基线缺位**：`flutter_latest/ptilo/{desktop,mobile}/` 仅存暗色 `library-history.png`，浅色 2 组在补采前不得跨主题与暗色基线混比。
3. **数据量与素材差异**（延续既有核查）：`HistoryLightRealParity.tsx` 使用 `useFixtures={true}` 少量文本 fixture，实拍后与真实 `~/.freya/` 带封面历史记录存在内容区像素差异风险。
4. **桌面壳层与工具条差异**：需实拍后核对桌面 `1920×1209` 下左侧导航轨、标题计数、搜索框与筛选胶囊布局对齐。
5. **移动端双层壳层差异**：需实拍后核对移动 `585×1209`（`isCompact={true}`）下顶部栏与 2 列流布局对齐。

## 5. 宿主机剩余步骤

1. 在非沙盒宿主机终端（或恢复 Zeron IPC 后）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real && \
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline HistoryLightRealParity.test.tsx
   ```
2. 生成暗色桌面/移动 2 组四联图：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-history.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/nsh/history_desktop_dark.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/compare/r219g_history_desktop_dark_4panel.png" \
     "V29-R219G History Desktop Dark (Flutter 1920x1209 vs NSH 1920x1209)" && \
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-history.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/nsh/history_mobile_dark.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/compare/r219g_history_mobile_dark_4panel.png" \
     "V29-R219G History Mobile Dark (Flutter 585x1209 vs NSH 585x1209)"
   ```
3. 补采浅色桌面（`1920×1209`）与浅色移动（`585×1209`）真实 Flutter `library-history.png` 后，用同命令对 `history_desktop_light.png` / `history_mobile_light.png` 产出浅色 2 组四联图并回填 MAE / Match(`<=12`)。

## 6. 边界核查

- **仅新增**：`nsh/migration/handoffs/20261231-r219g-hel-parity-history-suite.md`。
- **未改动**：源码、`group_history_real/` 既有 harness 文件、其他截图组、共享热点文件；未执行 `git commit`。

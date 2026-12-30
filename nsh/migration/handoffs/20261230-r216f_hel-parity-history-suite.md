# V29-R216F-HEL-PARITY-HISTORY-SUITE — 浏览历史明暗双主题 4-Panel 套件真实截图与对照回执

- **任务**：`V29-R216F-HEL-PARITY-HISTORY-SUITE`（浏览历史明暗双主题 4-Panel 套件真实截图与 4-Panel 对照）
- **日期**：`2026-12-30`
- **目标目录**：`nsh/migration/screenshots/group_history_real/`（复用既有零依赖 shim harness，`nsh/` 与 `compare/` 当前为空）
- **状态**：**BLOCKED（缺证据，不标 `VERIFIED`，未产出伪造或跨尺寸/跨主题混比四联图）**
  1. **关联目录已获准**：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（仅用于官方 CLI，未翻阅私密数据）。
  2. **Flutter 暗色基线已核实就绪，浅色基线缺失**：`flutter_latest/ptilo/{desktop,mobile}/library-history.png` 均为暗色 `ptiloSage` 真实截图（桌面 `1920×1209` RGBA，移动 `585×1209` RGBA）；`flutter_latest/` 下 12 张 `*light*.png` 均无浏览历史页浅色基线。
  3. **缺 NSH 浏览历史原图**：全量检索 `nsh/migration/screenshots/` 下 `*history*.png` 仅命中 4 张 Flutter 基线，0 张 NSH 截图。
  4. **Zeron IPC 与 macOS 沙盒 XPC 双重阻断自采**：
     - `zeron status` 显示引擎运行（`pid 695`），但 `IPC: not listening on 127.0.0.1:27654`。
     - `zeron tool list` 失败：`could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)`（退出码 `1`）。
     - 沙盒默认模式跑 `nsh test --target macos --offline HistoryLightRealParity.test.tsx` 报 `cannot start a dev server: Operation not permitted (os error 1)`（退出码 `1`）。
     - 开启本地回环网络权限后重试已越过 dev server 绑定并拉起 `nsh-macos-host`，但因沙盒阻断 macOS WindowServer / HIServices XPC，60s 超时失败（`IORegisterForSystemPower failed`、`com.apple.hiservices-xpcservice` `Connection invalid`），已终止进程（退出码 `9`）。
  5. **未调用 `compare_parity.py`**：因缺 4 张 NSH 历史原图及 2 张浅色 Flutter 基线，未生成四联图；无 MAE / Match(`<=12`) 实测值。

## 1. 执行命令与退出码

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `/Users/glow/.local/zeron-cli/zeron --help` | `0` | 确认支持 `mcp` / `tool`（依赖 `ZERON_RUN_FILE` 或 `ZERON_MCP_URL` + token） |
| 3 | `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/.../run): No such file or directory (os error 2)` |
| 4 | `uv run --no-project --with pillow python -c "..."`（核查 `flutter_latest/ptilo/*/library-*history*.png` 尺寸） | `0` | 桌面 `library-history.png`: `(1920, 1209) RGBA`；移动 `library-history.png`: `(585, 1209) RGBA`；`library-recommendHistory.png` 同尺寸（独立视图，不混比） |
| 5 | `find /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots -iname "*history*.png" \| sort` | `0` | 仅 4 张 Flutter 基线 PNG，0 张 NSH PNG |
| 6 | `find /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest -iname "*light*.png" \| sort` | `0` | 共 12 张浅色基线，无浏览历史页 |
| 7 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline HistoryLightRealParity.test.tsx`（Cwd: `group_history_real`，默认沙盒） | `1` | `open("./HistoryLightRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 2 failed (476ms)`） |
| 8 | 同上（Cwd: `group_history_real`，`RequiresNetworkAccess: true`） | `9`（超时终止） | 第 1 用例 60s 连接超时：`IORegisterForSystemPower failed`、`Error received in message reply handler: Connection invalid`、`Connection Invalid error for service com.apple.hiservices-xpcservice.` |

## 2. Flutter 基线文件与精确尺寸（固定记录）

| 文件名 | 相对路径 | 精确尺寸 | 模式 | 字节数 | 主题 / 状态 |
| --- | --- | --- | --- | ---: | --- |
| `library-history.png`（桌面） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-history.png` | `1920×1209` | RGBA | 2,497,344 | 暗色 `ptiloSage`，真实浏览历史（187） |
| `library-history.png`（移动） | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-history.png` | `585×1209` | RGBA | 769,770 | 暗色 `ptiloSage`，真实浏览历史（187） |
| `library-recommendHistory.png`（桌面） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-recommendHistory.png` | `1920×1209` | RGBA | 392,185 | 推荐历史（独立视图，不混比） |
| `library-recommendHistory.png`（移动） | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-recommendHistory.png` | `585×1209` | RGBA | 439,446 | 推荐历史（独立视图，不混比） |

- **缺失 Flutter 基线**：浅色桌面 `1920×1209` 与浅色移动 `585×1209` 浏览历史基线（待补采）。
- **缺失 NSH 原图**（`nsh/migration/screenshots/group_history_real/nsh/`）：
  - `history_desktop_light.png`（目标 `1920×1209`）
  - `history_desktop_dark.png`（目标 `1920×1209`）
  - `history_mobile_light.png`（目标 `585×1209`）
  - `history_mobile_dark.png`（目标 `585×1209`）
- **四联图路径**（`nsh/migration/screenshots/group_history_real/compare/`）：本轮未产出（无 `compare_parity.py` 执行）。
- **MAE / Match(`<=12`)**：待 4 组同尺寸原图就绪后测量。

## 3. 既有 Harness 状态（`group_history_real/`，可直接复用）

- `App.tsx`
- `HistoryLightRealParity.tsx`（挂载真实 `PtiloLibraryPage`，`useFixtures={true}`、`initialSection="history"`、`themePreset="ptiloSage"`、`showStandaloneShell={true}`，含 `toggle-theme` 与 `toggle-viewport` 切换桌面 `1920×1209` / 移动 `585×1209` 与浅/暗双主题）
- `HistoryLightRealParity.test.tsx`（顺序产出 `nsh/history_desktop_light.png`、`nsh/history_desktop_dark.png`、`nsh/history_mobile_light.png`、`nsh/history_mobile_dark.png`）
- `nsh.json`（alias：`venire-ptilo-native`、`venire-state-nshm`、`nsh-m3`、`nsh-m3/icons/rounded`）
- `nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`venire-state-nshm.mock.ts`

## 4. Top 5 差异 / 风险项

1. **宿主机 XPC 与 Zeron IPC 阻断**：当前环境无法连接 `127.0.0.1:27654` / `ZERON_RUN_FILE`，且沙盒拦截 `com.apple.hiservices-xpcservice`，导致 `nsh-macos-host` 无法完成离屏渲染落盘。
2. **浅色 Flutter 基线缺位**：`flutter_latest/ptilo/{desktop,mobile}/` 仅存暗色 `library-history.png`，缺浅色桌面 `1920×1209` 与浅色移动 `585×1209` 基线；完成暗色对照后，浅色 2 组仍需补采 Flutter 基线方可出合法 4-Panel。
3. **数据量与封面素材差异**（延续 `r215f`/`r215i` 核查）：Flutter 真实基线展示 `~/.freya/` 下 187 条含插画封面的浏览历史记录，而 `useFixtures={true}` 仅提供少量文本 fixture，实拍后内容区像素差异预计偏高。
4. **桌面壳层与工具条布局差异**：Flutter 桌面基线包含左侧紧凑导航轨与双行工具条（返回+徽标+`浏览历史 (187)`、搜索框+`Pixiv` 筛选胶囊+排序/视图/刷新/清空），需在实拍原图产出后逐像素核对。
5. **移动端双层壳层差异**：Flutter 移动基线顶部同时包含「收藏」壳层栏与「浏览历史 (187)」工具栏及 2 列瀑布流，需确认 `isCompact={true}` 下的实际渲染对齐情况。

## 5. 宿主机剩余可执行步骤

1. 在非沙盒宿主机终端（或恢复 Zeron IPC 后）运行既有测试脚本自采 4 张 NSH 原图：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real && \
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline HistoryLightRealParity.test.tsx
   ```
2. 用暗色 Flutter 基线生成暗色桌面/移动 2 组 4-Panel：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-history.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/nsh/history_desktop_dark.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/compare/r216f_history_desktop_dark_4panel.png" \
     "V29-R216F History Desktop Dark (Flutter 1920x1209 vs NSH 1920x1209)" && \
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-history.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/nsh/history_mobile_dark.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/compare/r216f_history_mobile_dark_4panel.png" \
     "V29-R216F History Mobile Dark (Flutter 585x1209 vs NSH 585x1209)"
   ```
3. 补采浅色桌面（`1920×1209`）与浅色移动（`585×1209`）真实 Flutter `library-history.png` 基线后，用同命令对 `history_desktop_light.png` 与 `history_mobile_light.png` 产出浅色 2 组 4-Panel（`r216f_history_desktop_light_4panel.png`、`r216f_history_mobile_light_4panel.png`）并记录 MAE / Match(`<=12`)。

## 6. 边界核查

- **仅新增**：本回执 `nsh/migration/handoffs/20261230-r216f_hel-parity-history-suite.md`。
- **未修改**：源码、`vendor/`、`.nsh/`、既有 `group_history_real/` harness 文件、其他截图组、共享热点文件（`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`）；未执行 `git commit`。

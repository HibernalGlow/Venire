# Handoff: [V29-R237Y-HEL-NSH-35] P0 集成验证增量闭环与四联图复核

- **From**: `@group-integration`
- **To**: `@coordinator`
- **Task**: `NSH-35`（`[P0][集成验证] 瀑布流 + Connected Group + 顶部自定义 + 设置联动真实页面桌面与移动端验收`，`ordinal: 35000`）
- **Card Path**: `backlog/tasks/nsh-35 - P0-集成验证-瀑布流分组顶部自定义与设置联动真实页面桌面移动端验收.md`
- **Dependencies**: `NSH-14`、`NSH-33`、`NSH-34`、`NSH-13`、`NSH-32`
- **Unique Marker**: `V29-R237Y-HEL-NSH-35`
- **Date**: `2026-12-31T09:38:00+09:00`
- **Status**: `PARTIAL` / 保持 `In Progress`（受 Zeron IPC / `cargo` 沙箱权限阻塞，且缺真实同尺寸同主题 `App.tsx` NSH 截图与 `nsh test` 退出码 `0`，不得宣称 `VERIFIED`）

## 1. 写域与合规核对

- 主动申请并获批关联目录：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（后两处仅用于官方 CLI `status`）。
- 仅追加本独立交接文件及独立隔离输出目录 `nsh/migration/screenshots/group_integration/r237y_hel_nsh35/`。
- 未改动 `nsh/workbench/App.tsx`（实测 `555` 行，符合 `<= 600` 行要求）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`、未重启应用、未修改系统设置。

## 2. 执行命令、退出码与阻塞定位

### 2.1 Zeron CLI 状态与 MCP 探测
- 命令：`/Users/glow/.local/zeron-cli/zeron status`
- 退出码：`0`
- 输出摘要：`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
- MCP 调用：`custom_local_mcp__zeron:whoami`、`custom_local_mcp__zeron:list_devices`
- 报错：`Error: no Zeron engine reachable at ws://127.0.0.1:27654 (transport: ws://127.0.0.1:27654 rejected the IPC token (401 Unauthorized)) — is Zeron running?`

### 2.2 NSH 离线契约测试（阻塞）
- 命令：
  ```bash
  export PATH="/Users/glow/.cargo/bin:/Users/glow/.nsh/bin:/Users/glow/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh35IntegrationContracts.test.tsx
  ```
- 退出码：`1`
- 错误：`error run cargo metadata: No such file or directory (os error 2)`
- 工具链探测：
  - `nsh --version` → `nsh 0.11.1 (9b9260c)`
  - `ls -la /Users/glow/.cargo/bin` → `Operation not permitted`
  - `ls -la /Users/glow/.local/share/mise/shims` → `Operation not permitted`
  - `/opt/homebrew/bin/uv` 可用，成功执行 Python Pillow 四联图脚本。

## 3. 四联图对比实测（独立目录 `r237y_hel_nsh35`）

- 执行命令：`/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>`
- 退出码：`0`
- 输出目录：`nsh/migration/screenshots/group_integration/r237y_hel_nsh35/`

| 模块与端 | Flutter 原图 (尺寸) | NSH 原图 (尺寸) | 四联图输出 | MAE | Match(<=12) | 差异说明 |
| :--- | :--- | :--- | :--- | ---: | ---: | :--- |
| TopCustom 桌面 | `group_p0_topcustom/flutter/desktop.png` (`1920x1210`) | `group_p0_topcustom/nsh/topcustom_desktop_r6.png` (`1920x1210`) | `nsh35_topcustom_desktop_4panel.png` | `7.00` | `91.0%` | 距 `95%` 差 `4.0pp`，待重采真实 `App.tsx` |
| TopCustom 移动 | `group_p0_topcustom/flutter/mobile.png` (`586x1210`) | `group_p0_topcustom/nsh/topcustom_mobile_r6.png` (`586x1210`) | `nsh35_topcustom_mobile_4panel.png` | `22.28` | `66.1%` | 折行/截断差异与 Flutter 基线溢出，待重采 |
| Masonry 桌面 | `flutter_latest/ptilo/desktop/tab-recommend.png` (`1920x1209`) | `group_p0_masonry/nsh/masonry_desktop.png` (`2440x1956`) | `nsh35_masonry_desktop_4panel.png` | `85.73` | `10.9%` | 隔离 harness 与真实 `tab-recommend` 尺寸/内容不同 |
| Masonry 移动 | `flutter_latest/ptilo/mobile/tab-recommend.png` (`585x1209`) | `group_p0_masonry/nsh/masonry_mobile.png` (`1250x1956`) | `nsh35_masonry_mobile_4panel.png` | `80.06` | `14.0%` | 同上 |
| Settings 桌面 | `flutter_latest/ptilo/desktop/settings-cards.png` (`1920x1209`) | `group_p0_settings/nsh/settings_desktop.png` (`1920x1800`) | `nsh35_settings_desktop_4panel.png` | `209.02` | `0.3%` | 隔离 harness 与真实 `settings-cards` 尺寸/主题状态不同 |
| Settings 移动 | `flutter_latest/ptilo/mobile/settings-cards.png` (`585x1209`) | `group_p0_settings/nsh/settings_mobile.png` (`780x1688`) | `nsh35_settings_mobile_4panel.png` | `30.34` | `45.3%` | 同上 |

补充尺寸核对：`group_p0_connected/r3/nsh_connected_desktop.png` 为 `1920x1210` (RGBA)，`group_p0_connected/r3/nsh_connected_mobile.png` 为 `586x1210` (RGBA)。

## 4. `App.tsx` 真实接线核查

- `nsh/workbench/App.tsx`（`555` 行）仍存在以下未闭环项：
  1. 第 `275-277` 行：`void topBarOverflowOpen;`、`void pageTitle;`、`void actions;`，顶栏计算结果未直接渲染到壳层。
  2. `nsh/workbench/src/` 与 `nsh/workbench/App.tsx` 中未检索到 `ConnectedButtonGroup` 直接引用。

## 5. 剩余步骤（达标 `VERIFIED` 前置条件）

1. 在具备可用 `cargo` 与有效 Zeron IPC token（非 `401` / 监听 `127.0.0.1:27654`）的宿主机终端执行：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh35IntegrationContracts.test.tsx
   ```
2. 由单一 `App.tsx` owner 补齐顶栏 `actions`/`pageTitle` 与 `ConnectedButtonGroup` 真实页面接线（保持 `App.tsx <= 600` 行，复用 `nsh-m3 0.3.3`）。
3. 采集真实 `App.tsx` 桌面 `1920×1209` 与移动 `585×1209` 同主题同状态 NSH 截图，与 `flutter_latest/ptilo/{desktop,mobile}/` 原图重新运行 `compare_parity.py`，确认均达到 `Match(<=12) >= 95%` 后再将 `NSH-35` 标为 `VERIFIED`。

# 20261231-r219f-hel-parity-following-shell

- **Task**: `【V29-R219F-HEL-PARITY-FOLLOWING-SHELL】关注动态页完整壳层明暗双主题 4-Panel 对照套件`
- **Cards**:
  - `NSH-79` — `[视觉对照修复] 关注动态页顶栏/筛选栏与 Flutter 原版对齐`
  - `NSH-38` — `[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比`
- **Status**: `BLOCKED`（已修复 `group_following_shell_real/` 缺失的 `venire-state-nshm` shim 别名；但沙箱内 Zeron IPC `127.0.0.1:27654` 未监听、`nsh-macos-host` 无法连接 macOS WindowServer/XPC（60s 超时），且 `flutter_latest/ptilo/` 缺少浅色 `following` 基线。缺 4 组同尺寸同主题真实 NSH 新截图与四联图证据，**不得标为 `VERIFIED`**）
- **Write Scope**:
  - `nsh/migration/screenshots/group_following_shell_real/nsh.json`（补充 `"venire-state-nshm": "./venire-state-nshm.mock.ts"` 别名）
  - `nsh/migration/screenshots/group_following_shell_real/venire-state-nshm.mock.ts`（自 `group_following_light_real/venire-state-nshm.mock.ts` 复制）
  - `nsh/migration/handoffs/20261231-r219f-hel-parity-following-shell.md`（本回执）
  - 未修改任何源码、`vendor/`、`flutter/`、`nsh/packages/` 或共享热点文件，未执行 `git commit`。

## 1. 本轮执行命令、退出码与结果

| 检查项 | 命令 | 退出码 | 结果 / 错误摘要 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron 工具列表 | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1; echo "EXIT=$?"` | `0`（内层 `EXIT=1`） | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| 工具可用性检查 | `which uv python3 cargo 2>&1; ls -la /Users/glow/.local/bin/uv /opt/homebrew/bin/uv 2>&1 \|\| true` | `0` | `python3` 为托管运行时；`uv` 位于 `/opt/homebrew/bin/uv`（未在默认 PATH）；`/Users/glow/.local/bin/uv: Operation not permitted` |
| 基线与现有截图盘点 | `python3 - << 'EOF' ...`（`PIL.Image`） | `0` | 核验全部基线与现有 `group_following_shell_real/` 截图尺寸（见第 2 节） |
| 补齐 mock | `cp ../group_following_light_real/venire-state-nshm.mock.ts ./venire-state-nshm.mock.ts` | `0` | 写入 `152 bytes` |
| NSH 截图（修复别名前，无网） | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingShellRealParity.test.tsx 2>&1` | `1` | `[UNRESOLVED_IMPORT] Could not resolve 'venire-state-nshm'` |
| NSH 截图（修复别名后，无网） | 同上 | `1` | `open("./FollowingShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| NSH 截图（修复别名后，允许本地端口监听） | 同上（`RequiresNetworkAccess: true`） | `1` | 60s 超时：`the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice. / Error received in message reply handler: Connection invalid` |

## 2. 精确 Flutter 基线与现有 NSH 截图盘点（严禁跨尺寸/跨主题混比）

### Flutter 基线（`nsh/migration/screenshots/flutter_latest/ptilo/`）
| 主题/端 | 文件路径 | 尺寸 | 模式 / 大小 | 说明 |
| --- | --- | --- | --- | --- |
| 暗色桌面 | `flutter_latest/ptilo/desktop/discover-following.png` | `1920×1209` | `RGBA` / `5799660B` | 主基线 |
| 暗色桌面 | `flutter_latest/ptilo/desktop/tab-following.png` | `1920×1209` | `RGBA` / `2074372B` | Tab 对照参考 |
| 暗色移动 | `flutter_latest/ptilo/mobile/discover-following.png` | `585×1209` | `RGBA` / `1511463B` | 主基线 |
| 暗色移动 | `flutter_latest/ptilo/mobile/tab-following.png` | `585×1209` | `RGBA` / `568575B` | Tab 对照参考 |
| 浅色桌面 | **缺失** | 目标 `1920×1209` | — | `flutter_latest/ptilo/` 下无浅色 `following` PNG |
| 浅色移动 | **缺失** | 目标 `585×1209` | — | `flutter_latest/ptilo/` 下无浅色 `following` PNG |

### `group_following_shell_real/` 现有文件
- `nsh/following_shell_dark.png`: `2560×1600` (`RGBA`, `2338985B`) — 来自 `1280×800` @2×，与 Flutter 基线 `1920×1209` / `585×1209` 尺寸不一致，**未强行混比**。
- `nsh/following_shell_light.png`: `2560×1600` (`RGBA`, `2343601B`) — 同上，且无浅色 Flutter 基线，**未强行混比**。
- `compare/` 仅存历史合成图（本轮未重跑）：
  - `following_dark_4panel.png`: `7740×1265` (`RGB`, `6327119B`)
  - `r215g_following_dark_desktop_1920x1209_4panel.png`: `7740×1265` (`RGB`, `6402903B`)
  - `r215g_following_dark_mobile_585x1209_4panel.png`: `2400×1265` (`RGB`, `2282906B`)

### 4 组套件完成状态
| 套件项 | 目标尺寸 | Flutter 基线 | NSH 原图 | 四联图 / MAE / Match(<=12) / Top 5 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 浅色桌面 | `1920×1209` | 缺失 | 缺失（WindowServer 超时） | 未生成 | `BLOCKED` |
| 浅色移动 | `585×1209` | 缺失 | 缺失（WindowServer 超时） | 未生成 | `BLOCKED` |
| 暗色桌面 | `1920×1209` | `flutter_latest/ptilo/desktop/discover-following.png` | 仅存 `2560×1600` 旧图（尺寸不匹配） | 未重跑 | `BLOCKED` |
| 暗色移动 | `585×1209` | `flutter_latest/ptilo/mobile/discover-following.png` | 缺失 | 未重跑 | `BLOCKED` |

## 3. 顶栏筛选栏与 `cards.*` 生效核查（代码级）

- `nsh/workbench/src/freyaSharedStorePersistence.ts` 已完整读取并持久化 `cards.cardCornerRadiusDp`、`cards.cardGridSpacingDp`、`cards.feedLayoutMode`、`cards.cardAspectMode`、`cards.cardInfoStyle`、`cards.densityOffset`、`cards.cardMinWidthDp`、`cards.cardShowTags`、`cards.cardTagDisplayMode`、`cards.cardShowAiBadge`、`cards.cardCompactBookmarkCount`、`cards.masonryMultiImageCarousel`、`cards.masonryHorizontalMode`、`cards.masonrySwipeStepScroll`。
- `nsh/workbench/pages/PtiloFollowingPage.tsx:372` 读取 `cards.recommendedArtistPreviewCount`（默认 `6`）。
- **像素级核验**：因真实截图采集受 macOS WindowServer/XPC 沙箱阻塞，待宿主机终端或 Zeron IPC 恢复后复核。

## 4. 剩余步骤

1. 在可连接 macOS WindowServer 的宿主机终端（或恢复 Zeron IPC `127.0.0.1:27654` 后），为 `group_following_shell_real/` 准备精确匹配 `1920×1209` 与 `585×1209` 视口的 4 组测试入口并运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_following_shell_real
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingShellRealParity.test.tsx
   ```
2. 补齐 `flutter_latest/ptilo/desktop/`（`1920×1209`）与 `flutter_latest/ptilo/mobile/`（`585×1209`）浅色 `discover-following` Flutter 基线。
3. 使用 `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 生成 4 组同尺寸同主题四联图，补齐实测 `MAE`、`Match(<=12)`、Top 5 差异及顶栏筛选栏与瀑布流 `cards.*` 像素级验证结果。

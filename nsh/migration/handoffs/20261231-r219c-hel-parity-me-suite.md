# V29-R219C-HEL-PARITY-ME-SUITE 回执（`group_me_shell_real`）

- **任务 ID**：`V29-R219C-HEL-PARITY-ME-SUITE`
- **日期**：2026-12-31（`01:58 +09:00`）
- **状态**：`BLOCKED`（**NOT VERIFIED**）
  - 阻塞 1：`zeron tool call run_command --stdin` 返回 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`（非 Zeron agent session）。
  - 阻塞 2：`client:run_command` 沙盒内执行 `nsh test --target macos --offline MeSuiteR216b.test.tsx` 无法连接 macOS WindowServer / HIServices XPC，60s 超时退出码 `9`。
  - 阻塞 3：`uv run --no-project --with pillow python` 在沙盒内因 DNS 受阻无法拉取 Pillow（退出码 `2`）；改用内置托管 `python3`（已含 Pillow）完成基线与既有产物核验。
  - 阻塞 4：`nsh/migration/screenshots/flutter_latest/ptilo/` 下缺失浅色主题 `tab-me` 桌面 (`1920x1209`) 与移动 (`585x1209`) Flutter 基线，严禁跨主题/跨尺寸混比。
- **截图组目录**：`nsh/migration/screenshots/group_me_shell_real/`
- **边界遵守**：仅核查 `group_me_shell_real/` 与 `flutter_latest/` 并新增本回执 `nsh/migration/handoffs/20261231-r219c-hel-parity-me-suite.md`；未碰任何源码、`vendor/`、`.nsh/` 或既有 PNG，未执行 `git commit`。

## 1. 本轮实测命令与退出码

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| 关联目录 | `client:connect_folders` (`/Users/glow/Base/Code/Freya/Venire`, `/Users/glow/.local/zeron-cli`, `/Users/glow/.zeron`) | 成功 | 三处均返回 `NEWLY_CONNECTED` |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| Zeron 终端调用 | `echo '{"command":"echo ZERON_OK && uname -a"}' \| /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（`RequiresNetworkAccess: true`） | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use \`zeron mcp list\` to manage configured servers)` |
| 工具链路径探测 | `export PATH="/opt/homebrew/bin:/opt/homebrew/opt/rustup/bin:$HOME/.local/bin:$HOME/.cargo/bin:$PATH"; which uv python3 flutter dart cargo mise` | `0` | 全部位于 `/opt/homebrew/bin/` 及 `/opt/homebrew/opt/rustup/bin/cargo` |
| NSH 截图测试 | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MeSuiteR216b.test.tsx`（`RequiresNetworkAccess: true`，cwd=`group_me_shell_real/`） | `9`（超时后终止） | 桌面用例 60s 内失败：`open("./MeSuiteR216b.tsx"): the host did not connect in 60 s`；`IORegisterForSystemPower failed`；`Connection Invalid error for service com.apple.hiservices-xpcservice.`；`Error received in message reply handler: Connection invalid` |
| `uv` + Pillow 探测 | `uv run --no-project --with pillow python -c "..."` | `2` | 沙盒 DNS 受阻：`Failed to fetch: https://pypi.org/simple/pillow/` / `failed to lookup address information` |
| 基线尺寸与极性核查 | `python3 - << 'EOF' ... EOF`（内置托管 Python + Pillow） | `0` | 核实 `tab-me` / `me-edit` 均为 `DARK`；`flutter_latest/` 下 12 张 `*light*.png` 均非 `me` 页面；`nsh/r216b/` 与 `compare/r216b/` 为空 |
| 既有截图参考复算 | `python3 - << 'EOF' ... EOF`（Pillow，未覆盖既有文件） | `0` | `me_shell_dark.png` (`2560x1600`) 缩放至 `1920x1209` vs `tab-me.png` -> `MAE=32.06`, `Match(<=12)=51.43%`；`me_shell_light.png` 顶栏 RGB `(238.8, 240.6, 230.0)`、中段 RGB `(228.7, 232.5, 218.6)`、Hero 中心 RGB `(109.8, 112.9, 103.2)` |
| `compare_parity.py` 4-Panel | **未执行** | `N/A` | 本轮 4 张新 NSH 实图未能采集，且浅色 Flutter `tab-me` 基线缺失 |

## 2. 精确 Flutter 基线与组内既有产物

### Flutter 基线（`nsh/migration/screenshots/flutter_latest/ptilo/`）
- `desktop/tab-me.png`：`1920x1209`, `606,624 B`, `lum=52.0`, **DARK**
- `mobile/tab-me.png`：`585x1209`, `281,512 B`, `lum=62.1`, **DARK**
- `desktop/me-edit.png`：`1920x1209`, `1,310,072 B`, `lum=53.6`, **DARK**
- `mobile/me-edit.png`：`585x1209`, `280,263 B`, `lum=48.1`, **DARK**
- **缺失**：`flutter_latest/` 下全部 12 张 `*light*.png` 仅覆盖 `detail`、`feed_cards`、`local_ranking`、`search`、`topbar`、`bubbles`、`sidebar`，**无任何浅色 `tab-me` 桌面或移动基线**。

### 组内既有产物（`nsh/migration/screenshots/group_me_shell_real/`）
- `nsh/me_shell_dark.png`：`2560x1600`, `436,332 B`, `lum=33.6`, **DARK**
- `nsh/me_shell_light.png`：`2560x1600`, `435,489 B`, `lum=224.3`, **LIGHT**
- `compare/me_dark_4panel.png`：`7740x1265`, `2,095,123 B`, `lum=38.9`, **DARK**
- `compare/me_dark_desktop_existing_4panel.png`：`7740x1265`, `2,096,217 B`, `lum=38.9`, **DARK**
- `nsh/r216b/`：`[]`（空）
- `compare/r216b/`：`[]`（空）
- 已就绪零依赖 harness：`MeSuiteR216b.tsx`、`MeSuiteR216b.test.tsx`、`nsh.json`（仅 `resolve.alias` 本地 shim，无外部 `dependencies`）

## 3. 四组目标矩阵与指标

| 组别 | 目标尺寸（逻辑 -> 物理） | Flutter 基线 | NSH 原图路径 | 四联图路径 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- | --- |
| 浅色桌面 | `960x605` -> `1920x1210` | **缺失**（需独立命名补采，不覆盖暗色基线） | `nsh/r216b/me_light_desktop_960x605.png`（未生成） | `compare/r216b/me_light_desktop_4panel.png`（未生成） | `N/A` | `N/A` |
| 浅色移动 | `293x605` -> `586x1210` | **缺失**（需独立命名补采，不覆盖暗色基线） | `nsh/r216b/me_light_mobile_293x605.png`（未生成） | `compare/r216b/me_light_mobile_4panel.png`（未生成） | `N/A` | `N/A` |
| 暗色桌面 | `960x605` -> `1920x1210` | `flutter_latest/ptilo/desktop/tab-me.png` (`1920x1209`, DARK) | `nsh/r216b/me_dark_desktop_960x605.png`（未生成） | `compare/r216b/me_dark_desktop_4panel.png`（未生成） | `N/A` | `N/A` |
| 暗色移动 | `293x605` -> `586x1210` | `flutter_latest/ptilo/mobile/tab-me.png` (`585x1209`, DARK) | `nsh/r216b/me_dark_mobile_293x605.png`（未生成） | `compare/r216b/me_dark_mobile_4panel.png`（未生成） | `N/A` | `N/A` |

> **历史参考（跨尺寸，非本轮同尺寸结论）**：既有 `nsh/me_shell_dark.png` (`2560x1600`) 缩放至 `1920x1209` 对比 `flutter_latest/ptilo/desktop/tab-me.png` (`1920x1209`) -> `MAE=32.06`, `Match(<=12)=51.43%`。

## 4. Top 5 差异（基于既有产物实测与 R219B 源码核查状态）

1. **浅色模式 Account Hero 卡片深底缺陷（既有 `me_shell_light.png`）**：顶栏 RGB `(238.8, 240.6, 230.0)`、中段 RGB `(228.7, 232.5, 218.6)` 为浅色，但 Hero 中心均值仅 `(109.8, 112.9, 103.2)`；`20261231-r219b-hel-clean-me.md` 已确认源码 `PtiloMeAccountHeader.tsx` 使用 `containerColor="surfaceContainerLow"`，需在无沙盒重拍后核实是否已随最新 `nsh-m3` / token 改动消除。
2. **顶部下载进度条与状态徽章导致纵向整体下移**：NSH 在 4 个快捷统计卡下方多出全局下载进度条与状态摘要，使 `我的工作台` 以下区域相对 Flutter 基线整体下移。
3. **独立 Harness 缺少桌面左侧 Navigation Rail**：`MeSuiteR216b.tsx` 仅挂载 `PtiloMePage` 主体，未包含 Flutter 桌面端左侧壳层导航栏。
4. **Mock 数据与真实缓存缩略图差异**：Flutter 基线展示真实账户统计与 3 张作品缩略图；NSH 为 mock 账户与空缓存预览态。
5. **既有实图分辨率错配**：既有 `nsh/me_shell_*.png` 为 `2560x1600`，与 `flutter_latest/ptilo/desktop/tab-me.png` (`1920x1209`) 不一致；且缺少 `585x1209` 移动版 NSH 实图。

## 5. 解除阻塞的剩余步骤

1. 在具备 macOS GUI / WindowServer 权限的无沙盒终端（或有效 Zeron agent session）运行 4 组真实 NSH 截图：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MeSuiteR216b.test.tsx
   ```
2. 采集暗色桌面与移动四联图：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     "nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png" \
     "nsh/migration/screenshots/group_me_shell_real/nsh/r216b/me_dark_desktop_960x605.png" \
     "nsh/migration/screenshots/group_me_shell_real/compare/r216b/me_dark_desktop_4panel.png" \
     "R219C Me Dark Desktop (1920x1209)"
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     "nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png" \
     "nsh/migration/screenshots/group_me_shell_real/nsh/r216b/me_dark_mobile_293x605.png" \
     "nsh/migration/screenshots/group_me_shell_real/compare/r216b/me_dark_mobile_4panel.png" \
     "R219C Me Dark Mobile (585x1209)"
   ```
3. 以独立浅色命名（如 `tab-me-light.png`，不覆盖暗色 `tab-me.png`）补采 Flutter 浅色桌面 (`1920x1209`) 与移动 (`585x1209`) 基线，随后补跑浅色两组 `compare_parity.py` 四联图并回填 `MAE` / `Match(<=12)` 后再更新为 `VERIFIED`。

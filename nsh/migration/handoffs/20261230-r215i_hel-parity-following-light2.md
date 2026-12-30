# V29-R215I-HEL-PARITY-FOLLOWING-LIGHT2 回执

- **日期**：2026-12-30
- **任务**：`V29-R215I-HEL-PARITY-FOLLOWING-LIGHT2`（关注动态页浅色二轮真实截图与 4-Panel 对照）
- **状态**：`BLOCKED`（**NOT VERIFIED** — 仍缺同极性浅色真实 Flutter Following 基线与 NSH 移动端浅色实图；已在新建的独立目录 `group_following_light_real/` 备齐零依赖 shim harness 并完成 `nsh test` 实测，但受限于当前会话无可用 WindowServer/HIServices XPC 及 Zeron IPC 未监听，未产出假 4-Panel）
- **目标截图组目录**：`nsh/migration/screenshots/group_following_light_real/`（本轮新建独立 harness 目录，未覆盖 `group_following_shell_real/`、`r213d_hel_nsh79_following_topbar/` 或 `r54_neon_nsh38_parity_pass/`）
- **边界遵守**：仅新增 `nsh/migration/screenshots/group_following_light_real/` 与本回执 `nsh/migration/handoffs/20261230-r215i_hel-parity-following-light2.md`；未改动任何源码、`vendor/`、`flutter/`、`.nsh/`（既有目录）、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未提交。

## 1. 命令与退出码记录

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| 基线与历史原图扫描 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | `flutter_latest/` 下仍无任何浅色 Following 基线（全部 5 张均为 DARK）；无任何 NSH 移动端浅色 Following 实图（见第 2 节） |
| `nsh` 版本核实 | `ls -la .../build/nsh/nsh-latest/bin/nsh && .../nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` 可用 |
| Harness 搭建 | `mkdir -p .../group_following_light_real/{nsh,compare}` + 复制 shim 与 `assets/` + 写入浅色直启 `FollowingLightDesktop.tsx`、`FollowingLightMobile.tsx`、`FollowingLightParity.test.tsx`、`App.tsx`、`venire-state-nshm.mock.ts`、`nsh.json` | `0` | `memoryKv` 初始即设为 `appearance.themeMode: "light"`、`appearance.brightness: "light"`，绕过 `toggle-theme` 重绘问题 |
| `nsh test` 第 1 次 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingLightParity.test.tsx` | `1` | `error no App.tsx in .../group_following_light_real`（已补 `App.tsx`） |
| `nsh test` 第 2 次 | 同上 | `1` | `[UNRESOLVED_IMPORT] Could not resolve 'venire-state-nshm'`（已从 `r215_following_unify/` 复制 `venire-state-nshm.mock.ts` 并写入 `nsh.json` alias） |
| `nsh test` 第 3 次（沙盒禁端口） | 同上 | `1` | `cannot start a dev server: Operation not permitted (os error 1)` |
| `nsh test` 第 4 次（`RequiresNetworkAccess: true`） | 同上 | `9`（超时终止） | bundle 通过，但 `nsh-macos-host` 无法连接 macOS WindowServer/HIServices XPC：`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.`，60s 超时后终止 |
| 4-Panel 生成 | **未执行** | N/A | 严禁跨极性（Light vs Dark）或跨尺寸混比，未生成假 4-Panel |

## 2. 原图路径、精确尺寸与明暗极性核查

### A. Flutter 基线（`nsh/migration/screenshots/flutter_latest/ptilo/`）

| 路径 | 精确尺寸 | 平均亮度 (`L`) | 极性 | 字节数 |
| --- | --- | --- | --- | --- |
| `flutter_latest/ptilo/desktop/tab-following.png` | `1920x1209` | `84.8` | **DARK** | `2,074,372` |
| `flutter_latest/ptilo/mobile/tab-following.png` | `585x1209` | `90.2` | **DARK** | `568,575` |
| `flutter_latest/ptilo/desktop/discover-following.png` | `1920x1209` | `109.9` | **DARK** | `5,799,660` |
| `flutter_latest/ptilo/mobile/discover-following.png` | `585x1209` | `96.7` | **DARK** | `1,511,463` |
| `flutter_latest/ptilo/desktop/detail-following.png` | `1920x1209` | `73.5` | **DARK** | `1,834,852` |

> 全部 `*light*` 文件扫描确认：`flutter_latest/` 下**无**桌面端或移动端浅色 Following 基线。

### B. 既有 NSH Following 原图

| 路径 | 精确尺寸 | 平均亮度 (`L`) | 极性 | 字节数 | 核查说明 |
| --- | --- | --- | --- | --- | --- |
| `group_following_shell_real/nsh/following_shell_light.png` | `2560x1600` | `214.0` | **LIGHT** | `2,343,601` | 真实浅色，但与 Flutter `1920x1209` 尺寸与极性均不匹配 |
| `group_following_shell_real/nsh/following_shell_dark.png` | `2560x1600` | `62.0` | **DARK** | `2,338,985` | 深色 |
| `r54_neon_nsh38_parity_pass/raw/following_desktop_light.png` | `1920x1209` | `219.2` | **LIGHT** | `1,421,943` | 历史浅色桌面图，与 `tab-following.png` 同尺寸但缺 Flutter 浅色基线 |
| `r54_neon_nsh38_parity_pass/raw/following_desktop_dark.png` | `1920x1209` | `68.5` | **DARK** | `1,429,718` | 深色 |
| `r54_neon_nsh38_parity_pass/raw/following_desktop_energy.png` | `1920x1209` | `55.9` | **DARK** | `1,427,646` | 深色 Energy |
| `r54_neon_nsh38_parity_pass/raw/following_mobile_dark.png` | `585x1209` | `110.0` | **DARK** | `808,077` | 深色移动端 |
| `r213d_hel_nsh79_following_topbar/nsh/following_desktop_light.png` | `1920x1208` | `77.7` | **DARK** | `1,381,012` | **异常**：文件名标 `light`，但像素亮度与字节数与 `following_desktop_dark.png` 完全一致，主题未切浅 |
| `r213d_hel_nsh79_following_topbar/nsh/following_desktop_dark.png` | `1920x1208` | `77.7` | **DARK** | `1,381,012` | 深色 |
| `r213d_hel_nsh79_following_topbar/nsh/following_mobile_dark.png` | `780x1544` | `81.8` | **DARK** | `890,900` | 深色移动端 |
| `group_page_following/nsh/following_desktop.png` | `1920x1210` | `33.1` | **DARK** | `183,160` | 早期深色桌面图 |
| `group_page_following/nsh/following_mobile.png` | `586x1210` | `40.6` | **DARK** | `131,248` | 早期深色移动图 |
| `group_coomer/nsh/coomer_desktop_dark_following.png` | `1920x1210` | `38.2` | **DARK** | `220,541` | 其他站点暗色 |

### C. 本轮产物与指标

- **新增 harness 目录**：`nsh/migration/screenshots/group_following_light_real/`（含 `App.tsx`、`FollowingLightDesktop.tsx`、`FollowingLightMobile.tsx`、`FollowingLightParity.test.tsx`、`nsh.json`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`venire-state-nshm.mock.ts`、`assets/`）
- **NSH 新采原图**：无（受 `com.apple.hiservices-xpcservice` 连接失效阻塞）
- **四联图路径**：无（缺同极性浅色 Flutter 基线，未混比）
- **MAE**：`N/A`
- **Match(<=12)**：`N/A`

## 3. 差异 Top 5（基于既有一轮记录与本轮核查）

由于无同极性同尺寸 4-Panel，以下为已知结构性差异与阻塞项：

1. **主题极性与基线缺失**：`flutter_latest/ptilo/{desktop,mobile}/tab-following.png` 均为 DARK（`lum=84.8` / `90.2`），而目标任务要求浅色对照，无法构成有效 Light-vs-Light 验收。
2. **NSH 移动端浅色实图缺失**：现有全部 `nsh` Following 移动端截图（`r54`、`r213d`、`group_page_following`）均为 DARK。
3. **`r213d` 浅色桌面图未切主题**：`r213d_hel_nsh79_following_topbar/nsh/following_desktop_light.png` 与 dark 版同为 `1,381,012` 字节、`lum=77.7`；本轮已在 `group_following_light_real/` 中改为初始直启浅色 `memoryKv`。
4. **桌面三栏壳缺失**：历史 `r54_neon_nsh38_parity_pass/raw/following_desktop_light.png`（`1920x1209`, LIGHT）与 `group_following_shell_real/nsh/following_shell_light.png`（`2560x1600`, LIGHT）均为单栏页壳，不含 Flutter 基线中的左侧精简图标导航栏与右侧作品详情栏。
5. **沙盒 GUI XPC 阻塞自采**：`nsh test --target macos --offline` 在 `RequiresNetworkAccess: true` 下可完成 bundle 并启动 `nsh-macos-host`，但因 `com.apple.hiservices-xpcservice` 连接无效而无法完成首帧握手。

## 4. 解除阻塞的剩余步骤

1. 在具备 GUI WindowServer 会话的无沙盒终端（或恢复 Zeron IPC `127.0.0.1:27654` 后经 Zeron MCP）直接运行本轮已备齐的独立 harness：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_following_light_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingLightParity.test.tsx
   ```
   产出 `nsh/following_desktop_light.png`（`1920x1208`）与 `nsh/following_mobile_light.png`（`586x1210`）。
2. 在真机 / 无沙盒 macOS 会话采集 **Flutter Ptilo 浅色 Following 基线**（桌面与移动与 NSH 严格同尺寸，推荐对齐 `1920x1209` / `585x1209` 或统一 `1920x1208` / `586x1210`），落盘至 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/`。
3. 原图同尺寸、同极性就绪后执行四联图对比：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter_light>" "<nsh_light>" "<out_4panel>" "<title>"
   ```
4. 实测 `MAE` 与 `Match(<=12)`（门禁 `>=95%`）后更新回执与 ledger，方可标为 `VERIFIED`。

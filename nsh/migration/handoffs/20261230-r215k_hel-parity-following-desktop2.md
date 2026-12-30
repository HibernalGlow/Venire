# V29-R215K-HEL-PARITY-FOLLOWING-DESKTOP2 回执

- **日期**：2026-12-30
- **任务**：`V29-R215K-HEL-PARITY-FOLLOWING-DESKTOP2`（关注动态页桌面二轮真实截图与 4-Panel 对照）
- **状态**：`BLOCKED`（**NOT VERIFIED** — 当前仍缺 NSH 浅色原图与同极性浅色 Flutter Following 基线，且本会话沙盒无可用 macOS WindowServer/HIServices XPC、Zeron IPC 未监听，无法自采新图；未生成跨极性/跨尺寸假 4-Panel）
- **关联 Backlog 卡片**：`NSH-79`（`ordinal: 79000`，`status: To Do`，`dependencies: []`，`backlog/tasks/nsh-79 - 视觉对照修复-关注动态页顶栏筛选栏对齐与控件统一.md`）
- **目标截图组目录**：`nsh/migration/screenshots/group_following_light_real/`
- **边界遵守**：仅新增本回执 `nsh/migration/handoffs/20261230-r215k_hel-parity-following-desktop2.md`；未改动源码、`vendor/`、`flutter/`、`.nsh/`、`nsh/theme.json`、共享热点文件；未提交。

## 1. 命令与退出码

| 步骤 | 命令 | 退出码 | 关键输出 / 结果 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| 基线与浅色原图核查 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 核实 `flutter_latest/` 下 5 张 Following 基线均为 DARK；`group_following_light_real/nsh/` 与 `compare/` 仍为空 |
| 历史组原图尺寸/亮度复核 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 复核 `r54_neon_nsh38_parity_pass/`、`r213d_hel_nsh79_following_topbar/`、`group_following_shell_real/` 全部 Following PNG（见第 2 节） |
| NSH 自采尝试 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingLightParity.test.tsx`（Cwd: `group_following_light_real`，`RequiresNetworkAccess: true`） | `9`（超时终止） | `open("./FollowingLightDesktop.tsx"): the host did not connect in 60 s`；`IORegisterForSystemPower failed`；`Connection Invalid error for service com.apple.hiservices-xpcservice.` |
| 4-Panel 生成 | **未执行** | N/A | 缺同极性浅色 Flutter 基线与 NSH 新采原图，严禁跨尺寸/跨极性混比 |

## 2. 原图路径、精确尺寸与明暗极性核查

### A. 目标组 `group_following_light_real/`

- `nsh/`：空（0 个文件）
- `compare/`：空（0 个文件）
- 已有零依赖 shim harness：`App.tsx`、`FollowingLightDesktop.tsx`（`960x604` 逻辑尺寸，直启浅色 `memoryKv`）、`FollowingLightMobile.tsx`（`293x605` 逻辑尺寸）、`FollowingLightParity.test.tsx`、`nsh.json`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`venire-state-nshm.mock.ts`、`assets/art_0..4.jpg`。

### B. Flutter 基线（`flutter_latest/ptilo/`）

| 路径 | 精确尺寸 | 平均亮度 (`L`) | 极性 | 字节数 |
| --- | --- | --- | --- | --- |
| `flutter_latest/ptilo/desktop/tab-following.png` | `1920x1209` | `84.8` | **DARK** | `2,074,372` |
| `flutter_latest/ptilo/desktop/discover-following.png` | `1920x1209` | `109.9` | **DARK** | `5,799,660` |
| `flutter_latest/ptilo/desktop/detail-following.png` | `1920x1209` | `73.5` | **DARK** | `1,834,852` |
| `flutter_latest/ptilo/mobile/tab-following.png` | `585x1209` | `90.2` | **DARK** | `568,575` |
| `flutter_latest/ptilo/mobile/discover-following.png` | `585x1209` | `96.7` | **DARK** | `1,511,463` |

> `flutter_latest/` 根目录下存在若干组件级浅色图（如 `venire_sidebar_energy_light.png`、`ptilo_topbar_energy_light.png`、`ptilo_detail_real_light.png` 等），但**无**桌面端或移动端浅色 Following 页面基线。

### C. 既有 NSH Following 原图（历史组）

| 路径 | 精确尺寸 | 平均亮度 (`L`) | 极性 | 字节数 | 核查说明 |
| --- | --- | --- | --- | --- | --- |
| `r54_neon_nsh38_parity_pass/raw/following_desktop_light.png` | `1920x1209` | `219.2` | **LIGHT** | `1,421,943` | 唯一与 `tab-following.png` 同尺寸的历史浅色桌面图，但缺浅色 Flutter 基线 |
| `r54_neon_nsh38_parity_pass/raw/following_desktop_dark.png` | `1920x1209` | `68.5` | **DARK** | `1,429,718` | 深色 |
| `r54_neon_nsh38_parity_pass/raw/following_desktop_energy.png` | `1920x1209` | `55.9` | **DARK** | `1,427,646` | 深色 Energy |
| `r54_neon_nsh38_parity_pass/raw/following_mobile_dark.png` | `585x1209` | `110.0` | **DARK** | `808,077` | 深色移动端 |
| `group_following_shell_real/nsh/following_shell_light.png` | `2560x1600` | `214.0` | **LIGHT** | `2,343,601` | 尺寸与 `1920x1209` 不匹配 |
| `group_following_shell_real/nsh/following_shell_dark.png` | `2560x1600` | `62.0` | **DARK** | `2,338,985` | 深色，尺寸 `2560x1600` |
| `r213d_hel_nsh79_following_topbar/nsh/following_desktop_light.png` | `1920x1208` | `77.7` | **DARK** | `1,381,012` | 与同目录 dark 版字节数与亮度完全一致，主题未切浅 |
| `r213d_hel_nsh79_following_topbar/nsh/following_desktop_dark.png` | `1920x1208` | `77.7` | **DARK** | `1,381,012` | 深色 |
| `r213d_hel_nsh79_following_topbar/nsh/following_mobile_dark.png` | `780x1544` | `81.8` | **DARK** | `890,900` | 深色移动端 |

### D. 本轮 4-Panel 与指标

- **新采 NSH 原图**：无
- **四联图路径**：无
- **MAE**：`N/A`
- **Match(<=12)**：`N/A`

## 3. Top 5 差异 / 阻塞项

1. **沙盒 GUI XPC 阻塞自采**：`nsh test --target macos --offline FollowingLightParity.test.tsx` 在 60s 内无法连接 macOS WindowServer（`IORegisterForSystemPower failed`、`com.apple.hiservices-xpcservice` Connection Invalid），同时 Zeron IPC `127.0.0.1:27654` 未监听。
2. **浅色 Flutter Following 基线缺失**：`flutter_latest/ptilo/{desktop,mobile}/tab-following.png` 均为 DARK（`lum=84.8` / `90.2`），无法构成有效 Light-vs-Light 对照。
3. **NSH 移动端浅色实图缺失**：现有全部 NSH Following 移动端截图均为 DARK，目标组 `nsh/` 为空。
4. **跨尺寸与误标浅色图**：`group_following_shell_real/nsh/following_shell_light.png` 为 `2560x1600`（与 `1920x1209` 不一致）；`r213d_hel_nsh79_following_topbar/nsh/following_desktop_light.png` 实为 DARK（`lum=77.7`，与 dark 同为 `1,381,012` 字节）。
5. **待验证的 UI 结构差异（来自 `NSH-79`）**：第二行工具栏 `outlined` Chip 与 `tonal` Button 混用、重复「筛选」入口、顶部媒体透镜组展开文字过宽、第三行画师 Rail 样式割裂。

## 4. 解除阻塞的剩余步骤

1. 在具备 macOS GUI WindowServer 的无沙盒终端（或恢复 Zeron IPC `127.0.0.1:27654` 后经 Zeron MCP）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_following_light_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingLightParity.test.tsx
   ```
   产出 `nsh/following_desktop_light.png` 与 `nsh/following_mobile_light.png`。
2. 采集同尺寸、同主题（Light）的 Flutter Ptilo Following 真实基线落盘至 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/`。
3. 同尺寸同极性原图齐备后依次执行桌面与移动 4-Panel 对比：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter_light>" "<nsh_light>" "<out_4panel>" "<title>"
   ```
4. 实测 `MAE`、`Match(<=12)`（门禁 `>=95%`）与 Top 5 像素差异后再更新回执与 ledger，此前保持 `BLOCKED / NOT VERIFIED`。

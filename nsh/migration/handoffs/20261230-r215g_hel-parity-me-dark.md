# V29-R215G-HEL-PARITY-ME-DARK 回执（group_me_shell_real）

- **状态**：`BLOCKED`（**NOT VERIFIED** — 已完成既有桌面暗色四联图指标复核、目录核实、以及组内自适应视口暗色 harness `MeDarkExactParity.{tsx,test.tsx}` 与 `BottomSheet` shim 补齐；但受限于当前 `client:run_command` 沙盒无 WindowServer/XPC 访问权限且 `zeron tool call run_command` 无法读取 `/var/folders/.../run`，无法在当前会话内完成同尺寸桌面 `960×605` 与移动 `293×605` 的 NSH 暗色实图自采）
- **实际截图组目录**：`nsh/migration/screenshots/group_me_shell_real/`（任务中指定的 `group_me_dark_real/` 不存在，按实际同主题组核实，未混用 `group_page_me/` 等其他组产物）
- **边界遵守**：仅在 `nsh/migration/screenshots/group_me_shell_real/` 内新增 `MeDarkExactParity.tsx`、`MeDarkExactParity.test.tsx`、`compare/me_dark_desktop_existing_4panel.png` 及补充 `nsh-m3.shim.tsx` 缺失的 `BottomSheet` 导出，并新增本回执；未改动业务源码、`vendor/`、`.nsh/`、共享热点文件（`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`）或既有 `me_shell_dark.png` / `me_dark_4panel.png`；未执行 `git commit`。

## 1. 命令与退出码

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: listening on 127.0.0.1:27654` |
| Zeron 代理调用 | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (.../zeron-mcp-grants-.../run): No such file or directory (os error 2)` |
| 原图尺寸核查 | `python3 - <<'PY' ... PY` | `0` | 确认 Flutter 与组内 NSH 原图及四联图精确像素尺寸（见第 2 节） |
| 桌面既有暗色四联图 | `uv run --no-project --with pillow python .../compare_parity.py ".../flutter_latest/ptilo/desktop/tab-me.png" ".../group_me_shell_real/nsh/me_shell_dark.png" ".../group_me_shell_real/compare/me_dark_desktop_existing_4panel.png" "R215G Me Dark Desktop Existing (1920x1209 vs 2560x1600)"` | `0` | `MAE=32.06`, `Match(<=12)=51.4%`（注：`compare_parity.py` 自动将 NSH `2560×1600` 缩放至 Flutter `1920×1209`，**非同尺寸原生对齐**） |
| 自采暗色桌面与移动（首轮，缺 shim） | `HOME=/Users/glow PATH="/opt/homebrew/opt/rustup/bin:$PATH" CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 .../nsh test --target macos --offline MeDarkExactParity.test.tsx` | `1` | `[MISSING_EXPORT] "BottomSheet" is not exported by "nsh-m3.shim.tsx"`（已修复） |
| 自采暗色桌面与移动（次轮，无网络权限） | 同上 | `1` | `cannot start a dev server: Operation not permitted (os error 1)` |
| 自采暗色桌面与移动（三轮，开本地端口） | 同上（`RequiresNetworkAccess: true`） | `9`（超时终止） | `the host did not connect in 60 s`: `IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice` |
| Paseo 备用检查 | `.../paseo --host 127.0.0.1:6767 status` | `0`（shell wrapper） | `/bin/sh: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted` |

## 2. 原图、基线与四联图精确尺寸及指标

### Flutter 暗色基线（固定记录）
- 桌面基线：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png` — **`1920 × 1209`**（606,624 B）
- 移动基线：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png` — **`585 × 1209`**（281,512 B）

### 组内 NSH 暗色原图与四联图（`nsh/migration/screenshots/group_me_shell_real/`）
- 既有 NSH 桌面暗色原图：`nsh/me_shell_dark.png` — **`2560 × 1600`**（436,332 B，逻辑 `1280×800`，**与桌面基线尺寸不一致**）
- 既有桌面暗色四联图：`compare/me_dark_4panel.png` — **`7740 × 1265`**（2,095,123 B，未改动）
- 本轮复核生成桌面四联图：`compare/me_dark_desktop_existing_4panel.png` — **`MAE=32.06`, `Match(<=12)=51.4%`**（因跨尺寸缩放与数据状态差异，不作 `VERIFIED` 依据）
- 缺失项：同尺寸 NSH 桌面暗色原图（`960×605` -> `1920×1210`）、NSH 移动暗色原图（`293×605` -> `586×1210`）及移动暗色四联图。

（参考备注：独立旧组 `group_page_me/` 内有 2026-12-28 产物 `tab-me-desktop.png` `1920×1210` 与 `tab-me-mobile.png` `586×1210`，本轮未跨组混比。）

## 3. 桌面暗色目视 Top 5 差异（`tab-me.png` vs `me_shell_dark.png`）

1. **尺寸与左侧导航栏壳层**：Flutter 基线为 `1920×1209` 且包含完整左侧 Sidebar Rail；NSH `me_shell_dark.png` 为 `2560×1600` 无左侧栏。
2. **顶部下载进度与诊断徽章**：NSH 在标题旁显示 `进行 2 · 完成 2`，在四枚 KPI 卡下方额外渲染全局下载进度条、`共享站点 1 · 进行 1 · 完成 1` 与 `运行健康 100` 徽章；Flutter 基线无此区域。
3. **收藏预览区空态**：NSH 显示 `暂无收藏本地缓存预览` 与 `打开收藏库 (收藏)` 按钮；Flutter 基线显示真实作品缩略图横滑列表。
4. **账号与计数 mock 数据差异**：NSH 为 `明澈` / `@hibernalglow · UID 102488`、收藏 `128` / 本地留存 `24` / 收件 `16` / 历史 `342` / 关注画师 `36` / 进度 `85%`；Flutter 基线为 `canwang` / `@user_hzas2448 · UID 29371886`、收藏 `30` / 本地留存 `11` / 收件 `0` / 历史 `187` / 关注画师 `41` / 进度 `100%`。
5. **外观切换卡片溢出与操作按钮样式**：Flutter 基线 `Follow system` 卡片存在 `BOTTOM OVERFLOWED BY 8.0 PIXELS` 黄黑溢出条，NSH 无溢出（文案为 `跟随系统 / 浅色 / 深色`）；右上 `推荐历史 / 收藏查重` 与账号栏操作按钮在配色/填充形态上也有差异。

## 4. 解除阻塞的剩余步骤

1. 本组已备好自适应视口 harness `MeDarkExactParity.tsx`、`MeDarkExactParity.test.tsx` 并补齐 `nsh-m3.shim.tsx` 的 `BottomSheet` 导出。请在**具备 macOS WindowServer/GUI 访问权限的终端（或 Zeron MCP 宿主）**执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MeDarkExactParity.test.tsx
   ```
2. 采图完成后运行 `compare_parity.py` 产出桌面与移动同尺寸暗色四联图：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real/nsh/me_dark_desktop_960x605.png \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real/compare/me_dark_desktop_960x605_4panel.png \
     "R215G Me Dark Desktop (1920x1209 vs 1920x1210)"

   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real/nsh/me_dark_mobile_293x605.png \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real/compare/me_dark_mobile_293x605_4panel.png \
     "R215G Me Dark Mobile (585x1209 vs 586x1210)"
   ```
3. 如需进一步将 `Match(<=12)` 拉升至 `>=95%`，需对齐左侧栏壳层、账号/计数 mock 与本地缓存缩略图。

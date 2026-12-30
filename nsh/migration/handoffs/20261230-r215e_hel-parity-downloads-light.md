# V29-R215E-HEL-PARITY-DOWNLOADS-LIGHT — 下载中心浅色真实截图与 4-Panel 回执

- **任务**：`V29-R215E-HEL-PARITY-DOWNLOADS-LIGHT`
- **日期**：`2026-12-30`
- **实际组目录**：`nsh/migration/screenshots/group_downloads_shell_real/`（`group_downloads_real/` 不存在，按同主题组核实，未跨组混比）
- **状态**：**PARTIAL / BLOCKED（不标 `VERIFIED`）**
  1. **严禁跨尺寸混比**：`group_downloads_shell_real/nsh/` 下现有 4 张 NSH 截图均为 **`2560×1600` RGBA**（且无移动端截图）；`flutter_latest/ptilo/desktop/` 下 7 张下载中心基线均为 **`1920×1209` RGBA**，`flutter_latest/ptilo/mobile/` 下 7 张均为 **`585×1209` RGBA**。因尺寸、壳层、主题与数据状态均不一致，且 `compare_parity.py` 会静默执行 `ns.resize((w, h), Image.Resampling.LANCZOS)` 强制缩放，故**未调用 `compare_parity.py` 生成混比四联图，无 MAE / Match(<=12) 数值**。
  2. **缺浅色真实 Flutter 基线**：`flutter_latest/ptilo/desktop/` 与 `flutter_latest/ptilo/mobile/` 下全部 14 张 `*download*.png` 均为暗色 `ptiloSage` 主题；`flutter_latest/` 根目录所有 `*light*.png` 均不含下载中心页面。
  3. **沙盒阻断自采**：在当前沙盒内执行 `nsh test --target macos --offline DownloadsShellRealParity.test.tsx` 失败（无法启动 dev server：`Operation not permitted (os error 1)`）；且据同日回执 `20261230-r212i_hel-parity-downloads.md` 记录，即使开启网络权限，macOS Seatbelt 仍阻断 `com.apple.hiservices-xpcservice` / WindowServer 连接。
- **改动边界**：仅新增本回执 `nsh/migration/handoffs/20261230-r215e_hel-parity-downloads-light.md`；未修改源码、`vendor/`、`.nsh/`、`nsh/migration/screenshots/group_downloads_shell_real/` 既有原图与配置、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；未执行 `git commit`。

## 1. 命令与退出码记录

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | Python Pillow 批量核查 `group_downloads_shell_real/nsh/*.png`、`flutter_latest/ptilo/{desktop,mobile}/*download*.png`、`flutter_latest/**/*light*.png` 尺寸与字节数 | `0` | 见第 2 节尺寸核查表 |
| 3 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadsShellRealParity.test.tsx`（Cwd: `group_downloads_shell_real`） | `1` | `open("./DownloadsShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed (1.1s)`） |

> **未执行 `compare_parity.py`**：桌面（`2560×1600` vs `1920×1209`）与移动（无 NSH 移动图 vs `585×1209`）均不满足同尺寸/同主题/同状态前提，未在 `group_downloads_shell_real/compare/` 生成伪造四联图。

## 2. 原图路径与精确尺寸核实

### 2.1 NSH 现有原图（`group_downloads_shell_real/nsh/`）

| 文件名 | 绝对路径 | 像素尺寸 | 模式 | 大小 |
| --- | --- | --- | --- | ---: |
| `downloads_shell_light.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_light.png` | `2560×1600` | RGBA | 340,374 B |
| `downloads_shell_light_template.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_light_template.png` | `2560×1600` | RGBA | 386,765 B |
| `downloads_shell_dark.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_dark.png` | `2560×1600` | RGBA | 406,786 B |
| `downloads_shell_dark_template.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_dark_template.png` | `2560×1600` | RGBA | 390,977 B |

- 移动端 NSH 截图：**缺失（0 张）**。
- `group_downloads_shell_real/compare/`：**空（0 张）**。

### 2.2 Flutter 基线原图（固定记录文件名与尺寸）

**桌面端 `flutter_latest/ptilo/desktop/`（全部为暗色 `ptiloSage`，无浅色基线）：**

| 文件名 | 像素尺寸 | 模式 | 大小 | 同构判定 |
| --- | --- | --- | ---: | --- |
| `tab-downloads.png` | `1920×1209` | RGBA | 870,814 B | **NON-ISO**（尺寸/主题/壳层/数据均不同） |
| `downloads-1.png` | `1920×1209` | RGBA | 159,563 B | **NON-ISO** |
| `downloads-2.png` | `1920×1209` | RGBA | 1,952,935 B | **NON-ISO** |
| `downloads-3.png` | `1920×1209` | RGBA | 162,983 B | **NON-ISO** |
| `downloads-4.png` | `1920×1209` | RGBA | 436,575 B | **NON-ISO** |
| `downloads-editor.png` | `1920×1209` | RGBA | 1,204,811 B | **NON-ISO**（尺寸/主题/壳层/下方内容均不同） |
| `settings-download.png` | `1920×1209` | RGBA | 385,687 B | **NON-ISO**（设置页分栏） |

**移动端 `flutter_latest/ptilo/mobile/`（全部为暗色 `ptiloSage`，无浅色基线）：**

| 文件名 | 像素尺寸 | 模式 | 大小 | 同构判定 |
| --- | --- | --- | ---: | --- |
| `tab-downloads.png` | `585×1209` | RGBA | 467,054 B | **NON-ISO**（缺 NSH 移动图 & 无浅色基线） |
| `downloads-1.png` | `585×1209` | RGBA | 60,412 B | **NON-ISO** |
| `downloads-2.png` | `585×1209` | RGBA | 467,889 B | **NON-ISO** |
| `downloads-3.png` | `585×1209` | RGBA | 61,045 B | **NON-ISO** |
| `downloads-4.png` | `585×1209` | RGBA | 98,683 B | **NON-ISO** |
| `downloads-editor.png` | `585×1209` | RGBA | 160,938 B | **NON-ISO** |
| `settings-download.png` | `585×1209` | RGBA | 167,346 B | **NON-ISO** |

- **四联图路径**：无
- **MAE / Match(`<=12`)**：不适用（未执行跨尺寸混比）

## 3. Top 5 视觉与结构差异（基于人工看图核对）

1. **浅色模式下「下载路径规划器」卡片仍为深色（高优先级真实 Bug）**：在 `downloads_shell_light_template.png` 中，页面背景、顶部药丸、指标栏与下方任务卡片均已正确切换为浅米白亮色，但展开的「下载路径规划器」容器、预览区、预设按钮与变量标签全部保持深炭色（与暗色态相同），说明该子组件未正确跟随 `isDark` 切换浅色配色。
2. **画布尺寸与页面壳层不一致**：NSH 截图为独立无侧栏 `PtiloDownloadsViewAdapter` 视图（`2560×1600`，`1280×800@2x`），缺左侧导航轨；Flutter 桌面基线全部为 `1920×1209`，含左侧 `p` 图标紧凑导航轨及底部头像/设置/折叠按钮。
3. **顶栏控件形态不同**：Flutter 顶栏为「返回箭头 + 下载中心 `3/3` + 5 个图标按钮（视图切换/进行中/已完成/失败/历史）+ 右侧 3 个图标按钮」；NSH 渲染为文字药丸 Tab 行（「全部 (5) / 进行中 (3) / 已完成 (1) / 失败 (1) / 下载记录 (2)」）+ 右上角「全部重试 / 路径模板」按钮。
4. **内容区形态、图标与封面素材差异**：Flutter `tab-downloads.png` / `downloads-editor.png` 下方为 3 列真实插画瀑布流，且路径规划器各预设/变量胶囊均带语义图标；NSH 当前为 5 条纵向队列任务卡片、占位图片图标（无真实缩略图），路径规划器标签为纯文字胶囊。
5. **缺浅色 Flutter 基线与 NSH 移动端截图**：桌面与移动端目前均缺浅色 Flutter 真实基线；`group_downloads_shell_real/` 也缺少移动端 NSH harness 截图（`585×1209`）。

## 4. 宿主机剩余可执行步骤

1. 在允许修改源码的独立任务卡中，修复浅色模式下「下载路径规划器」卡片未随 `isDark` 切换亮色主题的 Bug（参照 `downloads_shell_light_template.png`）。
2. 在真实 Flutter 宿主机补采下载中心浅色桌面（`1920×1209`）与浅色移动端（`585×1209`）基线；并将 NSH Harness 窗口尺寸/侧栏壳层与数据状态对齐基线后，在非 Seatbelt 沙盒终端重采：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real && \
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadsShellRealParity.test.tsx
   ```
3. 同尺寸、同主题、同状态截图齐全后，调用四联图脚本生成桌面与移动 4-Panel：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "<flutter_same_size.png>" "<nsh_same_size.png>" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/compare/<name>_4panel.png" \
     "<title>"
   ```

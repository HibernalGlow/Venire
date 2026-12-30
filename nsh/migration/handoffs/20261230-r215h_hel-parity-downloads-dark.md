# V29-R215H-HEL-PARITY-DOWNLOADS-DARK — 下载中心暗色真实截图与 4-Panel 回执

- **任务**：`V29-R215H-HEL-PARITY-DOWNLOADS-DARK`
- **日期**：`2026-12-30`
- **实际组目录**：`nsh/migration/screenshots/group_downloads_shell_real/`（`nsh/migration/screenshots/group_downloads_real/` 不存在，按实际同主题组核实，未跨组混比）
- **状态**：**PARTIAL / BLOCKED（缺同尺寸/同构原图与沙盒自采权限，不得标为 `VERIFIED`）**
  1. **严禁跨尺寸混比**：`group_downloads_shell_real/nsh/` 下 2 张暗色 NSH 截图均为 **`2560×1600` RGBA**（`1280×800@2x`），且**无移动端 NSH 截图**；`flutter_latest/ptilo/desktop/` 下 7 张暗色基线均为 **`1920×1209` RGBA**，`flutter_latest/ptilo/mobile/` 下 7 张暗色基线均为 **`585×1209` RGBA**。因 `compare_parity.py` 在尺寸不一致时会静默执行 `ns.resize((w, h), Image.Resampling.LANCZOS)` 缩放强制对齐，故**未执行 `compare_parity.py`，未生成混比四联图，无 MAE / Match(<=12) 数值**。
  2. **沙盒阻断自采**：在当前环境运行 `nsh test --target macos --offline DownloadsShellRealParity.test.tsx` 退出码 `1`，无法启动 dev server（`Operation not permitted (os error 1)`）；且据同日回执 `20261230-r212i_hel-parity-downloads.md` 记录，macOS Seatbelt 下即便开启网络权限，`nsh-macos-host` 仍会被阻断连接 `com.apple.hiservices-xpcservice` / WindowServer。
- **改动边界**：仅新增本回执 `nsh/migration/handoffs/20261230-r215h_hel-parity-downloads-dark.md`；未修改源码、`vendor/`、`.nsh/`、`group_downloads_shell_real/` 既有原图/配置、共享热点文件或 `ledger/`；未执行 `git commit`。

## 1. 命令与退出码记录

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `python3`（Pillow）批量核查 `group_downloads_shell_real/{nsh,compare}/*.png` 与 `flutter_latest/ptilo/{desktop,mobile}/*download*.png` 尺寸与大小 | `0` | 见第 2 节尺寸核查表 |
| 3 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadsShellRealParity.test.tsx`（Cwd: `group_downloads_shell_real`） | `1` | `open("./DownloadsShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed (584ms)`） |

> **未调用 `compare_parity.py`**：桌面（`2560×1600` vs `1920×1209`）与移动（缺失 NSH 移动图 vs `585×1209`）均不满足同尺寸、同壳层、同状态比对前提，未产出伪造四联图。

## 2. 原图路径与精确尺寸核实

### 2.1 NSH 现有原图（`group_downloads_shell_real/nsh/`）

| 文件名 | 绝对路径 | 像素尺寸 | 模式 | 大小 | 说明 |
| --- | --- | --- | --- | ---: | --- |
| `downloads_shell_dark.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_dark.png` | `2560×1600` | RGBA | 406,786 B | 暗色默认队列视图（无左轨） |
| `downloads_shell_dark_template.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_dark_template.png` | `2560×1600` | RGBA | 390,977 B | 暗色展开「下载路径规划器」态（无左轨） |
| `downloads_shell_light.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_light.png` | `2560×1600` | RGBA | 340,374 B | 浅色默认队列视图（参考留档） |
| `downloads_shell_light_template.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_light_template.png` | `2560×1600` | RGBA | 386,765 B | 浅色展开路径规划器态（参考留档） |

- **移动端 NSH 原图**：缺失（0 张）。
- **四联图目录 `group_downloads_shell_real/compare/`**：空（0 张）。
- **四联图路径**：无
- **MAE / Match(`<=12`)**：不适用（未执行跨尺寸混比）

### 2.2 Flutter 暗色基线（固定记录文件名与尺寸）

**桌面端 `flutter_latest/ptilo/desktop/`（全部为暗色 `ptiloSage`，含左轨）：**

| 文件名 | 像素尺寸 | 模式 | 大小 | 同构判定 |
| --- | --- | --- | ---: | --- |
| `tab-downloads.png` | `1920×1209` | RGBA | 870,814 B | **NON-ISO**（尺寸/壳层/顶栏/数据形态均不同） |
| `downloads-1.png` | `1920×1209` | RGBA | 159,563 B | **NON-ISO** |
| `downloads-2.png` | `1920×1209` | RGBA | 1,952,935 B | **NON-ISO** |
| `downloads-3.png` | `1920×1209` | RGBA | 162,983 B | **NON-ISO** |
| `downloads-4.png` | `1920×1209` | RGBA | 436,575 B | **NON-ISO** |
| `downloads-editor.png` | `1920×1209` | RGBA | 1,204,811 B | **NON-ISO**（尺寸/壳层/下方内容形态不同） |
| `settings-download.png` | `1920×1209` | RGBA | 385,687 B | **NON-ISO**（设置页下载分栏） |

**移动端 `flutter_latest/ptilo/mobile/`（全部为暗色 `ptiloSage`）：**

| 文件名 | 像素尺寸 | 模式 | 大小 | 同构判定 |
| --- | --- | --- | ---: | --- |
| `tab-downloads.png` | `585×1209` | RGBA | 467,054 B | **NON-ISO**（缺 NSH 移动图） |
| `downloads-1.png` | `585×1209` | RGBA | 60,412 B | **NON-ISO** |
| `downloads-2.png` | `585×1209` | RGBA | 467,889 B | **NON-ISO** |
| `downloads-3.png` | `585×1209` | RGBA | 61,045 B | **NON-ISO** |
| `downloads-4.png` | `585×1209` | RGBA | 98,683 B | **NON-ISO** |
| `downloads-editor.png` | `585×1209` | RGBA | 160,938 B | **NON-ISO** |
| `settings-download.png` | `585×1209` | RGBA | 167,346 B | **NON-ISO** |

## 3. Top 5 暗色视觉与结构差异（人工看图核对）

对照 `downloads_shell_dark.png` / `downloads_shell_dark_template.png` 与 `flutter_latest/ptilo/desktop/tab-downloads.png` / `downloads-editor.png`：

1. **画布尺寸与页面壳层不一致**：NSH 为独立无侧栏 `PtiloDownloadsViewAdapter` 视图（`2560×1600`，`1280×800@2x`），缺左侧紧凑导航轨；Flutter 桌面基线为 `1920×1209`，左侧含 `p` 图标轨及底部头像、设置、折叠按钮。
2. **顶栏控件形态不同**：Flutter 顶栏为「返回箭头 + 下载中心 `3/3` + 5 个图标按钮（全部/进行中/已完成/失败/历史）+ 右侧 3 个图标按钮」；NSH 渲染为独立文字药丸 Tab 行（「全部 (5) / 进行中 (3) / 已完成 (1) / 失败 (1) / 下载记录 (2)」）与右上角「全部重试 / 路径模板」按钮。
3. **主内容区形态与真实封面素材差异**：Flutter `tab-downloads.png` 与 `downloads-editor.png` 下方为 3 列真实插画瀑布流（含「已下载」角标、标题、来源与点赞数）；NSH 为 5 条纵向队列任务卡片，封面全部为占位图片图标，无真实缩略图。
4. **「下载路径规划器」细节差异（对比 `downloads_shell_dark_template.png` vs `downloads-editor.png`）**：Flutter 卡片标题左侧带绿色四叶草/分叉徽标图标，各预设、编排芯片、预览路径节点与「自定义文本」按钮均带语义图标；NSH 缺少标题徽标、语义图标与「自定义文本」按钮，且「路径结构编排」默认值与实时预览文案（`downloads / 123456_夏夜星轨 / ...` vs `下载目录 / pixiv / {year} / 白面鸮画师 / 123456_1.png`）不同。
5. **状态数据与指标胶囊差异（且缺移动端 NSH 截图）**：Flutter 基线展示真实空闲态（`进行中 0 / 已完成 3 / 记录 3 / 0 B/s / 5.7 GB`），指标条为低饱和灰胶囊；NSH 展示 mock 实时队列（`进行中 3 / 已完成 1 / 失败 1 / 记录 2 / 4.2 MB/s / 122.7 MB`），且「进行中 / 失败 / 速度」使用高饱和绿/红/青实色胶囊。同时 `group_downloads_shell_real/nsh/` 缺少移动端 `585×1209` 截图。

## 4. 关联任务卡核查

- `backlog/tasks/` 下检索 `downloads` 关联卡片：`nsh-48 - 下载-同步与-Freya-存储统一后端接入-NSH.md`、`nsh-96 - 统一聚合搜索-章节下载中心与-Breeze-WebDAV-S3-云同步接入.md`、`nsh-9`（`MeDownloadsWidget` 摘要）。本次仅做截图盘点与回执记录，未改动任何任务卡。

## 5. 宿主机剩余可执行步骤

1. 将 `group_downloads_shell_real` 的 NSH Harness 窗口尺寸（桌面 `1920×1209`、新增移动 `585×1209`）、侧栏壳层与数据状态对齐 `flutter_latest/ptilo/{desktop,mobile}/` 暗色基线；并在非 Seatbelt 沙盒终端运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real && \
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadsShellRealParity.test.tsx
   ```
2. 同尺寸、同主题、同状态原图就绪后，生成桌面与移动 4-Panel：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "<flutter_same_size.png>" "<nsh_same_size.png>" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/compare/<name>_4panel.png" \
     "<title>"
   ```

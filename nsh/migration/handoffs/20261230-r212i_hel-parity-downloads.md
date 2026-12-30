# V29-R212I-HEL-PARITY-DOWNLOADS — Downloads Shell 真实截图与 4-Panel 回执

- **任务**：`V29-R212I-HEL-PARITY-DOWNLOADS`（`nsh/migration/screenshots/group_downloads_shell_real/`）
- **时间**：`2026-12-30`
- **状态**：**PARTIAL / BLOCKED（不标 `VERIFIED`）**
  1. **严禁跨尺寸混比**：现有 NSH 截图为 `2560×1600`，`flutter_latest/ptilo/desktop/` 下全部真实基线为 `1920×1209`；且缺少同构浅色基线与无侧栏独立基线，故未调用 `compare_parity.py` 强制缩放拼接四联图，**无 MAE / Match(<=12) 数值**。
  2. **沙盒阻断重采**：在当前 macOS Seatbelt 沙盒内执行 `nsh test --target macos --offline` 时，`nsh-macos-host` 无法连接 `com.apple.hiservices-xpcservice` / WindowServer（详见第 1 节命令与退出码）。本回执基于目录内既有 `2026-12-30 18:11` 产出的 4 张真实 NSH 截图与 7 张 Flutter 桌面真实基线完成尺寸对照与视觉差异核查。
- **改动边界**：仅新增本只追加回执；未修改源码、`vendor/`、`.nsh/`、`done_queue.jsonl`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `git add` 或提交。

## 1. 命令与退出码记录

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`, `Mode: synced`, `IPC: not listening on 127.0.0.1:27654` |
| 2 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadsShellRealParity.test.tsx`（无网络权限） | `1` | `open("./DownloadsShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| 3 | 同上（`RequiresNetworkAccess: true`） | `1` | `open("./DownloadsShellRealParity.tsx"): the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice.` |
| 4 | Python Pillow 批量读取 `group_downloads_shell_real/nsh/*.png` 与 `flutter_latest/ptilo/desktop/*download*.png` 尺寸 | `0` | 见第 2 节尺寸对照表 |

> **未执行 `compare_parity.py`**：因 `2560×1600` ≠ `1920×1209`，且 `compare_parity.py` 会静默执行 `ns.resize((w, h), Image.Resampling.LANCZOS)` 跨尺寸混比，按本卡约束严禁生成伪造四联图。

## 2. 原图路径与尺寸对照（无同构可比基线）

### 2.1 NSH 现有真实截图（`group_downloads_shell_real/nsh/`）

| 文件名 | 绝对路径 | 像素尺寸 | 色彩模式 | 大小 | 修改时间 | 画面内容 |
| --- | --- | --- | --- | ---: | --- | --- |
| `downloads_shell_dark.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_dark.png` | `2560×1600` | RGBA | 406,786 B | `2026-12-30 18:11` | 暗色默认态（无左侧栏，5 条模拟队列任务，含进度/暂停/失败重试） |
| `downloads_shell_dark_template.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_dark_template.png` | `2560×1600` | RGBA | 390,977 B | `2026-12-30 18:11` | 暗色展开「下载路径规划器」态 |
| `downloads_shell_light.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_light.png` | `2560×1600` | RGBA | 340,374 B | `2026-12-30 18:11` | 亮色默认态（浅米白底 + 亮色任务卡片） |
| `downloads_shell_light_template.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_light_template.png` | `2560×1600` | RGBA | 386,765 B | `2026-12-30 18:11` | 亮色展开「下载路径规划器」态（**路径规划器卡片仍为深色，见 Top 1**） |

### 2.2 Flutter 桌面真实基线（`flutter_latest/ptilo/desktop/`）

| 文件名 | 像素尺寸 | 色彩模式 | 主题 / 状态说明 | 同构判定 |
| --- | --- | --- | --- | --- |
| `tab-downloads.png` | `1920×1209` | RGBA | 暗色 `ptiloSage`，含左轨，全部视图（3 列真实插画瀑布流） | **NON-ISO**（尺寸/壳层/数据形态均不同） |
| `downloads-1.png` | `1920×1209` | RGBA | 暗色 `ptiloSage`，含左轨，进行中空队列态 | **NON-ISO**（尺寸/壳层/队列为空） |
| `downloads-2.png` | `1920×1209` | RGBA | 暗色 `ptiloSage`，含左轨，已完成 3 列插画瀑布流 | **NON-ISO**（尺寸/壳层/数据形态均不同） |
| `downloads-3.png` | `1920×1209` | RGBA | 暗色 `ptiloSage`，含左轨，失败空态 | **NON-ISO**（尺寸/壳层/状态不同） |
| `downloads-4.png` | `1920×1209` | RGBA | 暗色 `ptiloSage`，含左轨，历史记录列表（3 条含真实缩略图） | **NON-ISO**（尺寸/壳层/状态不同） |
| `downloads-editor.png` | `1920×1209` | RGBA | 暗色 `ptiloSage`，含左轨，展开「下载路径规划器」+ 下方 3 列插画 | **NON-ISO**（尺寸/壳层/下方内容不同） |
| `settings-download.png` | `1920×1209` | RGBA | 暗色 `ptiloSage`，设置页下载分栏 | **NON-ISO**（非 Downloads 主视图） |

- **四联图路径**：无（因上述尺寸与同构性不满足要求，未在 `group_downloads_shell_real/compare/` 生成混比产物）。
- **MAE / Match(`<=12`)**：不适用（未执行跨尺寸比对）。

## 3. Top 5 视觉与结构差异（人工核图）

1. **亮色模式下「下载路径规划器」卡片保持深色（高优先级真实 Bug）**：在 `downloads_shell_light_template.png` 中，页面背景、筛选药丸、指标条与下方任务卡片均已切换为亮色，但展开的「下载路径规划器」整体容器与内部预设/变量标签仍为深色（与暗色图一致），表明该子组件或其内部主题读取未跟随 `isDark` 同步更新。
2. **尺寸与页面壳层不一致**：NSH Harness 为独立 `PtiloDownloadsViewAdapter` 视图（`2560×1600`，`1280×800@2x`），无左侧导航轨；Flutter 桌面基线全部为 `1920×1209`，包含左侧紧凑 Sage 绿底 `p` 图标轨与底部头像/设置/折叠控制区。
3. **顶栏与分栏控件布局不同**：Flutter 顶栏为「返回箭头 + 下载中心 `3/3` + 5 个图标按钮（全部/进行中/已完成/失败/历史）+ 右侧 3 个图标按钮（视图切换/目录/更多）」；NSH 渲染为独立文字药丸 Tab 行（「全部 (5) / 进行中 (3) / 已完成 (1) / 失败 (1) / 下载记录 (2)」）+ 右上角「全部重试 / 路径模板」按钮。
4. **内容区形态与封面素材缺失**：Flutter `tab-downloads.png` / `downloads-2.png` 为 3 列真实插画瀑布流，`downloads-4.png` 为带真实缩略图的历史列表；NSH 当前使用 5 条纵向队列任务卡片，全部缩略图为占位图标，无真实封面图。
5. **缺浅色真实基线且状态数据未对齐**：`flutter_latest/ptilo/desktop/` 下 7 张 `*download*.png` 全部为暗色 `ptiloSage`，无任何亮色桌面基线；同时 NSH 展示 mock 实时数据（`进行中 3 / 失败 1 / 4.2 MB/s / 122.7 MB`），与 Flutter 基线（`进行中 0 / 0 B/s / 5.7 GB`）不同。

## 4. Harness 约束核查

- `group_downloads_shell_real/nsh.json` 使用零依赖 `resolve.alias` shim：
  - `venire-ptilo-native` → `./venire-ptilo-native.mock.ts`
  - `nsh-m3` → `./nsh-m3.shim.tsx`
  - `nsh-m3/icons/rounded` → `./nsh-m3-icons.shim.ts`
- 无 `dependencies: {"nsh-m3": ...}`，符合防 `.describe.lock` 约束。

## 5. 宿主机后续可执行步骤

1. 在宿主机（非 Seatbelt 沙盒）核对或对齐 Harness 窗口尺寸（如目标对齐 `1920×1209`，需同步匹配侧栏壳层与状态/数据，并补采亮色 Flutter 桌面基线）后重跑：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real && \
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadsShellRealParity.test.tsx
   ```
2. 仅在同尺寸、同主题、同状态截图就绪后调用：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "<flutter_same_size.png>" "<nsh_same_size.png>" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/compare/<name>_4panel.png" \
     "<title>"
   ```
3. 排查并修复亮色模式下 `downloads_shell_light_template.png` 中「下载路径规划器」卡片仍渲染深色的主题绑定问题（需在允许修改源码的任务卡内处理）。

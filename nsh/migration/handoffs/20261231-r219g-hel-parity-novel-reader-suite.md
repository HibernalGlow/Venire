# V29-R219G-HEL-PARITY-NOVEL-READER-SUITE — 小说阅读器壳层明暗双主题桌面/移动 4-Panel 对照套件回执

- **任务**：`V29-R219G-HEL-PARITY-NOVEL-READER-SUITE`
- **核实截图组目录**：`nsh/migration/screenshots/group_novel_reader_shell_real/`
- **关联任务卡**：`NSH-60`（`backlog/tasks/nsh-60 - 最小验证-venire_novel_nshm-验证-NSH-Native-Module-官方桥接规范.md`，`title: 最小验证：以 venire_novel_nshm 验证 NSH Native Module 官方桥接规范（淘汰 rpc_catalog.py / *.gen.ts）`，`status: To Do`，`dependencies: [NSH-43]`，`priority: high`；无独立 Novel Reader UI parity 卡）
- **时间**：`2026-12-31`
- **状态**：**PARTIAL / BLOCKED（不得标为 `VERIFIED`）**
  1. **缺同构、同尺寸、同主题的 Flutter 阅读器基线（严禁跨尺寸/跨页面/跨主题混比）**：`flutter_latest/ptilo/desktop/` 下仅存暗色小说列表页 `library-novels.png`（`1920×1209`）与长篇小说榜 `shaft-longNovel.png`（`1920×1209`）；`flutter_latest/ptilo/mobile/` 下同样仅存暗色同名列表/榜页（`585×1209`），无任何 `NovelReaderView` 正文阅读器实机基线，亦无浅色基线。现有 NSH 原图为 `2560×1600`（`1280×800@2x`）。由于 `nsh/migration/tools/compare_parity.py` 第 18–19 行在尺寸不一致时会静默调用 `ns.resize((w, h), Image.Resampling.LANCZOS)`，故本轮**未调用 `compare_parity.py` 混比，未产出四联图，无 `MAE` / `Match(<=12)`**。
  2. **本轮 macOS Host 自采超时失败，且独立 CLI 无法直接调用 Zeron `run_command`**：`zeron status` 显示引擎运行中（`pid 695`）且 IPC 已监听 `127.0.0.1:27654`，但 `zeron tool list` 报 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`。在 `group_novel_reader_shell_real/` 直接执行 `nsh test --target macos --offline NovelReaderShellRealParity.test.tsx` 退出码 `1`，`nsh-macos-host` 超时 60s（`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.`）。
- **改动边界**：仅新增本回执 `nsh/migration/handoffs/20261231-r219g-hel-parity-novel-reader-suite.md`；未修改任何源码、`vendor/`、`flutter/`、共享热点文件或既有截图，未执行 `git add` 或提交。

## 1. 命令与退出码记录

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: listening on 127.0.0.1:27654` |
| 2 | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1 \| head -n 40` | `0` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)` |
| 3 | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline NovelReaderShellRealParity.test.tsx` | `1` | `open("./NovelReaderShellRealParity.tsx"): the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice. / Error received in message reply handler: Connection invalid`（`0 passed, 1 failed (1m 1s)`） |
| 4 | `python3`（PIL 读取 6 张原图精确尺寸、模式、平均亮度 `L`、字节数与修改时间） | `0` | 见第 2 节 |

> **未执行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`**：桌面与移动端均缺同构、同尺寸、同主题的 Flutter 阅读器基线，严禁跨尺寸缩放或跨主题/跨页面混比。

## 2. 精确尺寸、亮度与原图路径核查

### 2.1 NSH 现有原图（`nsh/migration/screenshots/group_novel_reader_shell_real/nsh/`）

| 文件名 | 绝对路径 | 像素尺寸 | 模式 | 平均亮度 `L` | 大小 | 修改时间 |
| --- | --- | --- | --- | ---: | ---: | --- |
| `novel_reader_dark.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_dark.png` | `2560×1600` | RGBA | `31.3` | 505,514 B | `2026-12-30 18:42:40` |
| `novel_reader_light.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_light.png` | `2560×1600` | RGBA | `40.0` | 513,264 B | `2026-12-30 18:42:41` |

### 2.2 Flutter 基线原图（固定记录，`flutter_latest/ptilo/` 下全部 `*novel*`）

| 文件名 | 绝对路径 | 像素尺寸 | 模式 | 平均亮度 `L` | 大小 | 修改时间 | 可比性 |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| `library-novels.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-novels.png` | `1920×1209` | RGBA | `30.6` | 200,114 B | `2026-12-27 17:58:49` | **NON-ISO**（暗色列表页，非阅读器正文视图） |
| `shaft-longNovel.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/shaft-longNovel.png` | `1920×1209` | RGBA | `48.2` | 883,819 B | `2026-12-27 17:58:52` | **NON-ISO**（暗色长篇榜，非阅读器正文视图） |
| `library-novels.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-novels.png` | `585×1209` | RGBA | `34.1` | 124,873 B | `2026-12-27 17:58:59` | **NON-ISO**（移动端暗色列表页） |
| `shaft-longNovel.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/shaft-longNovel.png` | `585×1209` | RGBA | `76.2` | 1,642,449 B | `2026-12-27 18:08:29` | **NON-ISO**（移动端暗色长篇榜） |

- **四联图输出路径**：无（浅色桌面 / 浅色移动 / 暗色桌面 / 暗色移动均缺同构 Flutter 基线，且尺寸不匹配）
- **MAE / Match(`<=12`)**：不适用（未执行跨尺寸/跨主题混比）

## 3. Top 5 差异与核查项

1. **无同构 Flutter `NovelReaderView` 基线且尺寸/极性不匹配**：桌面（`1920×1209`）与移动端（`585×1209`）仅存暗色 `library-novels.png` / `shaft-longNovel.png`，缺正文阅读器明暗双主题 4 组基线。
2. **浅色主题未穿透正文画布与浮层容器（亮度复核）**：`novel_reader_light.png` 平均亮度仅为 **`L=40.0`**（暗色 `novel_reader_dark.png` 为 `L=31.3`），与预期浅色阅读态差距显著（与前序 `r216d` 记录一致）。
3. **macOS GUI XPC 阻塞导致无法重采**：当前执行会话 `nsh-macos-host` 无法连接 `com.apple.hiservices-xpcservice`（60s 超时退出码 `1`）；独立 shell 调用 `zeron tool list` 缺 `ZERON_RUN_FILE` / `ZERON_MCP_URL`。
4. **现有 harness 仅覆盖单一桌面视口**：`NovelReaderShellRealParity.tsx` / `.test.tsx` 当前固定 `1280×800`（`2560×1600@2x`），尚未覆盖 `1920×1209` 桌面与 `585×1209` 移动 4 组独立截图用例。
5. **前序 `r216d` 已记录但待源码任务修复的视觉问题**：`[uploadedimage:img_station_01]` 裸文本渲染、右上浮层遮挡正文行尾。

## 4. Harness 零依赖核查

- `group_novel_reader_shell_real/nsh.json` 通过 `resolve.alias` 挂载本地零依赖 shim：`venire-ptilo-native`、`venire-state-nshm`、`venire-reader`、`nsh-m3`、`nsh-m3/icons/rounded`，无外部 `dependencies` 冲突。

## 5. 解除阻塞后的剩余步骤

1. 在可访问 macOS WindowServer / `com.apple.hiservices-xpcservice` 的宿主机或 Zeron Agent 会话内，以 `1920×1209`（桌面）与 `585×1209`（移动）分别采集 `NovelReaderView` 浅色与暗色 4 组真实 NSH 截图（保持独立文件名，不覆盖既有文件）。
2. 在真实 Ptilo 桌面端与移动端补采同尺寸、同主题、同状态的 `NovelReaderView` 明暗双主题 4 组 Flutter 基线至 `flutter_latest/ptilo/{desktop,mobile}/`。
3. 补齐基线与截图后，逐组执行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"`，回报 4 组 `MAE`、`Match(<=12)` 与 Top 5 差异。
4. 在源码认领任务中排查并修复 `NovelReaderView` 浅色主题穿透（`L=40.0`）、`[uploadedimage:...]` 占位解析与浮层遮挡问题。

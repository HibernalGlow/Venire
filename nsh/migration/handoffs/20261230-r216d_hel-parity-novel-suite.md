# V29-R216D-HEL-PARITY-NOVEL-SUITE — 小说页明暗双主题 4-Panel 套件真实截图与 4-Panel 对照回执

- **任务**：`V29-R216D-HEL-PARITY-NOVEL-SUITE`
- **核实截图组目录**：`nsh/migration/screenshots/group_novel_reader_shell_real/`（原任务路径 `nsh/migration/screenshots/group_novel_real/` 不存在，经核实 `nsh/migration/screenshots/` 下唯一同主题 Novel 截图组为 `group_novel_reader_shell_real/`）
- **关联任务卡**：`NSH-60`（`backlog/tasks/nsh-60 - 最小验证-venire_novel_nshm-验证-NSH-Native-Module-官方桥接规范.md`，`status: To Do`，`dependencies: [NSH-43]`，`priority: high`；无独立 Novel Reader UI parity 卡）
- **时间**：`2026-12-30`
- **状态**：**PARTIAL / BLOCKED（不得标为 `VERIFIED`）**
  1. **缺同构、同尺寸、同主题的 Flutter 阅读器基线（严禁跨尺寸/跨页面/跨极性混比）**：`flutter_latest/ptilo/desktop/` 下仅存暗色小说列表页 `library-novels.png`（`1920×1209`）与长篇小说榜 `shaft-longNovel.png`（`1920×1209`）；`flutter_latest/ptilo/mobile/` 下同样仅存暗色同名列表/榜页（`585×1209`），无任何 `NovelReaderView` 正文阅读器基线，亦无浅色基线。现有 NSH 原图为 `2560×1600`（`1280×800@2x`）。经核对 `nsh/migration/tools/compare_parity.py` 第 18–19 行，其在尺寸不一致时会静默执行 `ns.resize((w, h), Image.Resampling.LANCZOS)`，故本轮**未调用 `compare_parity.py` 混比，未产出 4-Panel 图，无 `MAE` / `Match(<=12)`**。
  2. **沙盒阻断 macOS Host 自采且 Zeron IPC 未监听**：`zeron status` 显示引擎运行中（`pid 695`），但 IPC `127.0.0.1:27654` 未监听；`zeron tool list` 报 `ZERON_RUN_FILE` 不存在；在 `group_novel_reader_shell_real/` 下执行 `nsh test --target macos --offline NovelReaderShellRealParity.test.tsx` 退出码 `1`，报 `cannot start a dev server: Operation not permitted (os error 1)`。
  3. **浅色主题穿透缺陷复现（实图与亮度核验）**：`novel_reader_light.png` 实测平均亮度仅 **`L=40.0`**（对比暗色 `novel_reader_dark.png` 的 `L=31.3`），正文画布、文字、标题药丸与右上浮层容器仍保持深色。
- **改动边界**：仅新增本回执 `nsh/migration/handoffs/20261230-r216d_hel-parity-novel-suite.md`；未修改任何源码、`vendor/`、`flutter/`、`.nsh/`、共享热点文件或既有截图，未执行 `git add` 或提交。

## 1. 命令与退出码记录

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1 \|\| true` | `0`（内部命令失败） | `Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)` |
| 3 | `python3`（PIL 读取 6 张原图精确尺寸、模式、字节数与平均亮度 `L`） | `0` | 见第 2 节 |
| 4 | `ls -lT ...`（核对 6 张原图修改时间戳） | `0` | Flutter 基线均为 `Dec 27 17:58–18:08 2026`；NSH 原图为 `Dec 30 18:42:40–18:42:41 2026` |
| 5 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline NovelReaderShellRealParity.test.tsx` | `1` | `open("./NovelReaderShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed (134ms)`） |

> **未执行 `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py`**：桌面与移动端均缺同构、同尺寸、同主题的 Flutter 阅读器基线，严禁跨尺寸缩放或跨极性混比。

## 2. 精确尺寸、亮度与原图路径核查

### 2.1 NSH 现有原图（`nsh/migration/screenshots/group_novel_reader_shell_real/nsh/`）

| 文件名 | 绝对路径 | 像素尺寸 | 模式 | 平均亮度 `L` | 大小 | 修改时间 | 画面内容 |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| `novel_reader_dark.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_dark.png` | `2560×1600` | RGBA | `31.3` | 505,514 B | `2026-12-30 18:42:40` | 暗色阅读器主视图 + 右上展开「目录（3）· 书签（0）」浮层 |
| `novel_reader_light.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_light.png` | `2560×1600` | RGBA | `40.0` | 513,264 B | `2026-12-30 18:42:41` | 切换 `light` 主题态 + 右上展开「搜索正文」浮层（正文画布与浮层容器仍为深色） |

### 2.2 Flutter 基线原图（固定记录，`flutter_latest/ptilo/` 下全部 `*novel*`）

| 文件名 | 绝对路径 | 像素尺寸 | 模式 | 平均亮度 `L` | 大小 | 修改时间 | 可比性 |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| `library-novels.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-novels.png` | `1920×1209` | RGBA | `30.6` | 200,114 B | `2026-12-27 17:58:49` | **NON-ISO**（暗色列表页，非阅读器正文视图，尺寸不同） |
| `shaft-longNovel.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/shaft-longNovel.png` | `1920×1209` | RGBA | `48.2` | 883,819 B | `2026-12-27 17:58:52` | **NON-ISO**（暗色长篇榜网格页，非阅读器正文视图，尺寸不同） |
| `library-novels.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-novels.png` | `585×1209` | RGBA | `34.1` | 124,873 B | `2026-12-27 17:58:59` | **NON-ISO**（移动端暗色列表页，端型/视图/尺寸/主题均不同） |
| `shaft-longNovel.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/shaft-longNovel.png` | `585×1209` | RGBA | `76.2` | 1,642,449 B | `2026-12-27 18:08:29` | **NON-ISO**（移动端暗色长篇榜，端型/视图/尺寸/主题均不同） |

- **四联图输出路径**：无（浅色桌面 / 浅色移动 / 暗色桌面 / 暗色移动均缺同构 Flutter 基线且尺寸不匹配）
- **MAE / Match(`<=12`)**：不适用（未执行跨尺寸/跨极性混比）

## 3. Top 5 差异与实图核查

1. **浅色主题未穿透正文画布与浮层容器（`novel_reader_light.png` `L=40.0` vs 暗色 `L=31.3`）**：实图确认仅左上返回按钮、底部工具栏图标按钮组、进度条底槽、搜索输入框与「正则」「区分大小写」胶囊切换为浅色；背景画布、正文文字、左上标题药丸与右上「搜索正文」浮层容器仍为深色。
2. **无同构 Flutter 阅读器基线且尺寸/端型/极性均不匹配**：桌面（`1920×1209`）与移动端（`585×1209`）仅存暗色 `library-novels.png` / `shaft-longNovel.png`，缺 `NovelReaderView` 正文阅读器暗色与浅色 4 组基线。
3. **正文插图标签裸文本泄露**：暗色与浅色两张 NSH 原图中均将 `[uploadedimage:img_station_01]` 直接渲染为普通文本，未解析为占位插图卡片或图片组件。
4. **右上浮层遮挡正文行尾**：暗色图「目录（3）· 书签（0）」浮层遮挡第一段末尾文字；浅色图「搜索正文」浮层遮挡前三行正文右侧文字。
5. **移动端与纯净默认阅读态覆盖缺口**：`NovelReaderShellRealParity.test.tsx` 仅覆盖桌面 `1280×800@2x` 展开浮层态，缺少移动端视口用例与无浮层默认阅读态截图。

## 4. Harness 零依赖核查

- `group_novel_reader_shell_real/nsh.json` 通过 `resolve.alias` 挂载本地零依赖 shim：`venire-ptilo-native`、`venire-state-nshm`、`venire-reader`、`nsh-m3`、`nsh-m3/icons/rounded`，无外部依赖冲突。

## 5. 阻塞与剩余步骤

1. **当前阻塞**：
   - 缺少桌面端与移动端 `NovelReaderView` 明暗双主题（4 组）同尺寸真实 Flutter 基线；
   - Zeron IPC 未监听 `127.0.0.1:27654`（`zeron tool list` 缺失 `ZERON_RUN_FILE`）；
   - 当前终端沙盒禁止绑定本地端口，`nsh test --target macos --offline` 报 `cannot start a dev server: Operation not permitted (os error 1)`。
2. **解除阻塞后的剩余步骤**：
   - 在源码认领任务中修复 `NovelReaderView` 浅色主题穿透、`[uploadedimage:...]` 占位解析与浮层遮挡正文问题；
   - 在真实 Ptilo 桌面端与移动端补采同尺寸、同主题、同状态的 `NovelReaderView` 明暗双主题 4 组基线至 `flutter_latest/ptilo/{desktop,mobile}/`；
   - 在非沙盒宿主机或恢复 Zeron IPC 后重跑 `NovelReaderShellRealParity.test.tsx`（并补齐移动端视口用例），再执行 `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 产出 4 组四联图并回报 `MAE` 与 `Match(<=12)`。

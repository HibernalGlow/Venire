# V29-R212I-HEL-PARITY-NOVEL — Novel Reader Shell 真实截图与 4-Panel 回执

- **任务**：`V29-R212I-HEL-PARITY-NOVEL`（`nsh/migration/screenshots/group_novel_reader_shell_real/`）
- **时间**：`2026-12-30`
- **状态**：**PARTIAL / BLOCKED（不标 `VERIFIED`）**
  1. **无同构真实基线 & 严禁跨尺寸混比**：`flutter_latest/ptilo/desktop/` 下仅存在 `library-novels.png`（`1920×1209`，小说作品列表页）与 `shaft-longNovel.png`（`1920×1209`，长篇小说榜），无任何 `NovelReaderView` 阅读器主视图实机基线；`flutter_latest/ptilo/mobile/` 下同样仅存 `library-novels.png` 与 `shaft-longNovel.png`（均为 `585×1209`）。现有 NSH 截图为 `2560×1600`（`1280×800@2x`），按本卡规则**严禁调用 `compare_parity.py` 跨尺寸缩放混比**，故无四联图、无 `MAE` / `Match(<=12)`。
  2. **沙盒阻断本轮重采**：在 `glow-air` 当前 Seatbelt 沙盒内执行 `nsh test --target macos --offline` 时，`nsh-macos-host` 无法连接 `com.apple.hiservices-xpcservice` / WindowServer；Zeron 引擎运行但 IPC 未监听，且 `ZERON_RUN_FILE` 不存在；Paseo CLI 备选通道在沙盒内返回 `Operation not permitted`。本回执基于目录内既有 `2026-12-30 18:42` 实图与 `flutter_latest/ptilo/desktop/` 基线完成尺寸对照与人工核图差异记录。
- **改动边界**：仅新增本只追加回执；未修改源码、`vendor/`、`.nsh/`、`done_queue.jsonl`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `git add` 或提交。

## 1. 命令与退出码记录

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`, `Mode: synced`, `IPC: not listening on 127.0.0.1:27654` |
| 2 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline NovelReaderShellRealParity.test.tsx`（默认无网络权限） | `1` | `open("./NovelReaderShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| 3 | 同上（`RequiresNetworkAccess: true`） | `1` | `open("./NovelReaderShellRealParity.tsx"): the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice.` |
| 4 | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1 \| head -n 40` | `0`（标准输出报错） | `Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)` |
| 5 | `PASEO workspace ls --json`（备选检查） | `0`（stderr/stdout 报错） | `/bin/sh: line 2: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted` |
| 6 | `uv run --no-project --with pillow python -c '...'`（读取 6 张 PNG 尺寸与模式） | `0` | 见第 2 节尺寸对照表 |

> **未执行 `compare_parity.py`**：因为 (1) 无同构 Flutter 阅读器主视图基线，(2) `2560×1600` ≠ `1920×1209`，且 `compare_parity.py` 会静默执行 `ns.resize((w, h), Image.Resampling.LANCZOS)`。

## 2. 原图路径与尺寸对照（无同构可比基线）

### 2.1 NSH 现有真实截图（`group_novel_reader_shell_real/nsh/`）

| 文件名 | 绝对路径 | 像素尺寸 | 色彩模式 | 大小 | 修改时间 | 画面内容 |
| --- | --- | --- | --- | ---: | --- | --- |
| `novel_reader_dark.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_dark.png` | `2560×1600` | RGBA | 505,514 B | `2026-12-30 18:42` | 暗色阅读器主视图 + 右上展开「目录（3）·书签（0）」浮层 |
| `novel_reader_light.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_light.png` | `2560×1600` | RGBA | 513,264 B | `2026-12-30 18:42` | 切换 light 主题态 + 右上展开「搜索正文」浮层（正文底色与面板仍为暗色，见 Top 2） |

### 2.2 Flutter 真实基线（`flutter_latest/ptilo/` 下全部 `*novel*` 文件）

| 文件名 | 相对路径（基于 `flutter_latest/`） | 像素尺寸 | 色彩模式 | 大小 | 画面内容 | 同构判定 |
| --- | --- | --- | --- | ---: | --- | --- |
| `library-novels.png` | `ptilo/desktop/library-novels.png` | `1920×1209` | RGBA | 200,114 B | 暗色 `ptiloSage`，含左轨，小说作品列表页（「推荐小说 / 热门标签」） | **NON-ISO**（非阅读器主视图 + 尺寸不同） |
| `shaft-longNovel.png` | `ptilo/desktop/shaft-longNovel.png` | `1920×1209` | RGBA | 883,819 B | 暗色 `ptiloSage`，含左轨，长篇小说榜网格页 | **NON-ISO**（非阅读器主视图 + 尺寸不同） |
| `library-novels.png` | `ptilo/mobile/library-novels.png` | `585×1209` | RGBA | 124,873 B | 移动端小说作品列表页 | **NON-ISO**（端型/视图/尺寸均不同） |
| `shaft-longNovel.png` | `ptilo/mobile/shaft-longNovel.png` | `585×1209` | RGBA | 1,642,449 B | 移动端长篇小说榜 | **NON-ISO**（端型/视图/尺寸均不同） |

- **四联图路径**：无（因无同构基线且尺寸不一致，未生成混比 4-Panel）。
- **MAE / Match(`<=12`)**：不适用（未执行跨尺寸比对）。

## 3. Top 5 差异与实图核查问题

1. **缺失同构 Flutter 基线且像素尺寸不一致**：`flutter_latest/ptilo/desktop/` 下仅存小说列表页与长篇小说榜（`1920×1209`），缺少 `NovelReaderView` 打开正文后的实机暗色/亮色桌面截图；NSH harness 输出为 `2560×1600`，无法进行像素级对齐对比。
2. **亮色模式主题未穿透正文画布与浮层面板（真实 UI Bug）**：在 `novel_reader_light.png` 中，仅返回按钮、底部工具栏图标按钮、底栏进度药丸与搜索输入框切换为浅色，而**阅读器背景画布、正文文字、左上标题药丸与右上「搜索正文」浮层容器**仍保持暗色背景。
3. **正文插图标签裸文本泄露**：`novel_reader_dark.png` 与 `novel_reader_light.png` 均将 `[uploadedimage:img_station_01]` 直接渲染为原始纯文本，未解析为占位插图卡片或真实图片元素。
4. **右上悬浮面板遮挡正文行尾**：暗色图中「目录（3）·书签（0）」浮层覆盖第一段末尾文字；亮色图中「搜索正文」浮层覆盖多行正文右侧文字，缺少右侧栏分栏或正文避让边距。
5. **交互态与真实数据形态差异**：NSH 实图为演示短文 + 展开浮层态（包含可见「分页符」居中提示、进度固定 `0%`、图锚点显示 `图1`），与真实 app 中的小说阅读页默认纯净态尚无对照基线。

## 4. Harness 约束核查

- `group_novel_reader_shell_real/nsh.json` 复用零依赖 `resolve.alias` shim：
  - `venire-ptilo-native` → `./venire-ptilo-native.mock.ts`
  - `venire-state-nshm` → `./venire-state-nshm.mock.ts`
  - `venire-reader` → `./venire-reader.mock.tsx`
  - `nsh-m3` → `./nsh-m3.shim.tsx`
  - `nsh-m3/icons/rounded` → `./nsh-m3-icons.shim.ts`
- 无 `dependencies: {"nsh-m3": ...}`，符合防 `.describe.lock` 约束。
- **未标 `VERIFIED`**，待补齐同构基线与宿主机重采后流转。

## 5. 宿主机后续可执行步骤

1. 在真实 Ptilo 桌面端（`vendor/ptilo` `venire`）打开小说阅读器主视图，补采暗色/亮色同构桌面基线（固定尺寸，例如 `1920×1209` 或统一 `2560×1600`）放入 `flutter_latest/ptilo/desktop/`（如 `novel-reader-dark.png`）。
2. 在宿主机（非 Seatbelt 沙盒）对齐窗口尺寸与初始状态（纯净阅读态 / 展开目录态）后重跑：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real && \
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline NovelReaderShellRealParity.test.tsx
   ```
3. 仅在同尺寸、同主题、同状态截图就绪后执行：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "<flutter_same_size.png>" "<nsh_same_size.png>" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real/compare/<name>_4panel.png" \
     "<title>"
   ```
4. 在允许修改源码的独立任务卡中排查并修复：(a) `light` 主题未穿透正文画布/标题药丸/搜索面板的问题；(b) `[uploadedimage:...]` 裸文本泄露；(c) 右上浮层遮挡正文行尾问题。

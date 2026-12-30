# V29-R216F-HEL-PARITY-BOOKMARK-SUITE 回执

- **任务**: `V29-R216F-HEL-PARITY-BOOKMARK-SUITE`（收藏页明暗双主题 4-Panel 套件真实截图与 4-Panel 对照）
- **日期**: `2026-12-30`
- **截图组目录**: `nsh/migration/screenshots/group_library_shell_real/`（`group_bookmark_real/` 不存在，按同主题核实，未跨组混比）
- **关联任务卡**（按 `backlog/tasks/nsh-9 - Group-E-Library-Me-AST-独立适配器与交互行为验收.md` 核对）:
  - `NSH-9`: `[Group E] Library & Me AST 独立适配器与交互行为验收`（`ordinal: 9000`, `milestone: m-0`, `dependencies: []`, `status: In Progress`, `assignee: ['@group-e']`, `priority: high`）
- **状态**: **PARTIAL / BLOCKED（缺证据，不得标为 `VERIFIED`）**
  - 已完成组内目录核实、原图尺寸与亮度校验、桌面浅色与桌面暗色 2 组新 4-Panel 对照图生成及 Top 5 差异复算。
  - **移动端浅色与暗色 NSH 原图缺失**（`LibraryShellRealMobileParity.{tsx,test.tsx}` 已就绪，视口 `390×806`），受 `ZERON_RUN_FILE` 缺失及沙箱 `Operation not permitted`（无法启动 dev server 与访问 `/Volumes/BOX/rossi-target`）阻断，无法在当前会话自采新截图。
  - **`flutter_latest/ptilo/{desktop,mobile}/` 无浅色主题基线**，当前桌面浅色对照为 NSH Light (`mean_rgb=87.2`) vs Flutter Dark 基线 (`mean_rgb=84.2`)，桌面双端原图尺寸 `2560×1600` 与 Flutter 基线 `1920×1209` 存在缩放对齐（`compare_parity.py` 内部按 Flutter 尺寸 `LANCZOS` 对齐），且 `Match(<=12)` 均低于 `95%`。

## 1. 环境与 Zeron CLI 状态

- `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）:
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- `printf '{"command":"echo ZERON_OK"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（退出码 `1`）:
  - `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`（退出码 `0`）: `nsh 0.11.1 (9b9260c)`
- `ls -la /Volumes/BOX/rossi-target`（退出码 `0` 管道前原报错）: `ls: /Volumes/BOX/rossi-target: Operation not permitted`
- 直跑 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryShellRealMobileParity.test.tsx`（退出码 `1`）:
  - `✗ LibraryShellRealMobileParity.test.tsx › PtiloLibraryPage mobile real parity (Dark & Light) (316ms)`
  - `open("./LibraryShellRealMobileParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
  - `error 1 test: 0 passed, 1 failed (395ms)`

## 2. 目录与原图精确尺寸核实

- `nsh/migration/screenshots/group_bookmark_real/` **不存在**；按历史回执（`20261230-r215f_hel-parity-bookmark-light.md`、`20261230-r215i_hel-parity-bookmark-dark.md`）与同主题核实为 **`nsh/migration/screenshots/group_library_shell_real/`**。
- `flutter_latest/ptilo/{desktop,mobile}/` 中无 `*book*` 文件，收藏页基线为 `tab-library.png`。

| 套件 | Flutter 真实基线 | 精确尺寸与亮度 | NSH 原图 | 精确尺寸与亮度 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 浅色桌面 | `flutter_latest/ptilo/desktop/tab-library.png` | `1920×1209` RGBA (`mean_rgb=84.2`, `1,989,029` bytes) | `group_library_shell_real/nsh/library_shell_light.png` | `2560×1600` RGBA (`mean_rgb=87.2`, `2,797,145` bytes) | 已跑（**无 Flutter Light 基线**；`LANCZOS` 缩放对齐） |
| 浅色移动 | `flutter_latest/ptilo/mobile/tab-library.png` | `585×1209` RGBA (`mean_rgb=74.8`, `584,883` bytes) | `group_library_shell_real/nsh/library_shell_mobile_light.png` | **MISSING** | **BLOCKED** |
| 暗色桌面 | `flutter_latest/ptilo/desktop/tab-library.png` | `1920×1209` RGBA (`mean_rgb=84.2`, `1,989,029` bytes) | `group_library_shell_real/nsh/library_shell_dark.png` | `2560×1600` RGBA (`mean_rgb=38.5`, `2,804,199` bytes) | 已跑（`2560×1600` vs `1920×1209`，`LANCZOS` 缩放对齐） |
| 暗色移动 | `flutter_latest/ptilo/mobile/tab-library.png` | `585×1209` RGBA (`mean_rgb=74.8`, `584,883` bytes) | `group_library_shell_real/nsh/library_shell_mobile_dark.png` | **MISSING** | **BLOCKED** |

## 3. 执行命令、退出码与四联图产物

### 3.1 执行命令

```bash
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real/nsh/library_shell_light.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real/compare/r216f_bookmark_desktop_light_4panel.png" \
  "V29-R216F Bookmark Desktop Light (Flutter Dark 1920x1209 vs NSH Light 2560x1600)" && \
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real/nsh/library_shell_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real/compare/r216f_bookmark_desktop_dark_4panel.png" \
  "V29-R216F Bookmark Desktop Dark (Flutter Dark 1920x1209 vs NSH Dark 2560x1600)"
```

- **退出码**: `0`

### 3.2 四联图指标（`compare_parity.py` 输出口径）

| 套件 | 四联图路径 | 尺寸与大小 | MAE | Match(<=12) | 退出码 |
| --- | --- | --- | ---: | ---: | ---: |
| 浅色桌面 | `nsh/migration/screenshots/group_library_shell_real/compare/r216f_bookmark_desktop_light_4panel.png` | `7740×1265` RGB (`6,054,352` bytes) | `98.20` | `15.2%` | `0` |
| 浅色移动 | 未产出（缺 `library_shell_mobile_light.png`） | - | N/A | N/A | 未执行 |
| 暗色桌面 | `nsh/migration/screenshots/group_library_shell_real/compare/r216f_bookmark_desktop_dark_4panel.png` | `7740×1265` RGB (`6,098,319` bytes) | `57.76` | `30.3%` | `0` |
| 暗色移动 | 未产出（缺 `library_shell_mobile_dark.png`） | - | N/A | N/A | 未执行 |

## 4. Top 5 差异（`1920×1209` 基准坐标，与 `compare_parity.py` 同口径 `max(dr,dg,db)<=12`）

### 4.1 浅色桌面（Flutter Dark `tab-library.png` vs NSH Light `library_shell_light.png`）

| 排名 | 区域 | MAE | Match(<=12) | 归因 |
| ---: | --- | ---: | ---: | --- |
| 1 | `Header (y<80, x>=96)` | `209.39` | `0.3%` | 浅色 NSH 对照深色 Flutter 基线的主题极性反转 |
| 2 | `Sidebar (x<96)` | `198.16` | `0.2%` | 侧栏浅/深主题极性反转 |
| 3 | `FilterChips (265<=y<350, x>=96)` | `184.84` | `5.2%` | 浅/深 Chip 表面差异 + 原图早于后续微调未重采 |
| 4 | `Grid (y>=350, x>=96)` | `89.13` | `4.8%` | 真实作品图 vs 离线色块占位 + 浅/深背景差异 |
| 5 | `MirrorCard (80<=y<265, x>=96)` | `18.04` | `79.5%` | 结构最接近区域；浅/深边距与文字抗锯齿差异 |

### 4.2 暗色桌面（Flutter Dark `tab-library.png` vs NSH Dark `library_shell_dark.png`）

| 排名 | 区域 | MAE | Match(<=12) | 归因 |
| ---: | --- | ---: | ---: | --- |
| 1 | `Grid (y>=350, x>=96)` | `78.93` | `7.3%` | 真实作品封面图 vs 离线色块/占位数据差异 |
| 2 | `FilterChips (265<=y<350, x>=96)` | `19.44` | `67.9%` | 筛选 Chip 表面、间距与圆角差异 |
| 3 | `Sidebar (x<96)` | `13.34` | `82.0%` | 侧栏图标、字形抗锯齿与细微偏移 |
| 4 | `Header (y<80, x>=96)` | `12.45` | `80.5%` | 顶栏控件排布与字体渲染差异 |
| 5 | `MirrorCard (80<=y<265, x>=96)` | `11.93` | `80.2%` | 整体结构最接近，差异集中在文案/内边距与抗锯齿 |

## 5. 阻塞与宿主机剩余复跑步骤

1. 在具备 macOS GUI、`ZERON_RUN_FILE` 及 `/Volumes/BOX/rossi-target` 写权限的终端运行：

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
  LibraryShellRealParity.test.tsx LibraryShellRealMobileParity.test.tsx
```

2. 补采齐 4 张原图（并建议补采 Flutter Light 基线、对齐原生尺寸）后，复跑 4 组 `compare_parity.py`：

```bash
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  ../flutter_latest/ptilo/desktop/tab-library.png nsh/library_shell_light.png \
  compare/r216f_bookmark_desktop_light_4panel.png "V29-R216F Bookmark Desktop Light"

uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  ../flutter_latest/ptilo/mobile/tab-library.png nsh/library_shell_mobile_light.png \
  compare/r216f_bookmark_mobile_light_4panel.png "V29-R216F Bookmark Mobile Light"

uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  ../flutter_latest/ptilo/desktop/tab-library.png nsh/library_shell_dark.png \
  compare/r216f_bookmark_desktop_dark_4panel.png "V29-R216F Bookmark Desktop Dark"

uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  ../flutter_latest/ptilo/mobile/tab-library.png nsh/library_shell_mobile_dark.png \
  compare/r216f_bookmark_mobile_dark_4panel.png "V29-R216F Bookmark Mobile Dark"
```

## 6. 边界核查

- **仅新增**:
  - `nsh/migration/screenshots/group_library_shell_real/compare/r216f_bookmark_desktop_light_4panel.png`
  - `nsh/migration/screenshots/group_library_shell_real/compare/r216f_bookmark_desktop_dark_4panel.png`
  - `nsh/migration/handoffs/20261230-r216f_hel-parity-bookmark-suite.md`
- 未修改源码、`vendor/`、`.nsh/`、共享热点文件；未执行 `git commit`。

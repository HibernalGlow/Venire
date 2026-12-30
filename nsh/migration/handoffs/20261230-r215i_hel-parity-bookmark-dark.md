# V29-R215I-HEL-PARITY-BOOKMARK-DARK Handoff

- **Date**: 2026-12-30
- **Status**: PARTIAL（目录已核实为 `group_library_shell_real/`；桌面暗色 4-Panel 已产出并按 `compare_parity.py` 精确口径复算 Top 5 区域差异；移动端暗色截图 `library_shell_mobile_dark.png` 缺失，且受 `ZERON_RUN_FILE` 缺失及沙箱 `Operation not permitted` 无法启动 dev server 阻断，缺证据，未标为 `VERIFIED`）
- **Task / Card**: `NSH-9`（`[Group E] Library & Me AST 独立适配器与交互行为验收`，`ordinal: 9000`，`dependencies: []`，`status: In Progress`）

## 1. 目录与原图尺寸核实

- `nsh/migration/screenshots/group_bookmark_real/` **不存在**；按同主题与姊妹回执 `20261230-r215f_hel-parity-bookmark-light.md` 核实为 **`nsh/migration/screenshots/group_library_shell_real/`**（未跨组混比）。
- 原图精确尺寸：
  - Flutter 桌面基线：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png` — **`1920x1209` (RGBA)**（Dark `ptiloSage` 主题）
  - Flutter 移动基线：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-library.png` — **`585x1209` (RGBA)**（Dark `ptiloSage` 主题）
  - NSH 桌面暗色（既有）：`nsh/migration/screenshots/group_library_shell_real/nsh/library_shell_dark.png` — **`2560x1600` (RGBA)**
  - NSH 桌面亮色（既有）：`nsh/migration/screenshots/group_library_shell_real/nsh/library_shell_light.png` — **`2560x1600` (RGBA)**
  - NSH 移动暗色：**MISSING**（harness `LibraryShellRealMobileParity.{tsx,test.tsx}` 已就绪，视口 `390x806`，待宿主机非沙箱执行）
  - NSH 移动亮色：**MISSING**

## 2. 执行命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status` → exit **`0`**
   - 输出：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
2. `printf '{"command":"echo ZERON_OK"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → exit **`1`**
   - stderr：`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`
3. 直跑移动端截图测试：
   ```bash
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryShellRealMobileParity.test.tsx
   ```
   → exit **`1`**（`0 passed, 1 failed (538ms)`）
   - stderr：`open("./LibraryShellRealMobileParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
4. 桌面暗色 4-Panel：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real/nsh/library_shell_dark.png \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real/compare/library_shell_dark_4panel.png \
     "Library Shell Dark (Flutter Dark Baseline 1920x1209 vs NSH Dark 2560x1600)"
   ```
   → exit **`0`**，**`MAE=57.76, Match(<=12)=30.3%`**

## 3. Top 5 差异（桌面 Dark：`tab-library.png` `1920x1209` vs `library_shell_dark.png` `2560x1600` LANCZOS 对齐）

口径与 `compare_parity.py` 一致（`MAE` 为 RGB 三通道绝对差均值，`Match(<=12)` 为 `max(dr, dg, db) <= 12` 像素占比）：

| 排名 | 区域（`1920x1209` 基准坐标） | MAE | Match(<=12) | 归因 |
| --- | --- | --- | --- | --- |
| 1 | `Grid (y>=350, x>=96)` | `78.93` | `7.3%` | 真实作品封面图 vs 离线色块/占位数据差异 |
| 2 | `FilterChips (265<=y<350, x>=96)` | `19.44` | `67.9%` | 筛选 Chip 表面、间距与圆角差异 |
| 3 | `Sidebar (x<96)` | `13.34` | `82.0%` | 侧栏图标、字形抗锯齿与细微偏移 |
| 4 | `Header (y<80, x>=96)` | `12.45` | `80.5%` | 顶栏控件排布与字体渲染差异 |
| 5 | `MirrorCard (80<=y<265, x>=96)` | `11.93` | `80.2%` | 整体结构最接近，差异集中在文案/内边距与抗锯齿 |

> 注：原图尺寸为 Flutter `1920x1209` vs NSH `2560x1600`（`compare_parity.py` 内部按 Flutter 尺寸执行 LANCZOS 缩放对齐），并非跨组混比；待宿主机可启动 dev server 后建议按同尺寸 `1920x1209` 或统一 Retina 比例复采桌面与移动端暗色原图。

## 4. 产物路径

- Flutter 桌面基线：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png`（`1920x1209` RGBA）
- Flutter 移动基线：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-library.png`（`585x1209` RGBA）
- NSH 桌面暗色原图：`nsh/migration/screenshots/group_library_shell_real/nsh/library_shell_dark.png`（`2560x1600` RGBA）
- 桌面暗色 4-Panel：`nsh/migration/screenshots/group_library_shell_real/compare/library_shell_dark_4panel.png`（`7740x1265` RGB）
- 移动端暗色原图与 4-Panel：缺失（待宿主机执行）

## 5. 宿主机剩余复跑步骤

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
  LibraryShellRealParity.test.tsx LibraryShellRealMobileParity.test.tsx

uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  ../flutter_latest/ptilo/desktop/tab-library.png nsh/library_shell_dark.png \
  compare/library_shell_dark_4panel.png "Library Shell Dark (Flutter Dark Baseline vs NSH Dark 1920x1209)"

uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  ../flutter_latest/ptilo/mobile/tab-library.png nsh/library_shell_mobile_dark.png \
  compare/library_shell_mobile_dark_4panel.png "Library Shell Mobile Dark (Flutter Dark Baseline vs NSH Dark 585x1209)"
```

## 6. 边界自检

- 仅修改 `nsh/migration/screenshots/group_library_shell_real/compare/library_shell_dark_4panel.png` 与本回执 `nsh/migration/handoffs/20261230-r215i_hel-parity-bookmark-dark.md`。
- 未碰源码、`vendor/`、`.nsh/`、共享热点文件；未执行 `git commit`。

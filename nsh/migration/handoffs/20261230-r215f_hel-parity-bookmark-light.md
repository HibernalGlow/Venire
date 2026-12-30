# V29-R215F-HEL-PARITY-BOOKMARK-LIGHT Handoff

- **Date**: 2026-12-30
- **Status**: PARTIAL（目录已核实为 `group_library_shell_real/`；桌面浅色与深色对照 4-Panel 已产出；零依赖 harness 缺失的 `BottomSheet` shim 与 `venire-state-nshm` mock 已补齐并新增移动端 harness；新截图与移动端截图受 `ZERON_RUN_FILE` 缺失及沙箱 `com.apple.hiservices-xpcservice` 连接失效阻断，缺证据，未标为 `VERIFIED`）
- **Task / Card**: `NSH-9`（`[Group E] Library & Me AST 独立适配器与交互行为验收`，`ordinal: 9000`，`In Progress`）

## 1. 目录与原图尺寸核实

- `nsh/migration/screenshots/group_bookmark_real/` **不存在**；按同主题核实为 **`nsh/migration/screenshots/group_library_shell_real/`**（未跨组混比）。
- 原图精确尺寸：
  - Flutter 桌面基线：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png` — **`1920x1209` (RGBA)**（Dark `ptiloSage` 主题；`flutter_latest/` 下**无 Light 主题基线**）
  - Flutter 移动基线：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-library.png` — **`585x1209` (RGBA)**（Dark `ptiloSage` 主题；**无 Light 主题基线**）
  - NSH 桌面浅色（既有）：`nsh/migration/screenshots/group_library_shell_real/nsh/library_shell_light.png` — **`2560x1600` (RGBA)**（mtime `Dec 30 19:30`，早于 `r207` `19:36` 微调）
  - NSH 桌面深色（既有）：`nsh/migration/screenshots/group_library_shell_real/nsh/library_shell_dark.png` — **`2560x1600` (RGBA)**（mtime `Dec 30 19:30`）
  - NSH 移动浅/深色：缺失（已新增 `LibraryShellRealMobileParity.tsx` + `LibraryShellRealMobileParity.test.tsx`，视口 `390x806`，对齐 `585x1209` 比例）

## 2. 本轮 Harness 补齐（仅改 `group_library_shell_real/`）

- `nsh/migration/screenshots/group_library_shell_real/nsh-m3.shim.tsx`：补导出 `BottomSheet`（修复 `VenireWidgetInspector.tsx:11` `[MISSING_EXPORT]`）。
- `nsh/migration/screenshots/group_library_shell_real/venire-state-nshm.mock.ts`：自 `group_discover_shell_real/` 复用零依赖 mock，并在 `nsh.json` 的 `resolve.alias` 注册 `"venire-state-nshm"`（修复 `[UNRESOLVED_IMPORT]`）。
- `nsh/migration/screenshots/group_library_shell_real/LibraryShellRealMobileParity.tsx` & `LibraryShellRealMobileParity.test.tsx`：新增 `390x806` 移动端 Dark/Light 自采测试。

## 3. 执行命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status` → exit **`0`**（`Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654`）
2. `printf '{"command":"..."}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → exit **`1`**
   - stderr: `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/.../run): No such file or directory (os error 2)`
3. 直跑 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryShellRealParity.test.tsx LibraryShellRealMobileParity.test.tsx` → 超时后手动终止（exit **`9`**）
   - stderr: `open("./LibraryShellRealMobileParity.tsx"): the host did not connect in 60 s: ... IORegisterForSystemPower failed ... Connection Invalid error for service com.apple.hiservices-xpcservice.`
4. 桌面浅色 4-Panel：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real/nsh/library_shell_light.png \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real/compare/library_shell_light_4panel.png \
     "Library Shell Light (Flutter Dark Baseline vs NSH Light 1920x1209)"
   ```
   → exit **`0`**，**`MAE=98.20, Match(<=12)=15.2%`**
5. 桌面深色 4-Panel（对照参考）：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real/nsh/library_shell_dark.png \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real/compare/library_shell_dark_4panel.png \
     "Library Shell Dark (Flutter Dark Baseline vs NSH Dark 1920x1209)"
   ```
   → exit **`0`**，**`MAE=57.76, Match(<=12)=30.3%`**

## 4. Top 5 差异（桌面 Light vs Flutter Dark `tab-library.png`，括注 Dark 对照）

| 排名 | 区域（`1920x1209` 基准坐标） | Light MAE | Light Match(<=12) | Dark MAE / Match | 归因 |
| --- | --- | --- | --- | --- | --- |
| 1 | `Header (y<80, x>=96)` | `209.39` | `0.3%` | `12.45` / `80.5%` | 浅色 NSH 对照深色 Flutter 基线的主题极性反转 |
| 2 | `Sidebar (x<96)` | `198.16` | `0.2%` | `13.34` / `82.0%` | 侧栏浅/深主题极性反转 |
| 3 | `FilterChips (265<=y<350, x>=96)` | `184.84` | `5.2%` | `19.44` / `67.9%` | 浅/深 Chip 表面差异 + `r207` 间距微调尚未重采 |
| 4 | `Grid (y>=350, x>=96)` | `89.13` | `4.8%` | `78.93` / `7.3%` | 真实作品图 vs 离线色块占位 + 浅/深背景差异 |
| 5 | `MirrorCard (80<=y<265, x>=96)` | `18.04` | `79.5%` | `11.93` / `80.2%` | 结构最接近区域；`r207` 卡高/边距微调尚未重采 |

> 备注：桌面浅/深原图与基线存在 `2560x1600` vs `1920x1209` 缩放（`compare_parity.py` 内部按 Flutter 尺寸 LANCZOS 对齐）；缺失的 Flutter Light 真机/实拍基线导致当前 Light MAE 偏高属跨主题预期现象。

## 5. 产物路径

- 桌面浅色 4-Panel：`nsh/migration/screenshots/group_library_shell_real/compare/library_shell_light_4panel.png`（`7740x1265` RGB）
- 桌面深色 4-Panel：`nsh/migration/screenshots/group_library_shell_real/compare/library_shell_dark_4panel.png`（`7740x1265` RGB）
- 移动端 harness：`nsh/migration/screenshots/group_library_shell_real/LibraryShellRealMobileParity.{tsx,test.tsx}`（待非沙箱宿主机执行）

## 6. 宿主机剩余复跑步骤

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
  LibraryShellRealParity.test.tsx LibraryShellRealMobileParity.test.tsx

uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  ../flutter_latest/ptilo/desktop/tab-library.png nsh/library_shell_light.png \
  compare/library_shell_light_4panel.png "Library Shell Light (Flutter Dark Baseline vs NSH Light 1920x1209)"

uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  ../flutter_latest/ptilo/mobile/tab-library.png nsh/library_shell_mobile_light.png \
  compare/library_shell_mobile_light_4panel.png "Library Shell Mobile Light (Flutter Dark Baseline vs NSH Light 585x1209)"
```

## 7. 边界自检

- 仅修改 `nsh/migration/screenshots/group_library_shell_real/` 与本回执 `nsh/migration/handoffs/20261230-r215f_hel-parity-bookmark-light.md`。
- 未碰源码、`vendor/`、`.nsh/`、共享热点文件；未执行 `git commit`。

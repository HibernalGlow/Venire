# 20261230-r215h_hel-parity-topbar-desktop

- **Task**: `【V29-R215H-HEL-PARITY-TOPBAR-DESKTOP】跨页顶栏桌面真实截图与 4-Panel 对照`
- **Card**: `NSH-8` — `[Group C] PtiloTopBar + VenireEnergyHeaderHorizon + OverlapBadge`（`ordinal: 8000`，`dependencies: []`，`assignee: @group-c`，`status: Done`）
- **Status**: `BLOCKED`（现有同尺寸桌面端 `1740x72` 4-Panel 已复跑通过；`RealTopBarShim` 桌面新自采图与移动端 `585x1209` NSH 原图因无可用非沙箱 GUI 通道而缺失，缺证据不得标为 `VERIFIED`）
- **Directory**: `nsh/migration/screenshots/group_c_topbar_real/`
- **Write Scope**: 仅更新 `nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png` 与本回执；未改源码、`vendor/`、`.nsh/`、共享热点文件；未执行 `git commit`。

## 1. 原图精确尺寸核实

### 组内文件（`nsh/migration/screenshots/group_c_topbar_real/`）
- `flutter/ptilo_real_topbar_recommend.png`: `1740x72` (`RGBA`, `10137 bytes`)
- `nsh/ptilo_real_topbar_recommend.png`: `1740x72` (`RGBA`, `17762 bytes`)
- `nsh/ptilo_real_topbar_framed.png`: `1760x92` (`RGBA`, `23419 bytes`) — **尺寸不一致，已排除，严禁与 `1740x72` Flutter 基线混比**
- `compare/ptilo_real_topbar_recommend_4panel.png`: `7020x128` (`RGB`, `66583 bytes`) — 本轮已重新生成

### `flutter_latest/ptilo/` 真实基线尺寸记录
- `desktop/tab-discover.png`: `1920x1209` (`1774468 bytes`)
- `desktop/tab-recommend.png`: `1920x1209` (`2317522 bytes`)
- `desktop/discover-recommend.png`: `1920x1209` (`5798363 bytes`)
- `mobile/tab-discover.png`: `585x1209` (`529443 bytes`)
- `mobile/tab-recommend.png`: `585x1209` (`642704 bytes`)
- `mobile/discover-recommend.png`: `585x1209` (`1510751 bytes`)

### 缺失原图
- `nsh/real_topbar_shim_dark.png` / `nsh/real_topbar_shim_light.png`（`RealTopBarShim.test.tsx`，`960x220`）
- `nsh/real_topbar_mobile_585x1209.png`（`RealTopBarMobileShim.test.tsx`，`585x1209`）

## 2. 已执行验证与 4-Panel 结果（桌面 `1740x72`）

- **命令**:
  ```bash
  uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/flutter/ptilo_real_topbar_recommend.png" \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/nsh/ptilo_real_topbar_recommend.png" \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png" \
    "Group C TopBar Desktop (1740x72) Recommend Parity"
  ```
- **退出码**: `0`
- **输出路径**: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png`
- **指标**: `MAE=2.60`，`Match(<=12)=96.3%`（精确 `96.30%`，`4636 px / 125280 px` 超过 `12`）
- **Top 5 差异区间**（`1740x72` 按 12 等分横向条带统计）：
  1. `x=[0,145)`: `MAE=10.17`, `Mismatch(>12)=11.58%` (`1209 px`)
  2. `x=[1305,1450)`: `MAE=6.46`, `Mismatch(>12)=8.81%` (`920 px`)
  3. `x=[1450,1595)`: `MAE=5.62`, `Mismatch(>12)=8.82%` (`921 px`)
  4. `x=[1595,1740)`: `MAE=5.56`, `Mismatch(>12)=9.50%` (`992 px`)
  5. `x=[145,290)`: `MAE=3.36`, `Mismatch(>12)=5.69%` (`594 px`)

## 3. 阻塞项与完整错误

| 通道 | 命令 | 退出码 | 输出/错误摘要 |
| --- | --- | --- | --- |
| Zeron status | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| Zeron run_command | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)` |
| Paseo fallback | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 status` | `0` | `/bin/sh: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted` |
| 沙箱直接运行 NSH | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarShim.test.tsx` | `1` | `open("./RealTopBarShim.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed`） |

## 4. 剩余步骤

1. 在可监听本机端口且可访问 macOS WindowServer 的终端（或恢复 Zeron IPC `127.0.0.1:27654`）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarShim.test.tsx
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarMobileShim.test.tsx
   ```
2. 确认新产出原图尺寸后，补跑移动端（`585x1209` 对照 `flutter_latest/ptilo/mobile/tab-discover.png`）4-Panel，并将指标补记后再评估是否标为 `VERIFIED`。

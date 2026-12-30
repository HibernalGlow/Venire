# 20261230-r215e_hel-parity-topbar-mobile

- **Task**: `【V29-R215E-HEL-PARITY-TOPBAR-MOBILE】跨页顶栏移动端真实截图与 4-Panel 对照`
- **Status**: `BLOCKED`（缺移动端 NSH 原图与移动端 4-Panel 证据，不得标为 `VERIFIED`）
- **Directory**: `nsh/migration/screenshots/group_c_topbar_real/`
- **Write Scope**: 仅更新 `compare/ptilo_real_topbar_recommend_4panel.png` 与本回执；未改动源码、`vendor/`、`.nsh/`、共享热点文件；未执行 `git commit`。

## 1. 原图精确尺寸核实

### 组内现有文件（`group_c_topbar_real/`）
- `flutter/ptilo_real_topbar_recommend.png`: `1740x72`（10137 bytes）
- `nsh/ptilo_real_topbar_recommend.png`: `1740x72`（17762 bytes）
- `nsh/ptilo_real_topbar_framed.png`: `1760x92`（23419 bytes）— **尺寸不同，已排除，未与 1740x72 Flutter 基线混比**
- `compare/ptilo_real_topbar_recommend_4panel.png`: `7020x128`（已用 `compare_parity.py` 重新生成）
- 缺失：`nsh/real_topbar_mobile_585x1209.png`（移动端 NSH 自采图）

### `flutter_latest/ptilo/` 真实基线尺寸
- `flutter_latest/ptilo/mobile/tab-discover.png`: `585x1209`（529443 bytes）— `RealTopBarMobileShim.tsx` 对应基线
- `flutter_latest/ptilo/mobile/tab-recommend.png`: `585x1209`（642704 bytes）
- `flutter_latest/ptilo/mobile/discover-recommend.png`: `585x1209`（1510751 bytes）
- `flutter_latest/ptilo/desktop/tab-discover.png`: `1920x1209`（1774468 bytes）
- `flutter_latest/ptilo/desktop/tab-recommend.png`: `1920x1209`（2317522 bytes）
- `flutter_latest/ptilo/desktop/discover-recommend.png`: `1920x1209`（5798363 bytes）

## 2. 已完成可执行项（桌面端同尺寸 4-Panel）

- **命令**:
  ```bash
  uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/flutter/ptilo_real_topbar_recommend.png" \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/nsh/ptilo_real_topbar_recommend.png" \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png" \
    "Group C TopBar Desktop (1740x72) Recommend Parity"
  ```
- **退出码**: `0`
- **输出**:
  - `MAE=2.60`, `Match(<=12)=96.3%`
  - 4-Panel: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png`
- **Top 5 差异区间**（按 12 等分横向条带统计，`1740x72`）：
  1. `x=[0,145)`: `MAE=10.17`, `Mismatch(>12)=11.80%` (`1232 px`)
  2. `x=[1305,1450)`: `MAE=6.46`, `Mismatch(>12)=8.81%` (`920 px`)
  3. `x=[1450,1595)`: `MAE=5.62`, `Mismatch(>12)=8.82%` (`921 px`)
  4. `x=[1595,1740)`: `MAE=5.56`, `Mismatch(>12)=9.50%` (`992 px`)
  5. `x=[145,290)`: `MAE=3.36`, `Mismatch(>12)=5.80%` (`606 px`)

## 3. 阻塞项与完整错误回传（移动端 NSH 自采）

| 通道 | 命令 | 退出码 | 错误摘要 |
| --- | --- | --- | --- |
| Zeron status | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| Zeron run_command | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)` |
| Paseo fallback | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace create ...` | `0` (stderr JSON error) | `DAEMON_NOT_RUNNING` / `ECONNREFUSED 127.0.0.1:6767` |
| 沙箱直接执行（无网） | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target ... nsh test --target macos --offline RealTopBarMobileShim.test.tsx` | `1` | `open("./RealTopBarMobileShim.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| 沙箱直接执行（有网） | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target ... nsh test --target macos --offline RealTopBarMobileShim.test.tsx` | `1` | `open("./RealTopBarMobileShim.tsx"): the host did not connect in 60 s`；`IORegisterForSystemPower failed`；`Connection Invalid error for service com.apple.hiservices-xpcservice.` |

## 4. 剩余步骤（需非沙箱 macOS GUI 通道执行）

1. 在已登录且可访问 macOS WindowServer 的终端（或恢复 Zeron IPC / 启动 Paseo daemon）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarMobileShim.test.tsx
   ```
2. 确认产出 `nsh/real_topbar_mobile_585x1209.png` 且尺寸为 `585x1209`。
3. 运行移动端 4-Panel 对比：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_mobile_585x1209.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/compare/real_topbar_mobile_585x1209_4panel.png" \
     "Group C TopBar Mobile (585x1209) Discover Dark Parity"
   ```
4. 将移动端命令、退出码、MAE、`Match(<=12)` 与 Top 5 差异补记后，再评估是否可标 `VERIFIED`。

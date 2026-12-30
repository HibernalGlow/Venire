# V29-R216B-HEL-PARITY-ME-SUITE 回执（group_me_shell_real）

- **状态**：`BLOCKED`（**NOT VERIFIED** — 沙盒内 `zeron tool call run_command` 缺 `ZERON_RUN_FILE` 读取权限，直跑 `nsh test --target macos --offline` 因沙盒阻断 macOS WindowServer / HIServices XPC 而超时；同时 `flutter_latest/ptilo/` 下缺浅色主题 `tab-me` 桌面与移动基线，严禁跨主题/跨尺寸混比）
- **截图组目录**：`nsh/migration/screenshots/group_me_shell_real/`
- **边界遵守**：仅在 `group_me_shell_real/` 新增独立 harness `MeSuiteR216b.tsx`、`MeSuiteR216b.test.tsx` 与输出目录 `nsh/r216b/`、`compare/r216b/`，并写入本回执；未触碰任何业务源码、`vendor/`、`.nsh/`、共享热点文件或既有 PNG，未执行 `git commit`。

## 1. 命令与退出码

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: listening on 127.0.0.1:27654` |
| Zeron 终端调用 | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/.../run): No such file or directory (os error 2)` |
| Paseo 备用探测 | `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" /Users/glow/.local/paseo-cli/node_modules/.bin/paseo workspace list --host 127.0.0.1:6767 --json` | `0` | `/bin/sh: .../paseo: Operation not permitted`（沙盒受限） |
| NSH 测试（无网络权限） | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 .../nsh test --target macos --offline MeSuiteR216b.test.tsx` | `1` | `cannot start a dev server: Operation not permitted (os error 1)` |
| NSH 测试（允许本地端口） | 同上（`RequiresNetworkAccess: true`） | `9`（超时终止） | dev server 正常启动，但 `nsh-macos-host` 在 60s 内无法连接：`IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice.` |
| 尺寸与极性核查 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 核实全部 `me` 基线与既有 NSH 实图的精确像素与明暗极性（见第 2 节） |
| `compare_parity.py` 4-Panel | **未执行** | N/A | 本轮 4 张新 NSH 原图未成功采集，且缺浅色 Flutter `tab-me` 桌面/移动基线 |

## 2. 已核实的精确基线与既有产物

### Flutter 基线（`nsh/migration/screenshots/flutter_latest/ptilo/`）
- 桌面基线 `flutter_latest/ptilo/desktop/tab-me.png`：`1920x1209`，606,624 B，`mean_lum=54.2`，**DARK**
- 移动基线 `flutter_latest/ptilo/mobile/tab-me.png`：`585x1209`，281,512 B，`mean_lum=63.9`，**DARK**
- 桌面编辑态 `flutter_latest/ptilo/desktop/me-edit.png`：`1920x1209`，1,310,072 B，`mean_lum=50.6`，**DARK**
- 移动编辑态 `flutter_latest/ptilo/mobile/me-edit.png`：`585x1209`，280,263 B，`mean_lum=50.2`，**DARK**
- **浅色基线缺失**：`flutter_latest/` 下全部 12 个 `*light*.png` 仅含 `detail`、`feed_cards`、`local_ranking`、`search`、`topbar`、`bubbles`、`sidebar`，**无任何浅色 Flutter `tab-me` 桌面或移动基线**。

### 组内既有 NSH 实图与四联图（`nsh/migration/screenshots/group_me_shell_real/`）
- `nsh/me_shell_dark.png`：`2560x1600`，436,332 B，`mean_lum=38.2`，**DARK**
- `nsh/me_shell_light.png`：`2560x1600`，435,489 B，`mean_lum=219.8`，**LIGHT**
- `compare/me_dark_4panel.png`：`7740x1265`，2,095,123 B，`mean_lum=39.0`，**DARK**
- `compare/me_dark_desktop_existing_4panel.png`：`7740x1265`，2,096,217 B，`mean_lum=39.0`，**DARK**

### 本轮已就绪的独立 Harness 文件（零依赖 shim，不覆盖旧产物）
- `nsh/migration/screenshots/group_me_shell_real/MeSuiteR216b.tsx`（`flex: 1, width: "100%", height: "100%"` 自适应桌面/移动 + `id:toggle-theme` 明暗切换）
- `nsh/migration/screenshots/group_me_shell_real/MeSuiteR216b.test.tsx`（覆盖桌面 `960x605` → `1920x1210` 与移动 `293x605` → `586x1210` 的 Dark/Light 共 4 组，输出至 `nsh/r216b/`）

## 3. 四组目标矩阵与对比指标

| 组别 | 逻辑/物理目标 | Flutter 基线 | NSH 实图路径 | 四联图路径 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- | --- |
| 浅色桌面 | `960x605` → `1920x1210` | **缺失**（无浅色 `tab-me`） | `nsh/r216b/me_light_desktop_960x605.png`（待采） | `compare/r216b/me_light_desktop_4panel.png`（待基线） | `N/A` | `N/A` |
| 浅色移动 | `293x605` → `586x1210` | **缺失**（无浅色 `tab-me`） | `nsh/r216b/me_light_mobile_293x605.png`（待采） | `compare/r216b/me_light_mobile_4panel.png`（待基线） | `N/A` | `N/A` |
| 暗色桌面 | `960x605` → `1920x1210` | `flutter_latest/ptilo/desktop/tab-me.png` (`1920x1209`, DARK) | `nsh/r216b/me_dark_desktop_960x605.png`（待采） | `compare/r216b/me_dark_desktop_4panel.png`（待采） | `N/A` | `N/A` |
| 暗色移动 | `293x605` → `586x1210` | `flutter_latest/ptilo/mobile/tab-me.png` (`585x1209`, DARK) | `nsh/r216b/me_dark_mobile_293x605.png`（待采） | `compare/r216b/me_dark_mobile_4panel.png`（待采） | `N/A` | `N/A` |

> 前置暗色桌面参考（来自既有回执 `20261230-r213d_hel-nsh76-me-login.md`，非本轮重跑）：`tab-me.png` (`1920x1209`) vs `me_shell_dark.png` (`2560x1600`) -> `MAE=32.06`, `Match(<=12)=51.4%`。

## 4. Top 5 已知差异（核实自既有实图与回执 `20261230-r215i_hel-parity-me-light2.md`）

1. **浅色模式 Account Hero 卡片深底黑字 Bug**（既有 `me_shell_light.png` 采样页面背景浅色、Hero 区域深色 RGB `(32.5, 37.4, 27.1)`，影响浅色可读性）。
2. **壳层结构差异**：独立 harness 仅渲染 `PtiloMePage` 主体，未包含桌面端左侧 Navigation Rail。
3. **尺寸与缩放差异**：既有 `me_shell_*.png` 为 `2560x1600` vs Flutter `1920x1209`；本轮 `MeSuiteR216b.test.tsx` 已改为 `960x605` (`1920x1210`) 与 `293x605` (`586x1210`) 对齐目标比例。
4. **顶部下载进度与诊断徽章**：NSH 显示全局下载进度条、`共享站点 1 · 进行 1 · 完成 1` 与 `运行健康 100`，Flutter 基线无此区域。
5. **Mock 数据与预览缩略图**：NSH 账号/统计（`明澈` / `128` / `36`）及收藏预览空态与 Flutter 真实基线（`canwang` / `30` / `41` + 真实作品缩略图）不一致。

## 5. 解除阻塞的剩余步骤

1. 在具备 macOS GUI/WindowServer 权限的无沙盒终端中直接运行已就绪的测试：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MeSuiteR216b.test.tsx
   ```
2. 运行暗色桌面与暗色移动四联图对比：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png" "nsh/migration/screenshots/group_me_shell_real/nsh/r216b/me_dark_desktop_960x605.png" "nsh/migration/screenshots/group_me_shell_real/compare/r216b/me_dark_desktop_4panel.png" "R216B Me Dark Desktop (1920x1209)"
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png" "nsh/migration/screenshots/group_me_shell_real/nsh/r216b/me_dark_mobile_293x605.png" "nsh/migration/screenshots/group_me_shell_real/compare/r216b/me_dark_mobile_4panel.png" "R216B Me Dark Mobile (585x1209)"
   ```
3. 补采 **Flutter 浅色 `tab-me` 桌面 (`1920x1209`) 与移动 (`585x1209`) 基线** 后，再运行浅色桌面与浅色移动四联图对比；另开源码任务修复浅色模式下 `PtiloMePage` Account Hero 卡片深底问题。

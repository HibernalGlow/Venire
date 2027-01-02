---
id: 20270101-1715_hel-to-coordinator_v29-r242a-hel-feat-nsh45
from: hel-r242a
to: coordinator
task: NSH-45
type: handoff
status: open
created: 2027-01-01 17:15
---

# 【V29-R242A-HEL-FEAT-NSH45】工作区气泡后端化迁移核验与 Paseo 实跑交接

- **Status**: `PARTIAL`（**不得标为 `VERIFIED`**）
- **Task Card**: `backlog/tasks/nsh-45 - 工作区气泡后端化迁移-venire_bubbles_core-驱动-NSH-气泡-UI-并兼容-Flutter.md`（`status: In Progress`，`dependencies: NSH-43, NSH-44`，`priority: medium`）
- **Constraints Check**:
  - 仅新增本独立 handoff 与独立四联图目录 `nsh/migration/screenshots/parity_r242a_nsh45/`。
  - 未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/nsh.json`、`nsh/workbench/App.tsx`）。
  - 未触碰用户原生 Telegram 对话/远程浏览器/Quill 会话，未重启应用，未修改系统设置，未执行 `git commit`。

## 摘要

已完成 `NSH-45` 的架构/边界复核、`core/venire_bubbles_core` 单测实跑、`venire-bubbles-nshm` 编译与运行期诊断、`nsh` 版本差异定位，以及深色/浅色 × 裁剪/隔离四组四联对照图实测；Zeron IPC 未监听且本地沙箱阻塞 `.rustup`，已按要求新建独立 Paseo 会话与终端（`Venire` / `NSH-45 Bubbles Crux (r242a)` / `nsh45-verify`）执行全部 Cargo 与 NSH 验证。

## 实测与验收证据

### 1. 架构、边界与环境状态
- `nsh/workbench/nsh.json` **已注册** `"venire-bubbles-nshm": { "path": "ext/venire-bubbles-nshm" }`。
- `nsh/workbench/src/appBubblesController.ts` **已接入** `BubblesFacade`（`venire-bubbles-nshm`），TS 侧仅保留投影与一次性图片交接。
- `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` → 退出码 **`0`**（`PASS: NSH-43 boundary contract verified across 16 core/ crates`）。
- `grep -rn "venire_bubbles_core" flutter/packages/venire_workspace_bubbles | wc -l` → **`14`** 处兼容引用保持完整。
- `wc -l nsh/workbench/App.tsx` → **`711`** 行（超出 `<= 600` 行约束，已记录供 `coordinator` 统筹，本轮未改共享热点）。
- `df -h /` → `460Gi size, 13Gi used, 7.9Gi avail, 62%`（磁盘偏紧，本轮未触发 `no space left on device`）。
- `/Users/glow/.local/zeron-cli/zeron status` → 退出码 **`0`**（`Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`）。

### 2. 测试命令与退出码（Paseo 独立终端 `nsh45-verify`）
统一设置 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`：

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `cargo test --manifest-path core/venire_bubbles_core/Cargo.toml` | **`0`** | **`11 passed; 0 failed; 0 ignored`**（`0.00s`） |
| `cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml`（首轮） | **`101`** | 并行任务尚未落盘 `core/venire_state_core/src/domain/ai_compare.rs`，触发 `E0583` |
| `cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml`（二轮） | **`101`** | **编译已通过**（`53.80s`），测试二进制运行期 `SIGABRT`：`dyld: Library not loaded: @rpath/libswift_Concurrency.dylib` |
| `DYLD_FALLBACK_LIBRARY_PATH=/Applications/Xcode.app/Contents/Developer/Toolchains/XcodeDefault.xctoolchain/usr/lib/swift-5.5/macosx cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml` | *排队中* | 正在 Paseo 终端等待并行任务释放 `nsh/workbench/target` 文件锁 |
| `build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesFacadeContract.test.ts` | **`1`** | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesShowcase.test.tsx` | **`1`** | 同上版本错配（`0.11.1` vs `0.12.0`） |
| `build/nsh/nsh-latest/bin/nsh test --target macos --offline src/appBubblesController.test.ts` | **`1`** | `venire-bubbles-nshm is not linked for this target`（`nsh.json` test target alias/link 配置限制） |
| 版本核对：`/Users/glow/.nsh/bin/nsh --version` vs `build/nsh/nsh-latest/bin/nsh --version` | **`0`** | `/Users/glow/.nsh/bin/nsh` = **`nsh 0.12.0 (7b4d3a7)`**；`build/nsh/nsh-latest/bin/nsh` = **`nsh 0.11.1 (9b9260c)`** |

### 3. 四联对照图实测（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`，退出码 `0`）

| 场景 | Flutter 原图 | NSH 原图 | 四联图产物 | MAE | Match(<=12) | 差异结论 |
| --- | --- | --- | --- | ---: | ---: | --- |
| Dark (crop) | `.../flutter/sidebar_bubbles_real_dark.png` | `.../nsh/sidebar_bubbles_nsh_crop_dark.png` | `nsh/migration/screenshots/parity_r242a_nsh45/bubbles_dark_4panel.png` | `8.79` | `93.0%` | 几何/图标/角标高度一致，差异集中于字体光栅化与选中卡描边 |
| Light (crop) | `.../flutter/sidebar_bubbles_real_light.png` | `.../nsh/sidebar_bubbles_nsh_crop_light.png` | `nsh/migration/screenshots/parity_r242a_nsh45/bubbles_light_4panel.png` | `59.87` | `0.7%` | NSH crop 浅色背景呈整体灰暗/遮罩态，与 Flutter 纯白背景亮度差约 59 级 |
| Light (isolated) | `.../flutter/sidebar_bubbles_real_light.png` | `.../nsh/sidebar_bubbles_isolated_light.png` | `nsh/migration/screenshots/parity_r242a_nsh45/bubbles_light_isolated_4panel.png` | **`4.30`** | **`95.5%`** | 达标（`>= 95%`），剩余差异仅为细微字体抗锯齿 |
| Dark (isolated) | `.../flutter/sidebar_bubbles_real_dark.png` | `.../nsh/sidebar_bubbles_isolated_dark.png` | `nsh/migration/screenshots/parity_r242a_nsh45/bubbles_dark_isolated_4panel.png` | `4.32` | `94.5%` | 接近门禁（差 `0.5%`），差异主要为字形边缘与选中边框亮度 |

- **Motion Keyframe Filmstrip**: `N/A`（本轮未重采新动画帧）。

### 4. 代码层核查发现（未擅改源码，记录待拍板）
- `nsh/packages/venire-ui/src/components/bubbles/types.ts` 的 `getBubbleScheme(isDark, themeMode, expressiveColors)` 在未传入 `expressiveColors` 时，`energy` 与 `calm_m3e` 均回退到 `getEnergyBubbleScheme(isDark)`，导致 `BubblesShowcase.test.tsx:419` 断言 `energyDark.primary !== calmDark.primary` 必然失败（同为 `#F2F3F5`）。

## 涉及改动文件

- `nsh/migration/handoffs/20270101-1715_hel-to-coordinator_v29-r242a-hel-feat-nsh45.md`（本交接文件）
- `nsh/migration/screenshots/parity_r242a_nsh45/bubbles_dark_4panel.png`
- `nsh/migration/screenshots/parity_r242a_nsh45/bubbles_light_4panel.png`
- `nsh/migration/screenshots/parity_r242a_nsh45/bubbles_light_isolated_4panel.png`
- `nsh/migration/screenshots/parity_r242a_nsh45/bubbles_dark_isolated_4panel.png`

## 需要对方处理的事项 / 剩余步骤

- [ ] 等 `nsh/workbench/target` 构建锁释放后，读取 `/tmp/nsh45_r242a_run3.log` 与 `/tmp/nsh45_r242a_run4.log`（或使用 `/Users/glow/.nsh/bin/nsh` 0.12.0 重跑 `BubblesFacadeContract.test.ts` 与 `src/appBubblesController.test.ts`）。
- [ ] 更新或同步 `build/nsh/nsh-latest/bin/nsh`（当前 `0.11.1`），避免各任务因版本低于 `0.12.0` 报错。
- [ ] 核查 `nsh/workbench/nsh.json` 中 `venire-bubbles-nshm` 在 macOS test target 下的 link / `resolve.alias` 配置，解除 `src/appBubblesController.test.ts` 构建报错。
- [ ] 确认 `types.ts` 中 `getBubbleScheme` 无 `expressiveColors` 时的回退语义，并同步修正 `BubblesShowcase.test.tsx:419` 断言或补充独立 `calm_m3e` 回退色板。
- [ ] 补齐最新同时间桌面/移动端双端真实运行态截图并确保 `Dark (isolated)` / `Light (crop)` 均跨过 `Match(<=12) >= 95%` 门禁后再标记 `VERIFIED`。
- [ ] 统筹 `nsh/workbench/App.tsx` 当前 `711` 行超出 `<= 600` 行约束的拆分事宜。

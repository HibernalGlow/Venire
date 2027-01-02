# Handoff: [V29-R241H-HEL-FEAT-NSH35] P0 集成验证（Paseo 离线构建解锁 + 5/5 契约测试通过 + 四联图复核）

- **From**: `@group-integration`
- **To**: `@coordinator`
- **Task**: `NSH-35`（`[P0][集成验证] 瀑布流 + Connected Group + 顶部自定义 + 设置联动真实页面桌面与移动端验收`，`ordinal: 35000`）
- **Card Path**: `backlog/tasks/nsh-35 - P0-集成验证-瀑布流分组顶部自定义与设置联动真实页面桌面移动端验收.md`
- **Dependencies**: `NSH-14`、`NSH-33`、`NSH-34`、`NSH-13`、`NSH-32`
- **Unique Marker**: `V29-R241H-HEL-FEAT-NSH35`
- **Date**: `2027-01-01T14:55:00-08:00`
- **Status**: `PARTIAL` / 保持 `In Progress`（契约测试已 **5/5 通过 (RC=0)**；因全仓 `nsh check --offline` 存在跨模块预存 TSX 类型错误，且真实 `App.tsx` 桌面 `1920×1209` / 移动 `585×1209` 同态对照图尚未达到 `Match(<=12) >= 95%`，按铁律不得虚标 `VERIFIED`）

## 1. 写域与合规核对

- 主动关联目录：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`、`/Users/glow/.local/paseo-cli`。
- 仅追加本独立交接文件及独立隔离输出目录 `nsh/migration/screenshots/group_integration/r241h_hel_feat_nsh35/`。
- 未改动 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`、未重启应用、未修改系统设置、未触碰任何 Telegram 对话或会话。
- 磁盘检查（`df -h / /Users/glow/Base/Code/Freya/Venire`）：`/System/Volumes/Data` 可用 `11Gi`（`98%` 已用，未触发 `no space left on device`）。

## 2. 执行通路与关键阻塞解锁

### 2.1 Zeron 与 Paseo 回退
- `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`。
- 按技能与验证不可逃避铁律，切换至专用隔离 Paseo 工作区 **Venire / `V29-R241H-HEL-FEAT-NSH35`**（终端标签 `nsh35-verify`）执行全部离线验证命令。

### 2.2 `ort-sys` 离线链接解锁（重大进展）
- 沙箱外 `nsh` 默认版本为 `0.12.0`（仓库内 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，与 `nsh-m3` 要求的 `0.12.0` 不匹配）。
- 首次在 Paseo 终端运行 `nsh test --target macos --offline` 因缺少 `ORT_LIB_PATH` 触发 `ort-sys` 链接错误；在本机缓存定位到预编译库后，显式传入：
  ```bash
  ORT_LIB_PATH=/Users/glow/Library/Caches/ort.pyke.io/dfbin/aarch64-apple-darwin/612739f75438dc0a075461e1fb454226b4a1eb175e60a7271ba966bbbb972cd4
  ```
  完整解锁了离线 Rust crate 与 macOS development host 编译。

## 3. 验证命令与退出码

### 3.1 `nsh test --target macos --offline Nsh35IntegrationContracts.test.tsx`（通过）
- **命令**：
  ```bash
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  ORT_LIB_PATH=/Users/glow/Library/Caches/ort.pyke.io/dfbin/aarch64-apple-darwin/612739f75438dc0a075461e1fb454226b4a1eb175e60a7271ba966bbbb972cd4 \
  nsh test --target macos --offline Nsh35IntegrationContracts.test.tsx
  ```
- **退出码**：`0`
- **结果**：`5 tests: 5 passed, 0 failed`（macOS dev host 首次编译耗时 `5m 56s`，已缓存热复用）：
  1. `NSH-35 contract: calm_m3e dark/light tokens match across chrome, settings, and detail` (1ms) ✅
  2. `NSH-35 contract: energy mode neutral surfaces, ink, and outlines align across chrome, settings, and detail` (0ms) ✅
  3. `NSH-35 R29 matrix: calm_m3e / energy / custom seed dual-theme resolution` (1ms) ✅
  4. `NSH-35 contract: detail bento surface styles resolve exact corner radii matrix` (0ms) ✅
  5. `NSH-35 R29 contract: masonry mobile 2-col / desktop 5-col breakpoints & spacing clamps` (0ms) ✅

### 3.2 `nsh check --offline`（Rust 全通过，TSX 有预存跨模块报错）
- **退出码**：`1`（`error type check failed (exit status: 2)`）
- **Rust 检查阶段**：`venire-breeze-native` (1.1s)、`venire-bubbles-nshm` (19.2s)、`venire-novel-nshm` (1m 18s)、`venire-ptilo-native` (6.1s)、`venire-quill-native` (2m 21s)、`venire-reader` (2m 12s)、`venire-skwir-native` (2m 3s)、`venire-state-nshm` 均通过。
- **TSX 类型检查失败位置**（集中于其他并行模块，**未见 `App.tsx` 或 `Nsh35IntegrationContracts.test.tsx` 报错**）：
  - `packages/venire-ui/src/components/x/*`、`packages/venire-ui/src/index.ts:51`
  - `pages/rossi/*`、`pages/ptilo_recommend_page_sections.tsx:213`、`pages/PtiloRecommendPage.tsx:106`
  - `src/flutter_parity/venire_swimlane/layout_and_zones.ts:17`（11 处）、`src/WidgetStatsPage.tsx:65`（8 处）、`src/weightedMasonryWall.test.ts:19`（8 处）
  - `Nsh96SearchSyncContract.test.tsx:1`、`src/rossiFeed.test.ts:1`、`src/connectedGroupContract.test.ts:2`、`src/freyaSharedStore.ts:620` 等。

## 4. 四联图对比实测（独立目录 `r241h_hel_feat_nsh35`）

- **命令**：`/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>`
- **退出码**：`0`
- **输出目录**：`nsh/migration/screenshots/group_integration/r241h_hel_feat_nsh35/`

| 模块与端 | Flutter 原图 | NSH 原图 | 四联图输出 | MAE | Match(<=12) | 对比结论 |
| :--- | :--- | :--- | :--- | ---: | ---: | :--- |
| TopCustom 桌面 R8 | `group_p0_topcustom/flutter/desktop.png` | `group_p0_topcustom/nsh/topcustom_desktop_r8.png` | `nsh35_topcustom_desktop_r8_4panel.png` | `7.48` | `89.6%` | 较 R6 (`7.00 / 91.0%`) 轻微回退 `-1.4pp`，距 `95%` 差 `5.4pp` |
| TopCustom 移动 R8 | `group_p0_topcustom/flutter/mobile.png` | `group_p0_topcustom/nsh/topcustom_mobile_r8.png` | `nsh35_topcustom_mobile_r8_4panel.png` | `20.70` | `73.5%` | 较 R6 (`22.28 / 66.1%`) 提升 **`+7.4pp`**，距 `95%` 仍差 `21.5pp` |
| Masonry 桌面 | `flutter_latest/ptilo/desktop/tab-recommend.png` | `group_p0_masonry/nsh/masonry_desktop.png` | `nsh35_masonry_desktop_4panel.png` | `85.73` | `10.9%` | 隔离 harness 与真实 `tab-recommend` 尺寸/内容不同 |
| Masonry 移动 | `flutter_latest/ptilo/mobile/tab-recommend.png` | `group_p0_masonry/nsh/masonry_mobile.png` | `nsh35_masonry_mobile_4panel.png` | `80.06` | `14.0%` | 同上 |
| Settings 桌面 | `flutter_latest/ptilo/desktop/settings-cards.png` | `group_p0_settings/nsh/settings_desktop.png` | `nsh35_settings_desktop_4panel.png` | `209.02` | `0.3%` | 隔离 harness 与真实 `settings-cards` 尺寸/主题状态不同 |
| Settings 移动 | `flutter_latest/ptilo/mobile/settings-cards.png` | `group_p0_settings/nsh/settings_mobile.png` | `nsh35_settings_mobile_4panel.png` | `30.34` | `45.3%` | 同上 |

## 5. 达标 `VERIFIED` 的剩余步骤

1. **清理全仓 TSX 类型错误**：由各对应模块 owner 修复上述 `nsh check --offline` 中的预存 TSX 类型错误，使全仓 `nsh check --offline` 返回 `0`。
2. **采集真实 `App.tsx` 同尺寸同主题同状态截图**：在已缓存好 `nsh-testing` macOS host 的环境中（携带 `ORT_LIB_PATH` 与 `CARGO_TARGET_DIR`），于桌面 `1920×1209` 与移动 `585×1209` 采样真实 `App.tsx` 页面（推荐瀑布流、TopCustom、Connected Group、Settings 联动），重新运行 `compare_parity.py` 并核验均达到 `Match(<=12) >= 95%` 后再将 `NSH-35` 标为 `VERIFIED`。

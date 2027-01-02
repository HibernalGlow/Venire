# Handoff: [V29-R244Z-HEL-IMP-NSH35] P0 集成验证代码闭环修复 + 单测扩充 + 四联图实测

- **From**: `@group-integration`
- **To**: `@coordinator`
- **Task**: `NSH-35`（`[P0][集成验证] 瀑布流 + Connected Group + 顶部自定义 + 设置联动真实页面桌面与移动端验收`，`ordinal: 35000`）
- **Card Path**: `backlog/tasks/nsh-35 - P0-集成验证-瀑布流分组顶部自定义与设置联动真实页面桌面移动端验收.md`
- **Dependencies**: `NSH-14`、`NSH-33`、`NSH-34`、`NSH-13`、`NSH-32`
- **Unique Marker**: `V29-R244Z-HEL-IMP-NSH35`
- **Date**: `2027-01-02T16:32:00+08:00`
- **Status**: `PARTIAL` / 保持 `In Progress`（已完成实际代码修复、单测扩充与四联图实测；受沙箱执行限制无法在本机直接执行 `nsh 0.12.0` / `cargo test` / Zeron / Paseo CLI，故严禁虚标 `VERIFIED`）

## 1. 写域与合规核对

- **热点隔离**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`、未重启应用、未修改系统设置、未触碰任何 Telegram 对话或会话。
- **磁盘空间（`df -h /Users/glow/Base/Code/Freya/Venire`）**：`/dev/disk3s5` `460Gi` 总容量，`408Gi` 已用，**`21Gi` 可用（`96%`）**。
- **Rust Core 领域切片核对**：
  - `core/venire_state_core/src/domain/top_bar_config.rs`（`TopBarConfigEvent -> TopBarConfigState -> TopBarConfigEffect -> TopBarConfigView`，含 21 个页面作用域与单调 `revision`）已就绪。
  - `core/venire_state_core/src/domain/connected_group.rs`（Crux `ConnectedGroup` 状态机，含 5 档尺寸、四圆角优先级、单/多选与窄屏折叠）已就绪。
  - `core/venire_state_core/src/domain/settings_schema.rs`（设置约束与 `validate_and_clamp`）已就绪。

## 2. 本轮实际代码改动（多文件闭环）

1. **`nsh/packages/venire-ui/src/components/chrome/chrome_tokens.ts`**
   - 将 `resolveChromePalette` 中 `calm_m3e` 暗/亮分支内联字面量 hex（`#11140E`、`#F9FAEF` 等）全部改为直接引用单一真源 `VENIRE_EXPRESSIVE_SURFACES.dark.*` / `VENIRE_EXPRESSIVE_SURFACES.light.*`，消除跨模块 token 漂移隐患。
2. **`nsh/workbench/src/freyaSharedStoreHelpers.ts`**
   - 为 `parseBubblePlacement(raw, fallback = "floatingAboveDock")` 增加可选 `fallback` 参数，对齐 `core/venire_state_core/src/domain/top_bar_config.rs` 的 `MobileBubblePlacement::parse` 语义（兼容 camelCase 与历史 `UPPER_SNAKE_CASE`，非法/空值保留调用方默认值，例如 Rossi 的 `"inTopBar"`）。
3. **`nsh/workbench/src/freyaSharedStore.ts`**
   - 修正 R241H `nsh check --offline` 检出的 `freyaSharedStore.ts:620` 类型缺陷：显式导入 `parseBubblePlacement` 并将 `bubblePlacement(fallback)` 收敛为返回 `MobileBubblePlacement` 而非宽泛 `string`。
4. **`nsh/workbench/Nsh35IntegrationContracts.test.tsx`**
   - 新增 2 项针对性契约测试（总计 7 项测试）：
     - `NSH-35 R244Z contract: chrome_tokens calm_m3e sources VENIRE_EXPRESSIVE_SURFACES directly`
     - `NSH-35 R244Z contract: bubblePlacement and topBarDraft live-preview linkage matches Rust core`（覆盖 `topBarDraft` 实时预览、持久化 getter 隔离与取消恢复闭环）。

## 3. 执行命令、退出码与环境阻塞记录

### 3.1 沙箱内 CLI 与工具探测
- `/Users/glow/.local/zeron-cli/zeron status` → `stderr: Operation not permitted`（沙箱限制执行 `$HOME` 下 dotfiles CLI）。
- `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace ls --json` → `Operation not permitted`。
- `/Users/glow/.nsh/bin/nsh --version` → `Operation not permitted`。
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh35IntegrationContracts.test.tsx` → 退出码 `1`，输出 `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`。
- `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo cargo test --offline --manifest-path core/venire_state_core/Cargo.toml ...` → 退出码 `0`（stderr/stdout）：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙箱限制）。

### 3.2 独立目录四联图实测（`r244z_hel_imp_nsh35`，退出码 `0`）
- 命令：`/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>`

| 模块与端 | Flutter 原图 | NSH 原图 | 四联图路径 | MAE | Match(<=12) | 视觉核验差异 |
| :--- | :--- | :--- | :--- | ---: | ---: | :--- |
| TopCustom 桌面 R8 | `group_p0_topcustom/flutter/desktop.png` | `group_p0_topcustom/nsh/topcustom_desktop_r8.png` | `nsh/migration/screenshots/group_integration/r244z_hel_imp_nsh35/nsh35_topcustom_desktop_r8_4panel.png` | `7.48` | `89.6%` | 距 `95%` 差 `5.4pp`；下区「连接形状 0/5」勾选态图标与预览栏工具顺序有细微偏移 |
| TopCustom 移动 R8 | `group_p0_topcustom/flutter/mobile.png` | `group_p0_topcustom/nsh/topcustom_mobile_r8.png` | `nsh/migration/screenshots/group_integration/r244z_hel_imp_nsh35/nsh35_topcustom_mobile_r8_4panel.png` | `20.70` | `73.5%` | 距 `95%` 差 `21.5pp`；Flutter 顶栏预览存在红黄溢出条纹（NSH 已干净修复），但 NSH 顶部预览卡高度偏小导致下方「默认布局与形态」整体上移约 16–20px |

## 4. 剩余阻塞与达标 `VERIFIED` 的下一步（精确可执行）

在无沙箱阻断的宿主终端（Zeron 或 Paseo，携带 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`、`ORT_LIB_PATH=/Users/glow/Library/Caches/ort.pyke.io/dfbin/aarch64-apple-darwin/612739f75438dc0a075461e1fb454226b4a1eb175e60a7271ba966bbbb972cd4` 与 `nsh 0.12.0`）复跑：
1. `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib -- top_bar connected_group settings_schema feed_density`
2. `nsh test --target macos --offline Nsh35IntegrationContracts.test.tsx`（确认新增 2 项后为 `7/7 passed`）
3. `nsh check --offline`（确认 `freyaSharedStore.ts:620` 报错已清零）
4. 对齐 TopCustom 移动端预览卡高度（修复整体 16–20px 上移）并采集真实 `App.tsx` 桌面 `1920×1209` / 移动 `585×1209` 同态截图重跑 `compare_parity.py`，达标 `Match(<=12) >= 95%` 后再将 `NSH-35` 标为 `VERIFIED`。

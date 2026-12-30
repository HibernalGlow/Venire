# Handoff: V29-R236-HEL-NSH-22 (`NSH-22` Konachan R236 隔离 shim 适配与验证阻塞记录)

- **时间**: 2026-12-31 08:35 (+09:00)
- **轮次标记**: `V29-R236-HEL-NSH-22`
- **方向**: worker (`@group-konachan`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-22 - 多站点适配-Konachan-UI-适配与基准截图验收.md`（`ordinal: 22000`，依赖 `NSH-13` / `NSH-14`，状态 `In Progress`）
- **结论**: **`PARTIAL` / `BLOCKED`**（绝不标 `VERIFIED`：真实 Konachan Flutter 基线缺失，且当前聊天沙箱内无法无挂起跑通 `nsh-macos-host` 实拍截图）

## 1. 本轮新增独立目录与文件

遵循并行隔离原则，本轮全部改动仅落在独立目录 `nsh/migration/screenshots/group_konachan_r236/`（未修改原 `group_konachan/`、未触碰任何共享热点文件、未执行 `git commit`）：

1. `nsh/migration/screenshots/group_konachan_r236/nsh.json` — 零依赖 `resolve.alias` shim 配置（参照 `group_aibooru_r230/`，避开 `nsh-m3: 0.3.3` 在 `.nsh` 缓存/锁下的 `error File exists (os error 17)`）。
2. `nsh/migration/screenshots/group_konachan_r236/nsh-m3.shim.tsx` — 补齐 `KonachanRealParity.tsx` / `KonachanComponents.tsx` 所需导出：`ThemeProvider`、`Badge`、`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`SearchBar`（以 `Text` 替代 `nsh` 不存在的 `Input`）、`Divider`、`NavigationRail`、`NavigationRailItem`、`NavigationBar`、`NavigationBarItem`、`M3` 与 `ColorScheme`。
3. 从 `group_konachan/` 复制：`App.tsx`、`KonachanComponents.tsx`、`KonachanRealParity.tsx`、`KonachanRealParity.test.tsx`、`konachan_contract.ts`、`konachan_preset.ts`、`assets/*.png`。
4. 从 `group_aibooru_r230/` 复制：`venire-ptilo-native.mock.ts`、`nsh-m3-icons.shim.ts`。

## 2. 执行命令与退出码

- `zeron status`（`RequiresNetworkAccess: false`）→ `exit_code: 0`，`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- `zeron status`（`RequiresNetworkAccess: true`）→ `exit_code: 0`，`Engine: running (pid 695)`、`IPC: listening on 127.0.0.1:27654`。
- `zeron tool schema run_command --json` → `exit_code: 1`：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`。
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline KonachanRealParity.test.tsx`（在 `group_konachan_r236/`）：
  - 首轮（未修复 `Input`）→ `exit_code: 1`，3/4 通过，报 `` `nsh` has no export `Input` ``。
  - 次轮（修复 `Input` 为 `Text`）→ `exit_code: 1`，3/4 通过，报 `[MISSING_EXPORT] "M3" is not exported by "nsh-m3.shim.tsx"`。
  - 三轮（补充 `M3` 导出，未开回环）→ `exit_code: 1`，3/4 通过，报 `cannot start a dev server: Operation not permitted (os error 1)`。
  - 四轮（开启 `RequiresNetworkAccess: true`）→ 3 项单元/契约测试通过后，第 4 项 macOS 窗口/截图测试在 Seatbelt 沙箱挂起，已手动终止（`exit_code: 9`）。
- `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo` 备选路径在当前沙箱报 `Operation not permitted`（未获授权目录）。

### 已通过的 3 项测试
1. `NSH-22 Konachan preset invariants align with Dart manifest`（PASS）
2. `NSH-22 Konachan grid metrics avoid mobile overflow and scale on desktop`（PASS）
3. `NSH-22 Konachan detail route contract & tag filtering`（PASS）

## 3. 阻塞项与剩余步骤

1. **真实 Flutter 基线缺失（AC #1 / AC #4）**：`nsh/migration/screenshots/flutter_latest/konachan/` 不存在（仅存在同原型参考 `flutter_latest/safebooru/{desktop,mobile}/safebooru_dark_latest.png`）。
2. **NSH 截图未产出**：需在非沙箱 Zeron agent 会话或获准的 Paseo 终端执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_konachan_r236
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline KonachanRealParity.test.tsx
   ```
3. **四联图生成（待截图就绪后执行）**：
   - 有真实基线时对比 `flutter_latest/konachan/{desktop,mobile}/`；仅有诊断参考时可先对比 `flutter_latest/safebooru/{desktop,mobile}/safebooru_dark_latest.png` 并明确标注非真实 Konachan 基线。
   - 命令：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> "<title>"`。

## 4. 禁改边界核查

- 未修改 `group_konachan/` 原文件。
- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未修改系统设置、未重启应用、未打开新标签、未执行 `git commit`。

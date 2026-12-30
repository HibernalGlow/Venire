# V29-R227-HEL-NSH36 — NSH-36 M3E 主题桥梁/临界阻尼/形状作用域核查与 `VenireSurfaceTint` 修复回执

- **任务标记**：`V29-R227-HEL-NSH36`
- **任务卡**：`backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md`（`ordinal: 36000`，`dependencies: []`，原状态 `In Progress` / `PARTIAL`）
- **日期**：`2026-12-31`
- **执行环境**：`glow-air`（macOS，Helium 派发，不开启超额付费、不切 Neon）
- **状态结论**：**PARTIAL（已修复 `VenireSurfaceTint.tsx` 在 `--target` 下的 `M3.theme` 崩溃并通过全部 6/6 纯逻辑与护栏用例；UI 实拍 `open()` 与 4-Panel 四联图仍受限于沙盒禁绑定本地 dev server 与缺同尺寸 Flutter 基线，不得标为 `VERIFIED`）**

## 1. 边界与红线核查

| 检查项 | 实测结果 | 状态 |
| --- | --- | --- |
| `nsh/theme.json` | 未修改 | PASS |
| `nsh/packages/venire-ui/src/index.ts` | 未修改 | PASS |
| `nsh/workbench/App.tsx` 行数 | `555` 行（`<= 600`），未修改 | PASS |
| `nsh/packages/venire-ui/src/components/expressive/` | `26` 文件，最大 `581` 行（`VenireEnergyDecorators.tsx`），0 文件超 1000 行 | PASS |
| 复用 `nsh-m3@0.3.3` | `22` 处 `from "nsh-m3"` 导入；无新增平行手搓通用 M3 组件 | PASS |
| 无障碍与禁止项扫描 | `accessibilityLabel`: `53`；`<svg`/`data:image/svg+xml`: `0`；`numberOfLines`: `0`；`#6B8E42`: `0` | PASS |
| 既有工作区改动（未覆盖） | `expressive_motion.tsx`（新增 `VENIRE_MOTION_DURATIONS.snappyPress=140`、`VENIRE_MOTION_CURVES`、`formatVenireNshSpring`）与 `motion_parity.tsx`（复用常量） | PASS |
| `git commit` / 系统设置 / 重启应用 | 未执行 | PASS |

## 2. 本轮源码修复

- **`nsh/packages/venire-ui/src/components/expressive/VenireSurfaceTint.tsx`**
  - 问题：在 `nsh test --target macos --offline ExpressiveShowcase.test.tsx` 中，`deriveCoverTintedSurface()` 直接调用 `M3.theme({ seed: effectiveSeed, scheme: "tonalSpot" })`，触发 `nsh-m3` 运行时错误（`M3.theme of the native module 'nsh-m3' is not available in the test file under --target`）。
  - 修复：复用 `expressive_theme.tsx` 既有的 `resolveVenireM3ThemeSafe({ seed: effectiveSeed, scheme: "tonalSpot" })`，保持宿主端行为不变、单测侧安全回退至静态 seed + override CSS vars。

## 3. 命令与退出码

统一构建目标：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
工具链：`RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo PATH="/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:..."`（注：`stable` 会拒绝 `-Zunstable-options --jobs-frontend=4`，必须使用 `nightly-aarch64-apple-darwin`）。

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `echo '{"command":"echo ok"}' \| /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `0`（stderr/stdout 报错） | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| 3 | `nsh test --target macos --offline ExpressiveShowcase.test.tsx`（`stable` 工具链） | `1` | `error: the option Z is only accepted on the nightly compiler` / `jobs-frontend` |
| 4 | `nsh test --target macos --offline ExpressiveShowcase.test.tsx`（`nightly`，修复前） | `1` | `✓ Built 9 Rust crates (6m 1s)`、`✓ Built the development host for macOS (4m 37s)`；**`11 tests: 5 passed, 6 failed`**（1 项为 `VenireSurfaceTint.tsx:287` `M3.theme` 报错，5 项为 `open()` 无法启动 dev server `os error 1`） |
| 5 | `nsh test --target macos --offline ExpressiveShowcase.test.tsx`（`nightly`，修复后） | `1` | `✓ Built 9 Rust crates (5m 0s)`、`✓ Built the development host for macOS (6m 21s)`；**`11 tests: 6 passed, 5 failed`**（`Batch 2 surface tint guardrails` **转绿**；剩余 5 项全部为沙盒禁绑定本地 dev server socket） |
| 6 | `/opt/homebrew/bin/uv run --no-project --with pillow python`（校验 `group_m3e_expressive/*.png`） | `0` | `PIL 13.0.0` 可用，输出见第 4 节 |

### 修复后 `ExpressiveShowcase.test.tsx` 通过/失败明细

- PASS (6):
  1. `Theme bridge covers 8 presets, seed priority, AMOLED, Energy, and desktop feel` (0ms)
  2. `Motion system enforces critical damping, zero overshoot, 4 tiers, and 12 roles` (0ms)
  3. `Global shape registry maps 35 official shapes, 31 widget pool, entity shapes, and config` (0ms)
  4. `Avatar, segmented settings press radii, and floating dock helpers match Flutter rules` (0ms)
  5. `Batch 2 superellipse tokens, corner clamping, and SVG path generation` (0ms)
  6. `Batch 2 surface tint guardrails enforce calm dark container & WCAG contrast` (0ms) — **本轮修复转绿**
- FAIL (5，均为沙盒限制，非组件断言失败):
  - `open("./ExpressiveShowcase.tsx"): cannot start a dev server: Operation not permitted (os error 1)`

## 4. 既有截图与四联图阻塞状态

`nsh/migration/screenshots/group_m3e_expressive/` 现存 5 张 12/28 原图（本轮因 `open()` 被沙盒拦截未重采）：

- `expressive_desktop_dark.png`: `1920x1440` RGBA, `366774` bytes, `mean_lum=37.7`
- `expressive_desktop_energy_dark.png`: `1920x1956` RGBA, `553766` bytes, `mean_lum=25.6`
- `expressive_desktop_light.png`: `1920x1440` RGBA, `358924` bytes, `mean_lum=232.4`
- `expressive_mobile_dark.png`: `780x1688` RGBA, `315114` bytes, `mean_lum=46.7`
- `expressive_mobile_light.png`: `780x1688` RGBA, `305214` bytes, `mean_lum=225.0`

- **四联图（`compare_parity.py`）**：**未生成**（`MAE` / `Match(<=12)` = N/A）。原因沿袭 `20261231-r219f-hel-parity-m3e.md`：`flutter_latest/` 下无同内容、同尺寸（`1920x1209` / `585x1209`）、同主题的 `ExpressiveShowcase` Flutter 基线；严禁跨页面/跨尺寸混比。
- **动效关键帧 filmstrip（`t=0..300ms`）**：**未生成**（依赖非沙盒 macOS GUI 会话驱动 `open()` 与 Flutter `tester.pump`）。

## 5. 宿主机剩余步骤

1. 在具备监听本地端口权限的非沙盒宿主机终端（或有效 Zeron agent 会话）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo \
     CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     PATH="/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:$PATH" \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ExpressiveShowcase.test.tsx
   ```
   确认 11/11 全绿并刷新 `group_m3e_expressive/*.png`。
2. 补采同尺寸/同主题/同内容的 Flutter `ExpressiveShowcase` 基线与动效 filmstrip（`t=0, 40, 80, 120, 200, 300ms`），随后用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>` 生成四联图并回填真实 `MAE` / `Match(<=12)`。
3. 由 `coordinator` 统一合入 `venire-ui/src/index.ts` 与 `nsh/workbench/App.tsx` 后再评估是否标为 `VERIFIED`。

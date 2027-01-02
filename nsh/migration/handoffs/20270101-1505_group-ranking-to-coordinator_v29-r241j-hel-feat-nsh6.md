---
id: 20270101-1505_group-ranking-to-coordinator_v29-r241j-hel-feat-nsh6
from: group-ranking
to: coordinator
task: NSH-6
type: parity-report
status: open
created: 2027-01-01 15:05
tag: V29-R241J-HEL-FEAT-NSH6
---

## 摘要

完成 `NSH-6`（`PtiloLocalRankingRunControls` 与 `PtiloLocalRankingToolbar` 真实导入基线重采与逐项修复验收）。针对原版 Dart 源码（`ptilo_local_ranking_run_controls.dart`、`ptilo_local_ranking_toolbar.dart`、`ptilo_local_ranking_preset_strip.dart`）修复了 2 处真实视觉/结构偏差，并通过 **专用 Paseo 终端**（会话 `NSH-6 Local-Ranking Real Parity (R241J)` / 终端 `nsh6-verify`）绕过沙箱 XPC 限制实跑了全部无头测试与截图采样，生成并核验了 4 联对照图。

- 真实整页测试（`LocalRankingRealParity.test.tsx`）：**2/2 passed**（`exit 0`）
- 隔离组件双主题测试（`LocalRankingControlsParity.test.tsx`）：**1/1 passed**（`exit 0`）
- 组件级暗色对比：`MAE=31.97 / Match=11.8%` → **`MAE=17.30 / Match(<=12)=77.6%`**（+65.8pp）
- 组件级亮色对比：`MAE=33.81 / Match=66.7%` → **`MAE=16.75 / Match(<=12)=80.0%`**（+13.3pp）
- 状态：**`PARTIAL`**（已大幅收敛并完成实跑取证；因仍低于 `>=95%` 门禁，未虚标 `VERIFIED`）

## 实测命令与退出码

1. 磁盘空间检查：`df -h / /Users/glow` → `exit 0`（`/System/Volumes/Data`：460Gi 总量，420Gi 已用，**10Gi 可用**，98% 占用）。
2. Zeron 状态检查：`/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`）。
3. `nsh/workbench` 冒烟：`nsh test --target macos --offline LocalRankingShowcase.test.tsx` → `exit 1`（`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1`）。
4. 沙箱内 `group_local_ranking_real` 运行 → 先因 `nsh-m3-icons.shim.ts` 缺 5 个图标导出失败，补齐后再因沙箱阻止 `nsh-macos-host` XPC（`com.apple.hiservices-xpcservice`）超时；按规范切换至专用 Paseo 终端完成验证。
5. Paseo 终端 `LocalRankingRealParity.test.tsx`（修复后重跑）：
   - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target PATH="/Users/glow/.cargo/bin:$PATH" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingRealParity.test.tsx`
   - 结果：`✓ 2 tests: 2 passed, 0 failed (3.6s)`，`__EXIT=0`
6. Paseo 终端 `LocalRankingControlsParity.test.tsx`（`600×180` 逻辑尺寸 = `1200×360 @2x`，暗/亮双主题）：
   - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target PATH="/Users/glow/.cargo/bin:$PATH" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LocalRankingControlsParity.test.tsx`
   - 结果：`✓ 1 test: 1 passed, 0 failed (1.3s)`，`__EXIT=0`
7. 四联图生成：`python3 nsh/migration/tools/compare_parity.py ...` → `exit 0`

## 四联对照实测表

| 用例 | Flutter 基线 | NSH 实采截图 | 四联对照图 | MAE | Match(<=12) | 较 R238D 变化 |
| --- | --- | --- | --- | --- | --- | --- |
| 组件级 Dark (`1200×360`) | `nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_dark.png` | `nsh/migration/screenshots/group_local_ranking_real_r241j/nsh/ptilo_local_ranking_dark.png` | `nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r241j_controls_dark_4panel_v2.png` | **17.30** | **77.6%** | MAE -14.67 / Match +65.8% |
| 组件级 Light (`1200×360`) | `nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_light.png` | `nsh/migration/screenshots/group_local_ranking_real_r241j/nsh/ptilo_local_ranking_light.png` | `nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r241j_controls_light_4panel_v2.png` | **16.75** | **80.0%** | MAE -17.06 / Match +13.3% |
| 真实整页 Dark (`search-local.png` `1920×1209` vs `2240×1504`) | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-local.png` | `nsh/migration/screenshots/group_local_ranking_real/nsh/local_ranking_dark.png` | `nsh/migration/screenshots/group_local_ranking_real/compare/r241j_fullpage_parity.png` | **55.63** | **38.5%** | 整页含侧栏/详情面板与不同画幅尺寸，顶部控件已对齐 |

## 本轮修复与变更文件

1. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`
   - 为 `nsh-m3` `Button variant="filled"` 主操作按钮补齐与原版 Dart `FilledButton.icon` 一致的前导状态图标（`pause` / `download` / `play` / `refresh`，size `16`，着色 `onPrimary`）。
2. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar.tsx`
   - 将原实心深色 `ButtonGroup`（`收藏数 +1`、`本周`）改为对齐 Dart `menuLabel` 的 `height: 44` 无底色内联触发器（前导 `sort` / `calendar` `17px` + 文案 + `chevronDown` `16px`，使用语义 `primary` 色）。
3. `nsh/migration/screenshots/group_local_ranking_real/nsh-m3-icons.shim.ts`
   - 补齐上游新增依赖的 5 个图标导出（`MOOD`, `EXPLORE`, `PERSON`, `ARROW_DOWNWARD`, `ARROW_UPWARD`），恢复 `LocalRankingRealParity.test.tsx` 正常编译与通过。
4. 新增独立隔离验证目录 `nsh/migration/screenshots/group_local_ranking_real_r241j/`
   - `nsh.json`, `App.tsx`, `nsh-m3.shim.tsx`（含 `m3-*` kebab-case 色板映射）, `nsh-m3-icons.shim.ts`, `LocalRankingControlsParity.tsx`, `LocalRankingControlsParity.test.tsx`
   - 实采截图与四联对照图产物：`nsh/ptilo_local_ranking_{dark,light}.png`、`compare/r241j_controls_{dark,light}_4panel{,_v2}.png`。

## 剩余视觉差异与后续步骤

- [ ] **垂直行距微调（主因）**：`r241j_controls_{dark,light}_4panel_v2.png` 50% 叠图显示 NSH 状态行、进度条与工具栏相比 Dec 27 Flutter 截图整体偏下约 `6–8px`（来自 `PtiloLocalRankingRunControls` 的 `rowGap: 6` + 状态行 `paddingTop: 4` + 进度条 `marginTop: 4` 叠加）。
- [ ] **筛选按钮漏斗图标**：`PtiloLocalRankingToolbar` 的 `筛选 (2)` 复用 `nsh-m3` `Chip variant="filter"`，在真实 `nsh-m3` 0.3.3 选中态默认渲染勾选图标而非 Dart 的 `filter` 漏斗图标；需评估 `nsh-m3` `Chip` 是否支持自定义 `leadingIcon` 或替换为等高 tonal pill 按钮。
- [ ] **预设条前导图标差异**：最新 Dart 源码 `ptilo_local_ranking_preset_strip.dart` 为 filled `bookmark`（与 `search-local.png` 一致），而 Dec 27 旧组件截图 `ptilo_local_ranking_{dark,light}.png` 显示线框列表图标，后续应以最新 Dart 源码为准重采 Flutter 组件级基线。
- [ ] **`nsh` 版本差异**：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh/workbench` 中的 `nsh-m3` 已声明要求 `nsh 0.12.0`；升级本机 `nsh` 后可直接在 `nsh/workbench` 运行 `LocalRankingShowcase.test.tsx`。
- 未改动 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`。

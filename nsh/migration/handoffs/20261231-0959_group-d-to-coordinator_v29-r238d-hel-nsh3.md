# [V29-R238D-HEL-NSH-3] NSH-3 Group D PtiloFeedCards 真实导入基线核查与阻断交接

- **任务唯一标记**: `V29-R238D-HEL-NSH-3`
- **任务卡**: `NSH-3` — `[Group D] PtiloFeedCards 真实导入基线重采与 4-Panel 对比`
- **ordinal / 依赖 / 认领**: `ordinal: 3000` / `dependencies: []` / `@group-d`
- **状态**: **`REAL_BASELINE_MISSING / BLOCKED`**（禁止标 `VERIFIED`，未伪造 `MAE` / `Match`）
- **日期**: `2026-12-31`
- **工作目录**: `/Users/glow/Base/Code/Freya/Venire`
- **统一构建目标**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **本轮修改范围**: 仅新增本独立交接文件；未修改组件源码、`FeedCardsShowcase.tsx`、`App.tsx`、`nsh/theme.json`、`index.ts`、`nsh/migration/ledger/`、`vendor/`、系统设置或运行中应用。

---

## 1. 静态核查与卫生审计（`nsh/packages/venire-ui/src/components/cards/`）

| 文件 | 行数 | 说明 |
| --- | ---: | --- |
| `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx` | 182 | 无 `numberOfLines`/SVG/硬编码 hex |
| `nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx` | 158 | 无 `numberOfLines`/SVG/硬编码 hex |
| `nsh/packages/venire-ui/src/components/cards/PtiloCardMotion.test.tsx` | 152 | 单测导出与弹簧参数齐备 |
| `nsh/packages/venire-ui/src/components/cards/PtiloCardMotion.ts` | 305 | 对齐 `nsh-m3 0.3.3` 临界阻尼弹簧 |
| `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx` | 715 | L670 仅保留 `#FFFFFF` 对勾对比兜底 |
| `nsh/packages/venire-ui/src/components/cards/PtiloTrendingTagCard.tsx` | 250 | L53-56 仅保留 EnergyUI 四族渐变色值 |
| `nsh/packages/venire-ui/src/components/cards/index.ts` | 5 | 统一导出 |
| `nsh/workbench/FeedCardsShowcase.tsx` | 212 | 隔离 `420×420` 演示/动效 harness |
| `nsh/workbench/FeedCardsShowcase.test.tsx` | 287 | 回归测试 |
| `nsh/workbench/App.tsx` | 555 | 满足 `<=600` 行约束 |

- `numberOfLines` / `<svg>` / `<Svg>` 命中数：`0`。
- Dart 真源：`vendor/ptilo/flutter/lib/features/discover/ptilo_feed_cards.dart`（`38059 bytes`, `Dec 25 19:21`）。

---

## 2. 命令执行记录与退出码

| 命令 | 退出码 | 摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，**`IPC: not listening on 127.0.0.1:27654`** |
| `echo '{"command":"echo ZERON_OK && pwd"}' \| /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `0`（stdout 报错） | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `cd nsh/workbench && CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline FeedCardsShowcase.test.tsx`（默认 PATH） | `0`（stderr 报错） | `error run cargo metadata: No such file or directory (os error 2)` |
| `cd nsh/migration/screenshots/group_d_cards_real && CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline FeedCardsRealParity.test.tsx` | `0`（用例失败） | `open("./FeedCardsRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed (399ms)`） |
| `HOME=/Users/glow ... cd nsh/workbench && CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh check --offline` | `0`（stderr 报错） | `error File exists (os error 17)` |
| `uv run --offline --no-project --with pillow python - << 'EOF'`（PNG 精确尺寸核实） | `0` | 完成所有现存基线与 NSH 图尺寸核对 |

---

## 3. 精确路径清单与尺寸核实（严禁跨尺寸混比）

### 3.1 缺失的同尺寸真实导入 Flutter 基线（`REAL_BASELINE_MISSING`）
- **缺失**：`nsh/migration/screenshots/group_d_cards_real/flutter/` 下无同尺寸 `420×420` 或 `840×840` 的真实 `import 'package:ptilo/features/discover/ptilo_feed_cards.dart'` Flutter 孤立卡片基线图。
- **缺失**：`nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_mobile_dark.png`（目标尺寸 `585×1209`）。

### 3.2 现存 Flutter 裁片（尺寸与 `840×840` NSH 图不一致，不可直接做验收 4-Panel）
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/flutter/real_artwork_card_single.png`：`332×466`（RGBA, `194059 bytes`）
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/flutter/real_artwork_card_multipage.png`：`332×344`（RGBA, `133904 bytes`）
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/flutter/real_ranking_strip_1_3.png`：`582×280`（RGBA, `189969 bytes`）

### 3.3 现存 Flutter 整页实机基线
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png`：`1920×1209`（RGBA, `2317522 bytes`）
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png`：`1920×1209`（RGBA, `1774468 bytes`）
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png`：`585×1209`（RGBA, `642704 bytes`）
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png`：`585×1209`（RGBA, `529443 bytes`）

### 3.4 现存 NSH 孤立卡片截图（`group_d_cards_real/nsh/`）
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_dark.png`：`840×840`（RGBA, `243386 bytes`）
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_light.png`：`840×840`（RGBA, `283979 bytes`）
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_dark_2x.png`：`840×840`（RGBA, `289816 bytes`）
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_light_2x.png`：`840×840`（RGBA, `316260 bytes`）
- `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_motion_t{0,40,80,120,160,200,240}.png`：`840×840`

### 3.5 既有 4-Panel（保留未覆盖，均非本轮同尺寸真实导入基线验收产物）
- `nsh/migration/screenshots/group_d_cards_real/compare/ptilo_feed_cards_dark_4panel.png`（历史手写基线参考）
- `nsh/migration/screenshots/group_d_cards_real/compare/ptilo_feed_cards_light_4panel.png`（历史手写基线参考）
- `nsh/migration/screenshots/group_d_cards_real/compare/feed_cards_mobile_4panel.png`（跨尺寸诊断）
- `nsh/migration/screenshots/group_d_cards_real/compare_r215h/ptilo_feed_cards_{dark,light}_840_regression_4panel.png`（同尺寸 NSH 自身回归，非 Flutter vs NSH）

---

## 4. 阻塞根因与剩余步骤

1. **Zeron IPC / 会话变量缺失**：`zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，且当前环境无 `ZERON_RUN_FILE` / `ZERON_MCP_URL`，无法通过 `zeron tool call run_command` 派发非沙箱宿主执行。
2. **沙箱拦截 NSH dev server 与 WindowServer**：`client:run_command` 直跑 `nsh test --target macos --offline` 报 `cannot start a dev server: Operation not permitted (os error 1)`。
3. **Flutter 真实导入 `flutter test` 基线采集前置阻塞**（据 `20261227-2241_group-d-to-coordinator_zephyr-hook-root-cause-and-harness-template.md`）：`vendor/rossi/hook/build.dart` 在 macFUSE `/Volumes/BOX` 上强制 `CARGO_BUILD_JOBS=1`，冷编 `windcore` 约 `397s`，超过默认 `180s` 超时窗口。
4. **待有效宿主/Zeron 会话执行步骤**：
   1. 恢复 Zeron IPC 并在 `>=480s` 超时窗口下预热 `zephyr` Rust hook 后，从真实 `import 'package:ptilo/features/discover/ptilo_feed_cards.dart'` 采集同尺寸（`840×840` Dark/Light 及 `t=0..240ms`）Flutter 基线至独立目录。
   2. 执行 `FeedCardsRealParity.test.tsx` 与 `FeedCardsMobileParity.test.tsx`（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）补采桌面与移动端 NSH 原图。
   3. 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>` 生成同尺寸四联图并确认全状态 `Match(<=12) >= 95%` 后，再交由 coordinator 标记 `VERIFIED`。

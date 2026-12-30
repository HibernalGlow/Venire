# Handoff: V29-R237H-HEL-NSH-68 — 全局动效系统无冲突只读盘点与独立交接

- **日期 / 时间**: 2026-12-31 07:40 (UTC-8 / local)
- **来源 → 目标**: `hel` → `coordinator`
- **任务标记**: `[V29-R237H-HEL-NSH-68]`
- **关联任务卡**:
  - `NSH-68`（`全局动效系统优化-复用nsh-m3-Expressive-Motion`）：`status: To Do`，`priority: high`，`dependencies: [NSH-36]`，**无 `ordinal` 字段**
  - `NSH-36`（`M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配`）：`status: In Progress`，`priority: high`，`ordinal: 36000`
- **修改边界**: **严格只读**。因依赖 `NSH-36` 仍处于 `In Progress`，本轮未修改任何源码文件，未触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`vendor/`、`flutter/`）。仅新增本独立交接文件。
- **验收状态**: **NOT VERIFIED**（依赖未闭合 + 本轮宿主执行环境缺失 `cargo`/`uv` 且 Zeron IPC 未监听，不得宣称 `VERIFIED`）。

---

## 1. 规范与基线合规核对

- **`AGENTS.md` / `SKILL.md`**:
  - `nsh/workbench/App.tsx`: **555 行**（满足 `<= 600` 行上限）。
  - UI 基线：锁定 `nsh-m3 0.3.3`（运行态 `nsh 0.11.1 (9b9260c)`）。
  - 根出口 `nsh/packages/venire-ui/src/index.ts`：`expressive_motion` 导出匹配数 **0**（热点文件未修改，见下方批次 A 请求）。
- **任务卡 AC 现状**:
  - AC #1 `[x]`: `nsh-m3 0.3.3` Motion API 清单与 Venire 动效桥梁对齐。
  - AC #2 `[x]`: 详情侧栏切换、全局轮播、气泡展开与弹窗/抽屉四处接入统一 Motion token 并编写 `reducedMotion` 单测（待宿主补跑）。
  - AC #3 `[ ]`: `nsh check --offline` 零报错，动效 keyframe filmstrip / 单测留证（阻塞记录）。

---

## 2. `nsh-m3 0.3.3` Expressive Motion API 盘点

来源：`nsh/workbench/.nsh/types/nsh-m3.d.ts`

- **`MotionToken`（6 个）**:
  - Spatial（允许过冲）: `"fastSpatial" | "defaultSpatial" | "slowSpatial"`
  - Effects（无回弹收敛）: `"fastEffects" | "defaultEffects" | "slowEffects"`
- **核心函数**:
  - `M3.motion(token: MotionToken): { stiffness?: number; damping?: number; mass?: number; velocity?: number; frameRate?: number }`
  - `M3.layoutSpring(token?: MotionToken | null): LayoutSpringConfig`（默认 `defaultSpatial`）
- **内置已带 M3E 动效的组件（可直接复用，避免重复手写）**:
  - `BottomSheet`, `ButtonGroupItem`, `Carousel` (`DefaultSpatial` snap-to-item), `Checkbox`, `Dialog`, `ExtendedFab`, `FabMenuItem`, `NavigationBar` / `NavigationBarItem`, `NavigationRail`, `RadioButton`, `SearchView`, `Shape`（自动响应 `reduce_motion()`）, `SideSheet`, `Slider`, `Snackbar`, `SplitButton`, `Switch`, `Tabs`, `TextField`, `ThemeReveal`, `ThemeToggleButton`（自动响应 `reduceMotion`）, `TimePicker`, `Toolbar`（`collapsed` 弹簧滑入/淡出）。

---

## 3. `nsh/packages/venire-ui/src/` 实时只读扫描结果

扫描范围：669 个非测试 `.ts`/`.tsx` 文件（排除 `.nsh` 与 `node_modules`）。

| 关键字 / API | 命中数 | 主要位置与结论 |
|---|---:|---|
| `M3.layoutSpring` | 3 | 全在 `components/expressive/expressive_motion.tsx:345,380,395`（395 行为实际调用） |
| `M3.motion` | 1 | 仅注释 `expressive_motion.tsx:345`（0 运行时调用） |
| `LayoutAnimation.configureNext` | 2 | `expressive_motion.tsx:487`、`VenireAutoMotion.tsx:391` |
| `reduceMotion` | 27 | 系统信号读取位于 `expressive_motion.tsx:523`；属性透传见 `navigation_workspace_parity.tsx` 等 |
| `reducedMotion` | 90 | 覆盖 `VenireSidebar.tsx`、`ptilo_expressive_dialog_shell.tsx`、`ptilo_performance_settings.tsx`、`PtiloBookmarkHeartButton.tsx` 等 |
| `cubic-bezier(` | 2 | 仅 `expressive_motion.tsx:149` 规范常量 `standardDecelerate` 与 `:456` TS 类型联合；**无散落硬编码** |
| `VENIRE_MOTION_CURVES` | 10 | `expressive_motion.tsx`、`motion_parity.tsx`、`PtiloLocalRankingMotion.ts`、`PtiloTagArticleMotion.ts` |
| `formatVenireNshSpring` | 5 | `expressive_motion.tsx`、`PtiloCardMotion.ts` |
| `easeOut` / `ease-out` | 37 | `VenireEnergyHeaderHorizon.tsx:60`、`VenireEnergyHaloDecorator.tsx:64`、`expressive_motion.tsx`、`VenireActionGlowPalette.ts:321`、`VenireActionGlowPainter.ts` 等 |
| `spring(` | 6 | `VenireEnergyHaloDecorator.tsx:68`、`VenireSegmentedBar.tsx:178`、`expressive_motion.tsx:153-155,457` |
| `setInterval` | 11 | `energy_widgets_a_parity.tsx:325,368`、`PtiloBookmarkHeartButton.tsx:46,79`、`VenireAutoMotion.tsx:207,251`、`expressive_shapes.tsx:318`、`navigation_transitions_parity.tsx:430,485`、`media_player_reader_controller_parity.ts:153,226`（后者为 5s 非 UI 进度刷新） |
| `transition-` | 2 | `VenireWorkspaceSwitcherPopover.tsx:99,105`（动态 `duration-[${spec.durationMs}ms]`） |
| `index.ts` 中 `expressive_motion` | 0 | **共享热点缺失导出**，待 `coordinator` 统一处理 |

---

## 4. 可复用映射清单（对齐前序 `r225` 既有桥梁）

- **7 组临界阻尼弹簧**（`damping >= 2 * sqrt(stiffness * mass)`，`r225` 既有记录）:
  - `defaultSpatial` (380 / 39.0) → `M3.layoutSpring("defaultSpatial")`
  - `fastSpatial` (620 / 49.85) → `M3.layoutSpring("fastSpatial")`
  - `snappyPress` (780 / 55.9) → `fastSpatial` 变体
  - `sheetSettle` (420 / 41.0) → `defaultSpatial` 变体
  - `mediaStage` (340 / 36.9) → `slowSpatial` / `defaultSpatial`
  - `autoLayout` (420 / 41.0) → `LayoutAnimation.configureNext` 统一入口
  - `sharedFlight` (360 / 38.0) → `defaultSpatial` 变体
- **标准时长 Token（`VENIRE_MOTION_DURATIONS`）**:
  - `snappyPress=140ms`, `fastEffects=160ms`, `defaultEffects=240ms`, `sidebarTransition=300ms`, `navMorphTransition=260ms`, `themeSpatial=280ms`, `themeEffects=180ms`

---

## 5. 分批替换计划（待 `NSH-36` 收口后由对应责任组/协调者执行）

- **Batch A（共享热点 — 仅 `coordinator`）**:
  - 在 `nsh/packages/venire-ui/src/index.ts` 统一 re-export `expressive_motion` 中的 `VENIRE_MOTION_CURVES`、`formatVenireNshSpring`、`resolveBridgedM3LayoutSpring`、`buildVenireTransitionStyle`。
- **Batch B（Popover 过渡样式收口）**:
  - 将 `VenireWorkspaceSwitcherPopover.tsx:99,105` 的动态 Tailwind `transition-*` / `duration-[${spec.durationMs}ms]` 迁移为 `buildVenireTransitionStyle` 统一生成。
- **Batch C（JS `setInterval` 动效循环评估与原生化）**:
  - 逐一评估并尽量用原生 NSH 弹簧/过渡替代：`PtiloBookmarkHeartButton.tsx:46,79`、`energy_widgets_a_parity.tsx:325,368`、`navigation_transitions_parity.tsx:430,485`、`VenireAutoMotion.tsx:207,251`、`expressive_shapes.tsx:318`（保留 `media_player_reader_controller_parity.ts` 非 UI 的 5s 进度落盘定时器）。
- **Batch D（`r225` 未达标四联图复采）**:
  - 前序 `r225` 目录 `nsh/migration/screenshots/r225_neon_nsh68_motion/compare/` 经核验确认存在 9 张四联图 + 2 张 filmstrip（`r225_keyframe_filmstrip_0_300ms.png`、`sidebar_flutter_vs_nsh_filmstrip.png`）。
  - 按 `r225` 记录，2/9 达标 `>=95%`（`sidebar_t000` 97.0%、`bubbles_t000` 95.5%），7/9 位于 87.8%–93.9%。需在同尺寸同主题同状态同时间下补采基线并重新产出四联图。

---

## 6. 本轮实测命令、退出码与阻塞

1. **`/Users/glow/.local/zeron-cli/zeron status`** → exit `0`
   - 输出：`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`，`Mode: synced`，`Data dir: /Users/glow/.zeron`，`Edge: https://edge.zeron.sh`。
2. **`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh68MotionContract.test.ts`** → exit `1`
   - stderr：`error run cargo metadata: No such file or directory (os error 2)`
3. **补充 `PATH="/Users/glow/.cargo/bin:/Users/glow/.local/bin:/opt/homebrew/bin:$PATH"` 后复测同一命令** → exit `1`
   - stderr：`error run cargo metadata: No such file or directory (os error 2)`
4. **`which cargo rustc uv` 与 `ls -la /Users/glow/.cargo/bin/cargo`** → exit `0`
   - 输出：`ls: /Users/glow/.cargo/bin/cargo: No such file or directory`（当前执行环境缺失 `cargo` 与 `uv` 可执行文件，故无法直接完成本轮 `nsh test` 与 `uv run ... compare_parity.py` 复跑）。
5. **既有产物核验（未修改）**:
   - `nsh/migration/screenshots/r225_neon_nsh68_motion/compare/` 确认存在：`bubbles_t000_4panel.png`, `bubbles_t300_4panel.png`, `feed_cards_t0_4panel.png`, `feed_cards_t240_4panel.png`, `r225_keyframe_filmstrip_0_300ms.png`, `sidebar_flutter_vs_nsh_filmstrip.png`, `sidebar_t000_4panel.png`, `sidebar_t120_4panel.png`, `sidebar_t300_4panel.png`, `topbar_t000_4panel.png`, `topbar_t300_4panel.png`。

---

## 7. 宿主补跑验收步骤（解除阻塞后）

1. 确认 `NSH-36` 收口且宿主 `cargo` / `uv` / Zeron IPC 就绪。
2. 在 `/Users/glow/Base/Code/Freya/Venire/nsh/workbench` 执行：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh68MotionContract.test.ts
   ```
3. 执行隔离目录的 `r225` 动效与 filmstrip 测试（如 `Nsh68R225MotionHarness.test.tsx`、`Nsh68R225Filmstrip.test.tsx`），并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_png> <title>` 生成四联图，确认全部 `Match(<=12) >= 95%` 后再由 `coordinator` 更新台账为 `VERIFIED`。

**任务标记**: `[V29-R237H-HEL-NSH-68]`

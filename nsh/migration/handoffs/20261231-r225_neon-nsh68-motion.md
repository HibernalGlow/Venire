# Handoff: [V29-R225-NEON-NSH68] NSH-68 全局动效系统优化（复用 nsh-m3 0.3.3 Expressive Motion）

- **唯一标记**：`[V29-R225-NEON-NSH68]`
- **任务卡**：`backlog/tasks/nsh-68 - 全局动效系统优化-复用nsh-m3-Expressive-Motion.md`
  - ID：`NSH-68`
  - 标题：`全局动效系统优化：复用 nsh-m3 Expressive Motion`
  - Priority：`high` | Ordinal：未设置 | 依赖：`[NSH-36]` | 当前状态：`To Do`（未擅自改写为 `VERIFIED`）
- **参考规范与 Flutter 原版**：
  - `backlog/docs/specs/motion-tier-system.md` (`doc-6`)
  - `flutter/packages/venire_design_system/lib/src/expressive_motion.dart`
  - `flutter/packages/venire_design_system/lib/src/motion/venire_motion_role.dart`
  - 前置交接：`nsh/migration/handoffs/20261231-r219b-hel-nsh68-motion-audit.md`、`nsh/migration/handoffs/20261230-r215j_hel-nsh68-motion-audit2.md`
- **工作目录**：`/Users/glow/Base/Code/Freya/Venire`
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **共享热点文件守卫**：未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`、`vendor/`、`flutter/`，未执行 `git commit`。

---

## 1. Flutter 原版 vs NSH 动效参数核对（1:1 一致）

- **7 组临界阻尼弹簧（零过冲，`damping >= 2 * sqrt(stiffness * mass)`）**：
  - `defaultSpatial`: `mass=1.0, stiffness=380.0, damping=39.0` (`2√380=38.987`)
  - `fastSpatial`: `mass=1.0, stiffness=620.0, damping=49.85` (`2√620=49.800`)
  - `snappyPress`: `mass=1.0, stiffness=780.0, damping=55.9` (`2√780=55.857`)
  - `sheetSettle`: `mass=1.0, stiffness=420.0, damping=41.0` (`2√420=40.988`)
  - `mediaStage`: `mass=1.0, stiffness=340.0, damping=36.9` (`2√340=36.878`)
  - `autoLayout`: `mass=1.0, stiffness=420.0, damping=41.0` (`2√420=40.988`)
  - `sharedFlight`: `mass=1.0, stiffness=360.0, damping=38.0` (`2√360=37.947`)
- **全局时长常量（`VENIRE_MOTION_DURATIONS`）**：`snappyPress=140`, `fastEffects=160`, `defaultEffects=240`, `sidebarTransition=300`, `navMorphTransition=260`, `themeSpatial=280`, `themeEffects=180` (ms)。
- **全局曲线常量（`VENIRE_MOTION_CURVES`）**：`standardDecelerate="cubic-bezier(0.2, 0, 0, 1)"`, `effectsEaseOut="ease-out"`。
- **`nsh-m3@0.3.3` Expressive Motion 桥接策略**：
  - 6 个 M3 令牌（`fastSpatial`, `defaultSpatial`, `slowSpatial`, `fastEffects`, `defaultEffects`, `slowEffects`）与 12 个语义角色（`surfaceBento`..`microEffect`）完整映射。
  - `resolveBridgedM3LayoutSpring` 在 `*Effects` 角色直接复用 `M3.layoutSpring(token)`，在 `*Spatial` 角色保留临界阻尼 `buildVenireLayoutSpring` 以遵守零过冲约束（因 `nsh-m3` 原生空间弹簧阻尼比为 0.6/0.8 会产生过冲）。

---

## 2. `venire-ui` 公共动效沉淀与散落手写动效替换（8 个源码文件）

1. `nsh/packages/venire-ui/src/components/expressive/expressive_motion.tsx`
   - `VENIRE_MOTION_DURATIONS` 补齐 `snappyPress: 140`；新增导出 `VENIRE_MOTION_CURVES`（`standardDecelerate` / `effectsEaseOut`）与公共 `formatVenireNshSpring(spec)`；`buildVenireTransitionStyle` 改为引用 `VENIRE_MOTION_CURVES.standardDecelerate`。
2. `nsh/packages/venire-ui/src/components/expressive/motion_parity.tsx`
   - `VenireMotionTheme` 移除硬编码 `280`/`180`/`"ease-out"`/`"cubic-bezier(0.2, 0, 0, 1)"`，统一改用 `VENIRE_MOTION_DURATIONS` 与 `VENIRE_MOTION_CURVES`。
3. `nsh/packages/venire-ui/src/components/cards/PtiloCardMotion.ts`
   - 移除硬编码 `240`/`160`/`140`/`180` 与本地 `formatNshSpring`，统一复用 `VENIRE_MOTION_DURATIONS` 与 `formatVenireNshSpring`；为默认参数补齐显式 `: number` 类型标注。
4. `nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx`
   - 回退时长 `240` 替换为 `VENIRE_MOTION_DURATIONS.defaultEffects`。
5. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingMotion.ts`
   - 硬编码 `"cubic-bezier(0.20, 0.00, 0.00, 1.00)"` 替换为 `VENIRE_MOTION_CURVES.standardDecelerate`。
6. `nsh/packages/venire-ui/src/components/tag_article_cards/PtiloTagArticleMotion.ts`
   - 硬编码 `"cubic-bezier(0.20, 0.00, 0.00, 1.00)"` 替换为 `VENIRE_MOTION_CURVES.standardDecelerate`。
7. `nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx`
   - `sampleSegmentedMotionProgress` 默认参数由硬编码 `240 / 380.0 / 39.0` 改为 `VENIRE_MOTION_DURATIONS.defaultEffects` 与 `VENIRE_CRITICAL_SPRINGS.defaultSpatial`（带显式 `: number` 类型避免调用方字面量收窄）。
8. `nsh/packages/venire-ui/src/components/chrome/navigation_transitions_parity.tsx`
   - `VenirePredictiveBackContainer.handleCancelBackGesture` 回弹曲线由手写 `easeOutCubic(t)` 替换为 `evaluateVenireSpringCurve(VENIRE_CRITICAL_SPRINGS.fastSpatial, t)`；同步修复该文件中既有 NSH API 误用（`onCleanup` -> `cleanup`，`signal(0)` 读写器解构修复）。

> 提示：如需将 `VENIRE_MOTION_CURVES` 与 `formatVenireNshSpring` 暴露到 `@venire/ui` 根入口，请 `coordinator` 在 `nsh/packages/venire-ui/src/index.ts`（共享热点文件，本轮未触碰）补齐 re-export。

---

## 3. 自主验证命令、退出码与产物证据（`glow-air` / Zeron CLI）

### 3.1 Zeron 运行时检查
- 命令：`/Users/glow/.local/zeron-cli/zeron status`
- 退出码：`0`（`Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654`）

### 3.2 独立零依赖 Harness `nsh test`（隔离目录 `nsh/migration/screenshots/r225_neon_nsh68_motion/`）
- 测试 1：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh68R225MotionHarness.test.tsx`
  - 退出码：`0`（**7/7 PASSED**，`1.6s` / `durationMs: 1724`）
  - 覆盖：6 个 `nsh-m3` 令牌、12 语义角色、7 临界阻尼零过冲弹簧、`VenireMotionTheme`、导航转场、`PredictiveBackRouteGestureStateMachine`、`ActionGlow`、下游组件对齐、`reducedMotion` 及桌面 reducedMotion 截图（`960×605`）。
- 测试 2：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh68R225Filmstrip.test.tsx`
  - 退出码：`0`（**3/3 PASSED**，`5.8s` / `durationMs: 5941`）
  - 覆盖：6 帧关键帧 Filmstrip（`t=0,40,80,120,200,300ms`）+ `reduced=ON`、桌面端（`960×605`）、移动端（`293×605`）截图采集。

### 3.3 Filmstrip 拼图与独立采集原图
- NSH 关键帧拼图（`t=0..300ms` + `reduced=ON`，`5944×624`）：
  `nsh/migration/screenshots/r225_neon_nsh68_motion/compare/r225_keyframe_filmstrip_0_300ms.png`
- Sidebar Flutter vs NSH 关键帧对照拼图（`t000/t120/t300`，`1368×3300`）：
  `nsh/migration/screenshots/r225_neon_nsh68_motion/compare/sidebar_flutter_vs_nsh_filmstrip.png`
- 独立桌面/移动端/关键帧原图目录：`nsh/migration/screenshots/r225_neon_nsh68_motion/nsh/`（`filmstrip_t000.png`..`filmstrip_t300.png`, `filmstrip_reduced_off.png`, `desktop_motion_stage.png`, `desktop_reduced_motion.png`, `mobile_motion_stage.png`）

### 3.4 四联图对比（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）
- 批量执行退出码：全部 9/9 `EXIT_CODE=0`（总耗时 `8.13s`）

| 场景 / 关键帧 | Flutter 原图 | NSH 原图 | 四联图输出路径 | MAE | Match(<=12) | 主要差异说明 |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| Sidebar `t=0ms` | `flutter_latest/motion/sidebar_t000.png` | `nsh_latest/motion/sidebar_t000.png` | `r225_neon_nsh68_motion/compare/sidebar_t000_4panel.png` | 1.66 | **97.0%** | 达标（>=95%） |
| Sidebar `t=120ms` | `flutter_latest/motion/sidebar_t120.png` | `nsh_latest/motion/sidebar_t120.png` | `r225_neon_nsh68_motion/compare/sidebar_t120_4panel.png` | 6.78 | 87.8% | 基线导航条目清单不一致（Flutter 含榜单/收藏/回顾/数据，NSH 基线为搜索/我的/设置）+ 底部行轻微纵偏 |
| Sidebar `t=300ms` | `flutter_latest/motion/sidebar_t300.png` | `nsh_latest/motion/sidebar_t300.png` | `r225_neon_nsh68_motion/compare/sidebar_t300_4panel.png` | 7.20 | 90.2% | 同上（基线导航条目差异与字重微差） |
| TopBar `t=0ms` | `flutter_latest/motion_topbar/t000.png` | `nsh_latest/motion_topbar/t000.png` | `r225_neon_nsh68_motion/compare/topbar_t000_4panel.png` | 2.42 | 93.9% | 布局与 Energy 光带对齐；微差来自 CJK 字体字重与 4-tab 分段胶囊内边距 |
| TopBar `t=300ms` | `flutter_latest/motion_topbar/t300.png` | `nsh_latest/motion_topbar/t300.png` | `r225_neon_nsh68_motion/compare/topbar_t300_4panel.png` | 2.41 | 93.9% | 同上 |
| Bubbles `t=0ms` | `flutter_latest/motion_bubbles/bubbles_t000.png` | `nsh_latest/motion_bubbles/bubbles_t000.png` | `r225_neon_nsh68_motion/compare/bubbles_t000_4panel.png` | 2.66 | **95.5%** | 达标（>=95%） |
| Bubbles `t=300ms` | `flutter_latest/motion_bubbles/bubbles_t300.png` | `nsh_latest/motion_bubbles/bubbles_t300.png` | `r225_neon_nsh68_motion/compare/bubbles_t300_4panel.png` | 4.94 | 91.4% | 气泡展开态边沿抗锯齿与文本基线微差 |
| FeedCards `t=0ms` | `flutter_latest/ptilo_feed_cards_motion_t0.png` | `nsh_latest/ptilo_feed_cards_motion_t0.png` | `r225_neon_nsh68_motion/compare/feed_cards_t0_4panel.png` | 5.38 | 91.4% | 角标胶囊（GIF/4P/R-18/#1/8P/AI）内边距及 CJK 字重/基线微差 |
| FeedCards `t=240ms` | `flutter_latest/ptilo_feed_cards_motion_t240.png` | `nsh_latest/ptilo_feed_cards_motion_t240.png` | `r225_neon_nsh68_motion/compare/feed_cards_t240_4panel.png` | 5.48 | 91.3% | 同上 |

---

## 4. 阻塞项与未标 `VERIFIED` 说明

本轮未将 `NSH-68` 标为 `VERIFIED`，具体剩余项如下：
1. **`nsh/workbench` 全量构建超时**：在 `nsh/workbench` 内执行 `nsh test`（300s）卡在 `Building 9 Rust crates…`，`nsh check --offline`（120s）卡在 `Checking venire-breeze-native…`；需待 Rust 增量产物热身完成后在主 `nsh/workbench` 目录重跑全量测试。
2. **主仓既有无关 TS 错误**：`nsh check --offline` 检出与本任务无关的既有报错（`nsh/workbench/pages/rossi/*`、`venire_novel_reader`、`venire_swimlane`、`Nsh93BreezeComicDetailReader.test.tsx`、`ptilo_quick_review_shell_parts.tsx`）；本任务自身修改的 8 个 `venire-ui` 文件零类型错误。
3. **部分关键帧四联图低于 95% 门禁**：9 组关键帧中 2 组达到 `>=95%`（`sidebar_t000` 97.0%、`bubbles_t000` 95.5%），其余 7 组位于 `87.8%–93.9%`（主要受旧基线导航条目不一致及字体渲染/胶囊内边距微差影响），需在统一实机/同条目基线下重采 `nsh_latest` 后复验。
4. **共享入口 re-export 待 coordinator 合入**：`nsh/packages/venire-ui/src/index.ts` 尚未导出新增的 `VENIRE_MOTION_CURVES` 与 `formatVenireNshSpring`。

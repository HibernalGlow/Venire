# Handoff: [V29-R243K-HEL-VERIFY-NSH68] NSH-68 全局动效系统只读静态盘点与可派发任务清单

- **唯一标记**: `[V29-R243K-HEL-VERIFY-NSH68]`
- **日期 / 时间**: 2027-01-01 19:00 (UTC-8 / local)
- **来源 → 目标**: `hel-verify-nsh68` → `coordinator`
- **关联任务卡**:
  - `backlog/tasks/nsh-68 - 全局动效系统优化-复用nsh-m3-Expressive-Motion.md`
  - `id: NSH-68`，`status: To Do`，`priority: high`，`dependencies: [NSH-36]`，无 `ordinal` 字段
  - AC #1 `[x]`（`nsh-m3 0.3.3` Motion API 清单与 Venire 动效桥梁对齐）
  - AC #2 `[x]`（详情侧栏切换、全局轮播、气泡展开与弹窗/抽屉四处接入统一 Motion token 并编写 `reducedMotion` 单测，待宿主补跑）
  - AC #3 `[ ]`（`nsh check --offline` 零报错，动效 keyframe filmstrip / 单测留证阻塞）
- **规范依据**:
  - `backlog/docs/specs/motion-tier-system.md`（`doc-6`：四级 `VenireMotionTier` `off/reduced/standard/rich`、零挂载降级、`appearance.motionTier` / `appearance.reducedMotion` 兼容）
  - `backlog/docs/specs/reactive-action-glow.md`（`doc-11`：19 种动作光效、惰性 `Ticker`、等级门控）
- **修改边界**: **严格只读静态盘点**。未修改任何源码、未触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`vendor/`、`flutter/`），未执行 `git commit`。仅新增本独立交接文件。
- **验收状态**: **NOT VERIFIED**（本机磁盘仅剩 **`4.8Gi`（`< 5Gi`）**，按指令严禁 Cargo/nsh 构建与截图采样；且 `NSH-36` 尚未收口，既有 `r242a` 9 组四联图中仅 1 组达 `>=95%`）。

---

## 1. 环境与只读约束实测

1. **磁盘空间 (`df -h / /Users/glow/Base/Code/Freya/Venire`)** → exit `0`
   - `/dev/disk3s1s1` (`/`): `460Gi` 总量，`13Gi` 已用，`4.8Gi` 可用（`73%`）
   - `/dev/disk3s5` (`/System/Volumes/Data`): `460Gi` 总量，`427Gi` 已用，**`4.8Gi` 可用（`99%`）**
   - 判定：严格 `< 5Gi`，本轮**未执行**任何 `cargo`、`nsh test`、`nsh check` 或截图采样。
2. **Zeron CLI (`/Users/glow/.local/zeron-cli/zeron status`)** → exit `0`
   - `Data dir: /Users/glow/.zeron` / `Mode: synced`
   - `Engine: running (pid 69143)` / `IPC: not listening on 127.0.0.1:27654`
3. **关键文件最新提交 (`git log -1`)** → exit `0`
   - `2027-01-02 04:35:51 +0800 818db1eb feat(nsh-workbench-detail): 联调详情宿主、下载/拖拽桥接与分批翻译测试`
4. **`AGENTS.md` 行数守卫实测**
   - `nsh/workbench/App.tsx`: **`711` 行**（⚠️ **超出 `<= 600` 行上限 `+111` 行**，较前序 `v29-r237h` 记录的 `555` 行新增 156 行）。

---

## 2. Flutter 原版 vs NSH 现状逐项盘点

### 2.1 Flutter 原版源码基线
- `flutter/packages/venire_design_system/lib/src/expressive_motion.dart`（`VenireSpringCurve`、`VenireMotion`：`defaultSpatial` 380/39.0、`fastSpatial` 620/49.85、`snappyPress` 780/55.90、`sheetSettle` 420/41.0、`fastEffects=160ms`、`defaultEffects=240ms`、`sidebarTransition=300ms`、`navMorphTransition=260ms`）。
- `flutter/packages/venire_design_system/lib/src/motion/` 目录下 7 个模块：
  - `venire_action_glow_layer.dart` / `venire_action_glow_models.dart` / `venire_action_glow_painter.dart`
  - `venire_auto_layout.dart`
  - `venire_motion_role.dart`
  - `venire_motion_theme.dart`
  - `venire_shared_origin.dart`

### 2.2 NSH `expressive_motion.tsx` 与 `nsh-m3 0.3.3` 复用核查
- `nsh/packages/venire-ui/src/components/expressive/expressive_motion.tsx` 已完整实现：
  - 4 级 `VenireMotionTier`（`off`/`reduced`/`standard`/`rich`）、`getVenireMotionCapabilities`、`resolveVenireMotionTierFromSettings`（兼容 `appearance.motionTier` 与旧键 `appearance.reducedMotion`）、`VenireMotionScope`（绑定 NSH 原生 `reduceMotion()` 信号）。
  - 7 组临界阻尼零过冲弹簧 `VENIRE_CRITICAL_SPRINGS`（`defaultSpatial`/`fastSpatial`/`snappyPress`/`sheetSettle`/`mediaStage`/`autoLayout`/`sharedFlight`）及解析评估器 `evaluateVenireSpringCurve`。
  - 12 语义角色 `VENIRE_ROLE_TO_M3_MOTION_TOKEN` → 6 个 `nsh-m3@0.3.3` `MotionToken`（`fastSpatial`/`defaultSpatial`/`slowSpatial`/`fastEffects`/`defaultEffects`/`slowEffects`）。
  - 物理差异显式记录在文件头注释（`nsh-m3` spatial 弹簧阻尼比为 0.6/0.8 会过冲；Venire 强制临界阻尼 `damping >= 2 * sqrt(k*m)` 防止负圆角异常）。
  - `resolveBridgedM3LayoutSpring`（`:382–402`）：仅对 `*Effects` token 且 `tier !== "reduced"` 直接复用 `M3.layoutSpring(token)`，spatial token 走 `buildVenireLayoutSpring`。
  - `buildVenireTransitionStyle`（`:466`）：已在 `VenireSidebar.tsx`、`ptilo_expressive_dialog_shell.tsx`、`energy_widgets_a_parity.tsx`、`VenireGlobalCarousel.tsx`、`motion_parity.tsx`、`PtiloDetailSidebarModeSwitcher.tsx`、`VenireHoverChrome.tsx`、`PtiloDetailSpatialLayout.tsx`、`PtiloImageDetailPageParts.tsx`、`ptilo_detail_expressive_follow_button.tsx`、`VenireEnergyFloatingDock.tsx`、`VenireBubbleInlineEntry.tsx`、`BubbleDrag.tsx` 等多处接入（共 39 处 grep 命中）。
- **修正前序交接过期结论**：
  - 前序 `v29-r237h` 与 `v29-r242a` 称 `nsh/packages/venire-ui/src/index.ts` 缺失 `expressive_motion` 核心导出；**本轮实测 `nsh/packages/venire-ui/src/index.ts:151–184` 已完整导出** `NSH_M3_MOTION_TOKENS`、`VENIRE_CRITICAL_SPRINGS`、`VENIRE_MOTION_CURVES`、`VENIRE_MOTION_DURATIONS`、`VENIRE_MOTION_TIER_ORDER`、`VENIRE_ROLE_TO_M3_MOTION_TOKEN`、`VenireMotionContext`、`VenireMotionScope`、`buildVenireLayoutSpring`、`buildVenireTransitionStyle`、`configureVenireLayoutSpring`、`dampingRatioOf`、`evaluateVenireExpressiveSpringCurve`、`formatVenireNshSpring`、`getVenireMotionCapabilities`、`isCriticallyDamped`、`parseVenireMotionTier`、`resolveBridgedM3LayoutSpring`、`resolveM3MotionToken`、`resolveVenireMotionDuration`、`resolveVenireMotionSpec`、`resolveVenireMotionTierFromSettings`、`useVenireMotion`、`useVenireMotionRole` 及相关类型。无需再向 `coordinator` 重复申请该项导出。

### 2.3 Rust Core / `nshm` 下沉边界与缺口
- **纯 Rust Core 已就绪**：`core/venire_state_core/src/domain/motion_config.rs`（在 `domain/mod.rs:52` 声明）完整实现无框架依赖的 `MotionTier`、`MotionCapabilities`、`SpringSpec`、`canonical_springs`（7 组）、`MotionDurations`、`M3MotionToken`（6 个）、`MotionRole`（12 个）、`MotionGpuBudget`（`allow_backdrop_blur = false`、`allow_offscreen_pass = false`、`pause_when_invisible = true`、`prefer_compositor_only = true`）、`MotionConfigSnapshot`（含 JSON 序列化/反序列化）及 5 项单元测试。
- **断链缺口 1（`nshm` 桥接缺失）**：`nsh/workbench/ext/venire-state-nshm/src/`（15 个 `.rs` 文件）中检索 `motion_config` 与 `motion` 均为 **0 命中**。Rust Core 快照尚未通过 `nshm` 暴露给 TSX。
- **断链缺口 2（TSX 适配器悬空）**：`nsh/packages/venire-ui/src/components/expressive/motion_core_adapter.ts` 在 `nsh/packages/venire-ui/src/` 内引用数为 **0**，且未在 `index.ts` 中导出；当前 TSX 仍各自直接调用 `expressive_motion.tsx` 中的纯 TS 副本计算 `MotionSpec`，存在双源漂移风险。

### 2.4 残留非统一过渡与 JS `setInterval` 盘点
- **动态 Tailwind 过渡未收口**：
  - `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx:99,105`（注：实际位于 `bubbles/` 而非 `sidebar/`）仍在 `resolveWorkspaceSwitcherPopoverClasses` 中拼接 ``transition-opacity duration-[${spec.durationMs}ms]`` 与 ``transition-all duration-[${spec.durationMs}ms]``。
- **`setInterval` 命中清单（`nsh/packages/venire-ui/src` 共 14 处：1 处 `.d.ts` + 13 处源码）**：
  - `components/energy/energy_widgets_a_parity.tsx:325,368`（动效/轮询）
  - `components/cards/PtiloBookmarkHeartButton.tsx:46,79`（爱心按压动画）
  - `components/expressive/VenireAutoMotion.tsx:207,251`（自动布局动画循环）
  - `components/expressive/expressive_shapes.tsx:318`（形状动画循环）
  - `components/detail/NativePlaybackSurface.tsx:79,117`（播放态刷新/定时器，较 `v29-r237h` 新增）
  - `components/chrome/navigation_transitions_parity.tsx:430,485`（导航过渡取消定时器）
  - `components/media/media_player_reader_controller_parity.ts:153,226`（5s 进度持久化刷新，属非 UI 定时器，可保留）

### 2.5 既有截图与四联图产物核查（只读，未重采）
- 确认 `nsh/migration/screenshots/r242a_hel_nsh68_motion/compare/` 下完整存在 11 个文件：
  - `sidebar_t000_4panel.png`、`sidebar_t120_4panel.png`、`sidebar_t300_4panel.png`
  - `topbar_t000_4panel.png`、`topbar_t300_4panel.png`
  - `bubbles_t000_4panel.png`、`bubbles_t300_4panel.png`
  - `feed_cards_t0_4panel.png`、`feed_cards_t240_4panel.png`
  - `r242a_keyframe_filmstrip_0_300ms.png`、`sidebar_flutter_vs_nsh_filmstrip.png`
- 按前序 `v29-r242a` 交接记录，9 组四联图中仅 `sidebar_t000`（97.0%）达标 `>=95%`；`bubbles_t000`（60.7%）与 `bubbles_t300`（87.1%）存在基线开关态漂移；其余 6 组处于 `87.8%–93.9%`。

---

## 3. 可派发任务清单（待磁盘恢复 `>=5Gi` 且 `NSH-36` 收口后分批执行）

| 批次 | 建议责任组 | 目标与源码依据 | 热点/边界说明 |
| :--- | :--- | :--- | :--- |
| **T1** | `rust-core` / `nshm` | 在 `nsh/workbench/ext/venire-state-nshm/src/` 新增 `motion_config` 只读快照导出，透出 `core/venire_state_core/src/domain/motion_config.rs` 的 `MotionConfigSnapshot::build(tier, system_disable_animations).to_json()` | 遵循【架构铁律】单源下沉，不触 `App.tsx` |
| **T2** | `coordinator` | 在 `nsh/packages/venire-ui/src/index.ts` 评估是否导出 `motion_core_adapter.ts`（`MotionCoreSnapshot`、`mapCoreRoleToTransitionStyle`、`buildVisibilityAwareMotionStyle`、`diffMotionSnapshots`），并在 `diffMotionSnapshots` 中建立 Rust/TSX 一致性校验测试 | `index.ts` 属共享热点，仅 `coordinator` 改 |
| **T3** | `group-bubbles` | 评估将 `components/bubbles/VenireWorkspaceSwitcherPopover.tsx:99,105` 的动态 Tailwind `transition-*` / `duration-[...]` 迁移为 `buildVenireTransitionStyle` 或保留原生 `<Popover>` 兼容层并补充单测 | 非共享热点，仅改 `bubbles/` 目录 |
| **T4** | `group-motion` | 逐项审计并尽量用 NSH 原生过渡/弹簧替换 6 处 UI `setInterval`（`PtiloBookmarkHeartButton.tsx:46,79`、`energy_widgets_a_parity.tsx:325,368`、`VenireAutoMotion.tsx:207,251`、`expressive_shapes.tsx:318`、`navigation_transitions_parity.tsx:430,485`、`NativePlaybackSurface.tsx:79,117`）；保留 `media_player_reader_controller_parity.ts:153,226` 5s 进度落盘 | 避免 JS 定时器掉帧，符合 `doc-6` 零开销要求 |
| **T5** | `group-shell` | 排查并拆分 `nsh/workbench/App.tsx`（当前 **`711` 行**），压回 `AGENTS.md` 规定的 `<= 600` 行以内 | 共享热点文件，须协调独占窗口 |
| **T6** | `verify-motion` | 磁盘释放至 `>=10Gi` 且 Zeron IPC / Paseo 就绪后，统一重采 `bubbles_t000/t300`（对齐展开/收起开关态）与 `sidebar`/`topbar`/`feed_cards` 基线，补跑 `Nsh68R242aMotionHarness.test.tsx`、`Nsh68R242aFilmstrip.test.tsx` 与 `compare_parity.py`，确认全部 `Match(<=12) >= 95%` | 隔离输出目录，不覆盖前序基线 |

---

## 4. 未验证项与阻塞说明

- **本轮未执行构建与截图采样**：`/dev/disk3s5` 可用空间实测 **`4.8Gi`（`< 5Gi`）**，按指令严禁触发 Cargo/nsh 构建或截图采样。
- **Zeron IPC 未监听**：`127.0.0.1:27654` 未监听（`Engine: running (pid 69143)`）。
- **前置依赖未闭合**：`NSH-36` 仍未收口。
- **不得标为 `VERIFIED`**：本交接仅完成只读静态盘点与可派发任务拆解，无本轮实测 `nsh test` 退出码与新四联图 MAE/Match。

**任务标记**: `[V29-R243K-HEL-VERIFY-NSH68]`

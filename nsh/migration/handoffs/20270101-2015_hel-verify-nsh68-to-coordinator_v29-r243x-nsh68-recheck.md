# Handoff: [V29-R243X-HEL-VERIFY-NSH68] NSH-68 交接复核、缺口收敛与可派发闭环任务清单

- **唯一标记**: `[V29-R243X-HEL-VERIFY-NSH68]`
- **日期 / 时间**: 2027-01-01 20:15 (UTC-8 / local)
- **来源 → 目标**: `hel-verify-nsh68` → `coordinator`
- **关联任务卡**:
  - `backlog/tasks/nsh-68 - 全局动效系统优化-复用nsh-m3-Expressive-Motion.md`
  - `id: NSH-68` | `status: To Do` | `priority: high` | `dependencies: [NSH-36]` | 无 `ordinal` 字段
  - AC #1 `[x]`（`nsh-m3 0.3.3` Motion API 清单与 Venire 动效桥梁对齐）
  - AC #2 `[x]`（详情侧栏切换、全局轮播、气泡展开与弹窗/抽屉四处接入统一 Motion token 并编写 `reducedMotion` 单测，待宿主补跑）
  - AC #3 `[ ]`（`nsh check --offline` 零报错、keyframe filmstrip 与单测留证仍阻塞）
- **前置依赖核验**:
  - `backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md` → **`status: In Progress`**（`ordinal: 36000`），仍未收口。
- **规范依据（OpenSpec / Spec 核验）**:
  - `backlog/docs/specs/motion-tier-system.md`（`doc-6`：四级 `VenireMotionTier` `off/reduced/standard/rich`、零挂载降级、系统 `MediaQuery.disableAnimations` 强制钳制 `off`、`appearance.motionTier` / `appearance.reducedMotion` 兼容）
  - `backlog/archive/openspec-changes/add-yoin-action-glow-and-motion-tier-spec/specs/motion-tier-system/`（归档变更，现行规范以 `doc-6` 为准）
  - 注：根目录下无 `openspec/` 目录，实际归档位于 `backlog/archive/openspec-changes/` 与 `vendor/rossi/openspec/`。
- **修改边界**: **严格只读盘点**。未修改任何源码、未触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`vendor/`、`flutter/`），未执行 Cargo/nsh 构建、截图采样或 `git commit`。仅新增本独立交接文件。
- **验收状态**: **NOT VERIFIED**（本机磁盘实测 **`5.5Gi`（99%）**，严禁 Cargo/nsh 构建与截图采样；前置依赖 `NSH-36` 仍为 `In Progress`；既有 `r242a` 9 组四联图仅 1 组达 `>=95%`）。

---

## 1. 环境与只读约束实测

1. **磁盘空间 (`df -h /Users/glow/Base/Code/Freya/Venire`)** → exit `0`
   - `/dev/disk3s5` (`/System/Volumes/Data`): `460Gi` 总量，`427Gi` 已用，**`5.5Gi` 可用（`99%`）**（较 `r243k` 的 `4.8Gi` 略回升，仍处于严禁构建/采样红线内）。
2. **Zeron CLI (`/Users/glow/.local/zeron-cli/zeron status`)** → exit `0`
   - `Data dir: /Users/glow/.zeron` / `Mode: synced` / `Edge: https://edge.zeron.sh`
   - `Engine: running (pid 69143)` / `IPC: not listening on 127.0.0.1:27654`
3. **仓库最新提交 (`git log -n 5 --oneline`)** → exit `0`
   - HEAD: `04953204 docs(handoffs): archive V29-R243V NSH-121 readonly inventory handoff`
4. **`AGENTS.md` 行数守卫 (`wc -l nsh/workbench/App.tsx`)** → exit `0`
   - `nsh/workbench/App.tsx`: **`711` 行**（⚠️ 超出 `<= 600` 行上限 **`+111` 行**）。

---

## 2. 既有交接结论逐项复核（含过期/不精确结论修正）

| 复核项 | 前序交接说法 | 本轮实测结果与源码依据 | 结论 |
| :--- | :--- | :--- | :--- |
| `venire-ui/src/index.ts` 导出 `expressive_motion` | `r237h` / `r242a` 称缺失导出；`r243k` 称已导出 | `nsh/packages/venire-ui/src/index.ts:151–184` 已完整导出 `NSH_M3_MOTION_TOKENS`、`VENIRE_CRITICAL_SPRINGS`、`VENIRE_MOTION_CURVES`、`VENIRE_MOTION_DURATIONS`、`VENIRE_MOTION_TIER_ORDER`、`VENIRE_ROLE_TO_M3_MOTION_TOKEN`、`VenireMotionContext`、`VenireMotionScope`、`buildVenireLayoutSpring`、`buildVenireTransitionStyle`、`configureVenireLayoutSpring`、`dampingRatioOf`、`evaluateVenireExpressiveSpringCurve`、`formatVenireNshSpring`、`getVenireMotionCapabilities`、`isCriticallyDamped`、`parseVenireMotionTier`、`resolveBridgedM3LayoutSpring`、`resolveM3MotionToken`、`resolveVenireMotionDuration`、`resolveVenireMotionSpec`、`resolveVenireMotionTierFromSettings`、`useVenireMotion`、`useVenireMotionRole` 及相关类型 | **已确认（无需再向 coordinator 申请补导出）** |
| `nsh-m3 0.3.3` 物理差异与桥接策略 | `r225` / `r243k` 称仅 `*Effects` 直接复用 `M3.layoutSpring` | `nsh/packages/venire-ui/src/components/expressive/expressive_motion.tsx:10–16,382–402` 明确记录 `nsh-m3` spatial 阻尼比 0.6/0.8 会过冲；`resolveBridgedM3LayoutSpring` 仅在 `isEffectsToken && tier !== "reduced"` 调 `M3.layoutSpring(token)`，spatial 角色走临界阻尼 `buildVenireLayoutSpring` | **已确认** |
| `buildVenireTransitionStyle` 接入范围 | `r243k` 称 39 处 grep 命中 | `grep -rn "buildVenireTransitionStyle" nsh/packages/venire-ui/src/ \| wc -l` → **`39`** | **已确认** |
| Rust Core `motion_config.rs` | `r243k` 称已就绪含 5 个单测 | `core/venire_state_core/src/domain/motion_config.rs` 完整实现 `MotionTier`、`MotionCapabilities`、`SpringSpec`、`canonical_springs`（7 组）、`MotionDurations`、`M3MotionToken`（6 个）、`MotionRole`（12 个）、`MotionGpuBudget`（`allow_backdrop_blur=false`、`allow_offscreen_pass=false`、`pause_when_invisible=true`、`prefer_compositor_only=true`）、`MotionConfigSnapshot`（JSON 编解码）及 5 项单测 | **已确认** |
| `nshm` 桥接现状 | `r243k` 称 0 命中 | `grep -rn "motion" nsh/workbench/ext/venire-state-nshm/src/` → **`(0 matches)`** | **确认缺口（核心断链）** |
| `motion_core_adapter.ts` 引用情况 | `r243k` 笼统称"引用数为 0" | **修正为更精确表述**：在 `nsh/packages/venire-ui/src/` 及 `nsh/workbench/{App.tsx,pages/,components/}` 中生产引用为 **`0`**，且未在 `index.ts` 导出；但存在 **1 处独立单测引用**：`nsh/workbench/V29R239vMotionCoreAdapter.test.ts:22` | **修正精确度（确认生产悬空）** |
| `VenireWorkspaceSwitcherPopover.tsx` 动态 Tailwind 过渡 | `r243k` 称 `:99,105` 拼接动态类 | `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx:99,105` 确仍存在 ``transition-opacity duration-[${spec.durationMs}ms]`` 与 ``transition-all duration-[${spec.durationMs}ms]``（Mode 1 `<Popover>`）；Mode 2 受控模式已走 `evaluateVenireSpringCurve` | **已确认** |
| `setInterval` 残留清单 | `r243k` 称 13 处源码命中 | 实测排除 `.d.ts` 后共 **13 行 / 7 文件**：`energy_widgets_a_parity.tsx:325,368`、`PtiloBookmarkHeartButton.tsx:46,79`、`VenireAutoMotion.tsx:207,251`、`expressive_shapes.tsx:318`、`NativePlaybackSurface.tsx:79,117`、`navigation_transitions_parity.tsx:430,485`、`media_player_reader_controller_parity.ts:153,226`（5s 进度落盘，非 UI 动画定时器） | **已确认** |
| 既有 `r242a` 四联图产物 | `r243k` 称 11 个文件完整存在 | `ls -1 nsh/migration/screenshots/r242a_hel_nsh68_motion/compare/` → 实测 **11** 个 PNG 完整存在（9 组 4-panel + 2 张 filmstrip） | **已确认（未重采）** |

---

## 3. Rust Core / `nshm` 下沉边界与双源漂移风险

- **已下沉（Pure Rust Core）**：`core/venire_state_core/src/domain/motion_config.rs`（`MOTION_CONFIG_SCHEMA_VERSION = 1`），无任何 Flutter/NSH/FFI 依赖，覆盖 4 档能力矩阵、7 组临界阻尼弹簧、12 语义角色→6 M3 token 映射、GPU 红线预算与 JSON 快照序列化。
- **未打通（关键断链）**：
  1. `nsh/workbench/ext/venire-state-nshm/src/` 完全未引用 `motion_config`，TSX 无法从 Rust Core 读取单一真相源快照。
  2. `nsh/packages/venire-ui/src/components/expressive/motion_core_adapter.ts` 仅被单测 `V29R239vMotionCoreAdapter.test.ts` 调用，生产组件仍直接调用 `expressive_motion.tsx` 内部纯 TS 副本计算 `MotionSpec` 与 `MotionCapabilities`。
- **架构收敛边界**：
  - **Rust Core 负责**：`MotionTier` 解析/系统钳制、`MotionCapabilities`、`MotionGpuBudget`、角色→token/时长/弹簧参数快照计算与 `revision` 不可变下发。
  - **NSH TSX 负责**：将快照映射为 `VenireTransitionStyle` / `LayoutAnimationConfig`、管理可见性暂停（`pauseWhenInvisible`）、保留 `nsh-m3` `M3.layoutSpring` Effects 复用与动画瞬态渲染。

---

## 4. 可直接派发的闭环任务清单（待磁盘恢复 `>=10Gi` 且按依赖排期）

| 批次 | 责任组 | 任务目标与源码依据 | 热点/边界说明 | 验收口径 |
| :--- | :--- | :--- | :--- | :--- |
| **T1** | `rust-core` / `nshm` | 在 `nsh/workbench/ext/venire-state-nshm/src/` 新增 `motion_config` 只读导出接口，透出 `core/venire_state_core/src/domain/motion_config.rs` 的 `MotionConfigSnapshot::build(tier, system_disable_animations).to_json()` | 遵循【架构铁律】单源下沉，不触 `App.tsx` | `cargo test` 单测通过 + `nshm` `.d.ts` 声明对齐 |
| **T2** | `coordinator` | 在 `nsh/packages/venire-ui/src/index.ts` 导出 `motion_core_adapter.ts` 必要 API（`MotionCoreSnapshot`、`mapCoreRoleToTransitionStyle`、`buildVisibilityAwareMotionStyle`、`diffMotionSnapshots`），并在 `V29R239vMotionCoreAdapter.test.ts` 增加 Rust JSON 快照 vs TSX `diffMotionSnapshots` 零差异校验 | `index.ts` 为共享热点，仅 `coordinator` 改 | `diffMotionSnapshots` 返回 `[]`，无双源漂移 |
| **T3** | `group-bubbles` | 评估并收口 `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx:99,105` 中 `resolveWorkspaceSwitcherPopoverClasses` 的动态 Tailwind 拼接（``duration-[${spec.durationMs}ms]``），确认 NSH `<Popover>` 是否支持静态档位类或改为 `buildVenireTransitionStyle` | 仅改 `bubbles/` 目录，非共享热点 | 消除动态 Tailwind 类隐患并补单测 |
| **T4** | `group-motion` | 逐项核查 6 处 UI `setInterval`（`PtiloBookmarkHeartButton.tsx:46,79`、`energy_widgets_a_parity.tsx:325,368`、`VenireAutoMotion.tsx:207,251`、`expressive_shapes.tsx:318`、`NativePlaybackSurface.tsx:79,117`、`navigation_transitions_parity.tsx:430,485`），确认是否均受 `VenireMotionTier` `off`/`reduced` 停表门控且尽量迁移至原生过渡/弹簧；保留 `media_player_reader_controller_parity.ts:153,226` 5s 进度落盘 | 避免 JS 定时器掉帧，严格符合 `doc-6` | 零泄漏、不可见/低档位零挂载零定时器 |
| **T5** | `group-shell` | 拆分 `nsh/workbench/App.tsx`（当前 **`711` 行**），压回 `AGENTS.md` 规定的 `<= 600` 行以内 | 共享热点文件，须协调独占窗口 | `wc -l nsh/workbench/App.tsx <= 600` |
| **T6** | `verify-motion` | 磁盘恢复 `>=10Gi` 且 Zeron IPC / Paseo 就绪后，统一对齐展开/收起开关态重采 `bubbles_t000/t300`（`r242a` 为 60.7%/87.1%）并对齐条目清单重采 `sidebar`/`topbar`/`feed_cards`，重跑 `nsh test`、`compare_parity.py` 与 filmstrip | 独立输出目录，不覆盖既有基线 | 9 组四联图 `Match(<=12) >= 95%` + `nsh check --offline` 零本任务报错 |

---

## 5. 阻塞说明与未验证项

- **未执行构建与截图采样**：`/dev/disk3s5` 实测可用 **`5.5Gi`（`99%`）**，按本轮任务红线严禁 Cargo/nsh 构建或截图采样。
- **Zeron IPC 未监听**：`127.0.0.1:27654` 未监听（`Engine: running (pid 69143)`）。
- **前置依赖未收口**：`NSH-36` 仍为 `In Progress`。
- **不得标为 `VERIFIED`**：本文件仅收敛只读复核结论与可派发闭环任务，无本轮 `nsh test` 退出码或新采集四联图 MAE/Match。

**任务标记**: `[V29-R243X-HEL-VERIFY-NSH68]`

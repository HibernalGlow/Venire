---
id: 20261231-r219b-hel-nsh68-motion-audit
from: hel
to: coordinator
task: NSH-68
type: handoff
status: open
created: 2026-12-31 02:02
---

## 摘要

完成 `NSH-68`（`全局动效系统优化（复用 nsh-m3 0.3.3 Expressive Motion 曲线与弹簧）`，`priority: high`，`dependencies: [NSH-36]`，无 `ordinal` 字段）的 `nsh-m3 0.3.3` Motion API 盘点、`nsh/packages/venire-ui/src/` 静态扫描、新增纯契约测试 `nsh/workbench/Nsh68MotionContract.test.ts`（不改任何产品源码或共享热点文件）。实跑 `nsh test --target macos --offline` 时，因本机其他并行 `nsh` 进程（PID `64071`、`70978`）长期持有 `nsh/workbench/.nsh/rust/.describe.lock`，测试进程（PID `73776`）排队等待超 140s 未拿到锁，已按规则终止自身等待进程并将未完成实跑项如实标记为阻塞（未标为 `VERIFIED`）。

## 1. `nsh-m3 0.3.3` Motion API 清单

来源：`nsh/workbench/.nsh/types/nsh-m3.d.ts`

- **`MotionToken`（6 个）**：`fastSpatial`、`defaultSpatial`、`slowSpatial`、`fastEffects`、`defaultEffects`、`slowEffects`。
  - 注释契约：`Spatial springs can overshoot. Effects springs settle without bouncing.`
- **`M3Module` motion API（2 个）**：
  - `M3.motion(token: MotionToken): { stiffness?: number; damping?: number; mass?: number; velocity?: number; frameRate?: number }`
  - `M3.layoutSpring(token?: MotionToken | null): LayoutSpringConfig`（默认 `defaultSpatial`）
- **`LayoutSpringConfig` 类型**：`duration`、`create` / `update` / `delete` phase（`type: "spring" | "easeOut"`、`property: "opacity"`）。
- **内置自带 M3E 动效的组件（可直接复用，无需手搓）**：
  - `BottomSheet`、`ButtonGroupItem`、`Carousel`（`DefaultSpatial` snap-to-item）、`Checkbox`、`Dialog`、`ExtendedFab`、`FabMenuItem`、`NavigationBar` / `NavigationBarItem`、`RadioButton`、`Shape`（自动感知 `reduce_motion()`）、`Switch`、`Tabs`、`TextField`、`ThemeToggleButton`（自动感知 `reduceMotion`）、`TimePicker`、`Toolbar`（`collapsed` spring slide & fade）。

## 2. `nsh/packages/venire-ui/src/` 静态扫描结果（排除 `.nsh/` 与 `*.test.*`）

### 统一桥梁复用现状
- **`M3.layoutSpring(token)` 直接调用**：1 处（`nsh/packages/venire-ui/src/components/expressive/expressive_motion.tsx:384`）— 通过 `resolveBridgedM3LayoutSpring` 在 `effects` token 上直接复用 `nsh-m3@0.3.3`，在 `spatial` token 上因 Venire 零过冲（critically damped）约束保留 `VENIRE_CRITICAL_SPRINGS`。
- **`reduceMotion()` 系统无障碍读取**：1 处（`expressive_motion.tsx:512`）— 由 `VenireMotionScope` 统一向下传播。
- **`LayoutAnimation.configureNext` 调用**：2 处（`expressive_motion.tsx:476`、`VenireAutoMotion.tsx:391`）。
- **Tailwind `duration-*` / `animate-*` / `Animated.*` / `transition:` 简写**：0 处。

### 手搓动画 / 硬编码时长与曲线清单（及可复用建议）

| 类别 | 文件与行号 | 当前写法 | 可复用 / 收敛建议 |
| --- | --- | --- | --- |
| 硬编码 `cubic-bezier` 字符串 | `components/tag_article_cards/PtiloTagArticleMotion.ts:22` | `curve: "cubic-bezier(0.20, 0.00, 0.00, 1.00)"` | 已对齐 `VENIRE_MOTION_DURATIONS.themeEffects` 与 `fastSpatial`，建议复用 `buildVenireTransitionStyle` 的统一曲线常量 |
| 硬编码 `cubic-bezier` 字符串 | `components/local_ranking/PtiloLocalRankingMotion.ts:47,58` | `curve: "cubic-bezier(0.20, 0.00, 0.00, 1.00)"` | 已对齐 `defaultEffects` / `fastEffects` 与 `M3` token，建议收敛为引用统一曲线常量 |
| 硬编码曲线/默认时长 | `components/expressive/motion_parity.tsx:87,90` | `effectsCurve ?? "ease-out"`, `spatialCurve ?? "cubic-bezier(0.2, 0, 0, 1)"` | 与 `expressive_motion.tsx:464` 一致；建议导出共享曲线常量消除字面量重复 |
| 硬编码 `durationMs` 常量 | `components/cards/PtiloCardMotion.ts:91,100,109,118,127,263,281,296` | `240` / `160` / `140` / `180` | 可替换为 `VENIRE_MOTION_DURATIONS.defaultEffects` (240) / `fastEffects` (160) / `themeEffects` (180)；`140` 可纳入统一常量或显式说明 |
| 硬编码兜底 `durationMs` | `components/cards/PtiloBookmarkHeartButton.tsx:76` | `spec.durationMs > 0 ? spec.durationMs : 240` | 可改用 `VENIRE_MOTION_DURATIONS.defaultEffects` |
| 硬编码默认 `durationMs` | `components/chrome/VenireSegmentedBar.tsx:477` | `durationMs = 240` | 可改用 `VENIRE_MOTION_DURATIONS.defaultEffects` |
| `setInterval` 手动步进动画 | `components/cards/PtiloBookmarkHeartButton.tsx:78` | `16ms setInterval` + `evalBookmarkHeartScale` | 已接入 `configureVenireLayoutSpring` 与 `reducedMotion` 守卫；如未来 `nsh` 原生支持关键帧 spring 可进一步消除 JS timer |
| `setInterval` 手动步进动画 | `components/energy/energy_widgets_a_parity.tsx:368` | `16ms setInterval` 驱动 `recede` 与 `elapsedSec` | 已接入 `evaluateVenireSpringCurve` 与 `isInstant` 退场；静态待机自动停表 |
| `setInterval` 手动步进动画 | `components/chrome/navigation_transitions_parity.tsx:483` | `16ms setInterval` + `easeOutCubic` 回弹（160ms） | 可复用 `evaluateVenireSpringCurve(VENIRE_CRITICAL_SPRINGS.fastSpatial, t)` 替换手写 `easeOutCubic` |
| `setInterval` 周期旋转 | `components/expressive/expressive_shapes.tsx:318` | `setInterval`（5–300s 周期切形状） | 属业务周期切换而非帧动画；已受 `motion().isOff` 门禁保护 |
| `setTimeout` 过渡阶段 | `components/expressive/motion_parity.tsx:175` | `setTimeout(() => phase.set("settled"), delayMs)` | 已受 `!s.isInstant` 保护 |
| Tailwind 过渡类名 | `components/bubbles/VenireWorkspaceSwitcherPopover.tsx:99,105` | ``transition-opacity duration-[${spec.durationMs}ms]`` / ``transition-all duration-[${spec.durationMs}ms]`` | 已由 `spec.durationMs` 动态驱动（非魔法常量），建议后续条件允许时统一改用 `buildVenireTransitionStyle` |

> 说明：扫描同时命中了 `media_player_*_transport*.ts` 中的 `durationMs: 0`（媒体时长数据字段）及 `setTimeout`（seek/startup/flush 防抖），以及 `quick_review` 的长按阈值（90/140/240ms），均非 UI 动效，已分类排除。

## 3. 新增契约测试文件

- **`nsh/workbench/Nsh68MotionContract.test.ts`**（纯 `nsh/test`，零 `node:*`，只读不改产品源码）
  - 覆盖用例（共 **7** 个 `test(...)`）：
    1. `locks 6 canonical nsh-m3 MotionTokens and 12-role exhaustive mapping`
    2. `preserves critical damping & monotonic zero-overshoot across all Venire springs`
    3. `enforces 4-tier effective durations, curves, copyWith, and lerp`（`VenireMotionTheme`）
    4. `VenireSharedAxisPageTransitionsBuilder & PredictiveBack use canonical durations`
    5. `PredictiveBackRouteGestureStateMachine prevents double-start & double-cancel`
    6. `resolveVenireTransportPulse honors tap validity and settle absorption`
    7. `downstream motion modules reuse canonical durations, springs, and reducedMotion`

## 4. 实测与验收证据

- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。
- **工具链解析**：`cargo` 位于 `/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin/cargo`（`cargo 1.103.0-nightly (09f5d233d 2026-12-22)`）。
- **测试命令与结果**：
  - 命令：
    ```bash
    export PATH="/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:/Users/glow/.cargo/bin:/Users/glow/.nsh/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
    export RUSTUP_HOME="/Users/glow/.rustup"
    export CARGO_HOME="/Users/glow/.cargo"
    export CARGO_TARGET_DIR="/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target"
    cargo --version && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh68MotionContract.test.ts
    ```
  - **阻塞原因**：`→ waiting for another nsh using .nsh/rust/.describe.lock`（`lsof` 显示并行进程 PID `64071`、`70978` 均持有 `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/.nsh/rust/.describe.lock`）。等待超 140s 仍未释放，已终止自身等待进程（未动其他进程）。
  - **退出码**：未完成（排队被终止）。
  - **用例数**：编写完成 `7` 个契约测试用例，**待锁释放后复跑确认通过数**。
- **4-Panel Parity / Screenshot**：`N/A`（本轮为静态动效审计与契约测试卡，未改 UI）。
- **Motion Keyframe Filmstrip**：`N/A`（同上；待 `NSH-68` AC#3 后续解锁补拍）。
- **Git 提交**：未提交。

## 涉及改动文件

- 新增 `nsh/workbench/Nsh68MotionContract.test.ts`
- 新增 `nsh/migration/handoffs/20261231-r219b-hel-nsh68-motion-audit.md`

## 需要对方处理的事项 / 后续步骤

- [ ] 待并行 `nsh` 进程（PID `64071` / `70978`）释放 `nsh/workbench/.nsh/rust/.describe.lock` 后，复跑：
  `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh68MotionContract.test.ts`
  并补录退出码与 `7/7` 通过证据后再评估 `NSH-68` 是否可标为 `VERIFIED`。
- [ ] （可选优化，需另派源码认领）将 `PtiloCardMotion.ts`、`PtiloBookmarkHeartButton.tsx`、`VenireSegmentedBar.tsx` 中的硬编码 `240/160/180` 替换为 `VENIRE_MOTION_DURATIONS.*`，并将 `navigation_transitions_parity.tsx:483` 的 `easeOutCubic` 替换为 `evaluateVenireSpringCurve(VENIRE_CRITICAL_SPRINGS.fastSpatial, t)`。

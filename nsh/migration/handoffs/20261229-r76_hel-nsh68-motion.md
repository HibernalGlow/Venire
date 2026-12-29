---
id: 20261229-r76_hel-nsh68-motion
from: hel-r76
to: coordinator
task: NSH-68
type: handoff
status: open
created: 2026-12-29 04:15
---

## 摘要

以只读方式完成 `backlog/tasks/nsh-68 - 全局动效系统优化-复用nsh-m3-Expressive-Motion.md` 与 `nsh/workbench/Nsh68GlobalMotionSuite.test.tsx` 的复核，并对 `nsh/packages/`、`nsh/hosts/` 下 **649 个非测试源码文件**（排除 `.test.*`、`.spec.*`、`.d.ts`、`.nsh/`、`node_modules/`、`dist/`、`target/`）完成了硬编码 `linear`/`tween`/缓动曲线与动画时长的静态扫描。未修改任何业务源码，未执行 `git commit`。

## 实测与验收证据

- **任务卡与套件核对**：
  - `backlog/tasks/nsh-68` 当前状态：`To Do`（AC #1 `[x]`、AC #2 `[x]` 待宿主补跑、AC #3 `[ ]` 阻塞于 `~/.nsh` 与 Zeron IPC）。
  - `nsh/workbench/Nsh68GlobalMotionSuite.test.tsx` 覆盖 5 个全局交互域：Cards & Local Ranking、Global Carousel、Detail Sidebar 4 Modes、Bottom Bubbles & Mobile Floating Dock、Dialogs / Side Drawers / Popovers，均已通过 `expressive_motion.tsx` 对接 `nsh-m3@0.3.3` `MotionToken` 并验证零过冲临界阻尼与 `reducedMotion` 瞬间落位。
- **环境与工具链检查**：
  - `client:connect_folders` 已关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均 `NEWLY_CONNECTED`）。
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
  - `ls -la /Users/glow/.nsh/bin/` → `Operation not permitted`（沙箱拦截 `~/.nsh`），因此 **`nsh check --offline` 与 `nsh test` 待宿主复跑**，本次仅完成只读静态审计，**不标为 `VERIFIED`**。
- **4-Panel Parity / Motion Keyframe Filmstrip**：`N/A`（本次为只读源码与残留时长审计，未改动 UI 或运行截图）。
- **`App.tsx` 行数核查**：`nsh/workbench/App.tsx` 为 `437` 行（符合 `<= 600` 行约束）。（注：历史目录 `migration/screenshots/group_p0_topcustom/App.tsx` 699 行、`migration/ptilo_ast/lanes/G/App.tsx` 800 行，本次均未触碰。）

## 残留硬编码 `linear` / `tween` / 时长组件清单

> 注：经正则扫描全量 649 个非测试源码文件，**未发现业务代码直接硬编码 `"linear"` 或 `"tween"` 动画曲线**；但发现以下 **5 个真残留**（硬编码时长/曲线或未接入 `VenireMotionScope`/`reducedMotion`）与 **3 个部分收敛项**。

### A. 真残留（建议优先纳入 NSH-68 收口）

| 组件 / 文件 | 位置 | 残留内容 | 问题 |
| --- | --- | --- | --- |
| `packages/venire-ui/src/components/energy/VenireEnergyHaloDecorator.tsx` | L45–48 | `haloOpacity.timing(..., { duration: 240, easing: [0.05, 0.7, 0.1, 1.0] })` | 硬编码时长 `240` 与 cubic-bezier 数组，**未接入 `VenireMotionScope` / `reducedMotion`** |
| `packages/venire-ui/src/components/energy/VenireEnergyHeaderHorizon.tsx` | L42–45 | `opacity.timing(target, { duration: 240, easing: [0.05, 0.7, 0.1, 1.0] })` | 硬编码时长 `240` 与 cubic-bezier 数组，**未接入 `VenireMotionScope` / `reducedMotion`** |
| `packages/venire-ui/src/components/tag_article_cards/PtiloTagArticleMotion.ts` | L8–9, L18 | `durationMs: 180`、`curve: "cubic-bezier(0.20, 0.00, 0.00, 1.00)"`、`evalArticleHoverLift(elapsedMs, durationMs = 180)` | 完全独立于 `expressive_motion.tsx`，且**未被 `Nsh68GlobalMotionSuite.test.tsx` 覆盖** |
| `packages/venire-ui/src/components/cards/PtiloCardMotion.ts` | L91, 100, 109, 118, 127, 263, 281, 296 | `durationMs: 240/160/140`、`const durationMs = 240`、`durationMs = 180`、`durationMs = 140` | 弹簧已复用 `VENIRE_CRITICAL_SPRINGS`，但清单与采样函数仍硬编码字面量时长，未引用 `VENIRE_MOTION_DURATIONS` |
| `packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx` | L64 | `const duration = spec.durationMs > 0 ? spec.durationMs : 240;` | 残留 `240` 字面量兜底（使用 `setInterval(..., 16)` 驱动） |

### B. 部分收敛（可顺手清理）

| 组件 / 文件 | 位置 | 残留内容 | 说明 |
| --- | --- | --- | --- |
| `packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx` | L464 | `sampleSegmentedMotionProgress(tMs, durationMs = 240, stiffness = 380.0, damping = 39.0)` | 主组件已走 `tabSpec()` / `expressive_motion.tsx`，仅采样 helper 保留无 `spec` 默认字面量 |
| `packages/venire-ui/src/components/local_ranking/PtiloLocalRankingMotion.ts` | L47, L58 | `curve: "cubic-bezier(0.20, 0.00, 0.00, 1.00)"` | 时长与弹簧已引用统一常量，仅残留重复曲线字符串 |
| `packages/venire-ui/src/components/expressive/VenireActionGlowPainter.ts` + `VenireActionGlowPalette.ts` | Painter L147+ / Palette L321 | 自定义 `easeOut(t)` (`1-(1-t)^3`) 与 `tMs / 700`、`(tMs - 120) / 900` | Canvas 粒子/光晕特效管线，非通用 UI 过渡；建议确认是否需与 `VenireMotionScope` 联动 |

### C. 合规基线与误报排除

- **统一桥梁基线**：`packages/venire-ui/src/components/expressive/expressive_motion.tsx`（L403/415/420 `type: "easeOut"` 仅用于 opacity 淡入淡出，L459 `"cubic-bezier(0.2, 0, 0, 1)"` 为统一 M3E 减速曲线，已正确处理 `tier === "off"` 与 `reduceMotion()`）。
- **已排除误报**：
  - `packages/reader-kit/src/rossi/rossi_reader_contract.ts`（L228, L231）：底栏宽度线性插值公式，非动效。
  - `packages/venire-ui/src/components/media/media_player_controls_contract.ts`（L121, L492, L1042）：字幕同步延迟 `delayMs`。
  - `packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`（L266）：注释中的 `Linear Progress Bar`。
  - `packages/venire-ui/src/components/detail/.nsh/types/**/*.d.ts`：NSH 框架类型声明。

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261229-r76_hel-nsh68-motion.md`
- 未改动任何源码、`vendor/`、`App.tsx` 或共享热点文件。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **待宿主复跑**：在可访问 `~/.nsh` 与 Zeron IPC 的宿主环境执行 `nsh check --offline` 与 `Nsh68GlobalMotionSuite.test.tsx`，留存退出码与动效 keyframe filmstrip 后再推进 NSH-68 AC #3。
- [ ] **建议后续收口派单**：将 `VenireEnergyHaloDecorator.tsx`、`VenireEnergyHeaderHorizon.tsx`、`PtiloTagArticleMotion.ts` 接入 `expressive_motion.tsx` 与 `reducedMotion`；清理 `PtiloCardMotion.ts`、`PtiloBookmarkHeartButton.tsx`、`VenireSegmentedBar.tsx`、`PtiloLocalRankingMotion.ts` 中的硬编码时长/曲线字面量。

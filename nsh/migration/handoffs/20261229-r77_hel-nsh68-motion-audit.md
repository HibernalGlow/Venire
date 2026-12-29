---
id: 20261229-r77_hel-nsh68-motion-audit
from: hel-r77
to: coordinator
task: NSH-68
type: handoff
status: open
created: 2026-12-29 06:45
---

## 摘要

承接 `20261229-r76_hel-nsh68-motion.md`，以**只读**方式对照 `nsh-m3@0.3.3` Expressive Motion（6 个 `MotionToken` + `M3.layoutSpring` 桥接契约）与现有 3 个测试套件（`Nsh68GlobalMotionSuite.test.tsx`、`Nsh68NavMotion.test.tsx`、`Nsh68DrawerPopoverMotion.test.tsx`），盘点剩余未覆盖的组件动效/减动效路径与关键帧采集清单。未修改任何业务源码，未触碰 `vendor/`、`App.tsx` 或共享热点文件，未执行 `git commit`。

## 实测与验收证据

- **环境与工具链检查**：
  - 已关联目录：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均 `NEWLY_CONNECTED`）。
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
  - `ls -la /Users/glow/.nsh/bin/` → `exit_code=1`，`Operation not permitted`（沙箱拦截 `~/.nsh`），因此 **`nsh check --offline` 与 `nsh test` 待宿主复跑**。
  - `ls -d nsh/node_modules/nsh-m3 nsh/*/node_modules/nsh-m3 nsh/packages/*/node_modules/nsh-m3` → `exit_code=1`（无本地 `node_modules/nsh-m3`，`nsh-m3@0.3.3` 物理参数对照依据 `expressive_motion.tsx` 文档注释及 `NSH-68` 任务卡）。
  - `wc -l nsh/workbench/App.tsx` → `exit_code=0`，`437` 行（符合 `<= 600` 行约束）。
  - 既有截图目录核查：`nsh/migration/screenshots/r65_neon_nsh68_motion/nsh/` 当前为空（`0` 文件），R65 关键帧/舞台截图尚未落盘。
- **查询超时披露**：针对 `nsh/` 全目录的 `M3.motion` 与 `M3.layoutSpring` 全文 `grep_search` 及 `VenireMotionScope` 扫描在客户端 25s 超时，未据此做无证据推断；其余扫描均在 `nsh/packages/venire-ui/src/components` 范围完成。
- **状态结论**：本次为只读覆盖率审计且缺失 `nsh check`/`nsh test` 与关键帧实拍证据，**不标为 `VERIFIED`**。

## `nsh-m3@0.3.3` Expressive Motion 对照矩阵

`expressive_motion.tsx` 声明了 6 个 `nsh-m3@0.3.3` `MotionToken` 与 12 个 Venire 语义角色（`VENIRE_ROLE_TO_M3_MOTION_TOKEN`）：

| `nsh-m3@0.3.3` Token | 桥接策略 | 映射到该 Token 的 Venire 角色 | 3 套件覆盖情况 |
| --- | --- | --- | --- |
| `fastSpatial` (`k=800, ζ=0.6`, 欠阻尼) | 走 `buildVenireLayoutSpring` 临界阻尼零过冲（`k=620/780`） | `overlayDialog`, `overlayPopover`, `mediaChrome` | `overlayDialog`/`overlayPopover` 已覆盖；**`mediaChrome` 未覆盖** |
| `defaultSpatial` (`k=380, ζ=0.8`, 欠阻尼) | 走 `buildVenireLayoutSpring` 临界阻尼零过冲（`k=380/420`） | `surfaceBento`, `surfaceCard`, `navTab`, `overlaySheet`, `listItem` | `surfaceCard`/`navTab`/`overlaySheet` 已覆盖；**`surfaceBento`、`listItem` 未覆盖** |
| `slowSpatial` (`k=200, ζ=0.8`, 欠阻尼) | 走 `buildVenireLayoutSpring` 临界阻尼零过冲（`k=340/380`） | `navWorkspace`, `mediaStage` | 均已覆盖（`VenireSidebar`、`PtiloDetailSidebarModes`、`VenireGlobalCarousel`、`VenireEnergyFloatingDock`） |
| `fastEffects`（无过冲） | `tier !== "reduced"` 时直调 `M3.layoutSpring`（单测回退） | `microEffect` | 仅覆盖 `VenireBubbleInlineEntry` / `resolveBridgedM3LayoutSpring("microEffect")` |
| `defaultEffects`（无过冲） | `tier !== "reduced"` 时直调 `M3.layoutSpring`（单测回退） | `contentState` | **未覆盖** |
| `slowEffects`（无过冲） | 无角色映射 | *(无)* | **未映射 / 未覆盖**（需确认是否为空闲/大背景过渡保留） |

> 现有 3 套件已覆盖的核心模块：`expressive_motion`、`PtiloCardMotion`（纯数学）、`PtiloLocalRankingMotion`、`VenireGlobalCarousel`、`PtiloDetailSidebarModes`（4 形态）、`VenireEnergyFloatingDock`、`VenireBubbleInlineEntry`、`VenireSidebarWorkspaceBubbles`、`ptilo_expressive_dialog_shell`、`VenireNonModalSideDrawer`、`VenireWorkspaceSwitcherPopover`、`VenireSegmentedBar` + `PtiloTopBar`、`VenireSidebar`。

## 剩余未覆盖的组件动效 / 减动效路径

### A. 未接入 `VenireMotionScope` / `reducedMotion` 的高优残留（与 R76 交叉复核）

| 组件 / 文件 | 位置 | 驱动方式 | 缺失路径 |
| --- | --- | --- | --- |
| `components/energy/VenireEnergyHaloDecorator.tsx` | L41–48 | `createAnimatedValue` + `.timing(240ms, [0.05,0.7,0.1,1.0])` | 未接 `useVenireMotion` / `reducedMotion`；硬编码时长与曲线（已有 `opacityOverride` 可支持关键帧采集） |
| `components/energy/VenireEnergyHeaderHorizon.tsx` | L38–45 | `createAnimatedValue` + `.timing(240ms, [0.05,0.7,0.1,1.0])` | 未接 `useVenireMotion` / `reducedMotion`；硬编码时长与曲线；无 `opacityOverride` |
| `components/tag_article_cards/PtiloTagArticleMotion.ts` | L8–9, L18 | 独立 `durationMs: 180` + `evalArticleHoverLift` | 完全独立于 `expressive_motion.tsx`，未接入 `reducedMotion` 且未被任何 `Nsh68*Motion*.test.tsx` 覆盖 |
| `components/cards/PtiloBookmarkHeartButton.tsx` | L64, L66, L110 | `setInterval(..., 16)` 脉冲 + 直接 `transitionProperty` | 保留 `240` 兜底字面量；未走 `buildVenireTransitionStyle`；3 套件仅测 `evalBookmarkHeartScale` 未测组件级按压/降级 |
| `components/local_ranking/PtiloLocalRankingMotion.ts` | L47, L58 | 重复 `"cubic-bezier(0.20, 0.00, 0.00, 1.00)"` | 曲线字符串未收敛至统一常量 |

### B. 已接入 `useVenireMotion` / 原生弹簧但未被 3 套件覆盖的组件

| 域 | 组件 / 文件 | 关键动效与减动效路径 |
| --- | --- | --- |
| 共享元素 / 自动布局 | `components/expressive/VenireAutoMotion.tsx`（`VenireSharedOriginAnchor`、`VenireSharedFlightOverlay`、`VenireAutoLayout`、`VenireAutoSize`） | `setInterval(16ms)` 弧线共享飞行（仅 `rich`）、FLIP 弹簧容器、尺寸变形容器；未在 3 套件中测 `reduced`/`off` 与 `systemReducedMotion` |
| 响应式光晕 / 粒子 | `components/expressive/VenireActionGlowLayer.tsx`（及 `Palette`/`Painter`） | `setTimeout(16ms)` 驱动的 Canvas 光晕/粒子/Hex 点阵；需补测 `off`/`reduced` 下零 `<Canvas>`、零定时器及 `standard` 无粒子降级 |
| 形状轮转 | `components/expressive/expressive_shapes.tsx`（`VenireShapeScope`, L318） | `PERIODIC` 形状轮转 `setInterval`（`motion().isOff` 暂停）；未测 `reduced` 与 `systemReducedMotion` 暂停逻辑 |
| 卡片渲染层 | `components/cards/PtiloTrendingTagCard.tsx`、`components/cards/PtiloOverlayArtworkCard.tsx` | 组件级直接写 `transitionProperty`（未走 `buildVenireTransitionStyle`），3 套件仅测纯函数，未测渲染级 hover/press 与 `reducedMotion` |
| 触感 / 设置控件 | `VenireControlDial.tsx`（`overlayPopover`）、`VenireSwipeToggleCapsule.tsx`（`microEffect`）、`VenireMetaphorSegmentedSlider.tsx`（`microEffect`）、`VenireSettingsToggleList.tsx`（`listItem`）、`VenireTactileDockCluster.tsx`（`microEffect`）、`VenireFloatingDock.tsx`（`navTab`）、`VenireShapedWidgets.tsx`、`VenireCoverTintedBentoCard.tsx` | 均已引用 `useVenireMotion` / `configureVenireLayoutSpring`，但 3 套件均未覆盖其 4 档降级行为与 `reducedMotion` |
| 媒体播放器 | `components/media/media_player_controls_contract.ts`（L424, L567–568） | 独立维护 `reduceMotion: boolean`（控制波形与播放动画），未与 `VenireMotionScope` / `mediaStage` / `mediaChrome` 做联动测试 |

### C. 未覆盖的语义角色与无障碍组合边界

- `surfaceBento`、`listItem`、`contentState`、`mediaChrome` 四个角色在 3 个 `Nsh68*Motion*.test.tsx` 中无专项断言。
- `VenireAutoMotion.tsx`（`VenireAutoLayout`/`VenireAutoSize`）与 `PtiloTrendingTagCard`/`PtiloOverlayArtworkCard` 需验证系统 `reduceMotion()` 实时切换（而非仅初始挂载静态值）时的零泄漏与立即落位。
- 返回手势过渡（`NSH-68` 描述第 2 项提及）在 3 个套件中尚无对应测试文件或断言。

## 关键帧采集清单（`t = 0, 40, 80, 120, 200, 300ms`）

按 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 第 4 步，宿主恢复 `~/.nsh` 与 Zeron IPC 后建议按优先级采集：

| 优先级 | 组件 / 场景 | 状态与档位 | 采样时间戳 | 现状 / 备注 |
| --- | --- | --- | --- | --- |
| P0 | R65 桌面/移动动效舞台（`Nsh68R65MotionHarness.test.tsx`） | `rich` + `reducedMotion`（Desktop 960×605 / Mobile 293×605） | 静态首帧 + 过渡中帧 | Harness 已存在，但 `nsh/` 输出目录目前为空，待宿主实跑补齐 |
| P0 | 详情侧栏 4 形态（`dockedLeft` / `dockedRight` / `floatingCenter` / `fullFloating`） | `rich` vs `reduced` vs `off` | `0, 40, 80, 120, 200, 300ms` | 对齐 Flutter `VenireSpringCurve`，验证零过冲无负圆角 |
| P0 | `VenireEnergyHaloDecorator` / `VenireEnergyHeaderHorizon` | Energy Dark/Light，`active: false→true`、`reducedMotion` | `0, 40, 80, 120, 200, 300ms` | 需先补齐 `useVenireMotion` 接入与 Horizon `opacityOverride` |
| P1 | `VenireSharedFlightOverlay` + `VenireAutoLayout` | `rich`（弧线飞行）vs `standard`（禁用飞行）vs `reducedMotion` | `0, 40, 80, 120, 200, 300, 360ms` | 覆盖 `flightDurationMs: 360` 末帧 `fadeOutStart: 0.82` |
| P1 | `PtiloBookmarkHeartButton` | `bookmarked: false→true` 脉冲，`rich` vs `reducedMotion` | `0, 40, 80, 120, 200, 240ms` | 核验 `1.0 → 0.80 → 1.24 → 1.0` 与降级瞬间落位 |
| P1 | `VenireActionGlowLayer` | `rich`（含粒子）vs `standard`（无粒子）vs `reduced`/`off` | `0, 40, 80, 120, 200, 300ms` | 确认 `reduced`/`off` 零 `<Canvas>` 挂载 |
| P2 | `PtiloTrendingTagCard` / `PtiloOverlayArtworkCard` / `PtiloTagArticleMotion` | hover / press，`rich` vs `reducedMotion` | `0, 40, 80, 120, 180ms` | `PtiloTagArticleMotion` 需先并入统一桥梁 |
| P2 | `VenireControlDial` / `VenireSwipeToggleCapsule` / `VenireMetaphorSegmentedSlider` / `VenireFloatingDock` | 切换 / 拖拽松手，`rich` vs `reducedMotion` | `0, 40, 80, 120, 200, 300ms` | 触感控件与底栏指示器一致性抽检 |

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261229-r77_hel-nsh68-motion-audit.md`
- 未改动任何业务源码、`vendor/`、`nsh/workbench/App.tsx` 或共享热点文件（`theme.json`、`venire-ui/src/index.ts`、`ledger/`）。

## 需要对方处理的事项

- [ ] **待宿主复跑**：在可访问 `~/.nsh` 与 Zeron IPC 的宿主环境执行 `nsh check --offline`、现有 3 套 `Nsh68*Motion*.test.tsx` 及 `Nsh68R65MotionHarness.test.tsx`，补齐 `nsh/migration/screenshots/r65_neon_nsh68_motion/nsh/` 产物与退出码留证。
- [ ] **建议后续收口派单（按优先级）**：
  1. 接入 `VenireEnergyHaloDecorator.tsx`、`VenireEnergyHeaderHorizon.tsx`、`PtiloTagArticleMotion.ts` 至 `expressive_motion.tsx` 与 `reducedMotion`；
  2. 为 `VenireAutoMotion`、`VenireActionGlowLayer`、`expressive_shapes`、`contentState`/`listItem`/`mediaChrome`/`surfaceBento` 与返回手势过渡补充 `Nsh68*Motion*.test.tsx` 单测；
  3. 确认 `slowEffects` token 是否需要语义角色映射，及 `media_player_controls_contract.ts` 是否与 `VenireMotionScope` 联动。

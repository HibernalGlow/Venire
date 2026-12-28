# Handoff: `[V28-CORE-NSH36-M3E-R21]` `expressive/` 全目录审计与 `ExpressiveShowcase.test.tsx` 断言加固

- **From**: `@group-m3e`
- **To**: `@coordinator`
- **Task**: `NSH-36`（`backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md`）
- **Status**: `In Progress` / `PARTIAL`（AC #5 待 Flutter golden 4-Panel 对账与统一接入 `venire-ui/src/index.ts` / `App.tsx`）
- **Date**: 2026-12-28 00:05

## 1. 全目录审计汇总（20 个文件，只读 Python 扫描）

目录：`nsh/packages/venire-ui/src/components/expressive/`（20 `.ts/.tsx`）

| 指标 | 计数 | 说明 |
|---|---:|---|
| 内联 `<svg>` / `data:image/svg+xml` | **0** | 已清零 |
| `numberOfLines` | **0** | 已清零 |
| 硬编码绿色 `#5D7A44`/`#ACD28B`/`#6B8E42` | **3** | 仅 `expressive_theme.tsx` L50/L92 种子源定义与 L137 文档注释（刻意保留，不可删除） |
| `nsh-m3` 导入 | **19** | 覆盖 15 个组件文件 |
| `accessibilityLabel` | **33** | 覆盖 13 个组件文件 |
| `role="button\|checkbox\|switch\|tab\|slider"` | **7** | 分布于 7 个交互组件 |
| `damping`/`stiffness`/`critical` 引用 | **61** | `expressive_motion.tsx` 54 处，`VenireAutoMotion.tsx` 5 处（复用 `VENIRE_CRITICAL_SPRINGS.sharedFlight`），`VenireNonModalSideDrawer.tsx` 1 处，`VenireSwipeToggleCapsule.tsx` 1 处 |

### 非注释 `#hex` 分布
- `VenireEnergyDecorators.tsx`: 85（canonical Energy 调色板/光谱定义）
- `expressive_theme.tsx`: 21（8 套 `VENIRE_PALETTE_PRESETS` 种子 + AMOLED/Energy 黑白 override）
- `VenireShapedWidgets.tsx`: 7
- `VenireExpressiveAvatar.tsx`: 2
- `VenireSurfaceTint.tsx`: 2
- `VenireCoverTintedBentoCard.tsx`: 1

## 2. 改动文件（严格在白名单内）

- `nsh/workbench/ExpressiveShowcase.test.tsx`：新增 `R21 audit: palette presets are valid hex & critical springs cover sharedFlight` 测试用例，校验全部 `VENIRE_PALETTE_PRESETS` seed hex 格式合法、`ptiloSage.seed === "#5D7A44"`、`VENIRE_CRITICAL_SPRINGS.sharedFlight` 满足临界阻尼且全采样区间零过冲。
- `backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md`：追加 R21 全目录审计记录，保持 `In Progress` / `PARTIAL`。
- `nsh/migration/handoffs/20261228-0005_group-m3e-to-coordinator_nsh36-m3e-r21.md`（本文件，只追加）。

## 3. 命令与退出码

- `python3` 只读审计脚本（扫描 `expressive/` 全 20 文件）：**Exit code `0`**
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup RUSTFLAGS="" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless ./ExpressiveShowcase.test.tsx`（cwd: `nsh/workbench`）：
  - **Exit code**: `1`
  - **Stderr**: `error run cargo metadata: No such file or directory (os error 2)`

## 4. 阻塞与后续

- 沙盒内 `nsh test --offline` 仍无法调用 `cargo metadata`（`os error 2`），需宿主机终端复跑 `ExpressiveShowcase.test.tsx` 验证新增的 `R21 audit` 用例。
- AC #5（同尺寸 Flutter golden 4-Panel 对账 + `venire-ui/src/index.ts` / `App.tsx` 统一接入）待后续批次推进。

## 5. 约束核查

- 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。

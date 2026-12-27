---
id: doc-6
title: "spec: motion-tier-system"
---
# motion-tier-system Specification

## Purpose
定义 `venire_design_system` 四级动效等级系统（`VenireMotionTier`：`off` / `reduced` / `standard` / `rich`）的能力矩阵、零开销按需加载契约、系统减弱动效协同与持久化兼容规则。具体等级能力映射与参数以仓库根 `venire.DESIGN` 的 `tokens.motion.tiers` 为准。

## Requirements

### Requirement: 四级动效等级能力矩阵与零开销按需加载
系统 SHALL 在 `venire_design_system` 中提供 `VenireMotionTier` 四级动效等级（`off` / `reduced` / `standard` / `rich`）与 `VenireMotionScope` 作用域，其能力映射遵循 `venire.DESIGN` 的 `tokens.motion.tiers`；低等级 SHALL 在构建阶段跳过重型控制器、`Ticker`、离屏快照与着色器的创建与挂载。

#### Scenario: off 档位零挂载与零动画
- **WHEN** 有效动效等级为 `off`
- **THEN** 系统 SHALL 将过渡时长解析为零、向子树传播 `disableAnimations = true`，且 `VenireActionGlowLayer` 等等级门控原语 SHALL NOT 挂载任何 `Ticker`、`AnimationController`、`CustomPaint` 或点阵缓冲层

#### Scenario: reduced 档位仅保留短时清晰过渡
- **WHEN** 有效动效等级为 `reduced`
- **THEN** 系统 SHALL 仅保留短时清晰过渡（按 `tokens.motion.reduced_motion` 收敛），SHALL NOT 挂载弹簧控件、弹性按压、粒子点阵或响应光效绘制引擎

#### Scenario: standard 档位启用核心物理与柔和响应光效
- **WHEN** 有效动效等级为 `standard`
- **THEN** 系统 SHALL 启用临界阻尼空间弹簧、可拖拽控件与柔和响应光效（播放/暂停爆发与动作光晕），并 SHALL 跳过粒子点阵、按压蓄力、等待扫光与方向性大面积扫流

#### Scenario: rich 档位启用全量表现力动效
- **WHEN** 有效动效等级为 `rich`
- **THEN** 系统 SHALL 启用全量弹簧、弹性按压、着色器、主题淡变以及包含六角点阵波纹、半调点列、蓄力汇聚与等待扫光的完整响应光效

### Requirement: 系统减弱动效协同与持久化兼容
系统 SHALL 协同尊重宿主系统无障碍减弱动效设置，并保持动效等级设置键的跨版本兼容。

#### Scenario: 系统开启减弱动效时强制降级
- **WHEN** 宿主 `MediaQuery.disableAnimations` 为真且 `respectSystemDisableAnimations` 未显式关闭
- **THEN** 无论 `VenireMotionScope.tier` 配置为何值，有效动效等级 SHALL 自动钳制至 `off` 并执行零挂载降级

#### Scenario: 持久化设置键双向兼容
- **WHEN** 从持久化配置解析动效等级
- **THEN** 系统 SHALL 优先解析 `appearance.motionTier`（取值 `off` / `reduced` / `standard` / `rich`），缺失或非法时回退兼容旧键 `appearance.reducedMotion`（为真映射 `reduced`，否则取默认值）

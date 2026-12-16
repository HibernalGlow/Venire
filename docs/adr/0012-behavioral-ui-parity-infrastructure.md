# ADR-0012：Behavioral UI Parity（交互行为等价）动态验证基础设施与 Prisma 入口收口

- **状态**：已采纳（2026-12-03）
- **升级自**：[ADR-0006](0006-parity-and-verification-gates.md)

## 背景

静态截图（Visual Parity）只能验证单一时刻的渲染帧，无法覆盖 CMP → Flutter 迁移中最容易失真的动态维度：状态转换、手势响应、拖动阈值与中途反向、动画连续性与阻尼特性（如原版 Ptilo CMP 强制 `DampingRatioNoBouncy = 1.0f` 防负圆角过冲）以及组件生命周期。

同时，Prisma 不再作为 `unified` 的独立顶级入口存在。外站能力继续融入 Ptilo 工作区，后端运行时统一由 Ptilo Rust/FRB 提供，见 [ADR-0032](./0032-prisma-external-sites-through-ptilo-rust.md)。本 ADR 保留该产品入口决策，不作为 13 个站点运行时或视觉对等已验证的证据。

## 架构决策

### 1. 框架无关的行为模型（不直接比较内部 Widget Tree）

Compose 与 Flutter 的内部树结构天生不同，验证基础设施绝不比较框架私有 Widget Tree，而是统一抽象为：

```text
Action → State Transition → Layout → Animation → Render
```

未来接入原生 Android、Qt 或 Web 前端时，只要产出同一套 `ParityTrace` JSON，即可复用完全相同的比对引擎与自动化门禁。

### 2. 四层行为轨迹记录（`ParityTrace` Schema）

每次场景运行产出标准 JSON，覆盖四层记录：

| 层次 | 字段 | 验证目标 |
| :--- | :--- | :--- |
| **Interaction Trace** | `actions`（`tap` / `long_press` / `drag` / `drag_and_reverse` / `wait` / `theme_switch`） | 固定输入序列与对抗探索动作 |
| **State Trace** | `checkpoints[].state`、`present_nodes`、`absent_nodes`、`semantics` | 状态机转换、节点显隐与无障碍语义等价 |
| **Animation Trace** | `checkpoints[].time_ms`、`progress`（0%/25%/50%/75%/100%）、`overshoot_detected` | 统一虚拟时钟采样、位移连续性与无过冲约束 |
| **Visual Trace** | `checkpoints[].nodes[].bounds_norm`、`opacity`、`corner_radius`、`visual_hash` | 归一化几何布局与关键帧视觉指纹 |

### 3. 虚拟时钟确定性采样 + 真机端到端互补

- **虚拟时钟（核心门禁）**：
  - CMP 侧使用 Compose UI Test `mainClock.autoAdvance = false` + `mainClock.advanceTimeBy(...)`。
  - Flutter 侧使用 `WidgetTester.pump(Duration)` 在 `0% / 25% / 50% / 75% / 100%` 进度采样。
  - 消除调度抖动、帧率差异与设备负载噪声。
- **真机 / 桌面端到端互补**：
  - 系统级动画、异步图片加载与真实物理手势由 `tools/ui_parity/maestro/` 下的声明式 Maestro YAML 流程补齐。

### 4. 对抗探索场景（强制纳入回归）

除常规主路径外，强制覆盖六类高发跨框架差异场景：
1. 连续快速点击（如快速双击收藏与画师快跳胶囊）
2. 动画未结束时中途打断（如 50% 进度立即返回）
3. 拖动到一半反向拉回取消（如快速回顾卡堆半程取消）
4. 弹窗打开后立即返回
5. 快速滚动后立即切换页面
6. 弹窗保持打开状态下切换明暗主题 / 色板

### 5. Agent 自动迁移闭环

```text
① 读取源框架组件源码与行为基线
② 在源框架（CMP mainClock）或基线库采集 ParityTrace JSON
③ 在目标框架（Flutter WidgetTester）以相同虚拟时钟重放并录制
④ 运行 venire_ui_parity:parity_diff 比较状态、布局、动画与视觉差异
⑤ Agent 依据结构化 Diff 报告修改目标框架实现，循环直至门禁全绿
```

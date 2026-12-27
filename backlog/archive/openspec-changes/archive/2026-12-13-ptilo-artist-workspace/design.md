# Design

## Context
本变更是规格体系的验证样板，为「画师气泡工作区」建立框架无关的行为规格。该页面现有实现位于 vendor/ptilo（独立 git 子模块），业务归属 module:ptilo；本轮只建立规格，不改任何实现。

## Goals / Non-Goals
**Goals:**
- 用 OpenSpec 原生格式描述该页面的功能与交互契约（WHEN/THEN、单一权威 Requirement）。
- 通过 openspec/ids.yaml 建立稳定 ID 与源码/测试/截图证据的关联。
- 验证「另一 Agent 仅凭规格即可理解该页面」。

**Non-Goals:**
- 不复刻 Flutter 组件树作为规格，不描述 Widget 实现细节。
- 不修改 vendor/ptilo 源码、不重跑 golden、不升级账本条目状态。
- 不批量生成其他页面或迁移账本 483 项的规格。

## Decisions

1. **视觉契约引用而非复制**：`screen.ptilo.artist_workspace` 的视觉依据指向 `venire.DESIGN` 的 `components.artist_workspace` 与 `tokens.motion.roles.navWorkspace`（页面进入/退场）；`component.ptilo.workspace_bubble` 指向 `components.workspace_bubble` 与 `tokens.radius.*`；`interaction.ptilo.bubble_drag` 指向 `tokens.motion.roles.microEffect`（拖拽反馈用 fastEffects 160ms，不复用页面进入角色）。本规格不写死任何色值、圆角或时长数值。框架迁移时以这些点路径与 OpenSpec Requirement 为重建依据。

2. **稳定 ID 单一注册表**：所有 screen/component/interaction/feature/data ID 登记在 `openspec/ids.yaml`，每条的 `requirement` 字段与本 delta 的 `### Requirement:` 标题逐字一致，`design` 字段填 DESIGN 点路径或 null。不引入 `REQ-xxx` 类自定义 ID；`.design` 不新增 ID 字段。

3. **backend 引用既有契约**：数据读取行为引用 `backend-contracts` 的 Rust 优先路由规则，不在本 capability 复述 RPC 前缀清单。

4. **样板归属主仓**：spec 暂放主仓 `openspec/specs/ptilo-artist-workspace/spec.md`，在 Purpose 声明业务归属 module:ptilo；未来若迁至模块级 store，用 RENAMED 的 FROM/TO 追踪，而非复制一份。

5. **诚实状态标注**：截图与 golden 路径存在仅证明「证据存在」，不等于本轮已复跑验证；ids.yaml 中相关条目状态为 `source-inferred`，不升级为 `verified`。

## Risks / Trade-offs
- 规格由源码与截图推断（source-inferred），未做像素级 VERIFY 与交互实测：可能存在与真实行为的细微偏差，需后续用交互测试与截图复跑校正。
- 主仓样板与 module:ptilo 归属分离：若模块后续自建 store，需要一次 RENAMED 迁移，已通过决策 4 预留追踪路径。
- 拖拽阈值 64px、热区 24px、longPress 220ms 等数值来自源码，标为 source-inferred；若真实运行值不同，应更新规格而非删除。

## 规格完整性检查（Phase 4，独立重建验证）
由一个独立 Agent 仅凭规格工件（不读任何业务源码）做重建检查，判定为 **Blocked**：规格建立了正确的行为骨架（四态、气泡四态、手势阈值、进入/单步返回、真后端禁止内存伪造、DESIGN 点路径绑定），但因本变更刻意只提取关键 Requirement，尚不足以让另一 Agent 忠实重建完整页面。该结论如实保留，不掩盖为通过。

已据检查修复的规格内部问题（[澄清] 类）：
- ids.yaml `interaction.ptilo.bubble_drag.design` 由错误的 `tokens.motion.navWorkspace` 修正为 `tokens.motion.roles.microEffect`，并与 design.md 决策 1 对齐。
- `longPressThenDrag 220ms` 从 note/risks 补入 spec 正文的 Requirement Scenario。
- 拖拽反馈与页面进入动效的语义角色已区分（microEffect vs navWorkspace）。

仍存在的缺口（不属本轮 out of scope，留作后续增量，标为 unknown/需要源码）：
- [需要源码] 页面具体内容细节：相关区块定义、作品网格布局/排序/分页、画师身份字段集、三类内容的排版与滚动/吸顶、loading/empty/error 三态的具体视觉与文案、standard/booruSource 变体差异。
- [需要源码] 气泡细节：浮动实体具体指什么、气泡内容/尺寸/标签、sidebar/topBar/bottomChip 变体选择条件、气泡集合/位置的持久化格式。
- [需要源码] 交互细节：吸附规则与落点、点击气泡后的动作、释放到非关闭区的回弹、关闭区位置/形状、关闭动画时长/弹簧、haptic 平台映射（tokens.sound 未启用）。
- [其它规格] 具体 RPC 方法名与请求/响应字段、Rust/Kotlin 路由归属、分页/缓存策略（见 backend-contracts 与源码）。
- [需要源码] 导航物理机制（系统返回键/箭头/侧滑）、压栈弹栈实现、与 Tab 导航的嵌套关系。
- [证据缺口] 现有成对截图与 golden 只覆盖 ready 态；loading/empty/error 与拖拽/关闭交互无声明证据。


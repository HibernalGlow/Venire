# NSH `nsh-m3` 决策与开放 UI Backlog 同步

状态为架构方向通知，不调整任何任务完成状态。

## 统一基线

- NSH 通用 Material 3 / Material 3 Expressive 组件以已锁定的 `nsh-m3 0.3.3` 为 Vanilla Design System 基础。
- 全局约束见 `AGENTS.md`，权威决策见 `backlog/decisions/nsh-m3-vanilla-design-system.md`。
- Flutter Design System 与 NSH API 的逐项对照见 `nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md`。
- 31 张开放 UI 任务卡已链接同一决策。基础设施、host sweep、设置默认值和原生 Skwir 卡未套用通用组件迁移约束。

## 执行要求

- 停止新增或平行实现已有库能力的通用 M3 控件。未完成的 UI 工作转为优先复用 `nsh-m3`，保留现有实现及测试证据，只留下必要的 Venire 薄适配和领域行为。
- 接入前依据 0.3.3 实际 Rust 源码及生成的 `.d.ts` 核对 API，不按组件名称推断等价性。
- 保留每张卡原有验收条件。真实 Flutter 基线、同尺寸对照、交互与双主题验证未完成时维持 `PARTIAL`。
- 超椭圆轮廓、空间弹簧阻尼、宿主动态颜色采集及部分三态/领域行为仍属映射缺口，按决策文件和 AST 映射处理。不得以整套手搓基础控件回避差异。

## 版本证据

`nsh/workbench/nsh.json` 与 `nsh.lock` 已锁 `nsh-m3 0.3.3`。本仓 `nsh 0.11.1`、包元数据兼容要求及 `nsh-core` / `nsh-base 0.11.1` 锁定关系已核对。映射 handoff 记录 API 证据与未验证范围。

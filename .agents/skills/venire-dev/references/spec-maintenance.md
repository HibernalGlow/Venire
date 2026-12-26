# Venire 项目细则

## 8. Specification Maintenance Policy（规格维护政策）

本节与第 6 节（提交粒度）、第 7 节（Skill 存放）配套使用；第 1–7 节保持不变。核心原则：规格描述产品应该是什么，不是代码变化的流水账；同一信息只有一个权威来源。

### 8.1 强制发现（Mandatory discovery）
修改产品功能、UI、架构或共享契约前，按顺序执行：① `openspec list --json` 掌握现有规格与变更；② 读相关的 `openspec/specs/<capability>/spec.md`；③ 读 `openspec/ids.yaml` 找到相关稳定 ID 与证据；④ 用 `design` skill 的 READ 流程读仓库根 `venire.DESIGN` 及其继承契约；⑤ 读相关 ADR 与迁移账本条目。若没有对应 capability，先用 `openspec new change` 建立，不得先写代码再补规格。不要假设规格是最新的——必须结合实现核对。

### 8.2 变更分类（Change classification）
实施前先分类，可多选：`FEATURE`（新增/改变产品能力）、`BEHAVIOR`（交互、状态转换或业务规则变化）、`VISUAL`（布局、字体、颜色、形状、动效或组件外观变化）、`ARCHITECTURE`（内部实现或模块边界变化）、`BUGFIX`（纠正违反既有契约的行为）、`REFACTOR`（无外部行为变化的纯实现改动）、`INTEGRATION`（跨模块或 Venire 全局契约变化）。分类决定触发哪些工件维护（见 8.3 / 8.4）。

### 8.3 OpenSpec 维护
- `FEATURE` / `BEHAVIOR` / `BUGFIX`（若改变行为）/ `INTEGRATION`：使用已安装的 OpenSpec 工作流——读现有规格 → 建或更新 change proposal → 用框架无关语言描述预期行为 → 跟踪 tasks → 对照规格 verify → 验收后同步长期规格并归档。**必须通过 `openspec new change` 创建 change，禁止手写 change 目录。**
- delta 用 `WHEN/THEN`，capability-path 用 kebab-case；`RENAMED` 的 FROM/TO 是跨版本追踪同一需求的唯一机制；主 spec 只含单一 `## Requirements`；归档前先 sync，完成后 `openspec validate --specs --strict`。
- `REFACTOR`：不为无行为变化的重构制造产品规格变更；仅当文档化架构或依赖真的改变时才更新架构类文档。

### 8.4 DESIGN 维护
- 每个 `VISUAL` 变更：用 `design` skill 的 `READ → FOLLOW → UPDATE → VERIFY`；先读最近的 `.design`（根为 `venire.DESIGN`），遵循继承契约；对照现有 tokens/components/patterns/constraints 验证实现并报告设计漂移。
- `VERIFY` 默认只报告每组的 added/removed/modified 与 regression 标记，**只在用户明确要求时才改写 `.design`**；不得把偶然的实现差异提升为设计决策。
- `locked` 路径（见 venire.DESIGN 的 locked 列表）改前必须询问用户，不得静默修改；版本按 SemVer（MAJOR 破坏性 / MINOR 新增 / PATCH 澄清）递增；禁止在 `.design` 中新增 `ops` / `proposed_changes` / `history` 字段，历史交给 Git。
- 若视觉变化同时改变功能行为，同步更新 OpenSpec（按 8.3）。

### 8.5 Venire 聚合规则
- 根级只拥有跨模块集成、共享架构、共享数据契约（Freya）与统一产品体验；各独立维护的模块拥有自身功能与 UI 规格；共享契约只有一个权威来源，禁止在 Venire 复制模块完整规格。
- 影响多模块的变更须同时更新相关模块规格与 Venire 集成规格；四层隔离与 modules 禁横向 import 红线不变；vendor 子模块遵循「先子后主」（ADR-0003）。
- Skwir 在 HibernalGlow/skwir 的 venire 分支维护。同步 Venire 与 Wulfperl 的 OpenSpec 及 Wulfperl 的 UPSTREAM_PROVENANCE.json，登记 fork 版本、上游基线、文件、符号和验证命令。旧补丁名仅供迁移追溯。其他外部上游仍优先使用扩展或解耦补丁并记录边界。
- 稳定 ID 单一注册表为 `openspec/ids.yaml`；`.design` 用点路径引用、不发明 ID 字段；真实截图证据只放既有 `docs/parity/screenshots/`，不新建第二套证据体系。

### 8.6 完成门禁（Completion gate）
宣告任务完成前必须报告：① 变更分类；② 读/改了哪些 OpenSpec 规格；③ 读/改了哪些 DESIGN 契约；④ 检查了哪些测试与视觉证据；⑤ 剩余的漂移或未知行为；⑥ 是否可归档。通过条件：`openspec validate --specs` 通过、DESIGN VERIFY 无未解释漂移、证据成对且非空、ADR-0006 四道硬校验全过才可将账本项升为 `VERIFIED`、「另一个 Agent 仅凭规格重建页面」检查通过、Unknown/Needs Verification 已显式列出。未实际核对前不得声称规格已同步。

### 8.7 不做无谓维护
- 变更分类未命中时不改工件；不为每次 commit 更新规格；不创建重复文档；不改写无关规格；不修改未获批准的 locked 决策；不静默遗漏对外可见变化的规格更新。目标是让产品规格准确、精简、框架无关、可迁移。

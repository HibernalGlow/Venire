# Venire Agent 规则

修改代码、文档或配置前，先读取 [venire-dev](.agents/skills/venire-dev/SKILL.md)，并按下面的触发条件按需加载参考文档。

## 架构与边界

- **四层依赖**：`flutter/apps/` → `flutter/packages/` → `flutter/modules/` → `core/` / `core_jvm/` → `vendor/`。业务模块之间禁止横向 import；共享能力优先用框架无关 Rust core，单一真源。
- **应用壳与播放器**：独立应用在各自子模块维护，Venire 统一由既有模块装配；共享播放器放在 `flutter/packages/`。
- **子模块隔离**：修改 `vendor/` 时在 `venire` 分支遵循「先子后主」，保留现存改动。
- **Skwir fork**：`vendor/skwir`（Wulfperl 子模块，`HibernalGlow/skwir:venire`）是自有 fork，插件、宿主适配与修复直接在 `venire` 分支开发，`upstream` 仅用于合并上游。仅在**发布**时推送 fork 并同步 Wulfperl gitlink、`tools/skwir/fork.lock` 及 `UPSTREAM_PROVENANCE.json`。
- **其他上游（Rossi、Ptilo 等）**：优先用独立插件、扩展或适配层；无法触达时再改上游，并在 OpenSpec 与对应仓库记录文件、函数边界。
- **Ptilo 与 UI 复用**：Ptilo 新增后端逻辑进入 Rust core 并通过生成绑定接入；UI 复用 `flutter/packages/` 公共包与已采用组件。
- **NSH UI 设计系统基线**：NSH 通用 Material 3 / Material 3 Expressive 基础统一使用已锁定的 `nsh-m3 0.3.3`。禁止新增平行手搓通用 M3 组件；既有实现保留原有证据，后续按「库组件 → 薄适配 → Venire 领域行为」迁移。具体版本、边界、未验证差异与 AST 对照以 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](backlog/decisions/nsh-m3-vanilla-design-system.md) 和 [`nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md`](nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md) 为准。

## 实施与验证

- **文件大小**：除 `vendor/` 外，自有源码与配置文件不超过 1000 行。
- **`nsh/workbench/App.tsx` 模块化与行数红线**：`App.tsx` 只负责顶层壳层装配、路由切换与主题 Provider 注入，**严禁把页面渲染细节、详情侧栏容器、业务状态机、示例数据或工具栏编辑器继续往 `App.tsx` 堆叠**。新增 UI/功能一律拆到 `nsh/packages/venire-ui/`（Venire 自有 TSX 组件库，复用 `nsh-m3 0.3.3` + `nsh-base` 模板，不手搓平行通用 M3 组件）或 `nsh/workbench/pages/`、`nsh/workbench/src/` 独立子模块；目标收敛至 `<= 600` 行，硬上限 `<= 1000` 行。
- **`.gen.tsx` 重写命名规范**：重写 `bulk_emit.py` 生成的 `*.gen.tsx` 为真实 NSH TSX 后，必须重命名为不带 `.gen` 的 `*.tsx` 并同步更新引用（严禁改动真实 Rust RPC 绑定 `*.gen.ts`）。
- **迁移验收**：按 ADR-0006 覆盖后端、桥接与 UI 测试；仅当迁移账本硬校验及要求的真实截图通过时标为 `VERIFIED`，汇报使用实测 `VERIFIED / TOTAL`。
- **NSH 多组迁移协作与规范入口**：原 `openspec/` 已完整迁移至 `backlog/` 并移除根目录 `openspec/`——13 份长期规范位于 `backlog/docs/specs/`（`doc-1`..`doc-13`），任务、里程碑和架构决策位于 `backlog/`，历史 104 个变更与元数据归档于 `backlog/archive/openspec-changes/` 与 `backlog/archive/openspec-meta/`；`venire.DESIGN` 暂时保留。多对话并行迁移统一使用 `backlog/`（任务前缀 `NSH`，`auto_commit: false`）追踪波次、里程碑与依赖，使用 `nsh/migration/handoffs/` 作为只追加（append-only）跨组文件信箱（详见 [nsh/migration/handoffs/README.md](nsh/migration/handoffs/README.md)）。各分组仅修改所认领任务卡与各自组件目录；`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 等共享热点文件由总控（`coordinator`）统一合入。
- **Git**：使用用户指定身份，不改身份配置、不加 Agent 署名；按单一内聚改动拆分，未获明确要求不提交。
- **Skills**：统一放在仓库根 `.agents/skills/`。

## 按需加载参考

- 分层、Rust 绑定、子模块、Ptilo UI、公共组件或共享播放器：[architecture-and-modules.md](.agents/skills/venire-dev/references/architecture-and-modules.md)
- 构建缓存、迁移账本或验收门禁：[build-and-migration.md](.agents/skills/venire-dev/references/build-and-migration.md)
- Flutter 文案与本地化：[flutter-i18n.md](.agents/skills/venire-dev/references/flutter-i18n.md)
- Git 提交、身份或子模块流程：[git-and-submodules.md](.agents/skills/venire-dev/references/git-and-submodules.md)
- 产品、行为、架构或视觉变更：[spec-maintenance.md](.agents/skills/venire-dev/references/spec-maintenance.md)
- 新增或迁移 Skill：[skill-storage.md](.agents/skills/venire-dev/references/skill-storage.md)

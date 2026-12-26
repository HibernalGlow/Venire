# Venire Agent 规则

Venire 项目工作时先读取仓库技能 [venire-dev](.agents/skills/venire-dev/SKILL.md)，再按任务类型加载其中的参考文档。技能用于按需提供项目细则，本文件保留所有任务都必须遵守的底线。

## 架构与边界

- 遵守 `flutter/apps/` → `flutter/packages/` → `flutter/modules/` → `core/` / `core_jvm/` → `vendor/` 的分层。业务模块不得横向 import。共享 core 优先使用框架无关 Rust，同一能力只保留一份业务真源。
- 不新增 Rossi/Ptilo 独立应用壳或源码副本。独立应用在各自子模块维护，Venire 应用由既有模块装配。
- 修改 `vendor/` 子模块时遵守「先子后主」及 `venire` 分支隔离。不要覆盖现存改动、擅自切换或清理他人工作。
- **Skwir 使用 fork**。插件、宿主适配和必要的源码修复统一维护在 Wulfperl 子模块 `vendor/skwir` 的 `HibernalGlow/skwir:venire`。优先独立插件，扩展点不足时直接改 fork。上游仅用于合并。禁止恢复下游补丁栈、生成源码副本或在构建缓存里开发。发布先推送 fork，再对齐 Wulfperl gitlink 和 Venire `tools/skwir/fork.lock`，在两仓 OpenSpec 与 Wulfperl 来源清单登记文件、函数和验证结果。
- **其他上游解耦与拓展优先**。Rossi、Ptilo 等优先使用独立拓展、插件、适配层或解耦补丁，只有扩展点无法触达时才直接修改上游代码。精确文件、函数与补丁清单写入 OpenSpec，并同步到专属仓库。
- Ptilo 新增后端逻辑进入 Rust core，通过生成绑定接入；不得在 Dart/Kotlin 适配层另建平行真源。UI 复用 Venire 公共包与已采用的组件，不在业务页重造通用控件。
- 共享播放器实现放在 `flutter/packages/`，不放入 vendor 或业务模块。

## 实施与验证

- 除 `vendor/` 子模块外，自有源码和配置文件不超过 1000 行。
- 功能迁移按 ADR-0006 覆盖后端、桥接和 UI 测试。只有迁移账本全部硬校验及要求的真实截图证据通过，才可将 UI 条目标为 `VERIFIED`；汇报使用实测 `VERIFIED / TOTAL`，不得宣称未经验证的完整迁移或 1:1 完成。
- 所有提交使用用户指定的 Git 身份，不改身份配置，不加 Agent 署名。提交按单一内聚改动拆分。未获明确要求时不提交。
- Skills 只存放于仓库根 `.agents/skills/`，不得另建 harness 专用 skill 副本。

## 按需加载项目细则

在执行相关工作前，从 `venire-dev` 加载对应参考章节：

- 模块布局、Rust/绑定、子模块、Ptilo UI 与公共组件：`架构与模块`。
- 播放器能力或跨仓库接入：`共享播放器`。
- Rust/Gradle 缓存、构建、迁移验收或账本：`构建与迁移验证`。
- Flutter 文案或本地化：`Flutter i18n`。
- Git 操作与提交：`Git 与子模块操作`。
- 产品、行为、架构或视觉变化：`规格维护`。

具体工作流、路径、命令及门禁以技能参考和所链接的 ADR、规格、迁移账本为准。若本文件摘要与权威项目工件不一致，先核验工件并保留本文件中的硬边界。

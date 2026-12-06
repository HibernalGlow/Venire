# ADR-0003：Vendor Git Submodule 治理、独立 `venire` 分支隔离与上游双向反补

- **状态**：已采纳（2026-12-06 修订；独立入口收敛见 [ADR-0021](./0021-retire-standalone-app-shells.md)）
- **决策背景**：Venire 聚合 Rossi 与 Ptilo，而原 `HibernalGlow/rossi` 与 `HibernalGlow/Ptilo` 仓库也在持续演进并合并各自上游。通过真实 git submodule + 独立 `venire` 分支隔离，既能让子仓库与原仓库各自合并上游互不撞车，又能随时将 Venire 期间沉淀的核心优化反补回原仓库。

## 决策

1. **核心子仓库以真实 Git Submodule 挂载于 `vendor/`，各自工作在 `venire` 分支**：
   - `vendor/rossi`（`HibernalGlow/rossi`，嵌套 `vendor/mimageviewer`，附加 `upstream` 指向 `breeze-project-org/Breeze`）：跟踪 `venire` 分支（基于 `main` 切出）；Venire 通过相对软链 `core/rossi_rust -> ../vendor/rossi/rust` 消费 Rust 核心，共享 `/Volumes/BOX/rossi-target` 缓存。
   - `vendor/ptilo`（`HibernalGlow/Ptilo`，嵌套 `upstream/pipixiv`、`upstream/pixiv-shaft`）：跟踪 `venire` 分支（基于 `feat/tomato-base` 切出）；`core_jvm/ptilo_bridge/settings.gradle.kts` 通过 `includeBuild("../../vendor/ptilo")` 直连纯血 Kotlin/CMP 核心（ADR-0011），Gradle 缓存保留在本机 APFS `~/.gradle/caches`。
   - **提交顺序铁律（先子后主）**：在子模块内一律停留在 `venire` 分支工作，不直接改原仓库默认分支；核心修改先在子模块 `venire` 分支提交，再回 Venire 主仓更新 gitlink 指针。禁止退化为无 `.git` 拷贝或反向硬编码外部同级路径，禁止将 Venire 聚合壳代码混入子模块。`vendor/rossi` 是独立 Rossi Flutter 应用的唯一源码，`venire` 分支可依赖 Venire 公共包并参与根 Pub Workspace。`vendor/ptilo` 直接运行既有 CMP 入口。
   - **双向反补**：拉取更新时在子模块 `venire` 分支合并各自原分支或外部上游；需要反补原仓库默认分支（`main` / `feat/tomato-base`）时，挑选可脱离 Venire 工作区的提交；不要将 Venire 专用的 Flutter 接线合入独立构建分支。
2. **按模块独立上游映射表（独立拉取、独立合并、互不牵连）**：

| 模块 | 对应外部上游（`vendor/` 或 remote） | 独立同步与合并边界 |
| :--- | :--- | :--- |
| `module_rossi` + `core/windcore` | `vendor/mimageviewer`（`MikageSawatari/mimageviewer`）、上游 `breeze-project-org/Breeze` | 同步解码/超分算法、QuickJS 插件 ABI 与 Breeze 上游修复；不牵连 Ptilo/Fushi/Prisma |
| `module_ptilo` + `core_jvm/ptilo` | `vendor/pixiv-shaft`、`vendor/pipixiv` | 保持 Gradle 源码直连同步（API、ECH/TLS、`DirectSocket`、断点下载与校验器），拉取上游后直接重跑 `jvmTest` 验证 |
| `module_fushi` | `vendor/fushi`（`hajisensai/Fushi`） | 仅消费其独立子包（`fushi_audio`、`fushi_music`、`fushi_p2p`、`fushi_engine`、小说阅读引擎）及 MD3E 主题/颜色/形状系统，独立跟进 Fushi 上游更新 |
| `module_prisma` | `vendor/prisma`（`RarDog/Prisma`） | 独立拉取 Pawchive、Kemono/Coomer 与各 Booru 站点解析修复，通过薄适配器接入 `venire_source_contracts` |

3. **多端云同步主干**：
   - 冷备与跨网同步：WebDAV / S3（含 path-style 开关），以统一压缩快照同步 `venire_library`、账号配置、标签池与键位手势；
   - 局域网 / 端到端直连同步：直接复用 `vendor/fushi` 的 `fushi_p2p`（Rust `iroh`）独立子包。

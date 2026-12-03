# ADR-0003：主力自维护仓库、Vendor 治理与按模块独立同步上游

- **状态**：已采纳（2026-12-03）
- **决策背景**：Venire 将成为后续唯一主力开发仓库，不再回到旧的 `rossi` / `Ptilo` 仓库分别维护；但每个独立业务模块仍然依赖各自的外部开源上游，必须支持按模块独立拉取与合并上游更新。

## 决策

1. **自有代码一等迁入，外部上游统一进 `vendor/`**：
   - Rossi 与 Ptilo 的自有业务代码直接迁入 Venire（`core/`、`core_jvm/`、`flutter/`）演进，不再通过软链回指旧仓库。
   - 所有**外部第三方上游仓库**统一收口到 `Venire/vendor/`（与 Rossi 原 `vendor/mimageviewer` 同款模式），以 git submodule 或独立追踪分支管理。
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

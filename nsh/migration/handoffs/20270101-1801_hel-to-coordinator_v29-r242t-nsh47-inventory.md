---
id: 20270101-1801_hel-to-coordinator_v29-r242t-nsh47-inventory
from: hel
to: coordinator
task: NSH-47
type: handoff
status: open
created: 2027-01-01 18:01
---

# `[V29-R242T-HEL-VERIFY-NSH47]` NSH-47 只读架构盘点与退役依赖清单

## 摘要

完成 `NSH-47`（ADR-0032，Prisma 外部站点业务收敛至 Rust Core 与 Ptilo Rust、逐步退役 `module_prisma` Dart 运行时）的只读架构盘点。本轮未修改任何源码、未触碰共享热点文件或 `vendor/`，且按任务约束（本机可用磁盘 `4.9Gi`）未执行 Cargo/nsh 构建或截图采样。当前 `NSH-47` 保持 `In Progress`，不标为 `VERIFIED`。

## 1. 基线快照

| 项目 | 实测值 |
| --- | --- |
| 主仓 HEAD | `2027-01-02 10:02:11 +0800 abcefc47 (HEAD -> feat/nsh-ui-migration) docs(handoffs): archive R242H/O/P/Q/R verification, inventory, and feature handoffs` |
| 子模块 `vendor/ptilo` HEAD | `2027-01-01 21:18:12 +0800 ac43ba8b3 (HEAD -> venire, origin/venire) feat(ptilo-engine): add cooperative download control and path service` |
| 本机磁盘空间 (`df -h`) | `/System/Volumes/Data` 可用 `4.9Gi`（容量 `99%`，严禁本轮执行构建/截图） |
| Zeron CLI 状态 | `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| 目标目录工作区状态 | `flutter/modules/module_prisma`、`core/venire_source_core`、`nsh/workbench/ext/venire-ptilo-native` 均无未提交改动（`git status -s` 为空） |
| `nsh/workbench/App.tsx` | `711` 行（**超出** `AGENTS.md` `<= 600` 行约束，仅作风险登记，本轮不修改） |

## 2. Flutter/Dart 与 `nsh/` 侧分布盘点

### 2.1 `flutter/modules/module_prisma` 存量规模

| 分组 | `.dart` 文件数 | 行数 | 说明 |
| --- | ---: | ---: | --- |
| `lib/module_prisma.dart` | 1 | 24 | 薄适配边界声明 + 10 个原有 `export` |
| `lib/src/` (root) | 15 | 4,972 | 含 9 个目标运行时文件及其他适配器/桥接文件 |
| `lib/src/creator_ui/` | 9 | 4,060 | 创作者 UI 层 |
| `lib/src/prisma_port/` | 33 | 4,274 | 含 `shim/` 与重复实现 |
| `lib/i18n/` | 3 | 471 | 词条与生成代码 |
| `test/` | 10 | 3,010 | 模块单测 |
| `other` | 1 | 302 | 其余 Dart 文件 |
| **合计** | **72** | **17,113** | 较 R80（71 文件 / 16,797L）增 1 文件 / +316L |

### 2.2 外部引用 `module_prisma` / `PrismaSourceRegistrar` 的入口

- **主仓生产依赖（仅 1 个代码入口 + 2 处 `pubspec.yaml`）**：
  - `pubspec.yaml:48`（workspace 成员 `- flutter/modules/module_prisma`）
  - `flutter/apps/unified/pubspec.yaml:28`（`module_prisma: any`）
  - `flutter/apps/unified/lib/main.dart:10,60`（`PrismaSourceRegistrar.registerAll();`）
- **主仓仅注释引用**：
  - `flutter/packages/venire_design_system/lib/src/ui/venire_creator_page_host.dart:51`
  - `flutter/packages/venire_source_contracts/lib/src/content_source.dart:85`
- **子模块 `vendor/ptilo/flutter/`（决定退役能否收口）**：
  - `vendor/ptilo/flutter/pubspec.yaml:52`（`module_prisma: any`）
  - `vendor/ptilo/flutter/lib/main.dart:10,41`（`PrismaSourceRegistrar.registerAll();`）
  - `vendor/ptilo/flutter/lib/features/search/ptilo_search_pawchive_catalog.dart:4`
  - `vendor/ptilo/flutter/test/discovery-search/ptilo_search_pawchive_catalog_test.dart:3`
  - 仅注释：`vendor/ptilo/flutter/lib/workspace/ptilo_external_sources_mixin.dart:21`

## 3. Rust Core、`vendor/ptilo` 与 `nshm` 接入边界

### 3.1 主仓 Rust Core（`core/venire_source_core/src/prisma/`，共 1,980 行）

- `core/venire_source_core/src/prisma/mod.rs`（277L）
- `core/venire_source_core/src/prisma/dialect.rs`（588L）
- `core/venire_source_core/src/prisma/cloud_links.rs`（621L）
- `core/venire_source_core/src/prisma/creators_cache.rs`（494L）
- 集成测试：`core/venire_source_core/tests/nsh47_prisma_core.rs`

### 3.2 `nshm` 门面层（`nsh/workbench/ext/venire-ptilo-native/src/prisma_facade.rs`，439 行）

在 `nsh/workbench/ext/venire-ptilo-native/src/lib.rs:281` 注册 `PtiloPrismaFacade`，对外暴露 **16 个方法**：

- **12 个纯 Rust 同步领域方法**：`normalize_source_key`、`canonical_artwork_id`、`site_catalog`、`translate_query`、`filter_posts`、`extract_cloud_links`、`clean_commentary`、`map_pawchive_post`、`sort_pawchive_creators`、`creators_cache_write`、`creators_cache_read`、`audit_credentials`。
- **4 个异步 RPC 委托方法**（校验/规范化入参后转发 `ptilo-engine`）：`source_capabilities`、`booru_search`、`booru_popular`、`booru_fanout_search`。

### 3.3 NSH 侧调用边界（关键新发现）

1. **已封装但尚未接入业务 UI**：`nsh/workbench/prisma/prismaFacadeClient.ts` 完整封装了上述 16 个 `PtiloPrismaFacade` 方法，但目前 `git grep prismaFacadeClient` 仅命中 `nsh/workbench/prisma/prismaAdapter.test.tsx`，尚无正式 NSH 页面/工作区调用。
2. **存在平行的 TS/TSX parity 移植目录（7,427 行）**：`nsh/workbench/src/flutter_parity/module_prisma/` 下存在 **16 个 `.ts/.tsx` 文件**（含 `prisma_domain_and_workspace.tsx` 中的 `PrismaSourceRegistrar`、`prisma_shims*.ts`、`pawchive_services*.ts`、`creator_pages*.tsx` 等），目前 `git grep flutter_parity/module_prisma` 为 **0 命中**（未被正式工作区引用）。按本任务架构铁律（业务收敛至 Rust Core，严禁在 TS/TSX 再造平行业务状态），后续不应将其继续扩展为生产业务运行时。

### 3.4 `vendor/ptilo/rust/crates/` 缺口复核（`ac43ba8b3`）

| 检查关键字 | `rust/crates/` 全量命中 | `ptilo-engine/src/external_sites/` 命中 | 结论 |
| --- | ---: | ---: | --- |
| `bunkr` | `0` | `0` | 仍缺失（当前仅在主仓 `core/venire_source_core/src/prisma/cloud_links.rs` 补齐） |
| `prisma_creators` | `0` | `0` | 仍缺失（当前仅在主仓 `creators_cache.rs` 补齐） |
| `mangadex` / `mangalib` / `ranobelib` | `0` / `0` / `0` | `0` / `0` / `0` | 3 个非图站归属仍未决 |
| `min_score` / `hide_ai` | `12` / `30` | **`0` / `0`** | 全量命中位于 `parity_and_domain.rs`、`ptilo-gesture`、`artist_tools.rs`、`collection_filter.rs` 等；**外部站点 `external_sites/` 内仍未接入** |
| `__booru_session__` | `1`（定义） | 3 处（`bulk_and_challenge.rs:14,609,728`） | `SESSION_KV_PREFIX = "__booru_session__:"` 仍写入普通 SQLite KV 表，**AC #3 未闭环** |

## 4. 实测与验收证据

- OpenSpec / DESIGN 核对：已核对 `docs/adr/0032-prisma-external-sites-through-ptilo-rust.md`、`backlog/tasks/nsh-47 - Prisma-外部站点业务收敛至-Ptilo-Rust-逐步退役-module_prisma-Dart-运行时.md`、前序交接 `20261229-r80_hel-nsh47-prisma-audit.md` 与 `20261231-0820_neon-to-coordinator_v29-r234-neon-nsh47.md` 及 `.agents/skills/flutter-to-nsh-migration/SKILL.md`（通过 `user:flutter-to-nsh-migration` 技能加载）。
- 4-Panel Parity：`N/A`（只读架构盘点任务，且受本机磁盘 `4.9Gi` 约束严禁截图采样）。
- Motion Keyframe Filmstrip：`N/A`。
- 已执行只读命令：
  - `df -h / /Users/glow/Base/Code/Freya/Venire && /Users/glow/.local/zeron-cli/zeron status` → `exit 0`（可用 `4.9Gi`；zeron IPC 未监听）。
  - `git log -1` / `git -C vendor/ptilo log -1` / `git status -s` → `exit 0`。
  - `git grep` / `git -C vendor/ptilo grep` / Python 只读统计脚本 → `exit 0`。
- **未执行项（按任务明确约束跳过）**：
  - 未运行 `cargo test`（`core/venire_source_core`、`venire-ptilo-native`）。
  - 未运行 `nsh test`（`Nsh47PrismaFacade.test.tsx`、`PtiloNshmFacade.test.tsx`、`booruCrossSourceContract.test.ts`）。
  - 未运行 `compare_parity.py` 或任何截图采样。

## 5. 可派发迁移任务清单（按独立无冲突边界）

| 优先级 | 建议切片 | 目标边界 / 文件 | 依赖 / 阻塞 | 验收标准 |
| --- | --- | --- | --- | --- |
| **P0** | **T1：安全存储迁移（关闭 AC #3）** | `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/bulk_and_challenge.rs:14,609,728` | 需放开 `vendor/ptilo` `venire` 分支写入权限与可用磁盘 | `__booru_session__:` 脱离普通 SQLite KV 表，改为系统安全存储/加密凭据库并补单测 |
| **P1** | **T2：3 个非图站归属决策** | `mangadex` / `mangalib` / `ranobelib`（`core/venire_source_core/src/prisma/mod.rs`、`docs/adr/`） | 需架构师/coordinator 明确路由至 `ptilo-engine` 还是 Rossi/Fushi | 书面决策落盘并同步更新 `default_site_catalog()` 标记 |
| **P1** | **T3：`external_sites/` 补齐 `bunkr` / `min_score` / `hide_ai` / `prisma_creators`** | `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/{blacklist_and_dtext.rs,classic_booru.rs,pawchive.rs,mod.rs}` | 与 T1 同处 `vendor/ptilo`，建议串行或按文件拆分 | `external_sites/` 单测覆盖与主仓 `core/venire_source_core::prisma` 口径一致 |
| **P1** | **T4：NSH 业务 UI 接入 `prismaFacadeClient.ts`** | `nsh/workbench/prisma/prismaFacadeClient.ts` → 对应搜索/创作者/账号页面 | 无需等 `vendor/ptilo` | 正式 UI 路径经 `prismaFacadeClient` 调 `PtiloPrismaFacade`，通过 `nsh test --offline` |
| **P2** | **T5：处置 `flutter_parity/module_prisma/` 孤岛（7,427L）** | `nsh/workbench/src/flutter_parity/module_prisma/*` | 依赖 coordinator 确认该目录是冻结对照存档还是待清理 | 明确标注「只读参考/严禁业务接入」，或在确认无引用后归档/移除 |
| **P2** | **T6：先子后主退役 `PrismaSourceRegistrar`** | 先改 `vendor/ptilo/flutter/{pubspec.yaml,lib/main.dart,lib/features/search/ptilo_search_pawchive_catalog.dart,test/...}`，再改主仓 `flutter/apps/unified/{pubspec.yaml,lib/main.dart}` 与根 `pubspec.yaml:48` | 强制依赖 T1、T2、T3 验证通过 | 双仓 `pub get` / `flutter test` 通过后方可移除 `module_prisma` |
| **P3** | **T7：`App.tsx` 瘦身告警跟踪** | `nsh/workbench/App.tsx`（当前 `711` 行 > `600` 行上限） | 由协调者统一排期，避免热点冲突 | 拆分回 `<= 600` 行 |

## 涉及改动文件

- 新增交接文件：`nsh/migration/handoffs/20270101-1801_hel-to-coordinator_v29-r242t-nsh47-inventory.md`
- 零代码改动、零共享热点文件改动、零 `vendor/` 改动。

## 需要对方处理的事项

- [ ] 释放本机磁盘空间（当前 `4.9Gi` 可用）后再派发需要 Cargo / `nsh` 构建的 T1、T3、T4、T6 任务。
- [ ] 对 T2（`mangadex`/`mangalib`/`ranobelib` 归属）与 T5（`nsh/workbench/src/flutter_parity/module_prisma/` 7,427L 处置口径）做出裁决。
- [ ] 维持 `NSH-47` 为 `In Progress`（未 `VERIFIED`），待 T1–T6 实测证据齐备后结项。

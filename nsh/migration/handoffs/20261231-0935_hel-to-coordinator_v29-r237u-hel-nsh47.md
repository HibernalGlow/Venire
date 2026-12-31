# Handoff: `[V29-R237U-HEL-NSH-47]` 独立 Prisma `nshm` 适配客户端与增量验证

- **From**: `hel` (`V29-R237U-HEL-NSH-47`)
- **To**: `coordinator`
- **Task**: `NSH-47` (`backlog/tasks/nsh-47 - Prisma-外部站点业务收敛至-Ptilo-Rust-逐步退役-module_prisma-Dart-运行时.md`)
- **Status**: `IN_PROGRESS`（**不宣称 `VERIFIED`**）
- **Date**: `2026-12-31 09:35`
- **UI Parity Note**: `NSH-47` 为纯 Rust 领域下沉 + `nshm` 类型化适配层任务，无 UI 布局/视觉变更，不涉及 `compare_parity.py` 四联图截图（N/A）。

## 1. 增量工作与边界合规

- 承接 `[V29-R234-NEON-NSH47]`（`20261231-0820_neon-to-coordinator_v29-r234-neon-nsh47.md`），在**独立新建适配目录** `nsh/workbench/prisma/` 补齐 NSH 侧统一类型化 `nshm` 客户端与运行时测试：
  - `nsh/workbench/prisma/prismaFacadeClient.ts`（`332` 行）：强类型封装 `PtiloPrismaFacade` 全部 16 个方法，统一 `PrismaFacadeEnvelope<T>` 解码与错误规范化，并复用导出 `../src/ptiloBackendCodec` 的规范辅助函数（`normalizeBooruSourceKey`、`canonicalBooruArtworkId`、`isExternalRatingR18`、`mapBooruPost`）；零 `seedWorks` 过滤、零 HTTP 重试、零本地缓存文件 I/O。
  - `nsh/workbench/prisma/prismaAdapter.test.tsx`（`253` 行）：覆盖 13 站目录（10 Rust 托管 + 3 待路由）、7 大查询方言（含 Gelbooru `api_key=***` 脱敏）、纯 Rust 过滤排序去重、`bunkr.` + `<a href>` 云盘链接与密码提取、Pawchive 帖子映射、创作者原子磁盘缓存与 6 档排序、AC #3 凭据安全审计、异步 RPC 校验与 `mapBooruPost` 契约对齐。
- **边界核查**：未修改 `vendor/`、未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、未修改 `nsh/workbench/App.tsx`（`555` 行 `<= 600` 行目标）、未修改系统设置/重启应用/提交 git。

## 2. 实测验证结果（`glow-air`）

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| `wc -l nsh/workbench/App.tsx nsh/workbench/prisma/prismaFacadeClient.ts nsh/workbench/prisma/prismaAdapter.test.tsx` | `0` | `App.tsx` 555L、`prismaFacadeClient.ts` 332L、`prismaAdapter.test.tsx` 253L |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_source_core/Cargo.toml` | `0` | **9 passed, 0 failed**（4 unit + 5 integration `tests/nsh47_prisma_core.rs`） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-ptilo-native/Cargo.toml` | `101` | **11 passed, 4 failed**；其中 `prisma_facade` 2 项全通过（`normalizes_booru_rpc_params_and_fixes_range_and_sources_drift`、`facade_pure_rust_methods_return_canonical_envelopes`），4 项失败均为 `libptilo_uniffi.dylib` 未构建/未设置 `PTILO_NATIVE_LIB` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline prisma/prismaAdapter.test.tsx` | `1` | `error File exists (os error 17)`（沙箱下以 `HOME=/Users/glow` + nightly 工具链触发，待宿主复跑） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline search/booruCrossSourceContract.test.ts` | `1` | `error File exists (os error 17)`（同上，待宿主复跑） |

## 3. 剩余阻塞与下一步（供 `coordinator` / 宿主接续）

1. **宿主复跑 `nsh test`**：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline prisma/prismaAdapter.test.tsx`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline search/booruCrossSourceContract.test.ts`
2. **定位或构建 `libptilo_uniffi.dylib`** 并传入 `PTILO_NATIVE_LIB` 以复跑 `venire-ptilo-native` 剩余 4 项 live tests。
3. **`vendor/ptilo` 遗留收口**（本轮按约束未触碰）：
   - 将 `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/bulk_and_challenge.rs:14,840` 的 `__booru_session__:` 从明文 KV 迁移至安全存储以闭环 AC #3。
   - 确认 `mangadex`、`mangalib`、`ranobelib` 3 站路由归属并同步更新 `default_site_catalog()`。
4. **未宣称 `VERIFIED`**：待上述测试与 `vendor/ptilo` 遗留项闭环后再更新账本状态。

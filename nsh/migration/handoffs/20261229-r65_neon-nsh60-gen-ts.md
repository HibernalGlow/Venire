# V28-R65 Neon 深度闭环：NSH-60 首批高频 RPC 从 `catalog.gen.ts` / `search.gen.ts` 迁移至官方 `nshm` Rust Facade

- **任务标识**: `V28-R65-NEON-NSH60-RETIRE-GEN-TS` (`r65-neon-nsh60-gen-ts`)
- **关联任务卡**: `backlog/tasks/nsh-60 - 最小验证-venire_novel_nshm-验证-NSH-Native-Module-官方桥接规范.md`（参考基线 `nsh/migration/handoffs/20261228-r62_nsh60-retire-gen-ts.md`）
- **日期**: 2026-12-29
- **状态**: `PARTIAL_VERIFIED`（Rust 单元测试、`nsh check --offline App.tsx` 与 `.d.ts` 自动生成全部通过；`nsh test --offline` 受并行进程占用 `.nsh/rust/.describe.lock` 与 Zeron 单命令 120s 上限阻塞，未标 `VERIFIED`）
- **Git 提交**: 未执行 `git commit`；未触碰 `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`

---

## 1. 架构决策与实现摘要

基于 R62 盘点并复核最新工作区后，本轮在既有已注册的 `nsh/workbench/ext/venire-ptilo-native` 扩展内新增 `src/facades.rs`，通过官方 `nsh-core` `#[module]` 宏注册 4 个强类型 Rust Facade 模块（无需改动 `nsh.json`/`nsh.lock` 或新增 Cargo workspace，直接复用 `libptilo_uniffi.dylib` C-ABI 通道与 `nsh_core::blocking` 后台线程，100% 兼容老版 Flutter FRB）。

### 新增的 4 个官方 `nshm` Facade（覆盖全部 13 个运行期高频 RPC）

| Facade 模块 | Rust 方法 (`src/facades.rs`) | 自动生成 TS 签名 (`.nsh/types/venire-ptilo-native.d.ts`) | 对应后端 RPC | Rust 侧参数校验 |
|---|---|---|---|---|
| `PtiloSearchFacade` | `parse_smart_route(input: String)` | `parseSmartRoute(input: string): Promise<string>` | `search.parse_smart_route` | JSON 转义 |
| `PtiloArtworkFacade` | `media_fetch_image(url: String)` | `mediaFetchImage(url: string): Promise<string>` | `media.fetch_image` | 非空 `url` |
| `PtiloArtworkFacade` | `illustration_detail(illust_id: f64)` | `illustrationDetail(illustId: number): Promise<string>` | `illustration.detail` | 正安全整数 |
| `PtiloArtworkFacade` | `illustration_comments(illust_id: f64)` | `illustrationComments(illustId: number): Promise<string>` | `illustration.comments` | 正安全整数 |
| `PtiloArtworkFacade` | `bookmark_add(illust_id: f64, restrict: String)` | `bookmarkAdd(illustId: number, restrict: string): Promise<string>` | `bookmark.add` | 正安全整数 + 默认 `"public"` |
| `PtiloArtworkFacade` | `bookmark_remove(illust_id: f64)` | `bookmarkRemove(illustId: number): Promise<string>` | `bookmark.remove` | 正安全整数 |
| `PtiloArtworkFacade` | `keep_toggle(account_id: f64, source_id: String, artwork_id: f64)` | `keepToggle(accountId: number, sourceId: string, artworkId: number): Promise<string>` | `keep.toggle` | 非负 `accountId`、非空 `sourceId`、正 `artworkId` |
| `PtiloArtworkFacade` | `user_follow(user_id: f64, restrict: String)` | `userFollow(userId: number, restrict: string): Promise<string>` | `user.follow` | 正安全整数 + 默认 `"public"` |
| `PtiloArtworkFacade` | `user_unfollow(user_id: f64)` | `userUnfollow(userId: number): Promise<string>` | `user.unfollow` | 正安全整数 |
| `PtiloDownloadFacade` | `booru_download_list()` | `booruDownloadList(): Promise<string>` | `booru_download.list` | 无参 `{}` |
| `PtiloDownloadFacade` | `booru_download_resume(canonical_key: String)` | `booruDownloadResume(canonicalKey: string): Promise<string>` | `booru_download.resume` | 非空 `canonicalKey` |
| `PtiloSystemFacade` | `system_capabilities()` | `systemCapabilities(): Promise<string>` | `system.capabilities` | 无参 `{}` |
| `PtiloSystemFacade` | `dictionary_presets()` | `dictionaryPresets(): Promise<string>` | `dictionary.presets` | 无参 `{}` |

---

## 2. 本轮变更文件清单

- **新增**：
  - `nsh/workbench/ext/venire-ptilo-native/src/facades.rs`：4 个 `#[module]` Facade 实现、参数严格校验及 2 组 Rust 单元测试（含真实 `libptilo_uniffi.dylib` 调测）。
  - `nsh/workbench/PtiloNshmFacade.test.tsx`：覆盖全部 4 个 Facade 模块的 NSH 无头集成测试（实测 `parseSmartRoute`、`systemCapabilities`、`dictionaryPresets`、`booruDownloadList`、`fetchLiveDownloadQueue` 以及 10 项 `INVALID_ARGUMENT` 边界校验）。
  - `nsh/migration/handoffs/20261229-r65_neon-nsh60-gen-ts.md`（本报告）。
- **修改**：
  - `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`：引入 `mod facades;`、注册 4 个 Facade 模块、将 `dispatch_async` / `dispatch_blocking` / `json_escape` 调整为 `pub(crate)`；保留 `PtiloBackend` 全部原有方法。
  - `nsh/workbench/src/ptiloBackend.ts`：移除 `./ptilo/catalog.gen` 导入，将 8 处 `dispatch(...)` 调用切换至 `PtiloArtworkFacade.*`。
  - `nsh/workbench/src/ptiloDownloadQueue.ts`：移除 `./ptilo/catalog.gen` 导入，将 `booru_download.list` / `booru_download.resume` 切换至 `PtiloDownloadFacade.*`。
  - `nsh/workbench/search/searchBackend.ts`：移除 `../src/ptilo/search.gen` 导入，改用 `PtiloSearchFacade.parseSmartRoute`。
  - `nsh/migration/ptilo_ast/rpc/App.tsx`：移除 `search.gen` 与 `catalog.gen` 导入，切换至 `PtiloSearchFacade` 与 `PtiloSystemFacade`。
  - `nsh/workbench/.nsh/types/venire-ptilo-native.d.ts`：由 `nsh check --offline App.tsx` 自动重新生成，已包含上述 4 个 Facade 接口声明。

---

## 3. 残余 `catalog.gen` / `search.gen` 引用审计（零运行期生产导入）

执行 `git grep -n -E 'catalog\.gen|search\.gen' -- 'nsh/' ':!nsh/**/target/**' ':!nsh/**/node_modules/**' ':!*.md'` 后确认：

- **生产运行期引用**：**0 处**（`nsh/workbench/src/**`、`nsh/workbench/search/searchBackend.ts`、`nsh/migration/ptilo_ast/rpc/App.tsx` 已全部清空）。
- **按计划保留的非运行期引用**（不破坏契约测试与老代码生成脚本）：
  - 仅类型/文本契约测试：`nsh/workbench/Nsh49TimelineCursor.test.ts`（`import type { RpcMethod }`）、`nsh/workbench/Nsh55LocalRankingContract.test.ts`（`import type { RpcMethod }`）、`nsh/workbench/search/booruCrossSourceContract.test.ts`（读取 `catalog.gen.ts` 源码文本）、`nsh/migration/ptilo_ast/rpc/contracts.ts`（`import type { dispatch }`）。
  - 内部兼容文件：`nsh/workbench/src/ptilo/search.gen.ts` -> `./catalog.gen`（待后续批次清退 `contracts.ts` 与文本契约测试后再整体删除）。
  - 旧脚本与文档注释：`nsh/migration/ptilo_ast/{paths.dart,rpc_catalog.py,rpc_codegen.dart}`、`PtiloSearchSmartRouter.ts:5`、`facades.rs:3,175`。

---

## 4. 自主验证命令与退出码

均通过 Zeron CLI（`/Users/glow/.local/zeron-cli/zeron mcp` `run_command`）在 `glow-air` 上执行：

| # | 命令 | 退出码 | 结果摘要 |
|---|---|---|---|
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (`pid 47117`), IPC listening `127.0.0.1:27654` |
| 2 | `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target-r65 cargo test --offline --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml`（测完已清理临时目录） | `0` | **7 passed; 0 failed**（含 `encodes_and_validates_facade_params_strictly`、`dispatches_live_search_capabilities_and_dictionary_presets`、`loads_original_rust_backend_and_pings`） |
| 3 | `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline App.tsx` | `0` | `✓ Checked venire-ptilo-native (899ms)`、`✓ Built 6 Rust crates (49.0s)`、`✓ No type errors in .`；自动刷新 `.nsh/types/venire-ptilo-native.d.ts` |
| 4 | `git grep -n -E 'catalog\.gen\|search\.gen' -- 'nsh/' ':!nsh/**/target/**' ':!nsh/**/node_modules/**' ':!*.md'` | `0` | 确认 0 处运行期生产导入残留 |
| 5 | `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test --offline PtiloNshmFacade.test.tsx PtiloMeDownloadQueue.test.tsx search/booruCrossSourceContract.test.ts` | `null`（120s 超时） | **阻塞**：并行 agent 占用 `nsh/workbench/.nsh/rust/.describe.lock`，且首次 macOS test runner 编译触发 `Building 7 Rust crates…` 超过 Zeron 单命令 120s 上限（`/Volumes/BOX` 剩余 2.1GiB） |

> 本任务为纯 RPC/Native Module 桥接层迁移，不涉及 UI 渲染改动，无 Flutter/NSH 视觉四联图产出。

---

## 5. 剩余步骤（交接给调度者 / 下一轮）

1. 待 `nsh/workbench/.nsh/rust/.describe.lock` 空闲且 `/Volumes/BOX` 清理出充足空间后，补跑并留存退出码：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 COPYFILE_DISABLE=1 \
     nsh test --offline PtiloNshmFacade.test.tsx PtiloMeDownloadQueue.test.tsx search/booruCrossSourceContract.test.ts
   ```
2. 后续批次（Phase 3）：将 `booruCrossSourceContract.test.ts`、`Nsh49TimelineCursor.test.ts`、`Nsh55LocalRankingContract.test.ts` 与 `rpc/contracts.ts` 的契约锚点迁移至 `venire-ptilo-native.d.ts` 或 Rust 单一真源，随后物理删除 `catalog.gen.ts`、`search.gen.ts` 及 `nsh/migration/ptilo_ast/rpc_codegen.dart` / `rpc_catalog.py`。

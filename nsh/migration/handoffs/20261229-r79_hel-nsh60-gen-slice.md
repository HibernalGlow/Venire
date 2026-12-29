---
id: 20261229-r79_hel-nsh60-gen-slice
from: group-slice-r79-hel
to: coordinator
task: NSH-60
type: handoff
status: open
created: 2026-12-29
---

# V29-R79-HEL / NSH-60 `search.gen.ts` 下线至官方 `nshm` Facade 最小可执行 PR 规格

- **任务编号**：`V29-R79-HEL-NSH60-GEN-SLICE`
- **基线提交**：`52f03dd9`（只读设计，未改源码、未执行 `git commit`）
- **上游依据**：`nsh/migration/handoffs/20261229-r77_hel-nsh60-gen-audit.md`
- **边界与约束**：严守 `AGENTS.md`——不触碰 `nsh/workbench/App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；仅输出本 PR 规格 handoff（无需写 `done_queue.jsonl`）。
- **自主验证**：
  - 已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 与 `AGENTS.md`。
  - `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Mode: synced`，`Auth: signed in`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
  - 本轮为只读 PR 规格设计，未运行构建/UI 测试，不标为 `VERIFIED`。

---

## 1. PR 范围与核心结论

**目标**：安全删除 `nsh/workbench/src/ptilo/search.gen.ts`（18 行，759 B），将智能搜索路由解析完全收敛到已落地的官方 `nshm` facade（`PtiloSearchFacade.parseSmartRoute`），并解除旧生成器对 `search.gen.ts` 的强绑定。

**关键增量发现（补充 `r77_hel-nsh60-gen-audit`）**：
- `nsh/migration/ptilo_ast/check.dart:7,16` 直接读取 `../../../$searchBinding` 并断言 `searchClient(scans) == File(...).readAsStringSync()`；若直接删除 `search.gen.ts` 而不同步更新 `check.dart`，Dart AST 检查会直接抛 `PathNotFoundException`。
- `nsh/migration/ptilo_ast/codegen.dart:6,17-26` 会无条件重新写出 `search.gen.ts`；必须同步停用或摘除该写入分支，防止重新生成回退。
- `nsh/workbench/search/searchBackendHelpers.ts:29-39` 已封装 `parseSmartSearchRoute(input)` 并调用 `PtiloSearchFacade.parseSmartRoute`，无需新建 Rust crate 或新增 `nshm` 方法。

---

## 2. 全部调用点与耦合点清单（按处置方式分类）

| 类别 | 文件路径与行号 | 当前内容 / 依赖 | PR 动作 |
| --- | --- | --- | --- |
| **待删除目标** | `nsh/workbench/src/ptilo/search.gen.ts:1-18` | 导出 `searchMethod = "search.parse_smart_route"` 与 `parseSmartSearchRoute(input)`，内部 `import { dispatch } from "./catalog.gen"` | **DELETE** |
| **运行时调用（已切 `nshm`）** | `nsh/workbench/search/searchBackendHelpers.ts:9,29-39` | `import { PtiloSearchFacade } from "venire-ptilo-native"`；导出 `parseSmartSearchRoute(input): Promise<SmartSearchRoute \| null>` | **KEEP / 对齐边界**（见 §4） |
| **运行时调用（经 helper）** | `nsh/workbench/search/searchBackend.ts:65,261` | 从 `./searchBackendHelpers` 导入 `parseSmartSearchRoute`，首屏智能/ID 模式调用 `.catch(() => null)` | **NO CHANGE** |
| **RPC 烟雾测试页（已切 `nshm`）** | `nsh/migration/ptilo_ast/rpc/App.tsx:2,12-20` | 直接调 `PtiloSearchFacade.parseSmartRoute(input)`；L36 用 `PtiloBackend.dispatchJson(SEARCH_PARSE_METHOD, "{")` 测 `INVALID_JSON` | **KEEP**（L36 测畸形 JSON 入口，需保留 `PtiloBackend.dispatchJson`） |
| **生成器强校验（漏报项）** | `nsh/migration/ptilo_ast/check.dart:7,16-19` | `tsx.require(searchClient(scans) == File('../../../$searchBinding').readAsStringSync(), 'stale search binding')` | **UPDATE**（移除 `search.gen.ts` 磁盘比对，改为标记 deprecated 或仅校验 Dart AST 扫描） |
| **生成器写入（漏报项）** | `nsh/migration/ptilo_ast/codegen.dart:6,17-26` | 覆写写出 `nsh/workbench/src/ptilo/search.gen.ts` | **UPDATE**（停写 `search.gen.ts`，避免回退生成） |
| **生成器路径常量** | `nsh/migration/ptilo_ast/paths.dart:4` | `const searchBinding = '$rpc/search.gen.ts';` | **UPDATE**（移除或标注 deprecated） |
| **旧生成器实现** | `nsh/migration/ptilo_ast/rpc_codegen.dart:1-54` | 生成 `search.gen.ts`（源 `bridges/ptilo_bridge/lib/src/ptilo_core_client.dart:484`） | **ARCHIVE / REMOVE**（与 `check.dart`/`codegen.dart` 同 PR 处理） |
| **代码注释** | `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter.ts:5` | JSDoc 注释提及 `search.gen.ts` | **UPDATE**（改为 `PtiloSearchFacade.parseSmartRoute`） |
| **Rust JSDoc 注释** | `nsh/workbench/ext/venire-ptilo-native/src/facades.rs:3,175` | `/// Typed nshm facade for smart search routing (retires search.gen.ts).` | **OPTIONAL**（PR 合并后可改写为 `retired search.gen.ts`） |
| **自动生成类型声明** | `nsh/workbench/.nsh/types/venire-ptilo-native.d.ts:54` | 由 `facades.rs:175` 注释生成的 JSDoc | **AUTO**（不手改） |
| **同名无关接口** | `nsh/packages/site-shell/src/ptilo_bridge_client.ts:66` | `PtiloBridgeClient.parseSmartSearchRoute(input)` 走独立 `PtiloHostTransport` | **OUT OF SCOPE**（未导入 `.gen.ts`） |
| **编译期类型断言** | `nsh/migration/ptilo_ast/rpc/contracts.ts:2,5,16,18` | 依赖 `catalog.gen.ts#dispatch` 而非 `search.gen.ts` | **OUT OF SCOPE**（随 `catalog.gen.ts` 下线处理） |

---

## 3. 目标 Rust 方法签名（已落地，零改动可复用）

位于 `nsh/workbench/ext/venire-ptilo-native/src/facades.rs:51-53,175-186`，已注册于 `src/lib.rs:173`：

```rust
pub(crate) fn encode_parse_smart_route_params(input: &str) -> String {
    format!("{{\"input\":{}}}", json_escape(input))
}

#[module]
pub struct PtiloSearchFacade;

#[module]
impl PtiloSearchFacade {
    /// Parses a Pixiv / Booru URL or numeric ID into a smart search route (`search.parse_smart_route`).
    pub async fn parse_smart_route(input: String) -> String {
        let params = encode_parse_smart_route_params(&input);
        dispatch_facade_async("search.parse_smart_route", params).await
    }
}
```

生成的 TS 声明（`nsh/workbench/.nsh/types/venire-ptilo-native.d.ts:55-61`）：

```ts
export interface PtiloSearchFacadeModule {
  parseSmartRoute(input: string): Promise<string>;
}
export declare const PtiloSearchFacade: PtiloSearchFacadeModule;
```

**信封保证**：`dispatch_facade_async` 经 `normalize_rpc_envelope` 保证返回值恒为 `{"ok":true,"data":...}` 或 `{"ok":false,"error":...}`，不会出现 `search.gen.ts` 时期需要兼容裸对象的歧义。

---

## 4. TS 薄适配器规格与语义差异对照

| 行为维度 | 旧 `search.gen.ts:6-17` | 现 `searchBackendHelpers.ts:29-39` | 最小 PR 决策 |
| --- | --- | --- | --- |
| 返回类型 | `Promise<{ kind: string; id: string } \| null>` | `Promise<SmartSearchRoute \| null>`（`readonly kind: string; readonly id: string`） | 保持 `SmartSearchRoute \| null` |
| 裸回包兼容 | `const data = reply.data ?? reply` | 仅认 `parsed?.ok && parsed.data` | 保持严格信封（Rust `normalize_rpc_envelope` 已担保） |
| 缺 `kind` / `id` | 回退 `kind ?? "artwork"`、`id ?? ""` | 直接返回 `null`（`!parsed.data.kind \|\| !parsed.data.id`） | **保持返回 `null`**（避免空 ID 误跳转） |
| 非字符串 `kind` / `id` | 抛 `TypeError("Unexpected Ptilo route")` | 未显式校验 `typeof === "string"` | **建议补齐** `typeof parsed.data.kind === "string" && typeof parsed.data.id === "string"`（不抛异常，返回 `null`） |
| 畸形 JSON 入参 | `dispatch` 透传 | `PtiloSearchFacade.parseSmartRoute` 在 Rust 侧转义，永远产出合法 JSON | `rpc/App.tsx:36` 保留 `PtiloBackend.dispatchJson` 测 `INVALID_JSON` |

**推荐薄适配器目标代码**（原地收口 `nsh/workbench/search/searchBackendHelpers.ts:29-39`，零新文件）：

```ts
export async function parseSmartSearchRoute(input: string): Promise<SmartSearchRoute | null> {
  const raw = await PtiloSearchFacade.parseSmartRoute(input);
  const parsed = JSON.parse(raw) as {
    ok?: boolean;
    data?: { matched?: boolean; kind?: unknown; id?: unknown };
  };
  if (
    !parsed?.ok ||
    parsed.data?.matched !== true ||
    typeof parsed.data.kind !== "string" ||
    typeof parsed.data.id !== "string" ||
    !parsed.data.kind ||
    !parsed.data.id
  ) {
    return null;
  }
  return { kind: parsed.data.kind, id: parsed.data.id };
}
```

> 说明：`nsh/migration/ptilo_ast/rpc/App.tsx:12-20` 可同步复用同一判空条件（或保持现有解析，因仅为烟雾测试壳）。

---

## 5. 最小可执行 PR 改动集（File-level Diff Plan）

1. **Delete**: `nsh/workbench/src/ptilo/search.gen.ts`（18 行）
2. **Edit**: `nsh/workbench/search/searchBackendHelpers.ts`（L29-39 补齐 `typeof === "string"` 防御）
3. **Edit**: `nsh/migration/ptilo_ast/check.dart`（移除 `search.gen.ts` 磁盘一致性断言）
4. **Edit**: `nsh/migration/ptilo_ast/codegen.dart`（移除 `search.gen.ts` 覆写写入）
5. **Edit**: `nsh/migration/ptilo_ast/paths.dart`（移除 `searchBinding` 常量）
6. **Delete or Archive**: `nsh/migration/ptilo_ast/rpc_codegen.dart`（如仓库保留历史工具，建议移至归档目录并加废弃头）
7. **Edit**: `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter.ts`（L5 更新注释）
8. **Optional follow-up**: 若希望 `catalog.gen.ts` 零运行时 `import`，需同步在后续 PR（Batch 0b）迁移 `nsh/migration/ptilo_ast/rpc/contracts.ts:2` 与 `nsh/workbench/search/booruCrossSourceContract.test.ts:71`。

**禁碰红线复核**：零改动 `nsh/workbench/App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

---

## 6. 单测与验证清单（实施该 PR 时必跑）

| 层级 | 测试文件 / 用例 | 覆盖点 | 建议命令 |
| --- | --- | --- | --- |
| **Rust 单元测试** | `nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（`encodes_and_validates_facade_params_strictly`、`dispatches_live_search_capabilities_and_dictionary_presets`） | 特殊字符/引号转义、纯数字 ID 匹配 `matched:true`、信封归一化 | `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target cargo test --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml` |
| **NSH Facade 集成测试** | `nsh/workbench/PtiloNshmFacade.test.tsx`（L21-33 已有；建议补 1 条 URL `https://www.pixiv.net/artworks/42` 与 1 条空串 `""`） | 数字 ID、Pixiv URL、关键词（`matched:false`）、空输入 | `nsh test --offline PtiloNshmFacade.test.tsx`（在 `nsh/workbench` 下，或经宿主运行） |
| **TS 薄适配器单测** | `nsh/workbench/search/searchBackend.test.ts` 或 `searchEdge.test.ts`（新增 4 条纯函数/mock 用例） | ① `ok:false` → `null`；② `matched:false` → `null`；③ `kind`/`id` 缺失或非 string → `null`；④ `matched:true` 且字段合法 → `{ kind, id }` | `nsh test --offline search/searchBackend.test.ts` |
| **RPC 烟雾测试** | `nsh/migration/ptilo_ast/rpc/App.test.tsx`（L3-11 已有） | `id:artwork` → `artwork 42`、`id:text` → `无匹配`、`id:invalid` → `收到错误回包` | `nsh test --offline`（在 `nsh/migration/ptilo_ast/rpc` 下） |
| **全仓残留检查** | 确认零源码引用 `search.gen.ts` | `git grep -n 'search\.gen' -- nsh/ ':!nsh/migration/handoffs/' ':!*.md'` 返回空 | `git grep` exit `1`（无匹配） |
| **Dart AST 检查** | `nsh/migration/ptilo_ast/check.dart` | 删除 `search.gen.ts` 后不报 `PathNotFoundException` | `dart run check.dart`（在 `nsh/migration/ptilo_ast` 下，若宿主有 `out/scan.jsonl`） |

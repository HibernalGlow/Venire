---
id: 20261230-r95_hel-nsh60-catalog-test
from: group-test-r95-hel
to: coordinator
task: NSH-60
type: handoff
status: open
created: 2026-12-30
---

# V29-R95-HEL / NSH-60 第 1 批 `nshm` Facade 纯契约单测

- **任务编号**：`V29-R95-HEL-NSH60-CATALOG-TEST`
- **承接上游**：
  - `nsh/migration/handoffs/20261229-r80_hel-nsh60-catalog-spec.md`（Batch 1A / 1B / 1C 方法族与分批规范）
  - `nsh/migration/handoffs/20261229-r79_hel-nsh60-gen-slice.md`（`search.gen.ts` 下线与 `parseSmartSearchRoute` 严格守卫）
- **额度与执行策略**：当前 5h Neon 额度 0%（00:57 重置），本任务使用可用 Helium（`--neon-limited`）完成纯契约单测编写，供 `00:57` 后 Neon 实施 Batch 1 时验真。
- **边界与约束**：严守 `AGENTS.md` —— **未修改任何源码**；未触碰 `nsh/workbench/App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；**未执行 `git commit`**；未写 `done_queue.jsonl`。
- **新增文件**：`nsh/workbench/Nsh60CatalogBatch1.test.ts`（**635 行**，零 `node:*` 导入，仅导入 `import { expect, test } from "nsh/test";`）。
- **验收状态**：本轮为纯契约单测前置落盘（`nsh` 二进制 `/Users/glow/.nsh/bin/nsh` 不在当前已连接目录内，待宿主或 `00:57` 后 Neon 运行 `nsh test --offline`），**不标为 `VERIFIED`**。

---

## 1. 锁定契约范围（`Nsh60CatalogBatch1.test.ts`）

| 批次 / 测试块 | 锁定内容 | 对应用例 |
| --- | --- | --- |
| **Registry**<br>Batch 1A / 1B / 1C | `PtiloSearchFacade`（1 既有 + **17** 新增 Batch 1A）、`PtiloArtworkFacade`（8 既有 + **3** 新增 Batch 1B）、`PtiloBooruFacade`（**6** 新增 Batch 1C）；校验 Rust `snake_case` → TS `camelCase` 一致性、跨批零重名、显式拆分 `booru.search` 与 `booru.popular`（杜绝动态 `method` 分发） | `NSH-60 R95: Batch 1 facade registry counts, unique names, and Rust->TS camelCase parity` |
| **Shared Validators**<br>与 `facades.rs` 对齐 | `validatePositiveInt` / `validateNonNegativeInt` / `validateNonEmptyStr` / `normalizeRestrict`；锁定 `0`、负数、小数、`NaN`、`Infinity`、`> MAX_SAFE_INT` 及空白串均返回 `{"ok":false,"error":{"code":"INVALID_ARGUMENT","message":"..."}}` | `NSH-60 R95: Shared scalar validators match facades.rs safe-int and non-empty rules` |
| **Batch 1A**<br>`PtiloSearchFacade` | `autocomplete`、`history.record`、`presets.reorder`、`presets.save`、`search.illustrations/users/novels` 分页标量、`filter_v3_local`，以及 `r79` §4 严格的 `parseSmartSearchRoute`（拒绝 `ok:false`、`matched:false`、非 `string` 的 `kind`/`id`、空串） | `NSH-60 R95: Batch 1A PtiloSearchFacade input validation and r79 strict route adapter` |
| **Batch 1B & 1C**<br>`PtiloArtworkFacade` + `PtiloBooruFacade` | `media.fetch_external_image`、`media.prefetch_images`、`bookmark.list`；`booru.search`、`booru.popular`（默认 `range: "day"`）、`booru.fanout_search`（**锁定 `sources` 键，防 `siteIds` 漂移**）、`booru.autocomplete` | `NSH-60 R95: Batch 1B PtiloArtworkFacade & Batch 1C PtiloBooruFacade input validation` |
| **Envelope & Error**<br>`normalize_rpc_envelope` + `decodeReply` | `hasTopLevelOkKey`（顶层 `"ok"`、冒号空白、嵌套对象/转义/数组边界）、空回包 `EMPTY_RESPONSE`、裸对象/数组/基本类型自动包装、`OK_ONLY` 与 `INVALID_ARGUMENT` 原样保留、`ok:false` 错误优先级（`error.message` > 顶层 `message` > `ptilo-engine error on <method>`）及畸形 JSON `160` 字符截断 | `NSH-60 R95: Error envelope normalization and decodeReply precedence mapping` |

---

## 2. 本轮自主验证记录

| 检查项 | 命令 / 动作 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| 技能与规范 | 读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 与 `AGENTS.md` | — | 已阅读并遵循全部边界约束 |
| 上游依据 | 读取 `r80`、`r79`、`facades.rs`、`venire-ptilo-native.d.ts`、`Nsh60EnvelopeContract.test.ts`、`PtiloNshmFacade.test.tsx`、`searchBackend.ts`、`searchBackendHelpers.ts`、`ptiloBackend.ts`、`catalog.gen.ts` | — | 方法名与参数键逐项核对无漂移 |
| 目录关联 | `client:connect_folders` 关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` | — | 均 `NEWLY_CONNECTED` |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Auth: signed in`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 行数与零 `node:*` 检查 | `wc -l Nsh60CatalogBatch1.test.ts` + 正则扫描实际 `import`/`require` | `0` | `635` 行（`<= 1000`）；`NO_NODE_IMPORTS`；仅 `import { expect, test } from "nsh/test";` |
| `nsh test --offline` | `/Users/glow/.nsh/bin/nsh test --offline Nsh60CatalogBatch1.test.ts` | `126` | 当前会话未连接 `/Users/glow/.nsh/bin`（`Operation not permitted`），需在宿主或连接该目录后执行复验 |
| Git 状态 | `git status --short nsh/workbench/Nsh60CatalogBatch1.test.ts` | `0` | 仅新增 `?? nsh/workbench/Nsh60CatalogBatch1.test.ts`（加上本 handoff）；未改源码、未 `git commit` |

---

## 3. `00:57` 后 Neon 实施时验真命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
/Users/glow/.nsh/bin/nsh test --offline Nsh60CatalogBatch1.test.ts
```

后续 Neon 实现 Batch 1A / 1B / 1C 后，可同步对照本文件中的 `BATCH_1_CONTRACT` 校验 `venire-ptilo-native.d.ts` 生成声明，并在 `PtiloNshmFacade.test.tsx` 中补齐真实 Rust 调用用例。

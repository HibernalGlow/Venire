---
id: 20261229-r87_hel-nsh59-gen-scan
from: hel-nsh59
to: coordinator
task: NSH-59
type: handoff
status: done
created: 2026-12-29 07:46
---

## 摘要

已完成 `nsh/` 下 `*.gen.ts` / `*.gen.tsx` 只读扫描（排除 `.nsh/`、`node_modules/`、`target/`）。除允许保留的 `catalog.gen.ts`（589 行）与 `search.gen.ts`（18 行）外，**未发现任何残留 `*.gen.ts` / `*.gen.tsx` 占位或脚本产物（残留数：0）**。

## 实测与验收证据

- **环境检查**：`/Users/glow/.local/zeron-cli/zeron status` 返回 `exit 0`（`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`；未触发阻塞或重试）。
- **主扫描命令与结果**：
  ```bash
  find nsh -type d \( -name '.nsh' -o -name 'node_modules' -o -name 'target' \) -prune -o -type f \( -name '*.gen.ts' -o -name '*.gen.tsx' \) -print | sort | xargs -r wc -l
  ```
  输出：
  ```text
       589 nsh/workbench/src/ptilo/catalog.gen.ts
        18 nsh/workbench/src/ptilo/search.gen.ts
       607 total
  ```
- **扩展命名排查**：
  - `*.gen.*`（同排除范围）：仍仅上述 2 个文件（607 行）。
  - `*.generated.*` / `*_gen.*` / `*.gen`（同排除范围并额外排除 `screenshots/`）：0 个匹配。
- **源码改动与提交**：严格只读，未修改任何源码、未触碰 `vendor/`、`App.tsx` 或共享热点（`theme.json`、`venire-ui/src/index.ts`、`ledger/`），未执行 `git commit`，未写入 `done_queue.jsonl`。
- **单测说明**：本轮为纯只读文件系统扫描任务，未新增或修改测试文件，不涉及 `node:*` 或 `~/.nsh` 执行。

## 完整清单（`nsh/` 下所有 `*.gen.ts` / `*.gen.tsx`）

| 路径 | 行数 | 字节数 | 生成来源 | 状态 / 分类 |
| --- | ---: | ---: | --- | --- |
| `nsh/workbench/src/ptilo/catalog.gen.ts` | 589 | 45,439 | `rpc_catalog.py`（`Generated from resolved transport calls`） | 保留（RPC 目录与契约基线） |
| `nsh/workbench/src/ptilo/search.gen.ts` | 18 | 759 | `rpc_codegen.dart`（`ptilo_core_client.dart:484`） | 保留（`search.parse_smart_route` 绑定） |
| **合计** | **607** | **46,198** | — | **除上述 2 项外残留为 0** |

## 建议清理顺序（针对仍残留的文本引用与 AST 产物）

物理 `*.gen.ts` / `*.gen.tsx` 残留已清零，但全目录共检出 **119** 个文件仍含 `.gen.ts`/`.gen.tsx` 文本引用（1,125 个唯一目标路径；其中除 `handoffs/` 与 `ptilo_ast/out/` 外共 **93** 行命中）。按风险从低到高建议清理顺序：

1. **P1 — 清理已失效注释与过期审计测试（低风险，不触碰运行时）**
   - 组件注释：`PtiloShaftRankControls.tsx:9`、`PtiloSearchHistoryAdapters.tsx:11`、`PtiloSearchBoardAdapters.tsx:9` 中仍写着“reuses `.gen.tsx`”或“does not modify `.gen.tsx`”。
   - Lane G 审计文件：`nsh/migration/ptilo_ast/lanes/G/{rule_samples.ts,BaselineAuditApp.tsx,BaselineAudit.test.tsx,HANDOFF.md}`。
2. **P2 — 归档或清理 `ptilo_ast/out/` 历史快照（中低风险，需确认是否还复跑 AST 生成）**
   - `bulk-coverage.jsonl`（19,035 处引用）、`nsh-files.log`（373 处）、`agent-files.json`（372 处）、`page-ir.json`（362 处）、`coverage.jsonl`（57 处）。
3. **P3 — 收敛 `ptilo_ast/` 生成器脚本（中风险，由 coordinator 统一拍板）**
   - 若确认不再重新生成 `.gen.tsx`，再归档/更新 `detail_codegen.dart`、`bulk_emit.py`、`paths.dart`、`check_targets.py`、`README.md`、`AGENT_TASKS.md`。
4. **保持不动（勿清理）**
   - `catalog.gen.ts` / `search.gen.ts` 及其合法引用（`Nsh55LocalRankingContract.test.ts`、`Nsh49TimelineCursor.test.ts`、`booruCrossSourceContract.test.ts`、`PtiloSearchSmartRouter.ts`、`rpc_catalog.py`、`paths.dart`）。
   - `nsh/migration/handoffs/` 历史记录（append-only，如 `20261228-r62_nsh60-retire-gen-ts.md`）。

## 涉及改动文件

- `nsh/migration/handoffs/20261229-r87_hel-nsh59-gen-scan.md`（新建本交接单）

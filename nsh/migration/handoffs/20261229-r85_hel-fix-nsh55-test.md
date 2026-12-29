# V29-R85-HEL-FIX-NSH55-TEST

- **时间**: 2026-12-29
- **执行**: Helium (`--neon-limited`)
- **任务**: 修复宿主实测 `nsh test Nsh55LocalRankingContract.test.ts` 的构建失败：`nsh has no module 'node:assert/strict'`
- **改动范围**: 仅修改 `nsh/workbench/Nsh55LocalRankingContract.test.ts`（524 行），未改任何源码、`vendor/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `git commit`。

## 修改摘要

参考 `nsh/workbench/Nsh50GestureContract.test.ts`：

1. **移除全部 `node:*` 导入**：删除 `node:assert/strict`、`node:fs`、`node:path`、`node:test`、`node:url`。
2. **迁移测试框架与断言**：改为 `import { expect, test } from "nsh/test";`，将 `assert.deepEqual` / `assert.equal` / `assert.ok` 全部替换为 `expect(...).toEqual(...)` / `expect(...).toBe(...)`。
3. **移除运行时 `fs` 读取 `catalog.gen.ts`**：参考 `Nsh50GestureContract.test.ts` 内联 `RUST_BUILTIN_GESTURE_IDS` 的写法，内联 `EXPECTED_CATALOG_METHODS`（8 个 `local_ranking.*` 方法，已核对 `nsh/workbench/src/ptilo/catalog.gen.ts` 第 169–176 行），并通过 `import type { RpcMethod } from "./src/ptilo/catalog.gen";` + `satisfies readonly RpcMethod[]` 在编译期约束（零运行时 `venire-ptilo-native` 依赖）。
4. **对齐导入路径**：相对导入去掉 `.ts` 后缀，与 `Nsh50GestureContract.test.ts` 保持一致。
5. **保留全部 6 个测试用例与断言语义**：
   - `NSH-55 Slice1 #1`: `LOCAL_RANKING_RPC` vs `catalog.gen.ts` 漂移快照
   - `NSH-55 Slice1 #2`: 13 键 canonical config 分区、默认值、normalize、patch 与 step
   - `NSH-55 Slice1 #3`: run-control 状态机、`autoResume` 矩阵与退避计算
   - `NSH-55 Slice1 #4`: 7 组高级设置边界、校验与 Rust 投影
   - `NSH-55 Slice1 #5`: 预设 CRUD、`rawJsonExtra` 保留与 export/import schema v1
   - `NSH-55 Slice1 #6`: 分页节流守卫与 footer 状态契约

## 验证结果

- **`/Users/glow/.local/zeron-cli/zeron status`**: `Engine: running (pid 695)`、`Auth: signed in`、`IPC: not listening on 127.0.0.1:27654`。
- **`/Users/glow/.nsh/bin/nsh test Nsh55LocalRankingContract.test.ts`**: **沙箱拦截**（`exit_code: 126`, `Operation not permitted`），**待宿主复跑**。
- **静态核对（已通过）**：
  - `grep -n '^import ' nsh/workbench/Nsh55LocalRankingContract.test.ts`：仅 `nsh/test`、`import type { RpcMethod }` 及 4 个 `PtiloLocalRanking*` 模块，无任何 `node:*` 导入（第 13、76 行 `node:` 仅出现在注释说明中）。
  - `grep -n '"local_ranking\.' nsh/workbench/src/ptilo/catalog.gen.ts`：第 169–176 行共 8 项，与 `EXPECTED_CATALOG_METHODS` 一一对应。
  - `wc -l nsh/workbench/Nsh55LocalRankingContract.test.ts`：524 行。
  - `git status --short nsh/workbench/Nsh55LocalRankingContract.test.ts`：`?? nsh/workbench/Nsh55LocalRankingContract.test.ts`（该文件为未跟踪新文件，未触发其他文件变更）。

## 待宿主复跑

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
/Users/glow/.nsh/bin/nsh test Nsh55LocalRankingContract.test.ts
```

（无需写 `done_queue.jsonl`。）

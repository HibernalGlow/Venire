# V29-R106-HEL-FIX-SKWIR-LAUNCH：迁移 `skwirReaderBridge.test.ts` 与 `readerLaunch.test.ts` 为纯 `nsh/test`

- **日期**：2026-12-30（本地时间 2026-12-29）
- **承接**：`nsh/migration/handoffs/20261230-r104_hel-node-scan.md`
- **范围**：仅修改以下 2 个测试文件并写入本 handoff；**未修改任何源码**，**未执行 `git commit`**，**未写入 `/Volumes/BOX`**，**未跑 `cargo build/check/test` 或 `nsh build/check`**，未写 `done_queue.jsonl`。

## 一、改动明细

### 1. `nsh/workbench/src/skwirReaderBridge.test.ts`
- 移除 `bun:test`、`node:fs`、`node:path` 导入，改为纯 `import { expect, test } from "nsh/test";`。
- 扁平化全部 3 个 `describe(...)` 块为顶层 `test(...)`（共保留 **10** 条纯内存状态机与函数单测）：
  - `resolveSkwirEntryClickAction`（4 条；原 `siblings` 常量提升为模块级 `ENTRY_CLICK_SIBLINGS`）
  - `SkwirReaderSessionController` 主链路与返回上下文（4 条）
  - `SkwirReaderSessionController` 边界与元数据完整性（2 条）
- 移除末尾依赖 `readFileSync` / `join` / `import.meta.dir` 的 `Android / Ptilo zero-Skwir isolation guard` 源码正则扫描块，改为注释说明移交 CI/静态检查脚本（校验 `skwirOpenContract.ts`、`skwirReaderBridge.ts` 不含 `venire-skwir-native`、`nsh-platform-macos`、`nsh` 导入及 `dlopen|dlsym`）。

### 2. `nsh/workbench/src/ptilo/readerLaunch.test.ts`
- 第 1 行 `import { expect, test } from "bun:test";` 改为 `import { expect, test } from "nsh/test";`。
- 其余 7 条顶层 `test(...)` 用例本身无 `describe(...)` 与 `node:*` 导入，保持原样。

## 二、静态自检结果

- 2 个修改文件均仅保留 `import { expect, test } from "nsh/test";`，零 `bun:test`、零 `node:*` 导入、零 `describe(...)`、零 `readFileSync`/`join`/`import.meta.dir` 调用。
- 因宿主机 `/Volumes/BOX` 空间不足（仅剩 4.9Mi），按约束未执行 `nsh test` / `nsh check` / `cargo` 构建，待磁盘空间恢复或 CI 环境执行单测回归。

## 三、后续建议

- 由 CI / `nsh/scripts/` 静态检查脚本承接 `skwirOpenContract.ts` 与 `skwirReaderBridge.ts` 的 zero-Skwir 隔离正则校验。
- `20261230-r104_hel-node-scan.md` 中其余 2 个含 `node:*` 的测试文件（`waterfall_custom_ui_contract.test.ts`、`booruCrossSourceContract.test.ts`）按原批次继续处理。

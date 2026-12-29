# V28-R66-HEL-FIX-BOORU-WF-TS — 机械 TS 类型修复交接

- **日期**: 2026-12-29
- **范围**: `nsh/workbench/search/booruCrossSourceContract.test.ts`（48 处 TS 报错）与 `nsh/workbench/src/waterfall_custom_ui_contract.test.ts`（48 处 TS 报错），合计 96 处报错。
- **参照基线**: `/tmp/nsh_check_0808.json`（总计 250 errors）。
- **状态**: 代码修复已完成（不 `git commit`），**待宿主复跑 `nsh check --offline`（及 `bun test`）确认清零**。

## 根因分析

从 `/tmp/nsh_check_0808.json` 提取全部 96 条报错后，确认两个测试文件自身无需改动，全部报错均源于环境声明文件 `nsh/workbench/src/test_env_shims.d.ts` 缺失以下 3 个成员签名：

1. `search/booruCrossSourceContract.test.ts`（48 处）：
   - `TS2305 L3:10`: `Module '"node:path"' has no exported member 'resolve'.`（1 处）
   - `TS2339`: `Property 'toContain' does not exist on type 'BunExpectation'.`（47 处）
2. `src/waterfall_custom_ui_contract.test.ts`（48 处）：
   - `TS2339`: `Property 'toContain' does not exist on type 'BunExpectation'.`（44 处）
   - `TS2339`: `Property 'toBeGreaterThanOrEqual' does not exist on type 'BunExpectation'.`（4 处）

## 修改内容

- `nsh/workbench/src/test_env_shims.d.ts`：
  - 在 `declare module "node:path"` 新增 `export function resolve(...paths: string[]): string;`
  - 在 `declare module "bun:test"` 的 `BunExpectation` 接口新增：
    - `toContain(expected: unknown): void;`
    - `toBeGreaterThanOrEqual(expected: number): void;`

未修改 `vendor/`，未修改两个测试文件本体，未执行 `git commit`。

## 验证状态

- 沙箱环境中 `bun` 未在 `PATH`（退出码 127：`bun: command not found`），且 `nsh check --offline` 触发客户端超时（`CLIENT_TIMEOUT`）。
- 无法在本轮完成端到端类型复检，因此不标为 `VERIFIED`。
- 待宿主执行：
  1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline --json`（确认上述 2 个文件 96 处报错及 `test_env_shims.d.ts` 均为 0）
  2. `bun test nsh/workbench/search/booruCrossSourceContract.test.ts nsh/workbench/src/waterfall_custom_ui_contract.test.ts`

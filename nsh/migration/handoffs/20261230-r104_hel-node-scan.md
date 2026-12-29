# V29-R104-HEL-NODE-SCAN：`nsh/workbench/` 测试 `node:` 导入只读扫描

- **日期**：2026-12-30（本地时间 2026-12-29）
- **范围**：`nsh/workbench/**/*.test.ts*`（排除 `node_modules`），只读扫描，**未修改任何源码**，**未执行 `git commit`**，**未写入 `/Volumes/BOX`**。
- **统计**：共发现 **185** 个 `*.test.ts*` 文件；明确跳过 **4** 个在改文件；实际扫描 **181** 个文件。
  - 真实 `node:*`（及裸 Node 内置模块）导入：**3 个文件（6 条 `node:` 导入行，均同时使用 `bun:test`）**
  - 仅使用 `bun:test`、无 `node:*` 导入（顺带检出）：**1 个文件**（`src/ptilo/readerLaunch.test.ts`）
  - 注释/类型标注中的字面量 `node:` 误报：**14 个文件**（均为合规文档说明或 `node: unknown` 类型参数）

## 一、明确跳过的 4 个在改文件

1. `nsh/workbench/Nsh56SearchDialectContract.test.ts`
2. `nsh/workbench/Nsh63SkwirReaderBridge.test.ts`
3. `nsh/workbench/Nsh66MasonryStyleContract.test.ts`
4. `nsh/workbench/Nsh67DynamicColorContract.test.ts`

## 二、真实命中清单与纯 `nsh/test` 替换方案

### 1. `nsh/workbench/search/booruCrossSourceContract.test.ts`

- **命中行号**：
  - `L1`：`import { describe, expect, test } from "bun:test";`
  - `L2`：`import { readFileSync } from "node:fs";`
  - `L3`：`import { resolve } from "node:path";`
- **`node:` 实际用途**：通过 `REPO_ROOT = resolve(import.meta.dir, "../../..")` + `readFileSync` 读取 8 个源码文件做字符串/结构体契约断言：
  - `core/venire_source_core/src/source_driver.rs`
  - `core/venire_source_core/src/virtual_book.rs`
  - `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/mod.rs`
  - `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts`
  - `nsh/workbench/search/searchBackend.ts`
  - `nsh/workbench/src/ptiloBackend.ts`
  - `nsh/packages/site-shell/src/ptilo_bridge_client.ts`
  - `nsh/workbench/src/ptilo/catalog.gen.ts`
- **推荐纯 `nsh/test` 替换方案**：
  1. 将 `import { describe, expect, test } from "bun:test"` 改为 `import { expect, test } from "nsh/test"`，去掉 `describe(...)` 包裹并扁平化为 `test("V28-R63-NSH47 ...", () => { ... })`。
  2. 移除 `node:fs`、`node:path`、`import.meta.dir` 与 `readRepoFile()`。
  3. **拆分处理**：
     - 对纯函数逻辑测试（`normalizeBooruSourceKey`、`canonicalBooruArtworkId`、`isExternalRatingR18`）直接保留为纯 `nsh/test` 断言；
     - 对读取 Rust/TS 源码文本的契约断言，改为以下二选一：
       - **首选**：抽离为纯 TS/TypeScript 类型与导出常量契约检查（例如直接导入 `search_tokens.ts`、`catalog.gen.ts` 的导出对象或运行时函数做行为断言，避免读源码文本）；
       - **若确需保留源码文本校验**：迁至独立的 `scripts/` 或 Rust 侧/CI 静态检查脚本，不留在 `*.test.ts*` 中。

### 2. `nsh/workbench/src/skwirReaderBridge.test.ts`

- **命中行号**：
  - `L1`：`import { describe, expect, test } from "bun:test";`
  - `L2`：`import { readFileSync } from "node:fs";`
  - `L3`：`import { join } from "node:path";`
- **`node:` 实际用途**：仅用于最后一个测试块 `Android / Ptilo zero-Skwir isolation guard`（读取同目录 `skwirOpenContract.ts` 和 `skwirReaderBridge.ts` 源码文本，正则检查不含 `venire-skwir-native` / `nsh-platform-macos` / `nsh` / `dlopen|dlsym`）。其余全部业务用例均为纯内存状态机与函数测试。
- **推荐纯 `nsh/test` 替换方案**：
  1. 移除 `node:fs` 与 `node:path` 导入，将 `bun:test` 改为 `import { expect, test } from "nsh/test"`（去掉 `describe(...)` 包裹）。
  2. 直接保留全部 `resolveSkwirEntryClickAction`、`SkwirReaderSessionController`、`resolveReturnRestorePlan`、`stepBookNavigation`、`buildRossiReaderPages` 等纯逻辑单测（无需文件系统）。
  3. 将 `zero-Skwir isolation guard` 正则扫描移出单测，交由 CI/lint 脚本（或 `nsh/scripts/` 静态检查脚本）执行。

### 3. `nsh/workbench/src/waterfall_custom_ui_contract.test.ts`

- **命中行号**：
  - `L7`：`import { describe, expect, test } from "bun:test";`
  - `L8`：`import { readFileSync } from "node:fs";`
  - `L9`：`import { join } from "node:path";`
- **`node:` 实际用途**：通过 `readNsh()` 读取 5 个源码/组件文件做 `toContain` / `not.toContain` 断言：
  - `workbench/pages/PtiloSettingsPage.tsx`
  - `packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`
  - `packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
  - `packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`
  - `packages/venire-ui/src/components/expressive/expressive_theme.tsx`
- **推荐纯 `nsh/test` 替换方案**：
  1. 移除 `node:fs` 与 `node:path` 导入，将 `bun:test` 改为 `import { expect, test } from "nsh/test"`（扁平化 `describe(...)`）。
  2. 直接保留基于已导入常量的纯 TS 断言：`FREYA_PTILO_DEFAULTS.cards` 默认值、`computeAdaptiveColumnCount` / `resolveWaterfallColumns` 断点计算、`VENIRE_EXPRESSIVE_SURFACES` 与 `VENIRE_ENERGY_SURFACES` 的 HEX 格式与对比度校验。
  3. 对 `PtiloMasonryGrid.tsx` / `PtiloOverlayArtworkCard.tsx` / `PtiloArtworkBadgeRow.tsx` / `expressive_theme.tsx` 的契约检查，优先改为直接导入导出常量（如 `PTILO_WATERFALL_MIN_WIDTH_DEFAULT` 等）或使用 `nsh/test` 组件渲染校验，去掉 `readFileSync`；源码级“禁硬编码鼠尾草绿”扫描交由独立静态检查脚本。

## 三、附注：顺带发现的关联项

- **仅 `bun:test`、无 `node:*` 导入**（建议后续迁纯 `nsh/test` 时一并处理）：
  - `nsh/workbench/src/ptilo/readerLaunch.test.ts`
- **已核实为误报（无需改动）**：以下 14 个文件仅在注释中声明 `zero node:* imports` 或包含类型注解 `node: unknown`：
  - `HexFixBatch1.test.tsx` (`L7`, `L58`)
  - `Nsh42MobileParity.test.ts` (`L14`)
  - `Nsh44CruxStateContract.test.ts` (`L16`)
  - `Nsh48WireVerify.test.ts` (`L6`)
  - `Nsh55LocalRankingContract.test.ts` (`L13`, `L76`)
  - `Nsh60CatalogBatch1.test.ts` (`L11`)
  - `Nsh68MotionTokensGuard.test.ts` (`L5`)
  - `Nsh72RossiMagnifier.test.ts` (`L6`)
  - `Nsh73UgoiraContract.test.ts` (`L4`)
  - `Nsh76MeAuthState.test.ts` (`L14`)
  - `Nsh77TopbarUnify.test.ts` (`L10`)
  - `Nsh78SearchThemeContract.test.ts` (`L10`)
  - `Nsh79FollowingBar.test.ts` (`L10`)
  - `src/downloadStorageAdapter.test.ts` (`L3`)

## 四、建议后续批次顺序

1. **低风险优先**：`src/skwirReaderBridge.test.ts`（90%+ 已是纯逻辑，只需剥离末尾 1 条 isolation guard 正则）。
2. **中风险**：`src/waterfall_custom_ui_contract.test.ts`（保留默认值与色彩对比度断言，源码级 grep 剥离到静态脚本或改为常量导入）。
3. **跨仓契约**：`search/booruCrossSourceContract.test.ts`（跨 `core/`、`vendor/ptilo/` 与 `nsh/`，建议拆出纯函数单测并把跨语言源码断言迁到静态检查脚本）。

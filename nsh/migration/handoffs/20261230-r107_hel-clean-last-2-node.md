# V29-R107-HEL-CLEAN-LAST-2-NODE：清理最后 2 个含 `node:*` 的测试文件

- **日期**：2026-12-30（本地时间 2026-12-29）
- **承接**：`nsh/migration/handoffs/20261230-r104_hel-node-scan.md`
- **环境约束**：宿主机清理 `/Volumes/BOX` 期间**未执行**任何 `cargo build/check/test` 或 `nsh build/check`，**未执行** `git commit`，**未修改**任何源码、`vendor/` 或共享热点（`theme.json` / `venire-ui/src/index.ts` / `ledger/`），未写 `done_queue.jsonl`。

## 一、改动文件清单

1. `nsh/workbench/search/booruCrossSourceContract.test.ts`
   - 移除 `bun:test`、`node:fs`、`node:path`、`REPO_ROOT`（`import.meta.dir`）、`readRepoFile`、`extractStructBlock`。
   - 改为 `import { expect, test } from "nsh/test";`，扁平化原 `describe("V28-R63-NSH47 Booru cross-source field contract", ...)`。
   - **保留纯逻辑单测**（1 条）：
     - `V28-R63-NSH47 canonical helper normalization handles Yande.re, Konachan, and R18 aliases`（覆盖 `normalizeBooruSourceKey`、`canonicalBooruArtworkId`、`isExternalRatingR18`）。
   - **移交 CI 的源码文本扫描块（已转为注释）**：5 项跨仓源码/结构体/漂移检查，涉及 8 个源文件：
     - `core/venire_source_core/src/source_driver.rs`
     - `core/venire_source_core/src/virtual_book.rs`
     - `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/mod.rs`
     - `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts`
     - `nsh/workbench/search/searchBackend.ts`
     - `nsh/workbench/src/ptiloBackend.ts`
     - `nsh/packages/site-shell/src/ptilo_bridge_client.ts`
     - `nsh/workbench/src/ptilo/catalog.gen.ts`

2. `nsh/workbench/src/waterfall_custom_ui_contract.test.ts`
   - 移除 `bun:test`、`node:fs`、`node:path`、`REPO_NSH_ROOT`（`import.meta.dir`）、`readNsh`。
   - 改为 `import { expect, test } from "nsh/test";`，扁平化原 `describe("NSH-66 R62: Waterfall Custom UI & freya_defaults.ts wiring", ...)`。
   - **保留纯逻辑与常量单测**（3 条）：
     - `NSH-66 R62: FREYA_PTILO_DEFAULTS.cards canonical defaults match expected values`
     - `NSH-66 R62: adaptive column breakpoints and min-width bucketing with Freya defaults`
     - `NSH-66 R62: theme surface matrix dark / light / Energy hex & contrast checks`
   - **移交 CI 的源码文本扫描块（已转为注释）**：5 个组件/主题文件的子串与禁硬编码色值扫描：
     - `workbench/pages/PtiloSettingsPage.tsx`
     - `packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`
     - `packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
     - `packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`
     - `packages/venire-ui/src/components/expressive/expressive_theme.tsx`

## 二、自检结果

- 仅针对上述 2 个改动文件执行静态正则核验（`bun:test|node:|readFileSync|import\.meta\.dir|\bdescribe\(`）：**0 命中**。
- 未运行全仓扫描；未执行构建/测试命令（待 `/Volumes/BOX` 清理完成后统一补跑 `nsh test`）。

# V29-R183-HEL-PORT-SRC-CREATOR Handoff

- **源真源**：`flutter/packages/venire_source_contracts/lib/src/creator_catalog.dart`（及所引用的 `source_models.dart` 子集）
- **产物文件**：
  - `nsh/workbench/src/flutter_parity/venire_source_contracts/creator_catalog.ts`（291 行，<=580）
  - `nsh/workbench/src/flutter_parity/venire_source_contracts/source_models.ts`（416 行，<=580）
- **1:1 同名导出**：
  - `CreatorRef`（`providerId`/`service`/`creatorId`/`pairKey`/`equals`/`hashCode`/`toString`）
  - `CreatorCatalogSort`（+ `CreatorCatalogSortLabel`）
  - `CreatorWorkFilter`（+ `CreatorWorkFilterLabel`）
  - `CreatorQuery`（`copyWith`）
  - `CreatorSummary`（`effectiveName`）
  - `CreatorPage`
  - `CreatorProfile`（`effectiveName`）
  - `CreatorWorksPage`
  - `CreatorWorkSearchCapability`
  - `CreatorCatalogCapability`（`Stream` 映射为 `AsyncIterable`）
  - 依赖模型（`source_models.ts` 并经 `creator_catalog.ts` re-export）：`CreatorArchiveService`、`MediaWork`、`SourceCreatorTag`、`SourceCreatorLink`、`SourceCreatorAnnouncement` 及 `MediaWork` 所需辅助 enum/class。
- **合规**：纯 TypeScript、零 stub/no-op、未碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。

## 验证命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`（Engine running, pid 695, synced）
- `wc -l src/flutter_parity/venire_source_contracts/source_models.ts src/flutter_parity/venire_source_contracts/creator_catalog.ts && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 ./node_modules/.bin/tsc --noEmit` → `exit_code=127`（`./node_modules/.bin/tsc: No such file or directory`；`source_models.ts`=416 行，`creator_catalog.ts`=291 行）
- `which tsc npx node /Users/glow/.nsh/bin/nsh` + `ls -la .../nsh/node_modules/.bin/tsc` → `exit_code=0`（均未在当前 sandbox PATH 中）
- `ls -la /Users/glow/.local/share/mise/shims /opt/homebrew/bin /Users/glow/.nsh/bin` → `exit_code=0`（`mise/shims` 与 `.nsh/bin` sandbox `Operation not permitted`，`/opt/homebrew/bin/bun` 可用）
- `/opt/homebrew/bin/bun -e "<behavioral assertions>"` → `exit_code=0`（`OK: all creator_catalog parity assertions passed`）

# NSH-78 举一反三 Batch 1：硬编码橄榄绿/青色 Hex 动态主题化修复

- **Task ID**: `V29-R97-HEL-HEX-FIX-BATCH1`
- **Date**: 2026-12-29 (handoff filename: `20261230-r97_hel-hex-fix-batch1.md`)
- **Upstream Spec**: `nsh/migration/handoffs/20261230-r95_hel-hex-sweep-spec.md`
- **Scope**: 修复清单排名前 2 的 P0 非避让文件，严格排除 `PtiloSearchBoardView.tsx` 及 `NSH-76/77/79/80` 在改文件。
- **Git**: 未执行 `git commit`；未改动 `vendor/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未写 `done_queue.jsonl`。

---

## 1. 已修改文件与替换明细

| 优先级 | 文件 | 变更摘要 | 剩余 Hex |
| --- | --- | --- | --- |
| **P0** | `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadStorageTilesAdapter.tsx` | 接入 `useVenireExpressiveTheme()`（`import { useVenireExpressiveTheme } from "../expressive";`）；三个组件 `PtiloDownloadSelectableOptionTileAdapter`、`PtiloDownloadRootEntryTileAdapter`、`PtiloDownloadNomediaEntryTileAdapter` 的全部橄榄绿背景/前景/边框/胶囊/图标色改为 `theme().colors.*`（`primaryContainer`、`onPrimaryContainer`、`surfaceContainer`、`surfaceContainerHigh`、`surfaceContainerHighest`、`onSurface`、`onSurfaceVariant`、`primary`、`outline`、`outlineVariant`）；保留 `isDark?: () => boolean` 为可选兼容 prop 以不破坏既有调用方。 | 仅保留 2 组危险态语义红：`L129`（`#5A1A1A` / `#FADBD8`）与 `L134`（`#FFB4AB` / `#93000A`），待 `VenireResolvedColors` 补齐 `errorContainer` / `onErrorContainer` 后再收敛。 |
| **P0** | `nsh/workbench/src/PtiloExpressiveSlimRail.tsx` | 接入 `useVenireExpressiveTheme()`（按规格方案 B 保留迁移）；`railBg` / `railBorder` / `pillBg` / `activeBg` / `accent` / `iconIdle` / `iconActive` 全部改为 `c().surfaceContainerLow` / `outlineVariant` / `surfaceContainer` / `primaryContainer` / `primary` / `onSurfaceVariant` / `onPrimaryContainer`；保留 `isDark?: () => boolean` 为可选兼容 prop。 | **0 个 Hex 字面量**。 |

*说明*：`PtiloExpressiveSlimRail.tsx` 当前在 `nsh/packages/venire-ui/src` 与 `nsh/workbench` TS/TSX 源码中仍为 **0 外部引用**（仅自引用），本次按指令完成动态主题迁移；若总控后续确认废弃，可直接归档或删除。

---

## 2. 新增单测（遵守 `nsh/test` 约束）

- **文件**: `nsh/workbench/HexFixBatch1.test.tsx`
- **导入约束**: 仅使用 `import { expect, test } from "nsh/test";`，**零 `node:*` 导入**。
- **覆盖内容**:
  1. `formatDownloadRootKindBadge` 既有契约不变（`appDefault` / `androidSafTree` / `customDirectory`）。
  2. `ptiloSage` / `fuyunjian` / `energy` / 自定义青蓝 `#006A8E` 在 `dark` 与 `light` 模式下，`resolveVenireThemeColors` 返回的动态色角色不含硬编码死橄榄绿字面量。
  3. `PtiloDownloadSelectableOptionTileAdapter`、`PtiloDownloadRootEntryTileAdapter`、`PtiloDownloadNomediaEntryTileAdapter`、`PtiloExpressiveSlimRail` 在 `VenireExpressiveThemeProvider`（`ptiloSage` / `fuyunjian` / `energy` × `dark` / `light`）下均可正常渲染且样式树不含死橄榄绿字面量。

---

## 3. 验证结果与说明

- **Hex 残留扫描（`grep -nE "#[0-9a-fA-F]{3,8}"`）**:
  - `PtiloDownloadStorageTilesAdapter.tsx`: 仅 `L129`、`L134` 语义错误红（符合规格预期）。
  - `PtiloExpressiveSlimRail.tsx`: 0 命中。
- **引用核验（`grep` TS/TSX，排除 `node_modules` / `dist` / `.nsh`）**:
  - `PtiloDownloadStorageTilesAdapter.tsx` 外部引用：`nsh/workbench/Nsh48StorageHelpers.test.ts`（仅调用 `formatDownloadRootKindBadge`）。
  - `PtiloExpressiveSlimRail.tsx` 外部引用：0。
- **`nsh check --offline` / `nsh test`**:
  - 在当前客户端沙盒执行 `/Users/glow/.nsh/bin/nsh check --offline` 与 `/Users/glow/.nsh/bin/nsh test HexFixBatch1.test.tsx Nsh48StorageHelpers.test.ts` 均返回：
    `error run cargo metadata: No such file or directory (os error 2)`
  - 原因：当前沙盒 shell 中 `cargo` 不在 PATH 中（`mise` 位于 `/opt/homebrew/bin/mise`，`/Users/glow/.cargo/bin/cargo` 未找到）。
  - 建议在具备 Rust 工具链的宿主终端 / Zeron runner 执行：
    ```bash
    cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
    nsh check --offline && nsh test HexFixBatch1.test.tsx Nsh48StorageHelpers.test.ts
    ```
- **Git 工作区状态**:
  - 本任务改动文件：`M nsh/packages/venire-ui/src/components/downloads/PtiloDownloadStorageTilesAdapter.tsx`、`M nsh/workbench/src/PtiloExpressiveSlimRail.tsx`、`?? nsh/workbench/HexFixBatch1.test.tsx`、`?? nsh/migration/handoffs/20261230-r97_hel-hex-fix-batch1.md`。
  - 工作区存在其他并行任务的未提交改动（`reader-kit`、`VenireEnergyHaloDecorator.tsx`、`ext/venire-reader/src/lib.rs`），本次未触碰。

---

## 4. 下一步建议（Batch 2）

1. 在总控或 Wave A 后续批次继续处理 `20261230-r95_hel-hex-sweep-spec.md` 中 P2 的低冲突残留：`ptilo_download_storage_panel.tsx`（L599 `inverseSurface`）、`ptilo_cards.tsx`（7 处深绿任意 Hex）。
2. 若需彻底消除 `PtiloDownloadStorageTilesAdapter.tsx` 剩余的危险态语义红字面量，请总控在 `VenireResolvedColors` 中补齐 `errorContainer` / `onErrorContainer`（以及 `inverseSurface`）。

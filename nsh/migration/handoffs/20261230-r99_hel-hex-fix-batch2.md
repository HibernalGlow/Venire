# NSH-78 举一反三 Batch 2：硬编码橄榄绿/青色 Hex 动态主题化修复

- **Task ID**: `V29-R99-HEL-HEX-FIX-BATCH2`
- **Date**: 2026-12-29 (handoff filename: `20261230-r99_hel-hex-fix-batch2.md`)
- **Upstream Spec & Handoff**: `nsh/migration/handoffs/20261230-r95_hel-hex-sweep-spec.md`、`nsh/migration/handoffs/20261230-r97_hel-hex-fix-batch1.md`
- **Scope**: 避开 Batch 1 已改文件（`PtiloDownloadStorageTilesAdapter.tsx`、`PtiloExpressiveSlimRail.tsx`）、纯 Token 模块（P1）及 `NSH-76/77/78/79/80` 在改文件，修复排在接下来的 2 个 P2 低冲突组件文件。
- **Git**: 未执行 `git commit`；未改动 `vendor/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`。

---

## 1. 已修改文件与替换明细

| 优先级 | 文件 | 变更摘要 | 剩余橄榄绿/青色 Hex |
| --- | --- | --- | --- |
| **P2** | `nsh/packages/venire-ui/src/ptilo_cards.tsx` | 接入 `useVenireExpressiveTheme()`（`import { useVenireExpressiveTheme } from "./components/expressive";`）；`PtiloOverlayArtworkCard` 中 7 处深绿/青色硬编码 Hex 改为 `theme().colors.*`（`L72` `border-[#242A24]` → `outlineVariant`；`L76/L80` `bg-[#101410]` → `surfaceContainerLowest`；`L98` `bg-[#1E2520]` → `surfaceContainer`；`L111` `bg-[#222824]` → `surfaceContainerHigh`；`L122` `bg-[#1B2220]` → `surfaceContainer`；`L139` `text-[#5AD2B8]` → `tertiary`）。保留蓝高亮收藏/作者徽标及中性文字色。 | **0 个** |
| **P2** | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx` | 复用已接入的 `useVenireExpressiveTheme()`，将 `Tree__PtiloDownloadStoragePanelState__openMigrationWizard` 中 `L599` 的 `inverseSurface` 硬编码（`#E2E3D8` / `#2E312A`）替换为 `theme().colors.onSurface`。 | **0 个**（仅保留 `L78-79` 语义错误红 `errorContainer` / `onErrorContainer`） |

---

## 2. 验证状态

- 已通过 `grep` 核验两个目标文件中所有橄榄绿/青色硬编码 Hex 均已清零。
- 按本次指令直接修改目标文件并写完 handoff 结束，未跑全仓扫描、未执行 `git commit`。
- 如需补跑类型/测试校验，可在宿主终端执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  nsh check --offline
  ```

---

## 3. 后续 Batch 3 候选

- `nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx`（L131 `#81D4C2`，核实是否需随动态主题联动 `tertiary`）
- `nsh/workbench/WulfperlSkwirTabView.tsx`（L130 `#3AD17A`/`#0B8A42`、L344 `#00B853`，核实 Skwir 绿色识别色语义边界）

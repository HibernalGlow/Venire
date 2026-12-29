# V29-R108-HEL-FIX-9-TS-ERRORS — 修复 `nsh check --offline` 仅剩 9 条测试 TS 报错

- **时间**：2026-12-30（本地 2026-12-29）
- **任务**：`V29-R108-HEL-FIX-9-TS-ERRORS`（关联 `task-5409`）
- **范围**：仅修复 4 个测试文件 + 1 个 motion 函数签名，未改动其他无关文件、未触碰 `vendor/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`，未执行 `git commit`。

## 修改明细

1. **`nsh/workbench/HexFixBatch1.test.tsx`（第 160–161 行）**
   - 原报错：mock `VenireSidebarDestinationSpec` 缺少 `group`、`family`。
   - 修复：为 `recommend` 与 `search` 两条 mock 补齐 `group: "主要"`、`family: "blue"` / `"violet"`（对照 `VenireSidebar.tsx` 与 `VenireSidebarNavItem.tsx` 的 `EnergyFamilyName`）。

2. **`nsh/workbench/Nsh42MobileParity.test.ts`（第 53 行）**
   - 原报错：`switchWorkspace: async () => ({ ok: true })` 不满足 `WorkspaceRegistryPayload`。
   - 修复：对照 `ptiloBackend.ts` 的 `WorkspaceRegistryPayload` 补齐 `activeWorkspaceId: "ptilo"`、`workspaces: []`、`orderedWorkspaces: []`、`categoryOrder: []`、`hiddenSiteKeys: []`。

3. **`nsh/workbench/Nsh46LayoutBounds.test.ts`（第 512 行）**
   - 原报错：`interface NormalizedNovelPrefs` 缺少 index signature，无法直接赋给 `NovelLayoutPreferences`（`readonly [extra: string]: unknown`）。
   - 修复：改为 `preferences: { ...normalizeCorePrefs({ fontSize: 24, lineHeight: 1.8, horizontalMargin: 24 }) }`，通过对象展开生成具备隐式 index signature 的字面量对象类型，同时保持 `NormalizedNovelPrefs` 接口严格不变。

4. **`nsh/workbench/Nsh48WireVerify.test.ts`（第 470、474、484 行）**
   - 原报错：`state` 因 `phase: "ready" as const` 被收窄为字面量 `"ready"`，而 `reduceStoragePanelState` 返回 `StoragePanelState`（`phase: StoragePanelPhase`）。
   - 修复：从 `./src/downloadStorageAdapter` 引入 `type StoragePanelState`，并将 `let state` 显式标注为 `let state: StoragePanelState = { ... }`。

5. **`nsh/packages/venire-ui/src/components/tag_article_cards/PtiloTagArticleMotion.ts`（对应 `Nsh68MotionTokensGuard.test.ts:354,355`）**
   - 原报错：`PTILO_TAG_ARTICLE_MOTION` 使用 `as const`，导致 `evalArticleHoverLift` 的默认参数 `durationMs` 被推导为字面量 `180`，传 `0` 报错。
   - 修复：将签名显式标宽为 `durationMs: number = PTILO_TAG_ARTICLE_MOTION.hoverLift.durationMs`。

## 静态自检与约束核对

- 未导入任何 `node:*` 模块，测试仅使用 `nsh/test`（`expect`、`test`）。
- 遵守内盘 5.2Gi 空间约束：**未执行** `nsh test` / `cargo build` / 写入 `nsh/workbench/target`。
- 待宿主复跑 `nsh check --offline` 验证 9 条 TS 报错全部清零。
- 未执行 `git commit`，未写入 `done_queue.jsonl`。

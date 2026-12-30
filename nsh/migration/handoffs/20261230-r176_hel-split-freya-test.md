# Handoff: V29-R176-HEL-SPLIT-FREYA-TEST

- **日期**: 2026-12-30
- **任务**: 拆分 `nsh/workbench/FreyaSharedStore.test.tsx`（原 1060 行红线文件）
- **状态**: 已完成文件拆分，待宿主机 AGY 执行测试与提交

## 改动文件
1. `nsh/workbench/FreyaSharedStore.test.tsx`（保留前 7 个测试用例，约 560 行，移除不再使用的 `freyaSharedStoreHelpers` 导入）：
   - `dynamic color config persistence (useDynamicColor/themePreset/customSeedColor/amoledBlack)`
   - `resolveThemeSeedConfig all presets, priority, AMOLED & invalid hex boundaries`
   - `multi-workspace switching, session round-trip & sidebar/popover metadata`
   - `hydrate & switchActiveWorkspace resilience on backend failures and ptiloAccount stripping`
   - `Tab, mobile Dock, TopBar & site-scoped Dock layout normalization rules`
   - `all-hidden tabs fallback to recommend & resolveTopBarTabs fallback`
   - `resolveMobileDockTabs hides wulfperl by default and overrides historical config when includeWulfperl=false`
2. `nsh/workbench/FreyaSharedStore.extra.test.tsx`（新增，内聚拆出后 8 个测试用例及本地 mock 辅助函数，约 565 行）：
   - `layout, detail & browsing getters handle JSON strings and malformed values safely`
   - `appearance.shape* getters/setters round-trip, clamping & reset`
   - `cards.* density & layout getters/setters round-trip, legacy grid compat & clamping`
   - `cross-workspace persistence keeps global shape/cards while hiding mobile wulfperl and isolating siteDockLayouts`
   - `R36 edge cases: offline workspace fallback, nested JSON/CSV decoding, customizer import sanitization & account stripping`
   - `R39 freya_defaults alignment: IN_TOP_BAR bubble, cardAspectMode, fixedHeroShape, dockProfiles, following moduleOrder & cross-site pruning`
   - `R42 legacy config key migration: flat topBar, dock/shape/cards aliases & mobile wulfperl stays hidden`
   - `R43 freyaSharedStoreHelpers pure unit tests: KV helpers, clamping, hex normalization & import parser`

## 约束自检
- 原有全部 `expect` 断言 100% 完整保留，无删减、无改动。
- 零 `node:*`、零 `expect.objectContaining`。
- 主/子测试文件独立运行，无互相导入避免测试重复注册。
- 未改动 `vendor/`、共享热点、`NSH-88` 或 `done_queue.jsonl`。
- 遵循零编译约束，未运行 `run_command`/`grep_search`/`list_dir`。

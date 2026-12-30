# 20261230-r177_hel-split-cust-rty Handoff

- **Task**: `V29-R177-HEL-SPLIT-CUST-RTY`（P0 唯一剩余 >900 行测试拆分）
- **Status**: DONE（待宿主机 AGY 兜底类型检查与测试运行）
- **Scope**: 仅修改/新增以下 3 个文件，未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码或 `done_queue.jsonl`。

## 拆分明细
- **`nsh/workbench/GlobalCustomizersContract.test.tsx`**（~430 行，目标 <=500）
  - 保留前 4 条核心契约测试：
    1. `all 4 customizer key namespaces are strictly disjoint`
    2. `unified round-trip serialization & deserialization across top_bar, dock, shape, card_density`
    3. `invalid JSON, illegal enum values, and out-of-range clamping fall back safely`
    4. `version compatibility: legacy payloads without version & extra unknown keys preserve valid fields`
  - 移除未使用的 `clearTopBarPageOverride` / `FREYA_PTILO_DEFAULTS` / `freyaStoreResets` 导入。
- **`nsh/workbench/GlobalCustomizersContract.extra.test.tsx`**（新增，~450 行）
  - 完整迁入后 5 条独立测试（零 `node:*`、所有 `expect` 断言原样保留）：
    5. `one-click reset restores defaults per contract without disturbing sibling contracts`
    6. `re-hydration round-trip across two freyaSharedStore instances with mobile wulfperl hidden`
    7. `exportCustomizersSnapshot & importCustomizersSnapshot support v1 JSON round-trip, legacy v0 migration, clamping & account stripping`
    8. `R40 pure reset helpers: single-site layout reset & global appearance reset round-trip`
    9. `R41 boundary assertions: site vs global reset isolation & default palette/radius/spacing sanity (no NaN/negative)`
  - 内联精简 `createUnifiedStore` 供第 5 条测试自洽运行，原文件无任何 `export` 可破坏。

## 验证清单（交由宿主机 AGY）
- [ ] `nsh test nsh/workbench/GlobalCustomizersContract.test.tsx`
- [ ] `nsh test nsh/workbench/GlobalCustomizersContract.extra.test.tsx`
- [ ] 确认两文件行数均 <=500 且无 `node:*` / 类型告警

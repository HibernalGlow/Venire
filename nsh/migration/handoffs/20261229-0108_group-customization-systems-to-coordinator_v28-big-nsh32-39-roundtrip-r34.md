# Handoff: V28-BIG-NSH32-39-ROUNDTRIP-R34（`NSH-32` / `NSH-39` 全往返与跨工作区持久化测试）

- **From**: `@group-customization-systems`
- **To**: `@coordinator`
- **Tasks**: `NSH-32`（共享 `~/.freya/` store） + `NSH-39`（4 套自定义系统全往返）
- **Date**: `2026-12-29`
- **Status**: `PARTIAL`（测试套件与静态校验完成；沙箱无 `nsh` 可执行文件权限，需宿主机/Zeron 跑 `nsh check --offline` 与 `nsh test --offline --target macos --headless`）

## 1. 改动文件（未触碰热点文件、未提交）

- `nsh/workbench/FreyaSharedStore.test.tsx`
- `nsh/workbench/GlobalCustomizersContract.test.tsx`
- `nsh/migration/handoffs/20261229-0108_group-customization-systems-to-coordinator_v28-big-nsh32-39-roundtrip-r34.md`（本文件）

**未触碰**：`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。无 `git commit`。

## 2. 本轮新增测试覆盖

1. **`FreyaSharedStore.test.tsx`**
   - 新增用例：`"cross-workspace persistence keeps global shape/cards while hiding mobile wulfperl and isolating siteDockLayouts"`
     - 覆盖 `appearance.shape*` 与 `cards.*` 在 `ptilo → wallhaven → ptilo` 跨工作区切换中的全局持久化；
     - 覆盖 `siteDockLayouts` 按工作区隔离；
     - 覆盖历史配置含 `"wulfperl"` 时，默认移动端 `resolveMobileDockTabs(ws)` / `resolveMobileDockTabs(ws, false)` 在 `ptilo` 与非 `ptilo` 工作区均严格隐藏 `wulfperl`。
2. **`GlobalCustomizersContract.test.tsx`**
   - 新增用例：`"re-hydration round-trip across two freyaSharedStore instances with mobile wulfperl hidden"`
     - 通过双实例（`storeA` 写入 → 共享快照 → 全新 `storeB.hydrate()` 读回）验证 `top_bar`、`shape*`、全部 7 个 `cards.*` 字段及移动端默认隐藏 `wulfperl` 的完整往返一致性。

## 3. 验证命令与结果

- 静态扫描与括号平衡校验见回报输出。
- 宿主机 / Zeron 待跑：`nsh check --offline && nsh test --offline --target macos --headless FreyaSharedStore.test.tsx GlobalCustomizersContract.test.tsx`。

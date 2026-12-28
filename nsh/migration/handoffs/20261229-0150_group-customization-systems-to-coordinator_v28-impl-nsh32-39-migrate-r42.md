# V28-IMPL-NSH32-39-MIGRATE-R42 Handoff（旧版本配置键迁移兼容）

- **时间**: 2026-12-29 01:50
- **任务包**: `V28-IMPL-NSH32-39-MIGRATE-R42`（`NSH-32` / `NSH-39` 实作）
- **约束遵守**: 未执行 `git commit`；未修改 `App.tsx` 或其他热点共享文件；严格保留 `resolveMobileDockTabs(..., includeWulfperl = false)` 与 `importCustomizersSnapshot` 返回结构 `{ migratedFromVersion, appliedKeys }` 100% 兼容。

## 1. 增强的旧版本迁移兼容（`nsh/workbench/src/freyaSharedStore.ts`）

在 `importCustomizersSnapshot` 中补齐 5 处 legacy 别名与扁平结构兼容：
1. **扁平 `topBar` 结构**：当 `topBar` 缺失 `default` 子对象时，直接将 `topBar` 自身作为 `default` 解析，避免旧版扁平配置静默丢失。
2. **`dock` 旧键别名**：支持 `dock.tabOrder` → `navigation.mobileDockTabOrder`、`dock.hiddenTabs` → `navigation.mobileDockHiddenTabs`、`dock.mobileDockLabelMode` → `navigation.mobileDockLabelMode`。
3. **`shape` 旧键别名**：支持 `shape.enabled` → `appearance.shapeMorphEnabled`、`shape.intervalSeconds` → `appearance.shapeRandomIntervalSeconds`（仍钳制 `[5, 300]`）。
4. **`cards` 旧键别名**：新增 `cards.minWidthDp` → `cards.cardMinWidthDp`（仍钳制 `[140, 320]`）。
5. **敏感信息剥离与移动端契约**：导入前剥离 `ptiloAccount`，且 `resolveMobileDockTabs()` 默认仍过滤 `wulfperl`。

## 2. 新增单测：`nsh/workbench/FreyaSharedStore.test.tsx`

- 新增用例：`R42 legacy config key migration: flat topBar, dock/shape/cards aliases & mobile wulfperl stays hidden`
  - 覆盖无 `schemaVersion` 的 legacy v0 载荷、扁平 `topBar`、`IN_TOP_BAR`、`dock` 旧键别名、`shape.enabled`/`intervalSeconds`/`fixedHeroShape` 钳制与别名、`cards.feedLayoutMode: "grid"`/`cardAspectMode`/`minWidthDp` 迁移钳制、`ptiloAccount` 剥离及移动端隐藏 `wulfperl`。

## 3. 待宿主机 / Zeron 执行命令

```bash
nsh check --offline && nsh test --offline --target macos --headless FreyaSharedStore.test.tsx GlobalCustomizersContract.test.tsx
```

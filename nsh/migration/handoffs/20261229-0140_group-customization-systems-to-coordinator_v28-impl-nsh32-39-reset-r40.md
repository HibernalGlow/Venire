# V28-IMPL-NSH32-39-RESET-R40 Handoff（单站点布局重置 / 全局外观重置纯辅助方法）

- **时间**: 2026-12-29 01:40
- **任务包**: `V28-IMPL-NSH32-39-RESET-R40`（`NSH-32` / `NSH-39` 实作）
- **约束遵守**: 未执行 `git commit`；未修改 `App.tsx` 及其他热点共享文件；严格保留 `resolveMobileDockTabs(..., includeWulfperl = false)`（L700）。

## 1. 新增纯辅助模块：`nsh/workbench/src/freyaStoreResets.ts`

遵循 R36 减重方向，独立抽离为零副作用纯辅助模块，不继续膨胀 `freyaSharedStore.ts`：
- `buildSiteLayoutResetPatch(rawSiteDockLayouts, workspaceId)`：
  - 返回 `{ changed, clearedWorkspaceId, siteDockLayouts }`，仅删除目标非 `ptilo` 站点覆写项。
  - 不修改入参对象，保留其余兄弟站点覆写，剥离任何混入的 `ptiloAccount`。
  - 空 ID、`"ptilo"`、不存在的站点或损坏 JSON 字符串均安全 no-op（`changed: false`）。
- `buildGlobalAppearanceResetEntries()`：
  - 返回 15 项 `{ key, value }`（6 个主题/外观键 + 9 个 `appearance.shape*` 键），全部回到 `FREYA_PTILO_DEFAULTS` 与 `DEFAULT_VENIRE_SHAPE_CONFIG`。
  - 全部以 `appearance.` 开头，不触碰 `navigation.*`、`cards.*`、`detail.*`、`siteDockLayouts` 或 `ptiloAccount`。

## 2. 新增往返单测：`nsh/workbench/GlobalCustomizersContract.test.tsx`

- 新增用例：`R40 pure reset helpers: single-site layout reset & global appearance reset round-trip`（文件现 807 行）
  - 验证 `buildSiteLayoutResetPatch` 的隔离删除、入参不可变、`ptiloAccount` 剥离及空/`ptilo`/未知站点/损坏 JSON no-op。
  - 通过 `freyaSharedStore` 完成端到端往返：脏写 `appearance.*`、`shape*`、`cards.*`、`siteDockLayouts`（`wallhaven` + `danbooru`）后：
    1. 执行单站点重置 `wallhaven`，确认 `wallhaven` 被移除而 `danbooru`、全局 `appearance.*`、`cards.*` 保持不变，且移动端仍默认隐藏 `wulfperl`。
    2. 执行全局外观重置（15 项 `appearance.*`），确认主题与 9 个 `shape*` 键全部回到默认值，而 `cards.*`、`danbooru` 覆写与移动端隐藏 `wulfperl` 契约不受影响。

## 3. 待宿主机 / Zeron 执行命令

```bash
nsh check --offline && nsh test --offline --target macos --headless GlobalCustomizersContract.test.tsx FreyaSharedStore.test.tsx
```

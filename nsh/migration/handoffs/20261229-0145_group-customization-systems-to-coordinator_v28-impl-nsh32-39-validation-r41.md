# V28-IMPL-NSH32-39-VALIDATION-R41 Handoff（重置边界断言与默认常量合法性校验）

- **时间**: 2026-12-29 01:45
- **任务包**: `V28-IMPL-NSH32-39-VALIDATION-R41`（`NSH-32` / `NSH-39` 实作）
- **约束遵守**: 未执行 `git commit`；未修改 `App.tsx` 或其他热点共享文件；保留 `resolveMobileDockTabs(..., includeWulfperl = false)`。

## 1. 新增测试：`nsh/workbench/GlobalCustomizersContract.test.tsx`

新增用例：`R41 boundary assertions: site vs global reset isolation & default palette/radius/spacing sanity (no NaN/negative)`
- **单站点重置边界**：
  - 大小写及空白 `"  PTILO  "` / `"   "` 为安全 no-op（`changed: false`）。
  - 混合载荷（JSON 字符串站点项、对象站点项、`null` / 数字 / 数组 / 损坏 JSON）仅清理无效项并移除目标站点，保留兄弟站点 `danbooru`。
  - 移除最后一个站点后返回 `siteDockLayouts: {}`。
- **全局外观重置边界**：
  - 连续调用 `buildGlobalAppearanceResetEntries()` 结果幂等一致、键名唯一、全部严格以 `appearance.` 开头且不含 `ptiloAccount`。
  - 执行后保持空的 `siteDockLayouts` 且移动端默认隐藏 `wulfperl`。
- **默认色板 / 圆角 / 间距 / 宽度常量合法性（无 `NaN`/负值/越界）**：
  - `DEFAULT_CARD_DENSITY_CONFIG`：`cornerRadiusDp [0, 32]`、`gridSpacingDp [SPACING_MIN, SPACING_MAX]`、`cardMinWidthDp [MIN_WIDTH_MIN, MIN_WIDTH_MAX]`、`densityOffset [-1, 2]`。
  - `DEFAULT_VENIRE_SHAPE_CONFIG.randomIntervalSeconds [5, 300]`。
  - `FREYA_PTILO_DEFAULTS.cards.*` 与 `detail.sidebarWidthDp` 全部有限、非 `NaN`、非负。
  - 8 个预设主题（`ptiloSage` / `fuyunjian` / `rossiCrimson` / `emeraldMist` / `sakuraClay` / `indigoNight` / `energy` / `system`）经 `resolveThemeSeedConfig()` 解析后均匹配 `/^#[0-9A-F]{6}$/`。

## 2. 待宿主机 / Zeron 执行命令

```bash
nsh check --offline && nsh test --offline --target macos --headless GlobalCustomizersContract.test.tsx FreyaSharedStore.test.tsx
```

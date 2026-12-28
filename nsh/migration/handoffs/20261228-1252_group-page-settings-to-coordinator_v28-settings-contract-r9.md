# Handoff: V28-SETTINGS-CONTRACT-R9

- **时间**: 2026-12-27 21:52 PST (local)
- **发送方**: group-page-settings
- **接收方**: coordinator / Neon
- **状态**: **PASS（目标纯 TS 契约文件 0 错误 / 0 副作用；全仓 check 退出码 1 来自两个并行域外文件）**

## 改动文件
- 新增：`/Users/glow/Base/Code/Freya/Venire/nsh/packages/venire-ui/src/components/settings/settings_dynamic_stage_contract.ts`
  - 纯 TypeScript 契约，零 UI 导入、零副作用
  - 三态视图模型：`SettingsStageViewMode`（`callout` 引线 / `canvas` 画布 / `list` 列表）、`SETTINGS_STAGE_VIEW_MODE_ORDER`、`SETTINGS_STAGE_VIEW_MODES`、`isSettingsStageViewMode`、`parseSettingsStageViewMode`
  - 20 个设置分区实时预览舞台注册表：`PTILO_DYNAMIC_STAGE_SECTION_IDS`、`SETTINGS_DYNAMIC_STAGE_REGISTRY`（标注 `dualColumnStage` / `basicCard` / `singleSwitchFallback`、是否支持引线、参考 `.gen.tsx` 文件名、`freyaSharedStore` 键绑定与安全默认值）
  - 壳层读写键与工具函数：`SETTINGS_STAGE_SHELL_STORE_KEYS`、`getSettingsStageSectionSpec`、`buildSettingsStageStoreDefaults`
  - 未修改 `App.tsx`、其他 `pages/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`

## 验证命令与退出码
1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline`（通过 `glow-air` Zeron CLI 执行，耗时 `6782ms`）
   - 退出码：**`1`**
   - **`settings_dynamic_stage_contract.ts`：0 errors, 0 warnings**
   - 3 个原生 crate 均通过（`venire-ptilo-native` 1.5s、`venire-skwir-native` 2.7s、`venire-wulfperl-native` 798ms）
   - 域外报错（未越界修改）：
     - `../packages/venire-ui/src/components/expressive/VenireEnergyDecorators.tsx(564,13): error TS2353: ... 'inset' does not exist ...`
     - `../packages/venire-ui/src/components/expressive/VenireTactileDockCluster.tsx(10,20): error TS2305: Module '"nsh"' has no exported member 'Pressable'.`
     - `../packages/venire-ui/src/components/expressive/VenireTactileDockCluster.tsx(97,11): error TS2322: Type '"filled" | "standard" | "tonal"' is not assignable to type 'ButtonVariant | null | undefined'.`

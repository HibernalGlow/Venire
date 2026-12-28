# V28-IMPL-NSH16-23-HARNESS-FIX-R39 — 四站点 5 目录 harness 配置统一修复

- **Status**: `PARTIAL`（`nsh.json` / `tsconfig.json` / `nsh.lock` 已 100% 统一并通过 5/5 `nsh check --offline`；`App.tsx` 导出形式差异因禁改约束留待后续确认，实图/MAE 验收待排期）
- **Device**: `glow-air`（Zeron CLI MCP `run_command`）
- **Constraint Check**: 未触碰任何 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 本轮修复明细

1. **`nsh/migration/screenshots/group_pawchive/tsconfig.json`**
   - 从 `nsh/workbench/tsconfig.json` 同步覆盖，移除硬编码 `compilerOptions.paths`（`../../../workbench/.nsh/types/nsh-m3.d.ts`）。
   - SHA256 前 10 位：`7352f5fa55` → `9cc30d6cb1`（与 `nsh/workbench/tsconfig.json` 及其他 4 目录完全一致）。
2. **`nsh/migration/screenshots/group_wallhaven/nsh.json`**
   - 将冲突的 `name` / `id` 修改为：
     - `"name": "VenireWallhavenM3Parity"`（原 `"VenireWallhavenParity"`）
     - `"id": "io.github.hibernalglow.venire.wallhaven.m3"`（原 `"io.github.hibernalglow.venire.wallhaven"`）
   - 保留已有截图的 `group_multisite_wallhaven_real/nsh.json` 为 `VenireWallhavenParity` / `io.github.hibernalglow.venire.wallhaven`。

## 2. 修复后 5/5 统一矩阵

| 目录 | `nsh.json` `id` | `nsh-m3` | `tsconfig.json` | `nsh.lock` | `nsh check --offline` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `group_kemono` | `io.github.hibernalglow.venire.kemono` | `0.3.3` | `9cc30d6cb1` | `a251ce3280` | `EXIT=0` |
| `group_coomer` | `io.github.hibernalglow.venire.coomer` | `0.3.3` | `9cc30d6cb1` | `a251ce3280` | `EXIT=0` |
| `group_multisite_wallhaven_real` | `io.github.hibernalglow.venire.wallhaven` | `0.3.3` | `9cc30d6cb1` | `a251ce3280` | `EXIT=0` |
| `group_wallhaven` | `io.github.hibernalglow.venire.wallhaven.m3` | `0.3.3` | `9cc30d6cb1` | `a251ce3280` | `EXIT=0` |
| `group_pawchive` | `io.github.hibernalglow.venire.pawchive` | `0.3.3` | `9cc30d6cb1` | `a251ce3280` | `EXIT=0` |

- **唯一性校验**：`ids=5/5`，`names=5/5`。
- **批量检查耗时**：`1475 ms`（`glow-air`，全部 `✓ No type errors in .`）。

## 3. 未动项（遵守边界）

- `group_kemono/App.tsx` 与 `group_multisite_wallhaven_real/App.tsx` 的 `export *` 与其余 3 目录的 `export { default }` 差异，因本轮禁改 `App.tsx` 而未触碰。
- `group_kemono`、`group_wallhaven`、`group_pawchive` 的 NSH 实图与真实 Flutter 基线仍待补采。

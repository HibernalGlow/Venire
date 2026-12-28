# V28-BIG-NSH16-23-M3E-R36 — 多站点 `kemono` / `coomer` / `wallhaven` / `pawchive` `nsh-m3@0.3.3` 复用收口

- **Status**: `PARTIAL`（5/5 目录已通过 `nsh check --offline` 零错误门禁；仍保留 2 处品牌 seed hex 与实图/MAE 验收待后续排期）
- **Device**: `glow-air`（Zeron CLI MCP `run_command`）
- **Constraint Check**: 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 4 站点 5 目录对照矩阵（收口后）

| 站点 / 目录 | `nsh-m3` | `nsh.lock` | `tsconfig.json` | 关键文件（行数 / hex / nol / svg / br-pa-sq） | `nsh check --offline` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `group_kemono` | `0.3.3` | Yes | Yes | `KemonoComponents.tsx` (541L, hex=0, a11y=27), `KemonoM3SiteHome.tsx` (678L, hex=0, a11y=23), `KemonoRealParity.tsx` (129L, hex=0, a11y=3), `kemono_contract.ts` (400L, **seed hex=1** `#C05621` L13) | `EXIT=0` |
| `group_coomer` | `0.3.3` | Yes | **Added** | `CoomerRealParity.tsx` (907L, hex=0, a11y=23, L61 仅 JSDoc 注释, br/pa/sq=0/0/0) | `EXIT=0`（补齐 `tsconfig.json` 后检出并修复 L287 TS2345） |
| `group_multisite_wallhaven_real` | **`0.3.3` (Added)** | **Added** | Yes | `WallhavenRealParity.tsx` (139L, **hex=0**, a11y=2, br/pa/sq=0/0/0) | `EXIT=0` |
| `group_wallhaven` | `0.3.3` | Yes | Yes | `WallhavenM3SiteHome.tsx` (901L, **seed hex=1** `#2B6CB0` L49, nol=0, svg=0, a11y=31) | `EXIT=0` |
| `group_pawchive` | `0.3.3` | Yes | Yes | `PawchiveM3SiteHome.tsx` (827L, hex=0, a11y=25, L49 仅 JSDoc 注释) | `EXIT=0` |

## 2. 本轮最小安全变更

1. **新增** `nsh/migration/screenshots/group_coomer/tsconfig.json`（自 `nsh/workbench/tsconfig.json` 同步）。
2. **修复** `nsh/migration/screenshots/group_coomer/CoomerRealParity.tsx`（L287）：
   - 将 `signal(FREYA_PTILO_DEFAULTS.download.saveWhileReading.coomer)` 显式标注为 `signal<boolean>(...)`，消除补齐 `tsconfig.json` 后暴露的 `TS2345: Argument of type 'boolean' is not assignable to parameter of type 'true'`。
   - 语法平衡校验：`lines=907, br/pa/sq=0/0/0`。
3. **更新** `nsh/migration/screenshots/group_multisite_wallhaven_real/nsh.json`：锁定 `"dependencies": { "nsh-m3": "0.3.3" }`。
4. **新增** `nsh/migration/screenshots/group_multisite_wallhaven_real/nsh.lock`（自 `nsh/workbench/nsh.lock` 同步）。
5. **更新** `nsh/migration/screenshots/group_multisite_wallhaven_real/WallhavenRealParity.tsx`（L29）：
   - 将 `accentColor: "#2B6CB0",` 替换为动态语义角色 `accentRole: "primary",`（已核对 `site_archetype_config.ts` 的 `SitePresetConfig` 支持 `accentRole?: "primary" | "secondary" | "tertiary"`）。
   - 校验：`lines=139, hex=0, br/pa/sq=0/0/0`。

## 3. 验证命令与退出码

- 首轮批量检查（`glow-air`，`durationMs=1419`）：
  - `group_kemono`: `EXIT=0` (`✓ No type errors in .`)
  - `group_coomer`: `EXIT=1` (`CoomerRealParity.tsx(399,68): error TS2345`)
  - `group_multisite_wallhaven_real`: `EXIT=0` (`✓ No type errors in .`)
  - `group_wallhaven`: `EXIT=0` (`✓ No type errors in .`)
  - `group_pawchive`: `EXIT=0` (`✓ No type errors in .`)
- 修复 `CoomerRealParity.tsx` L287 后复检 `group_coomer`（`glow-air`，`durationMs=562`）：
  - `group_coomer`: `EXIT=0` (`✓ No type errors in .`)
- 说明：所有 5 个目录均输出预期提示 `nsh-m3 0.3.3 ships no API record`，未出现类型错误。

## 4. 遗留项与后续建议

- `kemono_contract.ts:13`（`#C05621`）与 `WallhavenM3SiteHome.tsx:49`（`#2B6CB0`）为品牌 seed 常量，本轮按最小安全原则保留，后续可随 `SitePresetConfig` 全面迁移到 `accentRole`。
- `CoomerRealParity.tsx:61` 与 `PawchiveM3SiteHome.tsx:49` 的 `numberOfLines` / `<svg>` 命中均为 JSDoc 注释，实际代码计数为 0。
- `CoomerRealParity.tsx`（907L）与 `WallhavenM3SiteHome.tsx`（901L）已接近 1000 行上限，后续迭代时注意拆分。

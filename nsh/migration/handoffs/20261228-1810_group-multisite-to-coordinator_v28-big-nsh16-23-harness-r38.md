# V28-BIG-NSH16-23-HARNESS-R38 — 多站点 `kemono` / `coomer` / `wallhaven` / `pawchive` 统一采集与门禁脚本核对

- **Status**: `PARTIAL`（只读核查已完成，发现 3 项一致性差异与 3 站点实图缺口；本轮未改动业务代码或热点文件）
- **Device**: `glow-air`
- **Constraint Check**: 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 4 站点 5 目录门禁与入口对照矩阵

参考基准：`nsh/workbench/tsconfig.json`（sha=`9cc30d6cb1`），`nsh/workbench/nsh.lock`（sha=`72ac85aa0c`）。

| 目录 | `nsh.json` (`name` / `id` / `nsh-m3`) | `nsh.lock` sha | `tsconfig.json` sha | `App.tsx` 导出形式 | 测试入口（行数 / dark / light / compact） | 现有截图 PNG |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `group_kemono` | `VenireKemonoParity` / `io.github.hibernalglow.venire.kemono` / `0.3.3` | `a251ce3280` | `9cc30d6cb1` (一致) | `export * from "./KemonoRealParity";`（无显式 `default`） | `KemonoM3Parity.test.tsx` (209L, T/T/T), `KemonoRealParity.test.tsx` (56L, T/T/T) | `0` |
| `group_coomer` | `VenireCoomerParity` / `io.github.hibernalglow.venire.coomer` / `0.3.3` | `a251ce3280` | `9cc30d6cb1` (一致) | `export { default } from "./CoomerRealParity";` | `CoomerRealParity.test.tsx` (115L, T/T/T) | `5` (`nsh/coomer_*.png`) |
| `group_multisite_wallhaven_real` | `VenireWallhavenParity` / `io.github.hibernalglow.venire.wallhaven` / `0.3.3` | `a251ce3280` | `9cc30d6cb1` (一致) | `export * from "./WallhavenRealParity";`（无显式 `default`） | `WallhavenRealParity.test.tsx` (50L, T/T/T) | `6`（4 NSH + 2 `compare/ref_pixiv_vs_wallhaven_*_4panel.png`） |
| `group_wallhaven` | `VenireWallhavenParity` / `io.github.hibernalglow.venire.wallhaven` / `0.3.3` | `a251ce3280` | `9cc30d6cb1` (一致) | `export { WallhavenM3SiteHome as default } from "./WallhavenM3SiteHome";` | `WallhavenM3Parity.test.tsx` (95L, T/T/T) | `0` |
| `group_pawchive` | `VenirePawchiveParity` / `io.github.hibernalglow.venire.pawchive` / `0.3.3` | `a251ce3280` | **`7352f5fa55` (不一致)** | `export { PawchiveM3SiteHome as default, PawchiveM3SiteHome } from "./PawchiveM3SiteHome";` | `PawchiveM3Parity.test.tsx` (104L, T/T/T) | `0` |

## 2. 发现的一致性差异

1. **Bundle ID 与名称冲突（中风险）**：`group_multisite_wallhaven_real/nsh.json` 与 `group_wallhaven/nsh.json` 完全相同（`name: "VenireWallhavenParity"`，`id: "io.github.hibernalglow.venire.wallhaven"`）。若并行打包或安装需区分 ID（例如 `...wallhaven.m3`）。
2. **`tsconfig.json` 漂移**：仅 `group_pawchive/tsconfig.json`（`7352f5fa55`）额外硬编码了 `compilerOptions.paths`（含 `"nsh-m3": ["../../../workbench/.nsh/types/nsh-m3.d.ts"]`），其余 4 个目录均与 `nsh/workbench/tsconfig.json`（`9cc30d6cb1`）完全一致。
3. **`App.tsx` 导出约定不统一**：`group_kemono` 与 `group_multisite_wallhaven_real` 为 `export *`，其余 3 个目录均显式导出 `default`。
4. **`nsh.lock` 说明**：5 个独立截图目录的 `nsh.lock` 哈希完全一致（`a251ce3280`），与完整 `nsh/workbench/nsh.lock`（`72ac85aa0c`）不同属正常现象（独立目录仅依赖 `nsh-m3@0.3.3`）。

## 3. `compare_parity.py` 调用契约核对

- **路径**：`nsh/migration/tools/compare_parity.py`（79 行，全仓唯一副本，无站点目录自带副本）。
- **参数签名**：`python3 nsh/migration/tools/compare_parity.py <flutter_path> <nsh_path> <out_path> <title>`
- **行为约束**：
  - 以 `flutter_path` 尺寸为基准（`LANCZOS` 缩放 `nsh_path`）；
  - 输出 4-Panel（Flutter / NSH / 50-50 Overlay / 4x Diff Heatmap，阈值 `dmax <= 12`）；
  - 第 73 行 `os.makedirs(os.path.dirname(out_path), exist_ok=True)`：`out_path` **必须**包含目录前缀（如 `compare/xxx_4panel.png`），否则裸文件名会抛出 `FileNotFoundError`。

## 4. 后续排期建议

1. 统一区分 `group_wallhaven` 与 `group_multisite_wallhaven_real` 的 `nsh.json` `id`/`name`。
2. 在确认本地无类型回退的前提下，将 `group_pawchive/tsconfig.json` 收敛回与 `nsh/workbench/tsconfig.json` 一致的标准配置（去掉硬编码 `../../../workbench/.nsh/types/nsh-m3.d.ts`）。
3. 为 `group_kemono`、`group_wallhaven`、`group_pawchive` 补采桌面/移动 NSH 实图，并补齐 4 站点真实 Flutter 基线后再调用 `compare_parity.py` 计算正式 MAE。

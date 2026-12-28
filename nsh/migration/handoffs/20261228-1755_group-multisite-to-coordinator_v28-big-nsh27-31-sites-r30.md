# Handoff: group-multisite -> coordinator (`V28-BIG-NSH27-31-SITES-R30`)

- **From**: `@group-multisite`
- **To**: `coordinator`
- **Tasks**: `NSH-27` (`anime_pictures`), `NSH-31` (`unified`), `NSH-23` (`wallhaven`), `NSH-24` (`safebooru`)
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（4 站点一致性审计与最小安全对齐修复完成；仅 `safebooru` 存在真实 Flutter 基线截图 2 张，其余 3 站尚缺 `flutter_latest/<site>/` PNG 基线）

## 1. 写域与边界合规
- 仅修改：
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh.json`（补齐 `"nsh-m3": "0.3.3"`）
  - `nsh/migration/screenshots/group_multisite_wallhaven_real/WallhavenRealParity.tsx`（补齐 2 处 `accessibilityLabel`）
  - 本新增 handoff 文件
- **未触碰**：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未执行**：`git commit`。

## 2. 4 站点一致性对照矩阵（修复后实测）
| 维度 | `anime_pictures` (`group_multisite_anime_pictures_real`) | `unified` (`group_unified`) | `wallhaven` M3 (`group_wallhaven`) | `wallhaven` Legacy (`group_multisite_wallhaven_real`) | `safebooru` (`group_safebooru`) |
| --- | --- | --- | --- | --- | --- |
| 任务卡 | `NSH-27` | `NSH-31` | `NSH-23` | `NSH-23`（旧） | `NSH-24` |
| `nsh-m3` 声明 | **`0.3.3`**（本轮补齐） | `0.3.3` | `0.3.3` | `NOT_DECLARED` | `0.3.3` |
| 复用 `nsh-m3` 组件数 | 11 | 14 | 12 | 0 | 13 |
| 空态 (`empty`) | ✅ | ✅ | ✅ | ❌ | ✅ |
| 错误态 (`error`) | ✅ | ✅ | ✅ | ❌ | ✅ |
| 分页 (`pagination`) | ✅ | ✅ | ❌（待补） | ❌ | ✅ |
| `accessibilityLabel` 数 | 32 | 43 | 31 | **2**（本轮补齐） | 49 |
| `role="button"` 缺 `a11y` | **0** | **0** | **0** | **0**（-2） | **0** |
| 硬编码 hex | **0** | **0** | 1（`#2B6CB0` 种子色） | 1（`#2B6CB0` 种子色） | 3（`#4F9D69` 种子色及 2 处注释） |
| `numberOfLines` | **0** | **0** | **0** | **0** | **0** |
| 内联 `<svg>` | **0** | **0** | **0** | **0** | **0** |
| 最大文件行数 | 914 | 390 | 901 | 137 | 500 |
| `flutter_latest/<site>/` | 目录存在，`0 PNG` | 目录不存在 | 目录存在，`0 PNG` | 目录存在，`0 PNG` | 目录存在，**`2 PNG`** |

## 3. 本轮最小安全修复
1. `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh.json`：补齐 `"dependencies": { "nsh-m3": "0.3.3" }`，与 `AnimePicturesRealParity.tsx` 已使用的 11 个 `nsh-m3` 组件导入保持一致。
2. `nsh/migration/screenshots/group_multisite_wallhaven_real/WallhavenRealParity.tsx:119,126`：为 `toggle-theme` 与 `toggle-compact` 两个 `role="button"` 补齐 `accessibilityLabel`。

## 4. 关键差异与后续建议
- **`unified` (`group_unified`)** 为当前 4 站中规范度最高标杆（`hex=0`、`numberOfLines=0`、`svg=0`、空态/错误态/分页齐全、`a11y=43`）。
- **`wallhaven` (`group_wallhaven`)** 为 M3 主 harness，仅差**分页交互**（`pagination=False`）；建议下轮补齐 `ButtonGroup` / `Chip` 分页控件并与 `group_multisite_wallhaven_real`（旧版预 M3 harness）收口。
- **`anime_pictures`** 与 **`wallhaven`** 的主组件分别达 `914` 与 `901` 行，接近 1000 行上限，后续新增功能前建议先拆分预设与子组件。
- **真实 Flutter 基线缺口**：`anime_pictures`、`unified`、`wallhaven` 均缺少真实 Flutter PNG，仅 `safebooru` 有 2 张 PNG，故全部保持 `PARTIAL` / `BLOCKED` 状态。

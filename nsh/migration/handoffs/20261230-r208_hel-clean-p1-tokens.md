# V29-R208-HEL-CLEAN-P1-TOKENS 回执

- **依据**：`20261230-r207_hel-api-audit.md`
- **范围**：仅改 6 个目标文件（未跑 `cargo`，未碰禁用文件、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`）

## 修改明细

| 文件 | 原用法 | 新用法 | 行数 |
| --- | --- | --- | --- |
| `nsh/workbench/pages/PtiloSettingsPage.tsx:447,449` | `sc.errorContainer` / `sc.onErrorContainer` | `withAlpha(sc.error, sc.isDark ? 0.18 : 0.12)` + `borderColor: withAlpha(sc.error, sc.isDark ? 0.42 : 0.3)` / `sc.error` | 515 |
| `nsh/workbench/pages/ptilo_library_page_fixtures.tsx:272` | `<Badge containerColor="errorContainer" contentColor="onErrorContainer" />` | `<Badge containerColor="error" contentColor="onError" />` | 408 |
| `nsh/workbench/pages/ptilo_me_page_parts.tsx:139-140` | `toM3ColorOverrides` 透传 `errorContainer` / `onErrorContainer` | 已移除（`nsh-m3` `ColorOverrides` 无此字段）；`meSchemeFromResolvedColors:111-112` 因 `MeColorScheme` 接口必填且已安全映射至 `surfaceContainerHighest`/`secondaryContainer`/`colors.error` 予以保留 | 449 |
| `nsh/workbench/pages/ptilo_recommend_page_sections_parts.tsx:322-328` | `<Shape containerColor="errorContainer" contentColor="onErrorContainer">` + `<Icon color={heartCoral}>` | `<Shape containerColor="error" contentColor="onError">` + `<Icon color="onError">` | 418 |
| `nsh/workbench/src/PtiloExpressiveSlimRail.tsx:26` | `dark() ? c().outline : c().outlineVariant` | `c().outlineVariant` | 148 |
| `nsh/workbench/src/skwirOpenContract.ts:330,345` | `outline: "#3AD17A"` / `outline: "#0B8A42"` | `outlineVariant: "#3AD17A"` / `outlineVariant: "#0B8A42"` | 352 |

## 静态自检与风险提示

- 行数约束：6 文件均 `<= 515` 行（符合单文件 `<= 1000` 行）。
- 零依赖/禁用约束：未改 `nsh.json`、`App.tsx`、任何禁用文件，未执行 `cargo`。
- 兼容提示：
  1. `ptilo_me_page_parts.tsx:111` 保留 `MeColorScheme` 必填字段（`PtiloMeContentWidgetsParts.tsx:183-184` 仍读取），若后续需彻底清零需同步调整 `me_tokens.ts` 与 `components/me/`。
  2. `skwirOpenContract.ts:330,345` 将 `buildSkwirThemePalette` 键名从 `outline` 改为 `outlineVariant`，需确认原生端 `venire_skwir_set_theme` 是否仍读取 `outline` 键。

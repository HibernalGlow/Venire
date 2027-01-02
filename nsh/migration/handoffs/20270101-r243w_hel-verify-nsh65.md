# V29-R243W-HEL-VERIFY-NSH65 — NSH-65 `nsh-i18n` 只读优先级复检与可派发任务清单

- **唯一标记**：`V29-R243W-HEL-VERIFY-NSH65`
- **日期**：2027-01-01
- **关联任务卡**：`NSH-65` — `NSH i18n 接入（统一采用 nsh-i18n，淘汰 strings*.gen.tsx 占位）`（`status: In Progress`，`dependencies: []`，`updated_date: 2026-12-28 19:28`，`backlog/tasks/nsh-65 - NSH-i18n-接入-统一采用-nsh-i18n.md`）
- **本轮约束执行**：严格只读盘点，**未修改任何业务代码、未触碰共享热点文件、未改删 Flutter slang 词条**；因本机可用空间紧缺，**未执行 Cargo/nsh 构建、`nsh test` 或截图采样**。
- **状态结论**：**维持 `In Progress`（未标 `VERIFIED`）**。

## 1. 环境状态与退出码（实测）

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | --- | --- |
| 磁盘空间 | `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/System/Volumes/Data` `460Gi` 总量、`427Gi` 已用、**`6.0Gi` 可用（99%）** |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| NSH 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`（历史交接已记录与 `nsh-core 0.12.0` 不匹配） |
| 只读静态盘点 | `python3` 扫描 `dict_*.ts`、遗留引用、生产 TSX 硬编码 CJK、静态 `tr()` 缺失键与 `~/.freya/` | `0` | 见 §2–§5 |

## 2. 已落地项逐项盘点

### 2.1 词典模块与对称性（10 模块全量，基于最新工作区）

| 模块 | EN | ZH-CN | 文件内重复 | EN-only | ZH-only | 不符 `^[a-z0-9_]+\.[a-z0-9_]+$` |
| --- | ---: | ---: | --- | --- | --- | ---: |
| `dict_bubbles.ts` | 29 | 29 | 0 | 0 | 0 | 4 |
| `dict_core.ts` | 545 | 544 | 0 | `common.en_only_fallback` | 0 | 0 |
| `dict_detail.ts` | 323 | 323 | 0 | 0 | 0 | 0 |
| `dict_detail_translation.ts` | 97 | 97 | 0 | 0 | 0 | 97 |
| `dict_discover.ts` | 122 | 122 | 0 | 0 | 0 | 0 |
| `dict_ingest.ts` | 277 | 277 | 0 | 0 | 0 | 35 |
| `dict_media.ts` | 14 | 14 | 0 | 0 | 0 | 14 |
| `dict_recommend.ts` | 76 | 76 | 0 | 0 | 0 | 0 |
| `dict_rossi.ts` | 171 | 171 | 0 | 0 | 0 | 0 |
| `dict_settings.ts` | 253 | 253 | 0 | 0 | 0 | 58 |
| **合计（10 模块）** | **1907** | **1906** | **0** | **1（有意回退测试键）** | **0** | **208** |

- 跨模块重复键：EN **`0`** / ZH **`0`**。
- 空词条值：**`0`**；`%{name}` 占位符不一致：**`0`**。
- 与 `r242g` 基线完全一致（无回归）。

### 2.2 适配层、`~/.freya/` 联动与 Flutter 原版保留

- **统一入口**：`nsh/packages/venire-ui/src/i18n/nsh_i18n.ts` 已汇总全部 10 个词典模块，注册 `en`、`zh`、`zh-CN` 至 `nsh/i18n`，支持 `normalizeLocaleTag()`（`"system"`/`"auto"`/`""` 归 `null` 跟随系统）、`toFreyaLanguageValue()`（`"zh" | "en" | "ja" | "system"`）与 `toSettingsLanguageTag()`（`"zh-CN" | "en-US" | "ja-JP" | "system"`）。
- **读取优先级**：`readFreyaLanguagePreference()` 按顺序读取 `ui.language` → `appearance.language` → `appearance.locale` → `settings.appLanguage` → `settings.appearance.legacyShaftAppLanguage` → `settings.ptiloExtensions.languageCode`。
- **回写策略**：`writeFreyaLanguagePreference()` 立即切换 `nsh/i18n` 并同步写入 `ui.language`、`appearance.language`、`appearance.locale`。
- **本机 `~/.freya/` 实测**：
  - `/Users/glow/.freya/projects/rossi/config/prefs.json` 仅含 `flutter.ocr_target_lang = 'zh-Hans'`（OCR 目标语言，非 UI 语言键）；
  - `/Users/glow/.freya/projects/ptilo/config/` 与 `/Users/glow/.freya/projects/venire/config/` 中未发现显式写入的 `ui.language` 配置文件。
- **Flutter 原版 slang 保留确认**：`vendor/ptilo/flutter/lib/i18n/` 下 `en_US.i18n.json`（113,925 B）、`zh_CN.i18n.json`（111,769 B）、`strings.g.dart`、`strings_en_US.g.dart`、`strings_zh_CN.g.dart` 均完整保留，时间戳为 `Dec 25 21:21`，未改动或删除。
- **旧版门面引用清查**：生产 TSX 中 **`0`** 处引用 `strings.g.tsx` / `strings_zh_CN.g.tsx`；全库 12 处命中仅位于测试与迁移清单（`Nsh65I18n.test.tsx:21-22`、`Nsh71I18nSymmetry.test.ts:18-19`、`nsh_i18n_r237f_manifest.ts:224`、`nsh_i18n_r237n_batches.ts:187,190,191,196`、`strings.g.tsx:4`、`strings_zh_CN.g.tsx:4,10`）。
- **OpenSpec 检视**：`openspec/` 与 `vendor/ptilo/openspec/` 下未命中 `i18n` / `ui.language` / `nsh-i18n` 专属 spec 文件（无新增 OpenSpec 约束覆盖既有任务卡描述）。

## 3. 剩余缺口与本轮新发现

### 3.1 生产 TSX 硬编码中文（较 r242g 上升）

- 扫描范围：`nsh/workbench/pages/`、`nsh/workbench/src/`、`nsh/packages/venire-ui/src/components/`、`nsh/packages/site-shell/src/`、`nsh/packages/reader-kit/src/`（跳过 `.test.` / `.spec.` / `Showcase` / `Fixture` / `Mock` / `debug`、注释与 `console.*`）。
- 实测命中：**592 个生产 TSX 文件**，共 **9,196 处** 硬编码 CJK 字符串字面量（较 `r242g` 的 568 文件 / 7,985 处新增 **+24 文件 / +1,211 处**）。
- Top 15 热点文件：
  1. `nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx` — 161
  2. `nsh/workbench/pages/ptilo_settings_page_shared.tsx` — 126
  3. `nsh/workbench/src/flutter_parity/venire_novel_reader/chrome_and_overlays.tsx` — 117
  4. `nsh/workbench/src/flutter_parity/venire_novel_reader/panels_and_settings.tsx` — 110
  5. `nsh/workbench/pages/ptilo_settings_page_visuals.tsx` — 99
  6. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsPanel.tsx` — 95
  7. `nsh/packages/reader-kit/src/rossi/settings/RossiSettingsReadTab.tsx` — 86
  8. `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart3.tsx` — 77
  9. `nsh/workbench/src/flutter_parity/module_prisma/creator_list_and_filter.tsx` — 76
  10. `nsh/workbench/pages/ptilo_library_page_fixtures.tsx` — 76
  11. `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart2.tsx` — 76
  12. `nsh/packages/venire-ui/src/components/x/ptilo_x_feed.tsx` — 75
  13. `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx` — 74
  14. `nsh/workbench/src/flutter_parity/module_prisma/prisma_domain_and_workspace.tsx` — 73
  15. `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial.tsx` — 73

### 3.2 新发现：`browser_host_and_page.tsx` 局部 `tr(zh, en)` 阴影绕过 `nsh-i18n`

- 位置：`nsh/workbench/src/flutter_parity/venire_browser/browser_host_and_page.tsx:391`
  ```ts
  const tr = (zh: string, en: string) => (isZh ? zh : en);
  ```
- 影响：该文件第 405–502 行约 **47 处** `tr(...)` 调用直接使用中英文双字面量内联切换，**绕过了 `nsh-i18n` 字典、`ja-JP` 回退与对称性单测**，并容易被静态扫描误判为 `tr()` 缺失键。

### 3.3 字典键命名规范缺口（208 项）

- 不符合 `KEY_FORMAT_RE`（`^[a-z0-9_]+\.[a-z0-9_]+$`）的键共 **208 项**：
  - `dict_detail_translation.ts`: 97
  - `dict_settings.ts`: 58
  - `dict_ingest.ts`: 35
  - `dict_media.ts`: 14
  - `dict_bubbles.ts`: 4
- 静态 `tr()`/`nshT()` 真正缺失键：**`0`**（剩余 9 个非中文命中均为运行时前缀拼接：`board.`、`board.permission.`、`board.setting:`、`bubble.`、`detail.translation.`、`downloads.`、`rossi.edge_`、`rossi.tab_`、`settings.material_`）。

### 3.4 既有截图基线（本轮未重采）

- 目录：`nsh/migration/screenshots/r54_nsh65_i18n/`（共 16 个 PNG，含 `nsh_desktop_en.png`、`nsh_desktop_zh.png`、`nsh_mobile_en.png`、`nsh_mobile_zh.png` 及历史 `parity_*` / `r215j`/`r237f`/`r237l`/`r237n` 四联图）。
- 任务卡记录实测值：Desktop `MAE=23.38, Match(<=12)=48.3%`；Mobile `MAE=32.34, Match(<=12)=38.9%`（含顶部 i18n 状态诊断栏、不含全应用外框，未达 `>=95%` 门禁）。

## 4. Rust Core 下沉边界（纯 Rust Crux vs NSH TSX）

| 能力 | 当前归属 / 源码依据 | 边界判定 |
| --- | --- | --- |
| OCR 目标语言与调度缓存键 | `core/venire_state_core/src/domain/rossi_ocr.rs:3,211` | **已下沉 Rust Core** |
| 详情页字典/翻译 `locale` 归一化 | `core/venire_state_core/src/domain/detail_panel/dictionary.rs:26-27`、`translation.rs:107` | **已下沉 Rust Core** |
| 语言标签匹配与 badge 投影 | `core/venire_state_core/src/domain/rossi_policy.rs:2`、`rossi_highlights.rs:804-813` | **已下沉 Rust Core** |
| Skwir 设置同步语言字段 | `core/venire_state_core/src/domain/skwir_settings_sync.rs:223` | **已下沉 Rust Core** |
| 文案查表与 TSX 渲染（`tr()` / `nsh/i18n`） | `nsh/packages/venire-ui/src/i18n/nsh_i18n.ts` | **留在 NSH UI 层**（符合绘制/文案呈现边界，不搬大字典进 Crux） |
| `~/.freya/` 多键优先级仲裁（`ui.language` 与 5 个别名） | 当前在 TS `nsh_i18n.ts:154-166` | **可选下沉点**：若需多宿主严格一致，可切片进 `core/venire_state_core` 的 `locale` slice；否则保持 TS 薄适配即可 |

## 5. 可派发任务清单（按独立写边界拆分）

| 编号 | 目标与源码依据 | 写边界（互不冲突） | 阻塞/前置 |
| --- | --- | --- | --- |
| T1 | 修复 `browser_host_and_page.tsx:391` 局部 `tr(zh, en)` 阴影，迁入 `dict_browser.ts`（新建）或 `dict_core.ts` 并接入 `nsh-i18n` | `nsh/workbench/src/flutter_parity/venire_browser/browser_host_and_page.tsx` + 新增 `dict_browser.ts` | 无（磁盘/工具链恢复后补跑单测） |
| T2 | 设置页热点硬编码抽取（Top 1/2/5/8/11）：`ptilo_settings_page_visuals_parts.tsx` (161)、`ptilo_settings_page_shared.tsx` (126)、`ptilo_settings_page_visuals.tsx` (99)、`PtiloSettingsDynamicStagesPart{2,3}.tsx` (76/77) | 上述 5 个文件 + `dict_settings.ts` | 建议与 T3/T4 串行合并 `nsh_i18n.ts`（若新增 dict） |
| T3 | 小说阅读器硬编码抽取（Top 3/4）：`chrome_and_overlays.tsx` (117)、`panels_and_settings.tsx` (110) | `nsh/workbench/src/flutter_parity/venire_novel_reader/*` + 新增域字典 | 无 |
| T4 | Prisma 与 X 工作区硬编码抽取（Top 9/12/13/14）：`creator_list_and_filter.tsx` (76)、`prisma_domain_and_workspace.tsx` (73)、`ptilo_x_feed.tsx` (75)、`ptilo_x_page.tsx` (74) | 对应组件目录 + 域字典 | 无 |
| T5 | Rossi 设置与本地排行抽取（Top 6/7/15）：`PtiloLocalRankingAdvancedSettingsPanel.tsx` (95)、`RossiSettingsReadTab.tsx` (86)、`ptilo_quick_review_control_dial.tsx` (73) | 对应组件文件 + `dict_rossi.ts` / 域字典 | 无 |
| T6 | 208 项非 `flat_snake_case` 键规范收敛决策（重命名 vs 放宽 `KEY_FORMAT_RE`），并清理 `strings.g.tsx` / `strings_zh_CN.g.tsx` 遗留测试依赖 | `Nsh65I18nKeyAudit.test.tsx`、`Nsh71I18nSymmetry.test.ts`、`dict_*.ts` | 需 coordinator 决策 |
| T7 | 磁盘释放 + 将 `build/nsh/nsh-latest` 升级至 `0.12.0` 后，重跑 `Nsh65I18n.test.tsx`、`Nsh71I18nSymmetry.test.ts`、`Nsh65I18nKeyAudit.test.tsx`，采集真实应用（非诊断栏 Showcase）Desktop/Mobile 双端截图与 `compare_parity.py` 四联图 | `nsh/migration/screenshots/r243w_nsh65_i18n/` + 新交接 | 磁盘仅 `6.0Gi`（99%）、`nsh 0.11.1 != 0.12.0` |

## 6. 变更边界声明

- **新增文件**：`nsh/migration/handoffs/20270101-r243w_hel-verify-nsh65.md`（本文件）
- **未修改**：所有源码、词典、Flutter slang 词条（`vendor/ptilo/flutter/lib/i18n/*`）、共享热点文件（`nsh/theme.json`、`App.tsx`、`nsh/packages/venire-ui/src/index.ts`、`backlog/`、`nsh/migration/ledger/`），以及用户原生 Telegram 对话与远程浏览器/Quill 会话。

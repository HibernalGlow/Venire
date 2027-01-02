# V29-R243Z-HEL-VERIFY-NSH65 — NSH-65 `nsh-i18n` 交接复核、缺口收敛与可派发闭环任务清单

- **唯一标记**：`V29-R243Z-HEL-VERIFY-NSH65`
- **日期**：2027-01-01
- **关联任务卡**：`NSH-65` — `NSH i18n 接入（统一采用 nsh-i18n，淘汰 strings*.gen.tsx 占位）`（`status: In Progress`，`dependencies: []`，`updated_date: 2026-12-28 19:28`，`backlog/tasks/nsh-65 - NSH-i18n-接入-统一采用-nsh-i18n.md`）
- **本轮约束执行**：严格只读盘点，**未修改任何业务代码、未触碰共享热点文件、未改删 Flutter slang 词条**；因本机实测可用磁盘仅 **`2.5Gi`**（远低于 5.5Gi 安全阈值，且较 `r243w` 的 `6.0Gi` 进一步下降），**严禁并跳过 Cargo/nsh 构建、单测执行与截图采样**。
- **状态结论**：**维持 `In Progress`（未标 `VERIFIED`）**。

## 1. 环境实测与退出码

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | --- | --- |
| 磁盘空间 | `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/System/Volumes/Data` `460Gi` 总量、`427Gi` 已用、**`2.5Gi` 可用（100%）**；`/` `2.5Gi` 可用（84%） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| NSH 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`（历史交接已确认与 `nsh-core 0.12.0` 不匹配） |
| 词典与源码静态复核 | `python3` 只读审计脚本（见 §2–§4） | `0` | 10 模块 EN=1907 / ZH=1906、0 重复/空值/占位符异常、208 项命名规范违例 |

## 2. 已确认结论（逐项复核）

### 2.1 词典模块与双语对称性（10 模块全量，本轮实测复核）

| 模块 | EN unique | ZH-CN unique | 文件内重复 (EN/ZH) | EN-only | ZH-only | 不符 `^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$` |
| --- | ---: | ---: | --- | --- | --- | ---: |
| `dict_bubbles.ts` | 29 | 29 | 0/0 | — | — | 4 |
| `dict_core.ts` | 545 | 544 | 0/0 | `common.en_only_fallback` | — | 0 |
| `dict_detail.ts` | 323 | 323 | 0/0 | — | — | 0 |
| `dict_detail_translation.ts` | 97 | 97 | 0/0 | — | — | 97 |
| `dict_discover.ts` | 122 | 122 | 0/0 | — | — | 0 |
| `dict_ingest.ts` | 277 | 277 | 0/0 | — | — | 35 |
| `dict_media.ts` | 14 | 14 | 0/0 | — | — | 14 |
| `dict_recommend.ts` | 76 | 76 | 0/0 | — | — | 0 |
| `dict_rossi.ts` | 171 | 171 | 0/0 | — | — | 0 |
| `dict_settings.ts` | 253 | 253 | 0/0 | — | — | 58 |
| **合计（10 模块）** | **1907** | **1906** | **0/0** | **1（有意测试回退键）** | **0** | **208** |

- 跨模块重复键：EN **`0`** / ZH **`0`**。
- 空词条值：**`0`**；`%{name}` 占位符不一致：**`0`**。
- 与 `r242g` / `r243w` 实测完全一致，无新增回归。

### 2.2 统一适配层、`~/.freya/` 语言偏好与 Flutter 原版保留

- **`nsh_i18n.ts` 已完整接线 10 模块**：`nsh/packages/venire-ui/src/i18n/nsh_i18n.ts` 注册 `en`、`zh`、`zh-CN` 至 `nsh/i18n`，支持 `normalizeLocaleTag()`（`"system"` / `"auto"` / `""` 归 `null` 跟随系统）、`toFreyaLanguageValue()`（`"zh" | "en" | "ja" | "system"`）、`toSettingsLanguageTag()`（`"zh-CN" | "en-US" | "ja-JP" | "system"`）。
- **读取优先级**（`readFreyaLanguagePreference()`，lines 166–178）：`ui.language` → `appearance.language` → `appearance.locale` → `settings.appLanguage` → `settings.appearance.legacyShaftAppLanguage` → `settings.ptiloExtensions.languageCode`。
- **回写策略**（`writeFreyaLanguagePreference()`，lines 207–220）：立即调用 `setVenireLocale(raw)`，并同步写入 `ui.language`、`appearance.language`、`appearance.locale`。
- **`~/.freya/` 实测状态**：
  - `/Users/glow/.freya/projects/rossi/config/prefs.json` 仅含 `{'flutter.ocr_target_lang': 'zh-Hans'}`（OCR 目标语言，非 UI 语言键）。
  - `/Users/glow/.freya/projects/ptilo/config/` 与 `/Users/glow/.freya/projects/venire/config/` 下未检出显式 `ui.language` / `appearance.language` 配置文件。
- **Flutter 原版 slang 完整保留**：`vendor/ptilo/flutter/lib/i18n/` 下 `en_US.i18n.json` (113,925 B)、`zh_CN.i18n.json` (111,769 B)、`strings.g.dart` (6,751 B)、`strings_en_US.g.dart` (288,194 B)、`strings_zh_CN.g.dart` (338,968 B) 均保留（时间戳 `Dec 25 21:21`），未改动或删除。
- **OpenSpec 核对**：仓库根目录无独立 `openspec/`；`vendor/ptilo/openspec/` 与 `docs/` 下未命中 `i18n` / `locale` 专属变更文件（无新增 spec 覆盖任务卡 `NSH-65`）。

## 3. 剩余缺口汇总（含本轮精确校正）

1. **`browser_host_and_page.tsx` 局部 `tr(zh, en)` 阴影绕过 `nsh-i18n`（本轮校正计数）**
   - 位置：`nsh/workbench/src/flutter_parity/venire_browser/browser_host_and_page.tsx:391`
   - 实现：`const tr = (zh: string, en: string) => (isZh ? zh : en);`
   - **实测计数**：正则 `\btr\(` 命中 **71 处（含定义 1 处 + 调用 70 处）**，较 `r243w` 估测的“约 47 处”更完整；绕过了 `nsh-i18n` 字典、`ja-JP` 回退与对称性测试。
2. **`ptilo_locale_host.tsx` 无障碍标签硬编码**
   - 位置：`nsh/workbench/src/app/ptilo_locale_host.tsx:82`
   - 内容：``accessibilityLabel={`语言上下文 ${effectiveLocale()}`}``，应迁移至 `tr()`。
3. **208 项非 `flat_snake_case` 字典键规范违例**
   - 分布：`dict_detail_translation.ts` (97)、`dict_settings.ts` (58)、`dict_ingest.ts` (35)、`dict_media.ts` (14)、`dict_bubbles.ts` (4)。
   - 需 `coordinator` 决策：统一迁移为 `flat_snake_case`，或显式放宽 `Nsh65I18nKeyAudit.test.tsx` 的 `KEY_FORMAT_RE`。
4. **生产 TSX 大规模硬编码 CJK 文案**（沿用 `r243w` 最新基线：592 个生产 TSX 文件 / 9,196 处，Top 热点为设置页、小说阅读器、Prisma、X 工作区与 Rossi 设置）。
5. **运行时验证与四联图门禁阻塞**
   - 本机可用空间 **`2.5Gi`**（100% 容量显示），禁止触发 Cargo/nsh 构建与新截图采样；
   - `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，与 `nsh-core 0.12.0` 不匹配；
   - `zeron` IPC 当前 `not listening on 127.0.0.1:27654`；
   - 既有截图 `nsh/migration/screenshots/r54_nsh65_i18n/`（16 个 PNG）历史实测值仍为 Desktop `MAE=23.38, Match(<=12)=48.3%`、Mobile `MAE=32.34, Match(<=12)=38.9%`（含诊断栏、非全应用真实外框），未达 `>=95%` 门禁。

## 4. Rust Core / nshm 下沉边界复核

| 能力 | 源码依据 | 当前归属与判定 |
| --- | --- | --- |
| 详情页字典/翻译 `locale` 归一化 | `core/venire_state_core/src/domain/detail_panel/dictionary.rs:26,27,102,108`、`translation.rs:107` | **已在 Rust Core** |
| OCR 目标语言与调度字段 | `core/venire_state_core/src/domain/rossi_ocr.rs:16,110` | **已在 Rust Core** |
| `ui.language` 配置键引用 | `core/venire_state_core/src/domain/` 全域 grep **`0` 命中** | **未下沉 Rust Core**（当前仅在 TS `nsh_i18n.ts` 薄适配） |
| 词典查表与文案渲染 (`tr()` / `nsh/i18n`) | `nsh/packages/venire-ui/src/i18n/nsh_i18n.ts` | **保留在 NSH UI 层**（符合绘制/文案呈现边界，不将 ~1900 词条大字典搬进 Crux） |
| `~/.freya/` 多键优先级仲裁（`ui.language` + 5 别名） | `nsh/packages/venire-ui/src/i18n/nsh_i18n.ts:166-178` | **可选下沉点**：仅当需要多宿主（NSH / Skwir / Flutter）共享同一套配置仲裁时切片进 `core/venire_state_core` `locale` slice；否则维持 TS 薄适配 |

## 5. 可直接派发的闭环任务清单（互不冲突写边界）

| 编号 | 目标与源码依据 | 写边界 | 前置/阻塞 |
| --- | --- | --- | --- |
| T1 | 移除 `browser_host_and_page.tsx:391` 局部 `tr(zh, en)` 阴影（共 70 处调用），迁入新建 `dict_browser.ts` 并接入 `nsh_i18n.ts`；顺手修复 `ptilo_locale_host.tsx:82` 硬编码 `accessibilityLabel` | `nsh/workbench/src/flutter_parity/venire_browser/browser_host_and_page.tsx`、`nsh/workbench/src/app/ptilo_locale_host.tsx`、新建 `dict_browser.ts` | 无（完成后等磁盘/工具链恢复跑单测） |
| T2 | 设置页 Top 5 热点硬编码抽取：`ptilo_settings_page_visuals_parts.tsx` (161)、`ptilo_settings_page_shared.tsx` (126)、`ptilo_settings_page_visuals.tsx` (99)、`PtiloSettingsDynamicStagesPart{2,3}.tsx` (76/77) | 上述 5 文件 + `dict_settings.ts` | 若新增 dict 文件则与 T1/T3 串行合并 `nsh_i18n.ts` |
| T3 | 小说阅读器硬编码抽取：`chrome_and_overlays.tsx` (117)、`panels_and_settings.tsx` (110) | `nsh/workbench/src/flutter_parity/venire_novel_reader/*` + 对应域字典 | 无 |
| T4 | Prisma 与 X 工作区硬编码抽取：`creator_list_and_filter.tsx` (76)、`prisma_domain_and_workspace.tsx` (73)、`ptilo_x_feed.tsx` (75)、`ptilo_x_page.tsx` (74) | 对应组件目录 + 域字典 | 无 |
| T5 | Rossi 设置与本地排行抽取：`PtiloLocalRankingAdvancedSettingsPanel.tsx` (95)、`RossiSettingsReadTab.tsx` (86)、`ptilo_quick_review_control_dial.tsx` (73) | 对应组件文件 + `dict_rossi.ts` / 域字典 | 无 |
| T6 | 208 项非 `flat_snake_case` 键规范收敛决策（重命名 vs 放宽 `KEY_FORMAT_RE`），并清理 `strings.g.tsx` / `strings_zh_CN.g.tsx` 遗留测试依赖 | `Nsh65I18nKeyAudit.test.tsx`、`Nsh71I18nSymmetry.test.ts`、`dict_*.ts` | 需 `coordinator` 决策 |
| T7 | 磁盘清理（恢复至安全水位）+ 升级 `build/nsh/nsh-latest` 至 `0.12.0` + 恢复 `zeron` IPC 后，重跑 `Nsh65I18n.test.tsx`、`Nsh71I18nSymmetry.test.ts`、`Nsh65I18nKeyAudit.test.tsx`，采集真实应用（无诊断栏 Showcase）Desktop/Mobile 双端截图并用 `compare_parity.py` 产出四联图 | `nsh/migration/screenshots/r243z_nsh65_i18n/` + 新交接 | 磁盘仅 **`2.5Gi`**、`nsh 0.11.1 != 0.12.0`、`zeron IPC` 未监听 |

## 6. 变更边界声明

- **新增文件**：`nsh/migration/handoffs/20270101-r243z_hel-verify-nsh65.md`（本文件）
- **未修改**：所有业务源码、词典、Flutter slang 词条（`vendor/ptilo/flutter/lib/i18n/*`）、共享热点文件（`nsh/theme.json`、`App.tsx`、`nsh/packages/venire-ui/src/index.ts`、`backlog/`、`nsh/migration/ledger/`），以及用户原生 Telegram 对话与远程浏览器/Quill 会话。

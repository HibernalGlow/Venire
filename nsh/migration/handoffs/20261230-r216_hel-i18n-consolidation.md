# V29-R218-HEL-I18N-CONSOLIDATION 回执

- **日期**：2026-12-30
- **任务卡**：`NSH-65` — `NSH i18n 接入（统一采用 nsh-i18n，淘汰 strings*.gen.tsx 占位）`（`backlog/tasks/nsh-65 - NSH-i18n-接入-统一采用-nsh-i18n.md`，status: `In Progress`，dependencies: `[]`）
- **状态**：**未标 `VERIFIED`**（6 个认领文件 `tr()` 接入与 EN/ZH-CN 词典对称性已通过独立静态复核：0 残留非注释硬编码中文、0 漏键、0 重复键、0 占位符不匹配、0 遗留 `strings*.g` 引用；受限于 `Wulfperl.git` 依赖 checkout 阻塞 `nsh test` / `nsh test --offline`，且 `nsh check --offline` 卡在 `Checking venire-breeze-native…`，未完成运行时单测与截图四联图验收）
- **提交**：未执行 `git commit`

## 1. 本批改动边界（6 个认领组件 + 词典复核）

本轮未对 6 个组件或词典做额外猜测性翻译修改；确认此前已接入的 6 个组件保持干净，且未触碰动态页（`PtiloFollowingPage.tsx`）、首页（`PtiloDiscoverPage.tsx`、`PtiloRecommendPage.tsx`）、`dict_settings.ts`（并行改动中）、共享热点文件及 `vendor/`、`backlog/`。

| 文件 | `tr("...")` 字面量引用 | 非注释硬编码中文行 | 遗留 `strings*.g`/`.gen.tsx` 引用 |
| --- | ---: | ---: | ---: |
| `nsh/workbench/pages/ptilo_library_page_views.tsx` | `43` | `0` | `0` |
| `nsh/workbench/pages/ptilo_library_page_sections_parts.tsx` | `49` | `0` | `0` |
| `nsh/workbench/pages/ptilo_me_page_sections.tsx` | `29` | `0` | `0` |
| `nsh/workbench/pages/ptilo_me_page_sections_parts.tsx` | `22` | `0` | `0` |
| `nsh/workbench/pages/ptilo_me_page_board.tsx` | `24` | `0` | `0` |
| `nsh/workbench/pages/ptilo_quick_review_shell_parts.tsx` | `49` | `0` | `0` |

### 词典静态复核汇总
- `dict_core.ts`: EN=`545`, ZH=`544`, `dup_en=[]`, `dup_zh=[]`, `en_only=['common.en_only_fallback']`（既有测试探针）, `zh_only=[]`
- `dict_detail.ts`: EN=`229`, ZH=`229`, `dup_en=[]`, `dup_zh=[]`, `en_only=[]`, `zh_only=[]`
- `dict_ingest.ts`: EN=`182`, ZH=`182`, `dup_en=[]`, `dup_zh=[]`, `en_only=[]`, `zh_only=[]`
- `dict_settings.ts`（只读核验，未修改）: EN=`191`, ZH=`191`, `dup_en=[]`, `dup_zh=[]`, `en_only=[]`, `zh_only=[]`
- **合计**: `TOTAL: EN=1147, ZH=1146, dup_en=[], dup_zh=[], ph_mismatch=[]`
- **引用完整性**: 216 处字面量 `tr("...")` 与 183 处含三元表达式的键字面量全部匹配，**`MISSING=[]`**

## 2. 命令执行结果与退出码

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| 词典对称与 6 文件静态核验 | Python 校验 `dict_*.ts` + 6 个文件 | `0` | `EN=1147 ZH=1146 dup_en=[] dup_zh=[] ph_mismatch=[] MISSING=[]`；6 文件 `cjk_non_comment=0`、`legacy=[]` |
| 三元表达式键校验 | Python 校验 6 个文件 `tr(...)` 内所有键字面量 | `0` | `ALL_TR_KEY_LITERALS_CHECKED=183 MISSING=[]` |
| `nsh` 版本 | `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo /Users/glow/.nsh/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `nsh test`（stable 工具链） | `PATH="...stable-aarch64-apple-darwin/bin:..." nsh test ...` | `1` | `error: the option 'Z' is only accepted on the nightly compiler` |
| `nsh test`（nightly 工具链，在线） | `PATH="...nightly-aarch64-apple-darwin/bin:..." nsh test workbench/Nsh71I18nSymmetry.test.ts workbench/Nsh65I18n.test.tsx workbench/Nsh65I18nKeyAudit.test.tsx` | `1` | 更新 `https://github.com/HibernalGlow/Wulfperl.git?rev=2d118cf2892e62827286b87d1dd62088c47104da` 时报错：`failed to stat '/Users/glow/.gitconfig'; class=Config (7)` |
| `nsh test --offline`（nightly 工具链） | `PATH="...nightly-aarch64-apple-darwin/bin:..." nsh test --offline workbench/Nsh71I18nSymmetry.test.ts workbench/Nsh65I18n.test.tsx workbench/Nsh65I18nKeyAudit.test.tsx` | `1` | `can't checkout from 'https://github.com/HibernalGlow/Wulfperl.git': you are in the offline mode (--offline)` |
| `nsh check --offline`（nightly 工具链） | `PATH="...nightly-aarch64-apple-darwin/bin:..." nsh check --offline`（`nsh/workbench`） | 已终止（运行 >2 分钟未返回） | 持续停留在 `Checking venire-breeze-native…` |

## 3. 只读盘点：其余页面残留硬编码中文（未触碰）

在 `nsh/workbench/pages/` 中，除本批 6 个已归零文件外，仍有 21 个文件含非注释硬编码中文（主要集中在 `ptilo_settings_page_visuals_parts.tsx` 109 行、`ptilo_settings_page_visuals.tsx` 77 行、`ptilo_library_page_fixtures.tsx` 51 行、`ptilo_recommend_page_sections.tsx` 39 行、`ptilo_discover_page_shared.tsx` 33 行等），可供后续批次按文件认领推进。

## 4. 阻塞项与剩余步骤

1. **环境/依赖阻塞**：
   - `zeron` `IPC: not listening on 127.0.0.1:27654`。
   - `vendor/rossi/rust/wulfperl` 依赖 `local-adjust-core` 指向 `https://github.com/HibernalGlow/Wulfperl.git?rev=2d118cf2892e62827286b87d1dd62088c47104da`，离线模式下 `nsh test --offline` 无法 checkout，在线模式下因沙盒无法访问 `/Users/glow/.gitconfig` 而失败。
   - `nsh check --offline` 在 `nightly` 下持续停留在 `Checking venire-breeze-native…`。
2. **截图与四联图**：未生成本轮新截图与四联图（缺可运行的 `nsh test` / harness 执行条件），不标 `VERIFIED`。
3. **剩余步骤**（宿主机恢复 `Wulfperl.git` 缓存与 `nsh` 运行条件后）：
   - 运行 `nsh test --offline workbench/Nsh71I18nSymmetry.test.ts workbench/Nsh65I18n.test.tsx workbench/Nsh65I18nKeyAudit.test.tsx`；
   - 运行 `nsh check --offline`（`nsh/workbench`）确认本批 6 个组件及 `dict_core.ts`/`dict_ingest.ts` 0 TS 错误；
   - 使用独立 harness 采集真实 Flutter 与 NSH 同尺寸/主题/状态的桌面与移动端原图，并用 `nsh/migration/tools/compare_parity.py` 生成四联图（报告 MAE、Match(<=12) 与差异）。

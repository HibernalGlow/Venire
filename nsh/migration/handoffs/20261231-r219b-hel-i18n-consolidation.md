# V29-R219B-HEL-I18N-CONSOLIDATION 回执

- **日期**：2026-12-31
- **任务卡**：`NSH-65` — `NSH i18n 接入（统一采用 nsh-i18n，淘汰 strings*.gen.tsx 占位）`（`backlog/tasks/nsh-65 - NSH-i18n-接入-统一采用-nsh-i18n.md`，status: `In Progress`，dependencies: `[]`）
- **状态**：**未标 `VERIFIED`**（6 个 Discover 组件已全部接入 `tr()`，新建 `dict_discover.ts` 保持 EN/ZH-CN 122/122 对称，静态复核 `cjk_non_comment=0`、`missing_tr=[]`、`dup_en=[]`、`dup_zh=[]`、`ph_mismatch=[]`；受限于 `zeron` IPC 未监听及 `nsh test --offline` 返回 `error File exists (os error 17)`，未完成运行时单测与桌面/移动端四联图验收）
- **提交**：未执行 `git commit`

## 1. 本批改动边界

仅修改本批 6 个 Discover 页面组件及 i18n 模块相关文件，未触碰设置/书库/下载/搜索/详情批次文件、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、`dict_core.ts`/`dict_settings.ts`/`dict_ingest.ts` 及 `vendor/`、`backlog/`。

### 修改/新增文件清单
- 新增：`nsh/packages/venire-ui/src/i18n/dict_discover.ts`（EN=`122`, ZH-CN=`122`，含 `discover.*` 键，部分词条对齐 `vendor/ptilo/flutter/lib/i18n/*.i18n.json` 中的 `hottest_now`、`latest_artworks`、`most_bookmarked_this_month`、`trending_tags`、`ranking`）
- 修改：`nsh/packages/venire-ui/src/i18n/nsh_i18n.ts`（注册 `DICT_DISCOVER_EN` / `DICT_DISCOVER_ZH_CN`）
- 修改：`nsh/workbench/Nsh71I18nSymmetry.test.ts`（将 `dict_discover` 纳入 `DICT_MODULES`）
- 修改（6 个 Discover 组件）：

| 文件 | 行数 | `tr("...")` 字面量调用 | 非注释硬编码中文 | 漏键 |
| --- | ---: | ---: | ---: | ---: |
| `nsh/workbench/pages/PtiloDiscoverPage.tsx` | 474 | 17 | 0 | 0 |
| `nsh/workbench/pages/ptilo_discover_page_bento.tsx` | 521 | 26 | 0 | 0 |
| `nsh/workbench/pages/ptilo_discover_page_helpers.tsx` | 383 | 30 | 0 | 0 |
| `nsh/workbench/pages/ptilo_discover_page_shared.tsx` | 594 | 47 | 0 | 0 |
| `nsh/workbench/pages/ptilo_discover_page_shelves.tsx` | 353 | 18 | 0 | 0 |
| `nsh/workbench/pages/ptilo_discover_page_views.tsx` | 485 | 27 | 0 | 0 |
| **合计** | — | **165** | **0** | **0** |

说明：`DISCOVER_MEDIA_LENSES`、`PTILO_DISCOVER_CHANNELS`、`PTILO_DISCOVER_RANKING_PERIODS` 与 `PTILO_SHAFT_RANK_CHANNELS` 改用 getter 方式返回 `tr(...)`，以保持导出数据结构兼容并支持运行时语言切换。复用了既有键（`common.all`、`common.details`、`common.done`、`common.retry`、`recommend.lens_illust_manga`、`recommend.lens_novel`、`recommend.go_search`、`ptilo.tab_discover`、`following.title`、`following.action_bookmark`、`following.action_bookmarked`、`following.reset_filters`、`search.input_artist`、`board.loading`、`board.retry`），避免重复定义。

### 词典静态复核汇总
- `dict_core.ts`（只读核验）：EN=`545`, ZH=`544`, `en_only=['common.en_only_fallback']`（既有测试探针）, `zh_only=[]`
- `dict_detail.ts`（只读核验）：EN=`229`, ZH=`229`, `en_only=[]`, `zh_only=[]`
- `dict_discover.ts`（本批新增）：EN=`122`, ZH=`122`, `en_only=[]`, `zh_only=[]`, `disc_invalid=[]`
- `dict_ingest.ts`（只读核验）：EN=`182`, ZH=`182`, `en_only=[]`, `zh_only=[]`
- `dict_settings.ts`（只读核验）：EN=`191`, ZH=`191`, `en_only=[]`, `zh_only=[]`
- **合计**：`EN=1269`, `ZH=1268`, `dup_en=[]`, `dup_zh=[]`, `empty_vals=[]`, `ph_mismatch=[]`
- 期间静态检查曾检出 `dict_discover.ts` 内部重复键 `discover.shaft_channel_a11y`，已将下钻视图用键重命名为 `discover.shaft_board_channel_a11y` 并同步更新 `ptilo_discover_page_views.tsx`，复核后 `dup_en=[]`、`dup_zh=[]`。
- 备注：`dict_settings.ts` 中既有 `board.*` 键含大小写或冒号（非本批改动，未触碰）。

## 2. 命令执行结果与退出码

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: not running`；`IPC: not listening on 127.0.0.1:27654`；读取 `/Users/glow/.zeron/ipc-token` 报 `Operation not permitted (os error 1)` |
| Flutter slang 源词典排查 | Python 检索 `vendor/ptilo/flutter/lib/i18n/{en_US,zh_CN}.i18n.json` | `0` | 对齐已有键 `hottest_now`、`latest_artworks`、`most_bookmarked_this_month`、`trending_tags`、`ranking` 等 |
| 6 个组件 `tr()` 替换 | Python 精确单次匹配替换（共 112 处） | `0` | 全部 6 个文件替换成功 |
| 静态复核（修复重复键后） | Python 校验 `dict_*.ts` + 6 个 Discover 组件 | `0` | `EN=1269 ZH=1268 dup_en=[] dup_zh=[] disc_invalid=[] empty_vals=[] ph_mismatch=[]`；6 文件 `cjk_non_comment=0`、`total_tr_calls=165`、`missing_tr=[]` |
| `nsh` 版本 | `/Users/glow/.nsh/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `nsh test --offline`（nightly 工具链） | `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo PATH="/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:/Users/glow/.nsh/bin:$PATH" /Users/glow/.nsh/bin/nsh test --offline Nsh71I18nSymmetry.test.ts Nsh65I18n.test.tsx DiscoverShowcase.test.tsx` | `1` | `stderr: error File exists (os error 17)` |

## 3. 阻塞项与剩余步骤

1. **环境阻塞**：
   - `/Users/glow/.local/zeron-cli/zeron status` 显示 `Engine: not running` 且 `IPC: not listening on 127.0.0.1:27654`（沙盒内读取 `/Users/glow/.zeron/ipc-token` 返回 `os error 1`）。
   - `nsh test --offline` 在 `nsh/workbench` 返回 `error File exists (os error 17)`，未能执行运行时单测。
2. **截图与四联图**：本轮未采集新截图与四联图，按规则不标 `VERIFIED`。
3. **剩余步骤**（宿主机恢复 `nsh test --offline` 与 `zeron` 运行条件后）：
   - 运行 `nsh test --offline Nsh71I18nSymmetry.test.ts Nsh65I18n.test.tsx DiscoverShowcase.test.tsx`；
   - 运行 `nsh check --offline` 确认本批 6 个组件及 `dict_discover.ts`、`nsh_i18n.ts` 零 TS 错误；
   - 使用独立 harness 采集真实 Flutter 与 NSH 同尺寸/主题/状态的桌面与移动端原图，并用 `nsh/migration/tools/compare_parity.py` 生成四联图（回报 MAE、Match(<=12) 与差异）。

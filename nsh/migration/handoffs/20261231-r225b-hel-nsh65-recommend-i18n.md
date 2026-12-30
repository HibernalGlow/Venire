# V29-R225B-HEL-NSH65 回执

- **日期**：2026-12-31
- **任务卡**：`NSH-65` — `NSH i18n 接入（统一采用 nsh-i18n，淘汰 strings*.gen.tsx 占位）`（`backlog/tasks/nsh-65 - NSH-i18n-接入-统一采用-nsh-i18n.md`，status: `In Progress`，dependencies: `[]`）
- **状态**：**未标 `VERIFIED`**（5 个 Recommend 组件硬编码中文已全部清零，新增 `dict_recommend.ts` 保持 EN/ZH-CN `76/76` 对称，全量 6 词典静态复核 `EN=1361 / ZH=1360`、`dup_en=[]`、`dup_zh=[]`、`empty_vals=[]`、`ph_mismatch=[]`、`MISSING_TR=[]`；受限于沙盒未授权执行 `/Users/glow/.nsh/bin/nsh` 返回 `exit 126 (Operation not permitted)` 且 `zeron` IPC 未监听 `127.0.0.1:27654`，未完成运行时单测与新四联图验收）
- **提交**：未执行 `git commit`

## 1. 本批改动边界

仅处理 **Recommend 页面模块（5 个组件 + 新增 `dict_recommend.ts` + 注册与单测列表更新）**，未触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、`dict_core.ts` / `dict_detail.ts` / `dict_discover.ts` / `dict_ingest.ts` / `dict_settings.ts`、`vendor/`、`backlog/` 及其他并行批次文件。不改删 Flutter 原有 slang 词条。

### 新增 / 修改文件清单
- 新增：`nsh/packages/venire-ui/src/i18n/dict_recommend.ts`（EN=`76`, ZH-CN=`76`，全部符合 `recommend.[a-z0-9_]+` 平铺命名，与 `dict_core.ts` 中既有 41 个 `recommend.*` 键零重复）
- 修改：`nsh/packages/venire-ui/src/i18n/nsh_i18n.ts`（注册 `DICT_RECOMMEND_EN` / `DICT_RECOMMEND_ZH_CN`）
- 修改：`nsh/workbench/Nsh71I18nSymmetry.test.ts`（将 `dict_recommend` 纳入 `DICT_MODULES`）
- 修改（5 个 Recommend 组件，另加只读复核 `ptilo_recommend_page_shared.tsx`）：

| 文件 | 行数 | `tr("...")` 调用 | 非注释硬编码中文 | 漏键 | 遗留 `strings*.g` |
| --- | ---: | ---: | ---: | ---: | ---: |
| `nsh/workbench/pages/recommendFeedState.ts` | 62 | 9 | 0 | 0 | 0 |
| `nsh/workbench/pages/PtiloRecommendPage.tsx` | 531 | 6 | 0 | 0 | 0 |
| `nsh/workbench/pages/ptilo_recommend_page_shared.tsx`（只读复核） | 225 | 12 | 0 | 0 | 0 |
| `nsh/workbench/pages/ptilo_recommend_page_cards.tsx` | 610 | 19 | 0 | 0 | 0 |
| `nsh/workbench/pages/ptilo_recommend_page_sections.tsx` | 578 | 60 | 0 | 0 | 0 |
| `nsh/workbench/pages/ptilo_recommend_page_sections_parts.tsx` | 419 | 32 | 0 | 0 | 0 |
| **合计** | — | **138** | **0** | **0** | **0** |

### 全量词典静态复核汇总
- `dict_core.ts`：EN=`545`, ZH=`544`, `en_only=['common.en_only_fallback']`（既有测试探针）, `zh_only=[]`, `inner_dup=([],[])`
- `dict_detail.ts`：EN=`239`, ZH=`239`, `en_only=[]`, `zh_only=[]`, `inner_dup=([],[])`
- `dict_discover.ts`：EN=`122`, ZH=`122`, `en_only=[]`, `zh_only=[]`, `inner_dup=([],[])`
- `dict_recommend.ts`（本批新增）：EN=`76`, ZH=`76`, `en_only=[]`, `zh_only=[]`, `inner_dup=([],[])`, `rec_invalid_keys=[]`
- `dict_ingest.ts`：EN=`182`, ZH=`182`, `en_only=[]`, `zh_only=[]`, `inner_dup=([],[])`
- `dict_settings.ts`：EN=`197`, ZH=`197`, `en_only=[]`, `zh_only=[]`, `inner_dup=([],[])`
- **合计**：`EN=1361`, `ZH=1360`, `dup_en=[]`, `dup_zh=[]`, `empty_vals=[]`, `ph_mismatch=[]`, `MISSING_TR=[]`

### 页面层残留硬编码中文变化
- 迁移前：`nsh/workbench/pages/` 共 `20` 个文件、`478` 行非注释 CJK
- 迁移后：`nsh/workbench/pages/` 共 `15` 个文件、`384` 行非注释 CJK（Recommend 模块 5 个文件、**94 行**清零）

## 2. 命令执行结果与退出码

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron 帮助 | `/Users/glow/.local/zeron-cli/zeron --help` | `0` | 确认支持 `mcp` / `tool` 子命令（但当前 IPC 未监听） |
| Recommend 静态扫描（迁移前） | Python 扫描 `nsh/workbench/pages` & `nsh/packages/venire-ui/src` | `0` | `pages`: 20 文件 / 478 行 |
| 5 个 Recommend 组件替换 | Python 精确单次替换（共 75 处） | `0` | 全部断言 `count == 1` 通过 |
| 全量词典与 Recommend 静态复核 | Python 校验 6 个 `dict_*.ts` + 6 个 Recommend 文件 | `0` | `EN=1361 ZH=1360 dup_en=[] dup_zh=[] empty_vals=[] ph_mismatch=[] rec_invalid_keys=[] TOTAL_TR_CALLS=138 MISSING_TR=[] cjk_non_comment=0` |
| `nsh --version` | `CARGO_TARGET_DIR=.../nsh/workbench/target /Users/glow/.nsh/bin/nsh --version` | `126` | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted` |
| `nsh test --target macos --offline` | `CARGO_TARGET_DIR=.../nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh71I18nSymmetry.test.ts Nsh65I18n.test.tsx` | `126` | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted` |

## 3. 阻塞项与剩余步骤

1. **执行阻塞**：
   - `zeron status` 显示 `Engine: running (pid 695)` 但 `IPC: not listening on 127.0.0.1:27654`；
   - 沙盒内直接调用 `/Users/glow/.nsh/bin/nsh` 返回 `exit 126 (Operation not permitted)`（需在会话内授权 `/Users/glow/.nsh/bin` 或恢复 Zeron IPC）。
2. **截图与四联图**：本轮未采集新截图与四联图（缺可执行的 `nsh` 运行环境），按规则不标 `VERIFIED`。
3. **剩余步骤**：
   - 在恢复 `/Users/glow/.nsh/bin/nsh` 执行权限或 Zeron IPC 后，使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 运行 `nsh test --target macos --offline Nsh71I18nSymmetry.test.ts Nsh65I18n.test.tsx`；
   - 按 `flutter-to-nsh-migration` 规范使用独立 harness 采集真实 Flutter 与 NSH 同尺寸同主题同状态的桌面与移动端原图，并用 `nsh/migration/tools/compare_parity.py` 生成四联图，回报 MAE、`Match(<=12)` 与差异；
   - 后续批次可继续清理 `nsh/workbench/pages/` 剩余 15 个文件（`ptilo_settings_page_visuals*`、`rossi/*`、`ptilo_library_page_fixtures.tsx` 等）。

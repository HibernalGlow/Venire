# V29-R216-HEL-I18N-CONSOLIDATION 回执

- **日期**：2026-12-30
- **任务卡**：`NSH-65` — `NSH i18n 接入（统一采用 nsh-i18n，淘汰 strings*.gen.tsx 占位）`（`backlog/tasks/nsh-65 - NSH-i18n-接入-统一采用-nsh-i18n.md`，status: `In Progress`，dependencies: `[]`）
- **状态**：已完成本批 6 个组件文件的 `nsh-i18n` 文案接入与词典静态校验；**未标 `VERIFIED`**（`zeron` IPC 未监听且本轮未采集新截图/四联图）。**未提交。**
- **边界遵守**：仅改动 `nsh/packages/venire-ui/src/i18n/dict_core.ts` 与本批 6 个未占用页面文件；未碰动态页/首页、既有未提交改动文件（`dict_settings.ts`、`PtiloFollowingPage.tsx`、`ptilo_following_page_sections_parts.tsx`、`PtiloSettingsPage.tsx` 等）、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。

## 1. 本轮改动（1 个词典 + 6 个认领文件）

### 1.1 词典补齐：`nsh/packages/venire-ui/src/i18n/dict_core.ts`

- 行数：`707 -> 799`（保持 `<= 1000`）
- 新增 **46 对**严格 EN/ZH-CN 对称词条（保持中文文案原文不变，复用既有 `common.*` / `ptilo.tab_*` / `following.*` / `recommend.*` / `me.*` 键）：
  - `following.*`：新增 33 对（`unknown_error`、`quick_bar_save_failed`、`quick_bar_*_desc`、`status_empty_content`、`quick_*_a11y`、`hide_ai_short`、`restrict_scope_a11y`、`sort_to_*_full_a11y`、`layout_to_*_a11y`、`layout_social_stream`、`syncing_feed*`、`loading_feed_a11y`、`load_error_hint`、`retry_load_a11y`、`empty_guest_*`、`empty_filtered_*`、`reset_filters*`、`refresh_feed`、`open_artist_home_a11y`、`artist_latest_works_hint`）。
  - `library.*`：新增 6 对（`mirror_status_{ready,syncing,error,idle,partial}`、`mirror_status_text`）。
  - `me.*`：新增 7 对（`session_expired`、`offline_mode`、`action_{disconnected,unavailable}_a11y`、`entry_{loading,empty,count}_a11y`）。

### 1.2 接入 `tr()` 的 6 个认领文件（导出常量采用 getter 保持实时语言切换）

| 文件 | 行数 | `tr()` 调用数 | 残留硬编码中文 |
| --- | ---: | ---: | ---: |
| `nsh/workbench/pages/ptilo_following_page_shared.tsx` | 321 | 27 | 1（仅数据标签匹配 `t.name === "小说"`，刻意保留） |
| `nsh/workbench/pages/ptilo_following_page_sections.tsx` | 295 | 21 | 0 |
| `nsh/workbench/pages/ptilo_following_page_feed.tsx` | 382 | 22 | 0 |
| `nsh/workbench/pages/ptilo_library_page_shared.tsx` | 365 | 12 | 0 |
| `nsh/workbench/pages/ptilo_recommend_page_shared.tsx` | 225 | 12 | 0 |
| `nsh/workbench/pages/ptilo_me_page_parts.tsx` | 450 | 12 | 0 |
| **合计** | — | **106** | **0 界面文案残留** |

注：模块级导出常量（`QUICK_BAR_MODE_META`、`RESTRICT_LABELS`、`DATA_STATUS_META`、`LIBRARY_RAIL_ITEMS`、`INFO_STYLE_LABELS`、`ASPECT_MODE_LABELS`、`LENS_LABELS`、`DISCONNECTED_PROFILE`、`EXPIRED_PROFILE`、`BACKEND_UNINITIALIZED_PROFILE`、`LOADING_PROFILE`）均使用 `get` 属性器调用 `tr(...)`，在保留原有 TypeScript 类型与调用方式的同时支持运行时实时切换语言。

## 2. 静态复核结果（退出码 `0`）

| 词典文件 | 行数 | EN 键 | ZH-CN 键 | `missing_zh` | `missing_en` |
| --- | ---: | ---: | ---: | --- | --- |
| `dict_core.ts` | 799 | 394 | 393 | `['common.en_only_fallback']`（预期单测探针） | `[]` |
| `dict_detail.ts` | 467 | 229 | 229 | `[]` | `[]` |
| `dict_ingest.ts` | 274 | 132 | 132 | `[]` | `[]` |
| `dict_settings.ts` | 324 | 157 | 157 | `[]` | `[]` |
| **合计** | — | **912** | **911** | 仅预期白名单 | `[]` |

- `dup_keys=[]`、`empty_vals=[]`、`ph_mismatch=[]`、`missing_tr=[]`（6 个文件全部 106 处 `tr()` 键 100% 命中 EN 与 ZH-CN）。

## 3. 执行命令、阻塞项与剩余步骤

1. **目录关联与 Zeron 状态**：
   - 已发起并获准连接 `/Users/glow/Base/Code/Freya/Venire` 与 `/Users/glow/.local/zeron-cli`；`/Users/glow/.zeron` 申请时客户端 5s 超时（`CLIENT_TIMEOUT`）。
   - `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：
     - `rpc: cannot read the IPC token path=/Users/glow/.zeron/ipc-token error=Operation not permitted (os error 1)`
     - `Engine: not running`、`IPC: not listening on 127.0.0.1:27654`
2. **未采新截图 / 未生成四联图**：受 Zeron IPC 未运行且无法读取 `/Users/glow/.zeron/ipc-token` 阻塞，本轮未跑 `nsh test` / `nsh check` 及新截图四联图（缺证据，维持 `NSH-65` 非 `VERIFIED`）。
3. **剩余步骤（供宿主机/调度者复跑）**：
   - 在宿主机终端复跑：
     ```bash
     cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
     CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh71I18nSymmetry.test.ts Nsh65I18n.test.tsx
     CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
     ```
   - 确认全工作台并行 TS 错误清空及真实窗口截图/四联图达标后，再更新 `NSH-65` 状态。

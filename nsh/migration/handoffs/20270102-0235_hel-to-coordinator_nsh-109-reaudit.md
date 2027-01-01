---
id: 20270102-0235_hel-to-coordinator_nsh-109-reaudit
from: hel
to: coordinator
task: NSH-109
type: handoff
status: open
created: 2027-01-02 02:35
---

## 摘要

只读复核 `NSH-109`（卡片标 `Done`，`ordinal: 109000`，`milestone: m-2`，依赖 `NSH-108`）：**Rust Crux 核心域与 `venire-state-nshm` 桥接已真实落地且非占位实现**；NSH TSX 侧仅 `project_cards`（角标/汉化/未读/收藏高亮/悬浮阅读按钮开关）已接入 `RossiFeed.tsx`，其余 4 项 `rossi_query` 能力（`filter_comments` / `filter_search_history` / `is_restricted_source` / `translate_tag`）尚无 TSX 消费点，且缺 `cargo test` 实跑（受沙盒 `.rustup` 权限限制）与 Rossi 真实 Flutter/NSH 四联图证据，**不得标记为 `VERIFIED`**。

## 只读盘点明细

### 1. `core/venire_state_core` 核心域（非占位，已接线）

- `core/venire_state_core/src/domain/rossi_policy.rs`
  - `ChineseTranslationMatcher`：`match_chinese_translation` / `fold_zh_lower` / `fold_translation_text` / `contains_keyword`（含词边界与标题不扫 `raw` 守卫）。
  - `ComicCardBadgePolicy`：三道闸门（`show_download_badge` / `show_translation_badge` / `show_favorite_tag_badge` / `show_read_button` / `show_unread_indicator`）。
  - `SourceVisibilityPolicy`：`is_restricted_source`（`declared_restricted` + `RESTRICTED_SOURCE_UUIDS` + `RESTRICTED_SOURCE_KEYWORDS` 三路判定）。
  - 过滤规则：`normalize_masked_keywords`、`filter_masked_comments`（递归回复树）、`filter_search_history`。
  - Crux 边界：`RossiPolicyEvent` / `RossiPolicyState` / `RossiPolicyView` / `CardBadgeProjection`。
- `core/venire_state_core/src/domain/rossi_highlights.rs`
  - 噪声过滤 `NOISE_CJK` / `NOISE_WORDS` / `NOISE_LANG_CODES` / `is_noise`、`classify_namespace`、`contains_standalone_token`、`chip_is_favorite_artist`、`normalize_key`。
  - 双向翻译：`TRANSLATIONS` 通过 `include_str!("../../../../flutter/packages/venire_assets/asset/tag_translation/etht.json")` 编译期内嵌，`lookup_tag_translations` 可用。
- `core/venire_state_core/src/app.rs` & `effect.rs`
  - 已接入 `VenireEvent::RossiPolicy`、`model.rossi_policy`、`VenireViewModel.rossi_policy` 与 `HostOperation::PersistRossiPolicySettings`。
- **已知差异**：卡片描述提及 OpenCC 繁简转换，当前 `rossi_policy.rs` 使用的是轻量级硬编码 `fold_zh_char` 映射表（非完整 OpenCC 词典）。

### 2. `venire-state-nshm` 桥接层（已暴露）

- `nsh/workbench/ext/venire-state-nshm/src/lib.rs`：`VenireEvent::RossiPolicy`、`RossiPolicyView`、`StateFacade::rossi_query` 已暴露并含 Rust 单测。
- `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`：已实现 `project_cards`、`filter_comments`、`filter_search_history`、`is_restricted_source`、`translate_tag`。

### 3. NSH TSX 真实消费点与缺口

| 能力 | `rossi_query` / API | TSX 真实消费点 | 状态 |
| --- | --- | --- | --- |
| 卡片角标 / 汉化 / 高亮 | `project_cards` → `projectRossiCardBadges` | `nsh/workbench/pages/rossi/RossiFeed.tsx` + `nsh/workbench/src/rossiArtwork.ts` | **已接入**（`formatRossiSourceBadge` 输出 `Rossi · 汉化/中文/生肉 · 未读`；`showHoverReaderButton` 消费 `badge.showRead !== false`） |
| 卡片下载角标 | `CardBadgeProjection.showDownload` | 无可见 UI 消费 | **缺失** |
| 评论屏蔽过滤 | `filter_comments` | `nsh/workbench/pages/`、`src/`、`packages/venire-ui/src/` 零引用 | **缺失** |
| 搜索历史过滤 | `filter_search_history` | 零引用；`RossiSearchPage.tsx` 仍走本地 `loadRossiHistoryMap` / `recordRossiScopedHistoryTerm` | **缺失** |
| 受限源判定 | `is_restricted_source` | `RossiPluginsPage.tsx` 等零引用 | **缺失** |
| 标签双向翻译 | `translate_tag` | 零引用（仅有 UI i18n 文案 `detail.translate_tags_desc_a11y` 和设置开关 `ai.translateTags`） | **缺失** |

- **回退路径**：`rossiCruxBridge.ts:activeFacade()` 在原生 `nshm` 不可用时静默返回 `null`；`rossiArtwork.ts:formatRossiSourceBadge()` 在无 `badge` 时回退为 `"Rossi"`；`RossiFeed.tsx` 在未 flush 前或 `projectRossiCardBadges` 返回 `null` 时仅使用 `rossiHighlights` 或无角标绘制。
- **AGENTS.md 顺带提醒**（本轮未修改）：`nsh/workbench/App.tsx` 为 `684` 行（超过 `<= 600` 行约定），`nsh/workbench/src/App.tsx` 为 `43` 行。

## 实测与验收证据

- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`；`zeron mcp tools` → 报错 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`（非 Zeron agent 会话上下文）。
- **Bun 桥接测试**：`PATH="/opt/homebrew/bin:/Users/glow/.local/bin:/Users/glow/.bun/bin:$PATH" bun test src/rossiCruxBridge.test.ts`（`cwd: nsh/workbench`）→ **`exit_code=0`**，`5 pass / 0 fail / 24 expect() calls`（`12.43s`）。
- **Cargo 核心单测（阻塞）**：
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml -- rossi_policy rossi_highlights --nocapture` → `exit_code=1`（沙盒无外网且 `rustup` 默认指向 `~/.gemini/users/user1/.rustup`）。
  - 改用 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo ... --offline` → `exit_code=1`，stderr：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`；`ls /Users/glow/.rustup/toolchains/` 返回 `Operation not permitted`。
- **4-Panel Parity / 截图证据**：**缺失**。`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 仅含 Ptilo 真实基线，无 Rossi 卡片角标/受限源/评论过滤/搜索历史同尺寸同状态真实 Flutter 基线，未产出四联图与 MAE/Match(<=12)。
- **结论**：不得宣称 `VERIFIED`；维持需补齐 UI 接线与实测证据状态。

## 涉及改动文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20270102-0235_hel-to-coordinator_nsh-109-reaudit.md`
- 未改动任何源码或共享热点文件。

## 需要对方处理的事项 / 后续建议

- [ ] 在非沙盒终端（可访问 `/Users/glow/.rustup/toolchains/`）实跑：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml -- rossi_policy rossi_highlights`
- [ ] 为 `filter_comments`、`filter_search_history`、`is_restricted_source`、`translate_tag` 与 `CardBadgeProjection.showDownload` 补齐 NSH TSX 真实 UI 消费点（或在 `NSH-109` 卡片明确拆出 follow-up 卡，避免误以为已全部端到端落地）。
- [ ] 确认 `fold_zh_char` 轻量映射表是否满足业务口径，还是需要接入完整 OpenCC 词典。
- [ ] 采集 Rossi 真实 Flutter 与 NSH 同尺寸同主题同状态原图并用 `nsh/migration/tools/compare_parity.py` 生成四联图与 `MAE/Match(<=12)` 后再标 `VERIFIED`。

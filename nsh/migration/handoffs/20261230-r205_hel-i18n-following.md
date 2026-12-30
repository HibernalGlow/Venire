# V29-R205-HEL-I18N-FOLLOWING 回执

- 日期：2026-12-30
- 状态：已完成（未跑 `cargo`，未碰 `nsh/workbench/target`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`、`library.*` 词条）

## 变更摘要

1. `nsh/packages/venire-ui/src/i18n/dict_core.ts`（707 行 <= 1000）
   - 新增 38 对严格 EN/ZH-CN 对称的 `following.*` 词条（保留 `common.en_only_fallback`；未触碰 `library.*`）。
   - 当前 `following.*` 键数：EN = 85，ZH-CN = 85（全文件 EN = 348，ZH-CN = 347，仅 `common.en_only_fallback` 为预期 EN-only）。
2. 4 个 Following 页面文件接入 `tr()`（共 **58** 处调用，保留中文展示不变，代码内残留硬编码中文 **0** 处）：
   - `nsh/workbench/pages/PtiloFollowingPage.tsx`（420 行）：3 处 `tr()`（`following.load_failed` / `guest_initial` / `page_a11y`）。
   - `nsh/workbench/pages/ptilo_following_page_header.tsx`（292 行）：16 处 `tr()`（顶栏标题、媒体筛选胶囊、状态与操作 `accessibilityLabel`、返回/账号/未读提示）。
   - `nsh/workbench/pages/ptilo_following_page_views.tsx`（361 行）：20 处 `tr()`（未知画师、筛选摘要标签、快捷栏设置弹窗、加载更多按钮、筛选/快捷栏 Host `accessibilityLabel`）。
   - `nsh/workbench/pages/ptilo_following_page_cards.tsx`（371 行）：19 处 `tr()`（未命名作品/未知作者/暂无封面/暂无预览/系列徽标/详情/浏览数/收藏与取消收藏）。

## 验证结果

- 本地 Python 字典静态校验：通过
  - 0 重复键、0 非法键名、0 空值、0 `%{name}` 占位符不一致。
  - `missing_zh`: `['common.en_only_fallback']`；`missing_en`: `[]`。
  - 4 个页面所有 `tr()` 键 100% 命中 EN 与 ZH-CN。
- 宿主机测试复跑命令（按铁律带 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh71I18nSymmetry.test.ts
  ```
- 后续建议：其余 Following 拆分文件（`ptilo_following_page_shared.tsx` / `sections.tsx` / `sections_parts.tsx` / `feed.tsx`）可按同样模式分批迁入 `dict_core.ts`。

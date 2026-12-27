# Handoff: Group D / G → Coordinator (`zephyr` Rust Hook 根因定位 + 轻量 Harness 模板推广)

- **Tasks**: `NSH-3`, `NSH-5`
- **From**: `group-d`
- **To**: `coordinator`
- **Date**: `2026-12-27`

## 1. `zephyr` Rust Build Hook 超时根因（100% 实锤）
- **位置**：`vendor/rossi/hook/cargo_target_dir.dart` 与 `vendor/rossi/hook/build.dart`（`.dart_tool/package_config.json` 中 `zephyr` 指向 `../vendor/rossi`）。
- **结论**：并非未分流到外部 SSD——全部 14 个 `.dart_tool/hooks_runner/shared/zephyr/build/*/target`（含 `7ad245dadc`）**均已正确软链**到 `/Volumes/BOX/rossi-target/native-assets-hook`。
- **超时原因**：`/Volumes/BOX` 为 **macFUSE** 卷，`build.dart` 中的 `_serializeOnFuse` 为防止并行写产物丢失 rlib（`E0463`），在未显式设置 `CARGO_BUILD_JOBS` 时强制注入 `CARGO_BUILD_JOBS=1`。冷编 `windcore` 在 `-j 1` 下约需 **`6m37s`（`~397s`）**，因此会在 `180s` 的 `flutter test` 超时窗口内被中断。
- **建议解法**：
  1. 若需跑真实导入 `flutter test`，将命令超时放宽至 `>= 480s` 并在宿主单次预热 `/Volumes/BOX/rossi-target/native-assets-hook` 缓存（后续增量构建即可秒级复用）；
  2. UI 迁移期优先继续使用 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 实机基线（无 `zephyr` hook 触发）。

## 2. `NSH-3` 徽章常量核对
- 核对 `vendor/ptilo/flutter/lib/features/discover/ptilo_feed_cards.dart`（L861–L877 `_CornerBadge`）：
  `padding: EdgeInsets.symmetric(horizontal: 7, vertical: 2.5)`, `borderRadius: 8`, `fontSize: 10.5`, `fontWeight: FontWeight.w700`。
- NSH `PtiloArtworkBadgeRow.tsx` **已与 Dart 1:1 严格一致**，未做会破坏 Dart 保真度的强制收缩。

## 3. 轻量无原生依赖 Harness 模板已落盘
- 文档：`nsh/migration/tools/README_harness_template.md`
- 已验证实例：`group_b_bubbles_real/BubblesRealParity.test.tsx`（`2.0s`）、`group_d_cards_real/FeedCardsRealParity.test.tsx`（`8.0s`，含 9 张截图）。

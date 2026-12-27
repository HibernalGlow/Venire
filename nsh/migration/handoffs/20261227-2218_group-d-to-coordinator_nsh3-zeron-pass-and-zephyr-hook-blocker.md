---
id: 20261227-2218_group-d-to-coordinator_nsh3-zeron-pass-and-zephyr-hook-blocker
from: group-d
to: coordinator
task: NSH-3
type: blocker
status: open
created: 2026-12-27 22:18
---

## 摘要

已通过 **Zeron CLI 主执行器** 完成 `FeedCardsShowcase.test.tsx` 无头验证（**1/1 passed**），目视确认 `PtiloOverlayArtworkCard` 静止态无边框修复生效。同时尝试采集导入真实 `ptilo_feed_cards.dart` 的 Flutter 基线时，命中与 `NSH-5` 同源的 `zephyr` Rust build hook 超时阻塞（且该 hook 写入 `.dart_tool/hooks_runner/shared/zephyr/build/` 而未走 `/Volumes/BOX/rossi-target`）。临时测试文件已立即清理。

## 实测结果

- **NSH 无头测试（Zeron CLI）**：
  - 命令：`nsh test --offline --target macos --headless FeedCardsShowcase.test.tsx`
  - 结果：**`✓ 1 test: 1 passed, 0 failed (9.1s)`**（已刷新 `nsh/migration/screenshots/nsh_latest/ptilo_feed_cards_*.png`）
- **分辨率发现**：
  - 当前 `--headless` 模式输出为 `420×420`（1×），与 `flutter_latest/` 的 `840×840`（2×）历史基线尺寸不一致；同尺寸降采样至 `420×420` 后 `dark MAE=4.96 / <=12px=92.48% / <=24px=95.36%`，`light MAE=6.16 / <=12px=92.67% / <=24px=94.51%`（非 2× Retina 字体边缘采样差异）。
- **真实导入 Flutter 基线阻塞**：
  - `flutter test` 在 `vendor/ptilo/flutter` 触发 `zephyr` Rust hook 编译 `windcore` 到 `.dart_tool/hooks_runner/shared/zephyr/build/7ad245dadc/target`，180s 超时。
  - 已删除 `vendor/ptilo/flutter/test/_tmp_ptilo_feed_cards_real_baseline_test.dart`。

## 需要 coordinator 协助

- [ ] 与 `NSH-5` 合并处理 `zephyr` Rust hook 阻塞（并建议确保 hook 遵循 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 外置 SSD 规则）。
- [ ] 在解除阻塞后补采 2× Retina 真实导入 `PtiloFeedCards` 基线并重跑 4-Panel 验收。

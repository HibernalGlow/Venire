# NSH-38 回归测试补充交接（R8）

- **Task**: `【V28-NSH38-PEEKTEST-R8】` / `NSH-38`
- **Owner**: `group-feed-masonry-parity`
- **Timestamp**: `2026-12-28 13:35 +08:00`
- **Status**: `VERIFIED`（新增独立回归测试与 harness，离线 `nsh check` 与 `nsh test --offline --target macos --headless` 共 `6/6` 全部通过，`exit 0`）

## 1. 新增文件

1. `nsh/migration/screenshots/group_p0_masonry/PtiloFeedParityHarness.tsx`
   - 渲染 3 张对照卡片：
     - `card-peek-default`（`186×248`，`pagePreviewUrls` 3 张，默认 `[8, 2]` 右露预览，`activePage={0}`，含 `GIF` 与 `12500` 收藏数）
     - `card-peek-explicit`（`186×150` 紧致卡，`peekWidth={42}`，`activePage={1}`，验证 `maxOverlayHeight` 裁剪预算下标题仍正常显示）
     - `card-narrow-single`（`130×180` 无 `pagePreviewUrls` 单图窄卡，`pageCount: 3`，`bookmarkCount: 9876`，验证单图 `3P` 角标与 `identityRowWidth < 96` 自动隐藏收藏数）
2. `nsh/migration/screenshots/group_p0_masonry/PtiloFeedParity.test.tsx`
   - 断言 `PTILO_MASONRY_MIN_CARD_HEIGHT === 144`：无界高度模式下 `120 / 1.25 = 96` 被钳制为 `144`；`boundedHeight: true` 时保持精确 `96`。
   - 断言 `1/3P`、`2/3P`、`GIF`（`marginRight: 3` 组件路径）与单图 `3P` 角标均正确渲染。
   - 断言宽卡保留收藏数 `1.3w`，窄卡自动隐藏 `9.9k`，紧致卡 `150px` 与常规卡标题均正常可见。

## 2. 验证命令与退出码（`glow-air`）

| 命令 | 退出码 | 结果摘要 |
|---|---:|---|
| `nsh check --offline && nsh test --offline --target macos --headless`（`group_p0_masonry`） | `0` | `✓ No type errors in .`；`✓ 6 tests: 6 passed, 0 failed (3.0s)`（含 `Masonry.test.tsx` 4 项 + `PtiloFeedParity.test.tsx` 2 项） |

## 3. 边界核对

- **本轮新增文件**：仅 `PtiloFeedParityHarness.tsx`、`PtiloFeedParity.test.tsx` 与本 handoff 文件。
- **禁改文件未触碰**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- **未执行 `git commit`**。

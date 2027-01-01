# Handoff: group-anime-pictures → coordinator (V29-R240G-HEL-SITE-ANIME-PICS)

- **Task ID**: `NSH-27` (`[多站点适配] Anime-Pictures UI 适配与 Flutter 基准截图验收`, `ordinal: 27000`)
- **Timestamp**: `2027-01-01T12:58:00-08:00`
- **Status**: `PARTIAL` / `BLOCKED`（**已完成非沙盒 Paseo 全量 3/3 测试与 7 张新版 NSH 截图 + Rust Crux 切片下沉；因真实 Anime-Pictures Flutter 基线缺失及 `reader_bindings.rs` 既有编译错误，未标记 `VERIFIED`**）
- **Modified / Added Files**:
  - `core/venire_state_core/src/domain/anime_pictures_site.rs`（新增，纯 Rust Crux Anime-Pictures 站点配置切片）
  - `core/venire_state_core/src/domain/mod.rs`（追加 1 行 `pub mod anime_pictures_site;`）
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh-m3.shim.tsx`（补齐 4 个缺失的传递导出：`LoadingIndicator`、`Shape`、`Carousel`、`CarouselItem`）
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/AnimePicturesRealParity.tsx`（隐藏测试触发栏改为 `left: 0` + `flexWrap: "wrap"` + `maxWidth: 380` + `opacity: 0.01`，适配 390px 窄屏）
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/AnimePicturesRealParity.test.tsx`（移动端切换改为 `"toggle-compact"`/`"toggle-theme"`/`"toggle-energy"`）
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_{desktop_dark_latest,desktop_dark_score,desktop_energy_score,desktop_light_score,mobile_dark_latest,mobile_energy_latest,mobile_light_latest}.png`（全部 7 张本轮通过 Paseo 非沙盒 macOS 宿主新采）
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_{desktop_latest,desktop_score,mobile_latest}_4panel.png`（本轮基于新采 NSH 截图重跑，严格标注 `REF-ONLY`）
  - `nsh/migration/handoffs/20270101-1258_group-anime-pictures-to-coordinator_v29-r240g-hel-site-anime-pics.md`（本文件，仅追加）
- **Forbidden Paths Untouched**: `App.tsx`, `nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, `nsh/migration/ledger/`, `vendor/`, `flutter/`；未执行 `git commit`。

## 1. 本轮突破（解除 R237V 宿主 XPC 沙盒阻塞）

1. **磁盘核查**：`df -h / /Users/glow` 显示 `/System/Volumes/Data` 可用 `35Gi`（占用 `92%`），未触发 `<1Gi` 磁盘阻塞。
2. **Rust Crux 站点切片下沉**：新增 `core/venire_state_core/src/domain/anime_pictures_site.rs`，基于 `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_anime_pictures.dart` 1:1 建模 `AnimePicturesSitePreset`、`AnimePicturesSort`（`date_desc`/`date_asc`/`score_desc` → `""`/`"date_r"`/`"rating"`）、`AnimePicturesHomeTab`（严格 `[最新, 最高分]`，`supports_date() == false`）、`AnimePicturesRating::from_erotics`、语义回退标题、`_cp.avif`/`_bp.avif` 预览路径构造、标签筛选、分页（`ANIME_PICTURES_DEFAULT_PAGE_SIZE = 4`）与单调递增 `revision`，含 2 个单元测试。
3. **补齐零依赖 shim 与窄屏触发器**：补齐 `nsh-m3.shim.tsx` 中 `venire-ui` 传递依赖的 `LoadingIndicator`、`Shape`、`Carousel`、`CarouselItem`；修复移动端 390px 下隐藏测试触发器被右侧裁剪问题。
4. **Paseo 独立终端全量跑通 NSH 测试与截图**：因 `zeron status` 在当前客户端超时 5s，按无逃避规则在专用 Paseo 会话 `NSH-27 Anime-Pictures V29-R240G` 的 `nsh27-verify` 终端中实跑 `nsh check --offline` 与 `nsh test --target macos --offline AnimePicturesRealParity.test.tsx`，**3/3 测试全部通过（5.5s）并重新落盘全部 7 张真实 macOS NSH 截图**。

## 2. 实测命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `df -h / /Users/glow` | `0` | `/System/Volumes/Data` 可用 `35Gi`（92%） |
| `zeron status` | timeout (5s) | 客户端超时；转入专用 Paseo 终端执行 |
| `nsh check --offline`（Paseo 终端） | `0` | `✓ No type errors in .` |
| `nsh test --target macos --offline AnimePicturesRealParity.test.tsx`（Paseo 终端） | `0` | `✓ 3 tests: 3 passed, 0 failed (5.5s)`，生成全部 7 张新截图 |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --lib anime_pictures_site`（`CARGO_TARGET_DIR=.../nsh/workbench/target`） | `101` | 既有无关文件 `src/domain/reader_bindings.rs` 报 9 处 `StateError::InvalidTransition` 未找到；`anime_pictures_site.rs` 本身 **0 错误** |
| `grep -rnE "#[0-9a-fA-F]{3,8}\|numberOfLines\|<svg" AnimePicturesRealParity.tsx AnimePicturesRealParity.test.tsx` | `1`（0 命中） | 硬编码 hex、`numberOfLines`、内联 `<svg>` 全部清零 |
| `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `0` | 产出 3 张最新 `REF-ONLY` 四联对照图（见下表） |

## 3. 新采 7 张 NSH 截图路径

- `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_desktop_dark_latest.png` (`281K`)
- `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_desktop_dark_score.png` (`236K`)
- `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_desktop_energy_score.png` (`246K`)
- `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_desktop_light_score.png` (`222K`)
- `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_mobile_dark_latest.png` (`209K`)
- `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_mobile_energy_latest.png` (`226K`)
- `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_mobile_light_latest.png` (`204K`)

## 4. 四联图对照实测（`REF-ONLY`，非真实 Anime-Pictures Flutter 基线）

| 视图 | Flutter 参考图（Pixiv） | NSH 新采截图 | 四联图路径 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- |
| Desktop Dark Latest | `flutter_latest/ptilo/desktop/discover-latest.png` | `group_multisite_anime_pictures_real/nsh/anime_pictures_desktop_dark_latest.png` | `group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_desktop_latest_4panel.png` | `75.56` | `16.6%` |
| Desktop Dark Score | `flutter_latest/ptilo/desktop/discover-ranking.png` | `group_multisite_anime_pictures_real/nsh/anime_pictures_desktop_dark_score.png` | `group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_desktop_score_4panel.png` | `70.54` | `18.7%` |
| Mobile Dark Latest | `flutter_latest/ptilo/mobile/discover-latest.png` | `group_multisite_anime_pictures_real/nsh/anime_pictures_mobile_dark_latest.png` | `group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_mobile_latest_4panel.png` | `63.16` | `17.9%` |

## 5. 遗留阻塞（未标 `VERIFIED`）

1. **AC #1 / AC #4（缺真实基线）**：`nsh/migration/screenshots/flutter_latest/anime_pictures/desktop/` 与 `mobile/` 均为空目录（0 PNG），尚无真实 Anime-Pictures Flutter App 截图，无法产出真实对照并验收 `Match(<=12) >= 95%`。
2. **`venire_state_core` 既有编译错误**：`src/domain/reader_bindings.rs` 存在 9 处 `StateError::InvalidTransition` 未定义错误，需对应负责组修复后再重跑 `cargo test --lib anime_pictures_site`。
3. **AC #3 共享热点待合入**：`site_archetype_config.ts`、`PtiloSiteGlyph.tsx`、`PtiloSiteHomeView.tsx` 仍待 `coordinator` 统一合入 `anime_pictures` 预设与猫耳图标。

Unique-Tag: `V29-R240G-HEL-SITE-ANIME-PICS`

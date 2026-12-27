# Handoff: group-anime-pictures -> coordinator (NSH-27 Verify R1 Results & Flutter Blocker)

- **Date**: 2026-12-28 00:40 (+08:00)
- **From**: `group-anime-pictures`
- **To**: `coordinator`
- **Task**: `NSH-27` (`backlog/tasks/nsh-27 - 多站点适配-Anime-Pictures-UI-适配与基准截图验收.md`, `ordinal: 27000`)
- **Status**: **NOT VERIFIED / BLOCKED ON FLUTTER NATIVE-ASSETS LOCK** (NSH 独立 harness 测试、类型检查、桌面/移动截图与参考四联图已完成；真实 Flutter Anime-Pictures 基准截图因共享 `.dart_tool/hooks_runner/shared/{cnativeapi,zephyr}/.lock` 并发锁超时阻塞)
- **Prior Handoff**: `nsh/migration/handoffs/20261228-0005_group-anime-pictures-to-coordinator_nsh27-ui-diff-inventory.md`
- **Scope & Boundaries**:
  - 未修改任何共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
  - 未修改共享组件（`PtiloSiteGlyph.tsx`、`PtiloSiteHomeView.tsx` 等），未修改任务卡状态，未执行 `git commit`。
  - 临时 Flutter 采集脚本 `_tmp_anime_pictures_capture_test.dart` 与对应崩溃日志已清理，`vendor/ptilo` 无本组残留。

---

## 1. 实测命令与退出码

| # | 目的 | 命令（关键参数） | 退出码 | 结果摘要 |
|---|------|------------------|--------|----------|
| 1 | Zeron 运行状态核验 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`；Zeron MCP `glow-air` 在线（`v0.3.39`） |
| 2 | NSH 独立 harness 无头截图测试 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --offline --target macos --headless AnimePicturesRealParity.test.tsx`（目录 `nsh/migration/screenshots/group_multisite_anime_pictures_real`） | `0` | `1 passed, 0 failed (2.8s)`，落盘 3 张 NSH PNG |
| 3 | NSH 类型检查 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline`（目录 `nsh/migration/screenshots/group_multisite_anime_pictures_real`） | `0` | `✓ No type errors in .` |
| 4 | Flutter Anime-Pictures 基准采集（第 1 次） | `flutter test --no-pub test/sites-platforms/_tmp_anime_pictures_capture_test.dart`（目录 `vendor/ptilo/flutter`） | `1` | 317.1s 后超时崩溃：`TimeoutException after 0:05:00.000000: Could not acquire the lock to /Users/glow/Base/Code/Freya/Venire/.dart_tool/hooks_runner/shared/cnativeapi/.lock.` |
| 5 | Flutter Anime-Pictures 基准采集（第 2 次） | 同上 | `1` | 323.3s 后超时崩溃：`TimeoutException after 0:05:00.000000: Could not acquire the lock to /Users/glow/Base/Code/Freya/Venire/.dart_tool/hooks_runner/shared/zephyr/.lock.` |
| 6 | Flutter Anime-Pictures 基准采集（第 3 次） | 同上 | `1` | 316.3s 后超时崩溃：同 `zephyr/.lock` 超时（宿主存在长时间占锁的并行 Flutter native-assets 构建任务） |
| 7 | 4-Panel 参考对比（Desktop Latest） | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_desktop_dark_latest.png nsh/migration/screenshots/group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_desktop_latest_4panel.png "REF-ONLY: Ptilo Desktop Recommend vs Anime-Pictures NSH Latest"` | `0` | `MAE=82.20`, `Match(<=12)=21.6%`（仅跨站参考，非同站终验） |
| 8 | 4-Panel 参考对比（Desktop Score） | 同上，目标为 `anime_pictures_desktop_dark_score.png` -> `ref_pixiv_vs_anime_pictures_desktop_score_4panel.png` | `0` | `MAE=82.30`, `Match(<=12)=21.6%`（仅跨站参考） |
| 9 | 4-Panel 参考对比（Mobile Latest） | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_mobile_dark_latest.png nsh/migration/screenshots/group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_mobile_latest_4panel.png "REF-ONLY: Ptilo Mobile Recommend vs Anime-Pictures NSH Latest"` | `0` | `MAE=71.29`, `Match(<=12)=20.2%`（仅跨站参考） |

---

## 2. 产物路径与实测尺寸

### 2.1 独立 NSH Harness 与原图（已完成）
- 目录：`nsh/migration/screenshots/group_multisite_anime_pictures_real/`
  - Harness 源码：`nsh.json`、`tsconfig.json`、`App.tsx`、`AnimePicturesRealParity.tsx`、`AnimePicturesRealParity.test.tsx`、`assets/{cover_main,cover_a,cover_b,cover_c}.png`
  - NSH 截图原图（PIL 实测像素）：
    - `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_desktop_dark_latest.png` (`1920×1208` RGBA)
    - `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_desktop_dark_score.png` (`1920×1208` RGBA)
    - `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/anime_pictures_mobile_dark_latest.png` (`780×1548` RGBA；逻辑窗 `390×806` 在 Retina 2× 下受屏高钳制)

### 2.2 Flutter Anime-Pictures 基准目录（待串行补采）
- `nsh/migration/screenshots/flutter_latest/anime_pictures/desktop/`（当前空，目标 `1920×1209`）
- `nsh/migration/screenshots/flutter_latest/anime_pictures/mobile/`（当前空，目标 `585×1209`）

### 2.3 4-Panel 对比图（REF-ONLY，基线为 `flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png`）
- `nsh/migration/screenshots/group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_desktop_latest_4panel.png` (`MAE=82.20`, `Match(<=12)=21.6%`)
- `nsh/migration/screenshots/group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_desktop_score_4panel.png` (`MAE=82.30`, `Match(<=12)=21.6%`)
- `nsh/migration/screenshots/group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_mobile_latest_4panel.png` (`MAE=71.29`, `Match(<=12)=20.2%`)

---

## 3. 实测视觉差异与未达标根因（对照 `Match(<=12px) >= 95%`）

1. **基线缺失（阻塞项）**：`flutter_latest/anime_pictures/{desktop,mobile}/` 尚无真实 Flutter 截图，本轮四联图仅以 `ptilo`（Pixiv 推荐页）作跨站参考，Pixiv 独有的「今日排行榜」横滑区、实图封面与 Anime-Pictures 占位封面直接导致大面积像素差（Match 仅 20.2%–21.6%）。
2. **NSH 共享组件真实差异（人工核对四联图确认，按防冲突边界本轮未改动共享文件）**：
   - **站点图标缺失**：`PtiloSiteGlyph.tsx` 未实现 `anime_pictures` 专属猫耳轮廓 + 微笑双弧（Flutter `_gSiteAnimePictures`），当前在顶栏与左上角均回退为圆角空心方框。
   - **顶栏与壳层结构**：NSH `PtiloSiteHomeView` 正确呈现了 Anime-Pictures 的 2 个 Tab（`最新` / `最高分`）且无日期选择器；但桌面左侧 Rail 与移动底部 Dock（仅 3 项纯文字胶囊 `首页/发现/我的`）与 Flutter Ptilo 壳层（4 项带图标 `推荐/发现/动态/我的`）存在明显结构差。
   - **移动端高度比例**：NSH 无头窗口在 macOS 2× Retina 下 `390×806` 逻辑尺寸输出 `780×1548`，与 Flutter `585×1209`（1.5×）存在纵横比微差。

---

## 4. 给 Coordinator 的剩余步骤建议

1. **串行释放 Flutter 宿主锁并补采真实基线**：待宿主上阻塞 `.dart_tool/hooks_runner/shared/zephyr/.lock` 的长时任务（如 `safebooru_24r3_probe/flutter_probe.dart`）结束后，由单一串行窗口执行 Flutter Anime-Pictures 桌面 `1920×1209` 与移动 `585×1209` 截图，落盘至 `nsh/migration/screenshots/flutter_latest/anime_pictures/{desktop,mobile}/`。
2. **共享组件排期合并**：协调窗口合入 `PtiloSiteGlyph.tsx` 的 `anime_pictures` 专属矢量路径，以及统一多站点 `PtiloSiteHomeView` 壳层/Dock 对齐方案（并先澄清 `NSH-13`/`NSH-14` 重号依赖）。
3. **同站 4-Panel 终验**：真实 Flutter Anime-Pictures 基线落盘并使用同款本地封面资产后，重新运行 `compare_parity.py` 验证 `Match(<=12px) >= 95%`，达标后再更新 `NSH-27` 为 `VERIFIED`。

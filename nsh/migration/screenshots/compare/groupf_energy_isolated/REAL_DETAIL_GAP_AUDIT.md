# Group F (`detail/`) Real-Widget Gap Audit & Deprecation Notice

> **Status: DEPRECATED_BASELINE — 禁止作为四栏验收依据**
> 生成时间：2026-12-27
> 约束声明：本审计为纯静态核对，未修改任何共享文件、未删除他人脚本、未执行 `git commit`。

---

## 1. 作废声明：`compare/groupf_energy_isolated/`

以下旧隔离对比输出 **已明确作废**，不纳入 Group F 验收：

- `compare/groupf_energy_isolated/ptilo_detail_energy_dark_compare.png`（旧 `MAE=5.76 / 93.9%`）
- `compare/groupf_energy_isolated/ptilo_detail_energy_light_compare.png`（旧 `MAE=5.25 / 96.0%`）
- `compare/groupf_energy_isolated/ptilo_detail_heart_bounce_compare.png`（旧 `MAE=5.30 / 94.7%`）

**作废原因**：
1. 左侧 `flutter_latest/ptilo_detail_energy_{dark,light}.png` 并非 `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_cards.dart` 中的真实生产 Widget 渲染，而是一套简化拼装布局。
2. 左侧基准未加载 `MaterialIcons` 字体，全部图标渲染为 `□` 缺字方块。
3. 右侧 NSH 截图跟随旧简化布局对齐，对比结果不能代表生产组件 1:1 迁移质量。

**三套底色区分（避免再混用主题）**：
| 截图组 | 尺寸 | 角落底色 | 实际主题 |
|---|---|---|---|
| `ptilo_detail_energy_{dark,light}.png` | `780×1654` | `#0D0E10` / `#F7F8FA` | **Energy Dark / Light**（但布局为旧简化拼装 + 图标 `□`） |
| `ptilo_detail_real_energy_{dark,light}.png` | `780×1688` | `#0F1417` / `#F5FAFD` | `detail_tokens.ts` 默认冷灰蓝 Bento 配色（**非 Energy**） |
| `ptilo_detail_real_{dark,light}.png` | `780×1654` | `#11140E` / `#F9FAEF` | Expressive `ptiloSage`（**非 Energy**） |

---

## 2. 未来重出 Group F 真实基准的硬性前置条件

1. **必须直接 `import` 真实生产 Dart Widget**（严禁手写 Mock/简化替身）：
   - `package:ptilo_flutter/features/detail/ptilo_detail_bento_cards.dart`
     - `PtiloDetailPaneHeaderBar`
     - `PtiloDetailFloatingTopMiniHeader`
     - `PtiloDetailThumbnailDockPill`
     - `PtiloDetailIdentityActionCard`
   - `package:ptilo_flutter/features/detail/ptilo_detail_bento_sections.dart`（已由 `ptilo_detail_bento_cards.dart` export）
     - `PtiloDetailTagsBentoCard`
     - `PtiloDetailStatsCaptionCard`
     - `PtiloDetailCommentsBentoCard`
     - `PtiloDetailExtensionSlotsCard`
   - `package:ptilo_flutter/features/detail/ptilo_action_controls.dart`
     - `PtiloDetailTranslateAction`（含 `6875e9883` 的 `compactIconOnly`）
2. **显式加载真实字体**（`FontLoader`）：
   - **`PingFang SC`**：`/System/Library/AssetsV2/com_apple_MobileAsset_Font8/86ba2c91f017a3749571a82f2c6d890ac7ffb2fb.asset/AssetData/PingFang.ttc`
   - **`MaterialIcons`**：`/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf`
   - 渲染完成后目视确认 **零 `□` 缺字方块**。
3. **使用真正的 Energy Dark / Light 主题**：
   - 使用 Venire 真实的 Energy theme pack（`#0D0E10` Dark / `#F7F8FA` Light + `VenireEnergyTheme` extension），**禁止**用 `VenirePalettePreset.ptiloSage`（Expressive `#11140E` / `#F9FAEF`）或默认冷灰蓝 `#0F1417` / `#F5FAFD` 冒充 Energy。
   - 2× Retina DPR 渲染。

---

## 3. NSH `detail/` 侧静态差异清单（对齐真实源码）

### 3.1 `VenireDetailThumbnailDockPill.tsx` vs `PtiloDetailThumbnailDockPill`
- **已对齐**：`surfaceContainerHigh@0.72` 胶囊底、`36×36` 缩略圆方卡（选中 `11px` + `2.2px` `primary` 描边 / 未选中 `18px` 正圆）、`36×36` `primaryContainer` 圆形 `active+1/total` 徽章、末尾 `layers` 图标、`#DDE5D2/#BFE9EE/#CDE9A3/#D8E6C5` fallback tints。
- **待核对/差异**：
  - 缺少 `AnimatedContainer` 圆角过渡（`VenireMotion.fastEffects`, `standardSpatialCurve`）。
  - 图片解码/占位降级仅做 `<Image src={imgUri} />`，未区分 `PtiloAsyncImage` 的双色渐变 fallback。

### 3.2 `VenireDetailIdentityActionCard.tsx` vs `PtiloDetailIdentityActionCard`
- **已对齐**：`hero` Bento 表面、作者胶囊（`26px` 头像 + 名称 + 右箭头）、`PtiloPixivJumpButton`、`PtiloExpressiveFollowButton` 形变圆角（`10px ↔ 999px`）、`系列 · 《...》` 胶囊、`ConnectedButtonGroup`（下载、收藏心形弹性缩放、稍后再看、留存、阅读、浏览器打开）、独立 `翻译`/`原文` 动作按钮。
- **关键结构差异**：
  1. **标题与作者行排版**：真实 Dart 使用 `Wrap(spacing: 8, runSpacing: 8)`（短标题时作者胶囊同行紧凑排布，长标题自动换行）；NSH 目前固定两行（`title + sourceLabel` 一行，作者行另起一行）。
  2. **源码不存在的字段**：真实 `PtiloDetailIdentityActionCard` **不显示 `sourceLabel` 徽章**，也**不显示 `@artistHandle`**（仅显示作者名 + 头像 + 右箭头）。
  3. **操作栏高度档位**：真实 Dart 按宽度自适应 `42 / 38 / 36dp`（`ConnectedButtonSize.m` / `s`），NSH 当前写死 `38px` 按钮 + 翻译 pill `42px`（高度不一致）。
  4. **交互与反馈缺失**：
     - 作者胶囊悬停背景加深至 `surfaceContainerHighest` 且右箭头右移 `3dp`。
     - 留存按钮长按触发反应轮盘（`onLongPressAnchored`）与内联反应胶囊行（`ptiloBuildInlineReactionChipWidgets`）。
     - 下载任务状态图标与进度横幅（`PtiloDetailDownloadButtonIcon` / `PtiloDetailDownloadProgressBanner`）。
     - `showDragOut` 原生拖出入口（`_PtiloDetailDragAction`）。
     - 收藏心形缺少 `AnimatedGlyphIcon` 填充态切换动画（当前仅支持外部传入 `heartBounceProgress`）。

### 3.3 缺失或需核对的 Header 与 Bento 模块（`ptilo_detail_bento_cards.dart` / `ptilo_detail_bento_sections.dart`）
- **`PtiloDetailPaneHeaderBar`**：`VenireExpressiveFloatingHeader`（图标 + 标题 + `ConnectedButtonGroup`：固定/悬浮气泡/布局切换/关闭）— NSH 目录中无对应独立原子组件。
- **`PtiloDetailFloatingTopMiniHeader`**：居中悬浮态右侧迷你标题条（`maxVisibleItems` 随宽度 `4/3/2` 降级）— NSH 目录中无对应独立原子组件。
- **`PtiloDetailTagsBentoCard`**：
  - 需核对收藏 > 屏蔽 > 普通稳定排序、三态超椭圆圆角形变（收藏 `18→12`、普通 `8→6`、屏蔽 `5→3`）、按压 `-2dp` 形变。
  - 缺少多选切换与批量操作栏（`合并搜索 / 批量收藏 / 批量屏蔽 / 批量复制`）、按分类分组开关（`ptilo_detail_tags_group_pill`）、收起/展开开关、悬停快捷复制浮泡（1400ms 对勾反馈）、词典分类徽标与来源徽章。
- **`PtiloDetailStatsCaptionCard`**：
  - 真实组件使用 `Wrap` 排列可点击复制的 `DetailMiniPill`（收藏数、浏览数、页数 `NP`、分辨率 `W×H`、`#id` 带复制图标、`原网址` 外链 pill）+ 1400ms 对勾复制反馈 + 简介（支持 DText 富文本或 3 行截断 `SelectionArea`）。
- **`PtiloDetailCommentsBentoCard`**：
  - 真实组件支持 `compactTeaser`（`48px` 横向 `PageView` 翻阅）与展开态（`标题 + 计数 + 全部 >`、`maxListHeight: 220px` 内部滚动卡片列表，含用户头像、可点击用户名、日期 `YYYY-MM-DD`、最多 3 行评论正文）。
- **`PtiloDetailExtensionSlotsCard`**：
  - 多源 Booru 扩展元数据卡片（来源/分级/分辨率/评分、原始出处 `ActionChip`、父子差分关系、关联图集 Pool、翻译便签 Notes、Pixiv 原作反链按钮）。

---

## 4. 阻塞记录

- 在 `vendor/ptilo/flutter/` 下通过 Zeron CLI 运行 `flutter test` 会触发 `package:zephyr`（`vendor/rossi/rust`）的 `windcore` native-assets 构建钩子，在 macFUSE 外置盘 `/Volumes/BOX/rossi-target/native-assets-hook` 上以 `CARGO_BUILD_JOBS=1` 串行编译，超过 Zeron MCP 单次 120s 硬超时并被 SIGTERM（exit code `-15`）。
- **结论**：本轮仅完成静态核对与旧隔离对比作废标记；待 `windcore` native-assets hook 缓存编译完成后，方可基于第 2 节前置条件重出真实 Energy Dark/Light 基准并恢复 Group F 四栏对比。

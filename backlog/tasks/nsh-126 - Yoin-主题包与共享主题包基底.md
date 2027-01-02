---
id: NSH-126
title: Yoin 主题包与共享主题包基底
status: VERIFIED_GALLERY
created: 2027-01-02
updated: 2027-01-02
---

# NSH-126 · Yoin 主题包与共享主题包基底

## 目标

参考 `ref/Yoin` 设计语言与现有 `nsh/packages/venire-ui/src/components/theme/` 共享主题包基底，为 NSH 版 Venire 制作与 **M3E** (`material_3_expressive`)、**EnergyUI** (`venire_energy`) 同级的 **Yoin 余韵** (`yoin_expressive`) 主题包，并将能力位、房间几何与种子解析下沉到共用基底；同时在原版 Yoin Compose Desktop 与 NSH 侧各建一套同构多主题 Gallery 进行 1:1 逐组件与逐色板校对。

## 关键改动

- Rust 核心：`core/venire_state_core/src/domain/theme_pack.rs`（注册于 `domain/mod.rs`）+ 独立集成测试 `core/venire_state_core/tests/theme_pack_tests.rs`
- 零依赖纯 TS 契约：`nsh/packages/venire-ui/src/tokens/theme_packs.ts` 与 `theme_packs.test.ts`（含 `lerpPackHexColor` 兼容 `#RRGGBB` / `#RRGGBBAA`、`lerpOklabHexColor` 对齐 Compose Oklab 混色、`toneBackdropColors` 移植 `BackdropArtwork.kt` HSL 公式、房间 `28px` / `42%` Oklab `primaryContainer` 顶渐变与 `sidebarRoomBg = surfaceContainerLow`）
- 主题色板：`nsh/packages/venire-ui/src/tokens/venire_theme.ts`（`VenireThemeMode` 扩为 `'calm_m3e' | 'energy' | 'yoin'`，`VENIRE_YOIN_SURFACES` 校准为精确 `SPEC_2025`）
- 共享基底、光学极光、可复用音乐播放器/手帐原语、4 页 Gallery 与主题包：`nsh/packages/venire-ui/src/components/theme/`
  - `theme_base.ts`、`expressive_theme_pack.ts`、`energy_theme_pack.ts`、`yoin_theme_pack.ts`、`venire_theme_provider.tsx`（含 `surfaceBright`、`inverseSurface` 与 `pinAppearanceOverrides()`）
  - `VenireAmbientAurora.tsx`（WGSL 三光晕静止极光，柔化径向衰减至 `pow(1-t, 1.30)`，`phase=0` 锁定三锚点）
  - `VenireMediaArtwork.tsx`（`VenireBackdropArtwork`：`bun`/`circle`/`ghostish`/`artist`/`triangle` 72% 内嵌封面 + 记忆圆点 + 字母封面；`VenireScoreCookie` / `VenireScoreSeal` 唱片纹徽章；`VenireServiceAvatar` Navidrome `gem` / Apple `ghostish` / Spotify `cookie4Sided` 品牌色；`VenireExplicitBadge` & `VenireReleaseLabel`；自定义色图形走 Canvas 2D，零 `nsh-m3` 警告）
  - `VenirePlayerWidgets.tsx`（`VenireWaveProgressBar` 复用 `nsh-m3` `<LinearProgressIndicator wavy>`、`VenireRatingBar` 横/竖双色胶囊评分条、`VenireFocusBackdrop` 5 光晕+六边形边缘点阵、`VenireHalftoneEdgeDissolve` 半调点阵底融、`VenirePlayerBottomBar`、`VenireKbdCap`、`VenireTipBubble`）
  - `VenireScrapbookWidgets.tsx`（`VenireDotPaper`、`VenireStickyNote` 折角便签、`VenireDashedSticky`、`VenireTrackTicket` 虚线撕票、`VenireNotesClipping`、`VenireDashedRule`、`VenireAboutReceipt`、`VenireAlbumAboutCard` 深色防眩压暗）
  - `VenireThemeGallery.tsx` + `VenireThemeGalleryPages12.tsx` + `VenireThemeGalleryPages34.tsx`（4 页 `1280×800`，12 节完整覆盖原版 Yoin 全部自定义组件，支持任意 `VenireThemePack`）
- 存储与桌面着色房间：`freyaSharedStore.ts`、`freyaSharedStoreTypes.ts`、`freya_defaults.ts`、`nsh/workbench/src/appShellRooms.ts`、`nsh/workbench/App.tsx`（`755` 行）
- 能力化 token 解析与 UI：`chrome_tokens.ts`、`PtiloTopBar.tsx`、`PtiloTopBarParts.tsx`、`VenireSegmentedBar.tsx`、`VenireFloatingBackButton.tsx`、`settings_tokens.ts`、`VenireSettingsToggleList.tsx`、`VenireCoverTintedBentoCard.tsx`、`detail_tokens.ts`、`search_tokens.ts`、`sidebar_theme.ts` 及侧栏组件、`bubbles/types.ts`、`me_tokens.ts`、`ptilo_me_control_widgets.tsx`、`PtiloMePage.tsx`、`PtiloSettingsDynamicStages.tsx`、`settings_dynamic_stage_contract.ts`、`root_theme_and_motion.tsx`
- 双端同构 4 页 Gallery 与对比工具：
  - 原版 Yoin：`ref/Yoin/desktopApp/src/test/kotlin/com/gpo/yoin/desktop/shell/{YoinGalleryShotsUiTest.kt,YoinGalleryPages.kt}`（直接挂载 `WaveProgressBar`、`FocusBackdrop`、`RatingColumnBar`、`RatingSliderHorizontal`、`ScoreCookie`、`Sticky`、`DashedSticky`、`Ticket`、`NotesClipping`、`AboutReceipt`、`Avatar`、`Kbd`、`TipBubble`、`SettingsGroup` 等真实原版组件）
  - NSH 复用入口：`nsh/packages/venire-ui/src/components/theme/VenireThemeGallery.tsx` + `nsh/migration/screenshots/yoin_theme/{GalleryApp.tsx,gallery_capture.test.tsx}`
  - 拼图脚本：`tools/compare_yoin_gallery.py`、`tools/compare_yoin_screenshots.py`
- 契约与文档：`venire.DESIGN`（`0.4.0`）、`docs/adr/0008-pluggable-design-system-themes.md`
- 磁盘优化：清空内盘 `nsh/workbench/target`（释放 ~19 GiB）并软链至 `/Volumes/VenireBuild/workbench-target`（BOX sparsebundle，131 GiB 可用）。

## 1:1 Gallery 验证产物（4 页 12 节，`1280×800` 单页 / `1280×3218` 拼合）

- 逐页 1:1 对比（Dark）：`nsh/migration/screenshots/yoin_gallery/compare_gallery_yoin_dark_p{1..4}.png`（`2580×844`）
- 逐页 1:1 对比（Light）：`nsh/migration/screenshots/yoin_gallery/compare_gallery_yoin_light_p{1..4}.png`（`2580×844`）
- 全页竖拼对比：`nsh/migration/screenshots/yoin_gallery/compare_gallery_yoin_{dark,light}.png`（`1930×2444`）
- 三主题复用对比（Yoin | M3E | EnergyUI）：`nsh/migration/screenshots/yoin_gallery/compare_gallery_all_packs_dark.png`（`2420×2044`）
- 原版 `SPEC_2025` 角色 JSON：`nsh/migration/screenshots/yoin_gallery/orig_yoin_roles_{dark,light}.json`

## 实测对比发现与校准

1. **`SPEC_2025` 色板与 Oklab 顶渐变逐位对齐**：17 个展示角色与 Oklab `topTint`（Dark `#3A344A`、Light `#E8DCFF`）在原版 Compose 与 NSH 间 **100% 精确 Hex 一致**。
2. **`nsh-m3` 原语 `appearanceOverride` 与 `inverseSurface`**：补齐 `pinAppearanceOverrides()` 与 `inverseSurface` 后，深色宿主下浅色 Gallery `<Shape>`/`<Switch>` 与 `VenireTipBubble` 对比度均准确。
3. **自定义色图形零警告**：`VenireBackdropArtwork` 与 `VenireServiceAvatar` 使用 Canvas 2D 绘制自定义 HSL/品牌色图形，`VenireScoreCookie` 继续复用 `nsh-m3` `<Shape shape="cookie12Sided">`；NSH headless 测试 **0 警告**。
4. **已知细微差异**：
   - 原版 Yoin Compose Desktop `p4` 第 12 节最末 `Streaming` 芯片行轻微贴近 `800px` 底边（NSH `p4` 完全无裁切）。
   - 深色主房间 `VenireAmbientAurora` WGSL 光晕相较 Compose `Brush.radialGradient` 稍内敛，`#000000` 房底对比更明显。
5. **验证结果**：
   - `gallery_capture.test.tsx`：**2/2 通过（28.7s，零警告）**
   - `theme_packs.test.ts`：**6/6 通过**
   - Rust `theme_pack_tests`：**3/3 通过**
   - `ref/Yoin` `:desktopApp:test`：**BUILD SUCCESSFUL（25s）**
   - `tsc --noEmit`：本任务新建/修改文件 **0 错误**
   - `wc -l`：所有自有文件 `<= 677` 行，`App.tsx = 755` 行
6. **待办**：完整 `nsh/workbench` 主壳截图仍受既有无关文件 `venire-state-nshm/src/mobile_adapt.rs`（3 处 `Option<_>` vs `String` 编译报错）阻塞，未改动该文件。

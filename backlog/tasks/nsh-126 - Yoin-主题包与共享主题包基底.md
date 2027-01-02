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
- 零依赖纯 TS 契约：`nsh/packages/venire-ui/src/tokens/theme_packs.ts` 与 `theme_packs.test.ts`（含 `lerpPackHexColor` 兼容 `#RRGGBB` / `#RRGGBBAA`、房间 `28px` / `42% primaryContainer` 顶渐变与 `sidebarRoomBg = surfaceContainerLow`）
- 主题色板：`nsh/packages/venire-ui/src/tokens/venire_theme.ts`（`VenireThemeMode` 扩为 `'calm_m3e' | 'energy' | 'yoin'`，`VENIRE_YOIN_SURFACES` 校准为精确 `SPEC_2025`）
- 共享基底、光学极光、Gallery 与主题包：`nsh/packages/venire-ui/src/components/theme/{theme_base.ts,expressive_theme_pack.ts,energy_theme_pack.ts,yoin_theme_pack.ts,venire_theme_provider.tsx,VenireAmbientAurora.tsx,VenireThemeGallery.tsx,index.ts}` 与 `expressive_theme.tsx` 桥接层
  - `yoin_theme_pack.ts`：默认 `#6750A4` 精确注入 `VENIRE_YOIN_SPEC2025_COLORS`（32 对角色，1:1 来自 `ExpressiveRoles.argbRoles(0xFF6750A4, isDark)`）；非默认自定义种子回退 `vibrant` + `#000000` 深色房底，避免 `nsh-m3 0.4.3` 的 `SPEC_2021 expressive` 把紫色旋转 +120° 变成青绿/粉红。
  - `venire_theme_provider.tsx`：暴露 `surfaceBright` 并新增 `pinAppearanceOverrides()`，确保 `appearanceOverride` 在深色宿主机上也完整透传给 `nsh-m3` 原语（`<Shape>`、`<Switch>` 等）。
- 存储与桌面着色房间：`freyaSharedStore.ts`、`freyaSharedStoreTypes.ts`、`freya_defaults.ts`、`nsh/workbench/src/appShellRooms.ts`、`nsh/workbench/App.tsx`
- 能力化 token 解析与 UI：`chrome_tokens.ts`、`PtiloTopBar.tsx`、`PtiloTopBarParts.tsx`、`VenireSegmentedBar.tsx`、`VenireFloatingBackButton.tsx`、`settings_tokens.ts`、`VenireSettingsToggleList.tsx`（Yoin `20/4/2` + `surfaceBright` 行底色）、`VenireCoverTintedBentoCard.tsx`、`detail_tokens.ts`、`search_tokens.ts`、`sidebar_theme.ts` 及侧栏组件（全胶囊选中无左侧竖条）、`bubbles/types.ts`、`me_tokens.ts`、`ptilo_me_control_widgets.tsx`、`PtiloMePage.tsx`、`PtiloSettingsDynamicStages.tsx`、`settings_dynamic_stage_contract.ts`、`root_theme_and_motion.tsx`
- 双端同构 Gallery 与对比工具：
  - 原版 Yoin：`ref/Yoin/desktopApp/src/test/kotlin/com/gpo/yoin/desktop/shell/YoinGalleryShotsUiTest.kt`
  - NSH 复用入口：`nsh/packages/venire-ui/src/components/theme/VenireThemeGallery.tsx` + `nsh/migration/screenshots/yoin_theme/{GalleryApp.tsx,gallery_capture.test.tsx}`
  - 拼图脚本：`tools/compare_yoin_gallery.py`、`tools/compare_yoin_screenshots.py`
- 契约与文档：`venire.DESIGN`（`0.4.0`）、`docs/adr/0008-pluggable-design-system-themes.md`
- 磁盘优化：清空内盘 `nsh/workbench/target`（释放 ~19 GiB）并软链至 `/Volumes/VenireBuild/workbench-target`（BOX sparsebundle，131 GiB 可用）。

## 1:1 Gallery 验证产物（无裁切 `1280×1606` 双页拼合）

- 原版 Yoin vs NSH Yoin（Dark）：`nsh/migration/screenshots/yoin_gallery/compare_gallery_yoin_dark.png`
- 原版 Yoin vs NSH Yoin（Light）：`nsh/migration/screenshots/yoin_gallery/compare_gallery_yoin_light.png`
- 三主题复用对比（Yoin | M3E | EnergyUI）：`nsh/migration/screenshots/yoin_gallery/compare_gallery_all_packs_dark.png`
- Yoin 桌面展示页（SPEC_2025 升级后）：`nsh/migration/screenshots/yoin_theme/{yoin_desktop_dark.png,yoin_desktop_light.png}`
- 原版 `SPEC_2025` 角色 JSON：`nsh/migration/screenshots/yoin_gallery/orig_yoin_roles_{dark,light}.json`

## 实测对比发现与校准

1. **核心根因 — `SPEC_2025` vs `SPEC_2021` 色板规范差异**：原版 Yoin 使用 `SPEC_2025 SchemeExpressive`（柔紫罗兰主色 `#D4C3FF/#6850A5` + 鼠尾草/青柠次/第三色 + 深紫黑表面 `#000000..#342545`），而 `nsh-m3 0.4.3` 的 `scheme: "expressive"` 为旧版 `SPEC_2021`。现已通过 `VENIRE_YOIN_SPEC2025_COLORS` 实现 17 个核心展示角色 **100% 精确 Hex 一致**。
2. **`nsh-m3` 原语 `appearanceOverride` 漏透传**：新增 `pinAppearanceOverrides()` 后，深色 macOS 宿主下浅色 Gallery 的 `<Shape>`、`<Switch>` 均严格跟随 `appearanceOverride`。
3. **已知细微差异**：Dark 主房间 `topTint` 原版 Compose（线性空间 `lerp`）为 `#3A3444`，NSH `lerpPackHexColor`（gamma sRGB）为 `#544C67`，顶部柔光略亮于原版，整体层次一致。
4. **验证结果**：`gallery_capture.test.tsx` + `capture.test.tsx` **2/2 通过（8.1s，零 WGSL shader 警告）**；`theme_packs.test.ts` **5/5 通过**；原版 `ref/Yoin` `:desktopApp:test` **BUILD SUCCESSFUL**。
5. **待办**：完整 `nsh/workbench` 主壳截图仍受既有无关文件 `venire-state-nshm/src/mobile_adapt.rs`（3 处 `Option<_>` vs `String` 编译报错）阻塞，未改动该文件。

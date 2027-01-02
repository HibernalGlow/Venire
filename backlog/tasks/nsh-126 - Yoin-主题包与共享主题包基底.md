---
id: NSH-126
title: Yoin 主题包与共享主题包基底
status: VERIFIED_SHOWCASE
created: 2027-01-02
updated: 2027-01-02
---

# NSH-126 · Yoin 主题包与共享主题包基底

## 目标

参考 `ref/Yoin` 设计语言与现有 `nsh/packages/venire-ui/src/components/theme/` 共享主题包基底，为 NSH 版 Venire 制作与 **M3E** (`material_3_expressive`)、**EnergyUI** (`venire_energy`) 同级的 **Yoin 余韵** (`yoin_expressive`) 主题包，并将能力位、房间几何与种子解析下沉到共用基底。

## 关键改动

- Rust 核心：`core/venire_state_core/src/domain/theme_pack.rs`（注册于 `domain/mod.rs`）+ 独立集成测试 `core/venire_state_core/tests/theme_pack_tests.rs`
- 零依赖纯 TS 契约：`nsh/packages/venire-ui/src/tokens/theme_packs.ts` 与 `theme_packs.test.ts`（含 `lerpPackHexColor` 兼容 `#RRGGBB` / `#RRGGBBAA`、房间 `28px` / `42% primaryContainer` 顶渐变与 `sidebarRoomBg = surfaceContainerLow`）
- 主题色板：`nsh/packages/venire-ui/src/tokens/venire_theme.ts`（`VenireThemeMode` 扩为 `'calm_m3e' | 'energy' | 'yoin'`，新增 `VENIRE_YOIN_SURFACES`、`yoinViolet`）
- 共享基底、光学极光与主题包：`nsh/packages/venire-ui/src/components/theme/{theme_base.ts,expressive_theme_pack.ts,energy_theme_pack.ts,yoin_theme_pack.ts,venire_theme_provider.tsx,VenireAmbientAurora.tsx,index.ts}` 与 `expressive_theme.tsx` 桥接层
- 存储与桌面着色房间：`freyaSharedStore.ts`、`freyaSharedStoreTypes.ts`、`freya_defaults.ts`、`nsh/workbench/src/appShellRooms.ts`、`nsh/workbench/App.tsx`（含 `roomBackgroundImage` 与 `VenireAmbientAurora`）
- 能力化 token 解析与 UI：`chrome_tokens.ts`、`PtiloTopBar.tsx`、`PtiloTopBarParts.tsx`、`VenireSegmentedBar.tsx`、`VenireFloatingBackButton.tsx`、`settings_tokens.ts`、`VenireSettingsToggleList.tsx`（20/4/2 + Yoin 深/浅高对比行底色）、`VenireCoverTintedBentoCard.tsx`（修复徽章文本继承对比度）、`detail_tokens.ts`、`search_tokens.ts`、`sidebar_theme.ts`（`surfaceContainerLow`）及侧栏组件（全胶囊选中无左侧竖条）、`bubbles/types.ts`、`me_tokens.ts`、`ptilo_me_control_widgets.tsx`、`PtiloMePage.tsx`、`PtiloSettingsDynamicStages.tsx`（实时极光预览）、`settings_dynamic_stage_contract.ts`、`root_theme_and_motion.tsx`
- 隔离截图采集与对比工具：`nsh/migration/screenshots/yoin_theme/{nsh.json,nsh.lock,App.tsx,capture.test.tsx}`、`nsh/workbench/YoinThemeShowcase.tsx`、`nsh/workbench/YoinThemeShowcase.test.tsx`、`tools/compare_yoin_screenshots.py`
- 契约与文档：`venire.DESIGN`（`0.4.0`）、`docs/adr/0008-pluggable-design-system-themes.md`

## 实拍截图与参考图对比（用户授权运行）

- 运行命令：`cd nsh/migration/screenshots/yoin_theme && ~/.nsh/bin/nsh test --offline --target macos --headless capture.test.tsx`（**1/1 通过，1.9s，零 WGSL shader 警告**）
- 并排对比：`/Users/glow/.venv-html-to-docx/bin/python3 tools/compare_yoin_screenshots.py`
- 产出文件：
  - `nsh/migration/screenshots/yoin_theme/yoin_desktop_dark.png`
  - `nsh/migration/screenshots/yoin_theme/yoin_desktop_light.png`
  - `nsh/migration/screenshots/yoin_theme/compare_yoin_dark.png`（`sidebar ref=#161B1C nsh=#231D25` / `room top ref=#2F4047 nsh=#203436` / `room body ref=#000000 nsh=#2D2830`）
  - `nsh/migration/screenshots/yoin_theme/compare_yoin_light.png`（`sidebar ref=#E5EAEC nsh=#F8EDF8` / `room top ref=#C4D4DA nsh=#C5DBD9` / `room body ref=#FFFFFF nsh=#F0E7F1`）

## 通过截图实测发现并修复的 4 个问题

1. **`#RRGGBBAA` 8 位 Hex 导致 42% 顶部渐变丢失**：`nsh-m3 0.4.3` 输出 `#0d0e15ff`，修复 `parseHex6()` / `lerpPackHexColor()` 后渐变恢复（浅色顶部均值与参考图仅差 1 阶）。
2. **`VenireAmbientAurora` WGSL global 语法错误**：改为直接使用 NSH 注入的 `uniforms.*`（零 shader 编译警告，Metal/WGSL 真机渲染）。
3. **浅色模式下 `20/4/2` 分段设置行与主房间底色重合**：Yoin 浅色行底色改为 `surfaceContainer`（深色为 `surfaceContainerHigh`），分段圆角与 2px 间隙清晰可辨。
4. **`VenireCoverTintedBentoCard` 徽章在深色宿主下的浅色模式文字对比度问题**：移除硬编码覆盖，改为继承 `<Shape contentColor>`，深浅色均清晰。

## 说明

- `VERIFIED_SHOWCASE`：独立 `YoinThemeShowcase` 已通过真实 `nsh-m3 0.4.3` macOS AppKit 无窗口宿主实拍及参考图对比。完整 `nsh/workbench` 主壳截图仍受既有无关文件 `venire-state-nshm/src/mobile_adapt.rs`（3 处 `Option<_>` vs `String` 编译错误）阻塞，未改动该文件。

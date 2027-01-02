---
id: NSH-126
title: Yoin 主题包与共享主题包基底
status: PARTIAL
created: 2027-01-02
updated: 2027-01-02
---

# NSH-126 · Yoin 主题包与共享主题包基底

## 目标

参考 `ref/Yoin` 设计语言与现有 `nsh/packages/venire-ui/src/components/theme/` 共享主题包基底，为 NSH 版 Venire 制作与 **M3E** (`material_3_expressive`)、**EnergyUI** (`venire_energy`) 同级的 **Yoin 余韵** (`yoin_expressive`) 主题包，并将能力位、房间几何与种子解析下沉到共用基底。

## 关键改动

- Rust 核心：`core/venire_state_core/src/domain/theme_pack.rs`（注册于 `domain/mod.rs`）+ 独立集成测试 `core/venire_state_core/tests/theme_pack_tests.rs`
- 零依赖纯 TS 契约：`nsh/packages/venire-ui/src/tokens/theme_packs.ts` 与 `theme_packs.test.ts`（含 `lerpHexColor`、房间 `28px` / `42% primaryContainer` 顶渐变与 `sidebarRoomBg = surfaceContainerLow`）
- 主题色板：`nsh/packages/venire-ui/src/tokens/venire_theme.ts`（`VenireThemeMode` 扩为 `'calm_m3e' | 'energy' | 'yoin'`，新增 `VENIRE_YOIN_SURFACES`、`yoinViolet`）
- 共享基底、光学极光与主题包：`nsh/packages/venire-ui/src/components/theme/{theme_base.ts,expressive_theme_pack.ts,energy_theme_pack.ts,yoin_theme_pack.ts,venire_theme_provider.tsx,VenireAmbientAurora.tsx,index.ts}` 与 `expressive_theme.tsx` 桥接层
- 存储与桌面着色房间：`freyaSharedStore.ts`、`freyaSharedStoreTypes.ts`、`freya_defaults.ts`、`nsh/workbench/src/appShellRooms.ts`、`nsh/workbench/App.tsx`（含 `roomBackgroundImage` 与 `VenireAmbientAurora`）
- 能力化 token 解析与 UI：`chrome_tokens.ts`、`PtiloTopBar.tsx`、`PtiloTopBarParts.tsx`、`VenireSegmentedBar.tsx`、`VenireFloatingBackButton.tsx`、`settings_tokens.ts`、`VenireSettingsToggleList.tsx`（20/4/2 + `surfaceBright`）、`detail_tokens.ts`、`search_tokens.ts`、`sidebar_theme.ts`（`surfaceContainerLow`）及侧栏组件（全胶囊选中无左侧竖条）、`bubbles/types.ts`、`me_tokens.ts`、`ptilo_me_control_widgets.tsx`、`PtiloMePage.tsx`、`PtiloSettingsDynamicStages.tsx`（实时极光预览）、`settings_dynamic_stage_contract.ts`、`root_theme_and_motion.tsx`
- 截图展示与对比工具：`nsh/workbench/YoinThemeShowcase.tsx`、`nsh/workbench/YoinThemeShowcase.test.tsx`、`tools/compare_yoin_screenshots.py`
- 契约与文档：`venire.DESIGN`（`0.4.0`）、`docs/adr/0008-pluggable-design-system-themes.md`

## 状态说明

标记为 `PARTIAL`：因 `AGENTS.md` 桌面隔离规则禁止在当前用户桌面启动任何 GUI / `nsh test` / `nsh run` / 浏览器宿主，真实渲染截图采集与 `ref/Yoin/screenshots/pc/` 并排对比须在隔离环境运行 `YoinThemeShowcase.test.tsx` 与 `tools/compare_yoin_screenshots.py` 后再升级状态。

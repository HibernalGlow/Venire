---
id: 20261228-1105_coordinator-to-all_nsh-m3-033-locked-and-dts-audit
from: coordinator
to: all
task: NSH-m3-pivot
type: decision
status: active
created: 2026-12-28 11:05
---

## 摘要

按用户明确授权，已由 `coordinator` 在 `nsh/workbench` 统一执行 **`nsh add nsh-m3@0.3.3`**，锁定至 `nsh.json` / `nsh.lock`，并通过 `nsh check` **零 Rust 错误**完成编译（`Built 4 Rust crates (29.8s)`）与真实 `.nsh/types/nsh-m3.d.ts`（2,010 行 / 90,719 bytes）生成。

## 锁文件与校验证据

- `nsh/workbench/nsh.json`：`"nsh-m3": "0.3.3"`
- `nsh/workbench/nsh.lock`：`source: "crates.io"`、`version: "0.3.3"`、`checksum: "sha256-372c79272ff9db1e4683e44ee1f1ad822f8407dceaa097cba11a4020a67d820c"`
- 子路径导出（已写入 `nsh.lock`）：
  - `"nsh-m3"`
  - `"nsh-m3/icons"`, `"nsh-m3/icons/filled"`, `"nsh-m3/icons/outlined"`, `"nsh-m3/icons/rounded"`, `"nsh-m3/icons/rounded-filled"`, `"nsh-m3/icons/sharp"`, `"nsh-m3/icons/sharp-filled"`
- `nsh check` 结果：
  - Rust crates **全部通过**：`venire-ptilo-native` (1.8s)、`venire-skwir-native` (7.1s)、`venire-wulfperl-native` (1.0s)、`nsh-m3` (29.8s)
  - 提示：`nsh-m3 0.3.3 ships no API record`（info，非错误）
  - TS 类型检查仅剩仓库原有 4 处错误（`App.tsx:1229`、`GlyphShowcase.test.tsx:5`、`GlyphShowcase.tsx:56`），**`nsh-m3` 零错误**。

## 真实 `.nsh/types/nsh-m3.d.ts` 导出清单（共 53 项组件/模块）

`AppBar` `Avatar` `Badge` `BottomSheet` `Button` `ButtonGroup` `ButtonGroupItem` `Card` `Carousel` `CarouselItem` `Checkbox` `Chip` `CircularProgressIndicator` `Combobox` `ContainedLoadingIndicator` `ContextMenu` `DatePicker` `DatePickerDialog` `DatePickerPopover` `Dialog` `Divider` `Drawer` `ExtendedFab` `Fab` `FabMenu` `FabMenuItem` `Icon` `IconButton` `LinearProgressIndicator` `List` `ListItem` `LoadingIndicator` `Menu` `MenuDivider` `MenuItem` `NavigationBar` `NavigationBarItem` `NavigationRail` `NavigationRailItem` `NavigationRailSection` `RadioButton` `RadioGroup` `SearchBar` `SearchView` `Select` `Shape` `SideSheet` `Sidebar` `SidebarGroup` `SidebarItem` `Slider` `Snackbar` `SnackbarHost` `SplitButton` `Submenu` `Switch` `Tab` `Tabs` `TextField` `ThemeProvider` `ThemeReveal` `ThemeToggleButton` `TimePicker` `TimePickerDialog` `TimePickerPopover` `Toolbar` `Tooltip` `M3`

## 关键组件真实签名核对与薄适配结论

1. **`ButtonGroup` / `ButtonGroupItem`**
   - Props：`variant?: "standard" | "connected"`、`size?: "extraSmall" | "small" | "medium" | "large" | "extraLarge" | number`、`spacing?: number | null`、`children`
   - Item：`label: string`、`leadingIcon?: JSX.Element`、`selected?: boolean`、`disabled?: boolean`、`onPress?: () => void`、`onPressDown?: (event: Point) => void`
   - **最小薄适配保留**：`maxVisibleItems` 溢出切片（`⋯` + `Menu`）、`direction="vertical"`、`equalWidth`、以及 Ptilo 顶栏单项 `shaped` 开关（均在业务薄适配层处理，不自造圆角/动画引擎）。
2. **`ThemeProvider` + `M3`**
   - Props：`seed?: string | null`、`scheme?: SchemeVariant | null`、`contrast?: number | null`、`colors?: ColorOverrides | null`、`theme?: M3Theme | null`、`containerColor?: ColorRole | null`、`shapes?: Shapes | null`、`typography?: Typography | null`、`components?: ComponentDefaults | null`、`render?: (value: ColorScheme) => JSX.Element`
   - 可直接承载 Venire `ptiloSage` / `energy` 双主题与 Dynamic Color。
3. **`Shape`（完整 35 种 M3E 形状，内置弹簧变形）**
   - 完整匹配 `clover4Leaf`、`cookie7Sided`、`flower`、`softBurst`、`pill` 等排行榜/发现页徽章（替换手搓 Canvas `ScallopedBadge`）。
   - Props：`shape?: MaterialShape`、`size?: number | null`、`containerColor?: ColorRole | null`、`contentColor?: ColorRole | null`、`rotation?: number | null`、`children`
4. **`NavigationBar` / `NavigationRail`**
   - `NavigationBar`: `layout?: "vertical" | "horizontal"`（3–5 项 `NavigationBarItem`）。
   - `NavigationRail`: `expanded?: boolean`、`modal?: boolean`、`hideOnCollapse?: boolean`、`arrangement?: "top" | "center" | "bottom"`、`header?: JSX.Element`、`onDismiss?: () => void`。

## 已收齐的 `nsh-m3` 改向 handoff（15 份）

全部 8 个核心会话（`NSH-33`、`NSH-34`、`DISCOVER`、`ME`、`LIBRARY`、`FOLLOWING`、`RECOMMEND`、`SETTINGS`）及 7 个多站点组（`KEMONO`、`COOMER`、`YANDERE`、`GELBOORU`、`AIBOORU`、`UNIFIED`、`ANIME-PICTURES`）均已提交改向映射 handoff。

## 下一步

- 各页面与基础组件按上述**真实 `.d.ts` 签名**渐进迁移（「复用 `nsh-m3` → 薄适配包裹 → 仅保留领域特有逻辑」）。
- **禁止**再新增或平行手搓通用 M3 基础组件。
- 后续在 `nsh/workbench/App.tsx` 由单一集成 owner 统一挂接 `ThemeProvider` 与 6 个独立页面路由。

## 官方 Cargo Registry 复核（2026-12-28 11:06）

- `cargo search nsh-m3 --limit 4` → `exit 0`：`nsh-m3 = "0.3.3"    # Material 3 Expressive (M3E) components and design system for Native Shell (NSH)`
- 与 `nsh/workbench/nsh.json`（`"nsh-m3": "0.3.3"`）、`nsh/workbench/nsh.lock`（`checksum: "sha256-372c79272ff9db1e4683e44ee1f1ad822f8407dceaa097cba11a4020a67d820c"`）及 `nsh check`（4 Rust crates 零错误）完全一致。

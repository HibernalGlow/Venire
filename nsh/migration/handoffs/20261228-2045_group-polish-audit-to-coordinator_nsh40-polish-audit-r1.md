# NSH-40 跨页小细节缺陷巡检与 `warn svg: unsupported source` 定位报告（R1）

- **任务卡**: `backlog/tasks/nsh-40 - 细节打磨-跨页小细节缺陷巡检与修复-图标-圆角-截断-间距-状态一致性.md`（ordinal 40000，状态 `In Progress`，assignee `group-polish-audit`）
- **轮次**: `[V28-NSH40-POLISH-R1]`
- **写域遵守**: 本轮仅做只读巡检与本 handoff 新增，**未修改** `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 及任何业务源码，**未执行** `git commit`。
- **结论状态**: `PARTIAL`（静态巡检与 `nsh-m3@0.3.3` 图标导出核验已完成；受限于本机 Zeron Engine IPC 未监听与 macOS sandbox XPC 阻塞，未能跑通 `App.test.tsx` 运行时复现与截图验证，未标 `VERIFIED`）。

---

## 1. 根因定位：`warn svg: unsupported source`

### 1.1 根因确认（实测 `nsh-m3@0.3.3` 源码）

通过读取本机缓存 `~/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/index.ts` 与 `rounded.ts`（共 **4,116** 个导出）：
- `nsh-m3/icons/rounded` 等子路径导出的是 **URL 编码后的 `data:image/svg+xml,...` 字符串常量**，例如：
  ```ts
  export const ICON_10K: string = "data:image/svg+xml,%3Csvg fill=%22currentColor%22 xmlns=%22http://www.w3.org/2000/svg%22 ...";
  ```
- 可用子路径导出（`index.ts` 原文确认）：
  - `nsh-m3/icons`（命名空间 `outlined`, `filled`, `rounded`, `rounded_filled`, `sharp`, `sharp_filled`）
  - `nsh-m3/icons/outlined`、`nsh-m3/icons/filled`、`nsh-m3/icons/rounded`、`nsh-m3/icons/rounded-filled`、`nsh-m3/icons/sharp`、`nsh-m3/icons/sharp-filled`
- **直接原因**：仓库内 **8 个文件（共 57 处）** 直接把原始 `<svg xmlns="http://www.w3.org/2000/svg"...>` 字符串传给了 `<Icon source={...} />`，而不是 `nsh-m3/icons/*` 导出的 `data:image/svg+xml,...` URI。

### 1.2 Heart SVG（`M12 21.35l-1.45-1.32...`）精确位置（2 处）

1. `nsh/workbench/pages/PtiloDiscoverPage.tsx:203` — `DISCOVER_ICON_SVGS.heart`（传入 `DiscoverIcon` -> `<Icon source={...} />`，并作为 `iconSource` 传入 `VenireCoverTintedBentoCard`）
2. `nsh/workbench/pages/PtiloRecommendPage.tsx:230` — `M3_ICONS.heart`（传入 `<Icon source={...} />`）

### 1.3 全部 8 个内联 SVG 源码文件清单（57 处）

| 文件 | 命中数 | 精确行号 | 说明 |
| --- | ---: | --- | --- |
| `nsh/workbench/pages/PtiloDiscoverPage.tsx` | 18 | 193, 195, 197, 199, 201, **203 (heart)**, 205, 207, 209, 211, 213, 215, 217, 219, 221, 223, 225, 227 | `DISCOVER_ICON_SVGS` 原始 `<svg>` 字典 |
| `nsh/workbench/pages/PtiloRecommendPage.tsx` | 13 | 212, 214, 216, 218, 220, 222, 224, 226, 228, **230 (heart)**, 232, 249, 259 | 212–232 为 `M3_ICONS` 原始 `<svg>`；249、259 为 `makeArtGradientUri` 生成的 `data:image/svg+xml;utf8,...` 占位渐变图 |
| `nsh/workbench/pages/PtiloMePage.tsx` | 10 | 210, 212, 214, 216, 218, 220, 222, 224, 226, 228 | `ME_ICON_SVG` 原始 `<svg>`（L205 注释写明因 sandbox 无法读取图标子路径而暂用适配器） |
| `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx` | 10 | 60–69 | `LEGACY_GLYPH_SVGS` 原始 `<svg>` 字符串表 |
| `nsh/packages/venire-ui/src/components/expressive/VenireControlDial.tsx` | 2 | 328 (`DEFAULT_THUMB_ICON_SVG`), 331 (`CLOSE_ICON_SVG`) | 均直接传给 `<Icon source={...} />`（L372, L653） |
| `nsh/packages/venire-ui/src/components/expressive/VenireTriCheckbox.tsx` | 2 | 49 (`TRI_STATE_ICONS.include`), 51 (`TRI_STATE_ICONS.exclude`) | 均直接传给 `<Icon source={...} />`（L116） |
| `nsh/packages/venire-ui/src/components/expressive/VenireExpressiveAvatar.tsx` | 1 | 18 (`CHECK_ICON_SVG`) | 直接传给 `<Icon source={CHECK_ICON_SVG} />`（L202） |
| `nsh/packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer.tsx` | 1 | 21 (`CLOSE_ICON_SVG`) | 直接传给 `<Icon source={CLOSE_ICON_SVG} />`（L171） |

### 1.4 `nsh-m3@0.3.3` 兼容修复方案

1. **图标替换**：删除上述 8 个文件中的原始 `<svg xmlns="...">` 字符串常量，改为从 `nsh-m3/icons/rounded`（按视觉语义必要时辅以 `outlined` / `filled`）按需导入已核验常量。已确认存在的导出名示例：
   - Heart / 收藏：`FAVORITE`（替换 `PtiloDiscoverPage.tsx:203`、`PtiloRecommendPage.tsx:230`）
   - 关闭：`CLOSE`（替换 `VenireControlDial.tsx:331`、`VenireNonModalSideDrawer.tsx:21`）
   - 勾选 / 排除：`CHECK`、`REMOVE`（替换 `VenireTriCheckbox.tsx:49,51`、`VenireExpressiveAvatar.tsx:18`）
   - 默认添加圆标：`ADD_CIRCLE`（替换 `VenireControlDial.tsx:328`）
   - 其余常用：`AUTO_AWESOME`、`EXPLORE`、`GRID_VIEW`、`VIEW_AGENDA`、`DOWNLOAD`、`BOOKMARK`、`HISTORY`、`MENU`、`PALETTE`
2. **占位渐变图替换**：`PtiloRecommendPage.tsx:249,259` 的 `makeArtGradientUri` 生成 `data:image/svg+xml;utf8,...`，应改为主题语义色的 `<View>` / `<Canvas>` 渐变表面，避免 SVG 数据 URI 渲染器警告与暗/亮主题脱节。
3. **验证方式**：待宿主环境恢复 IPC 或脱离 sandbox 后，执行 `nsh test --offline --target macos --headless` 确认 `warn svg: unsupported source` 归零。

---

## 2. 跨页小细节缺陷分级清单

扫描范围：**548 个 TS/TSX 文件**（`nsh/workbench/pages/`、`nsh/packages/venire-ui/src/components/` 与 `nsh/workbench/` 非递归；排除 `.nsh`、`node_modules`、`screenshots`、`dist`、`out`）。

### P0（运行时告警 / 渲染失效风险）
- **内联 `<svg>` / SVG data URI（57 处 / 8 文件）**：见第 1 节，直接导致 `App.test.tsx` 中 `warn svg: unsupported source` 刷屏，包括 `PtiloDiscoverPage.tsx:203`、`PtiloRecommendPage.tsx:230` 两处 Heart SVG。

### P1（样式属性无效 / 截断与对比度风险）
1. **`style={{ numberOfLines }}` 无效样式属性残留（106 处 / 35 文件）**
   - 页面：`PtiloDiscoverPage.tsx`（12 处：389, 400, 628, 639, 716, 794, 817, 1066, 1159, 1162, 1343, 1346）、`PtiloRecommendPage.tsx`（8 处：452, 462, 570, 716, 740, 775, 861, 872）。
   - 组件重灾区：`PtiloMangaSeriesWorkspaceAdapter.tsx`（8）、`PtiloShaftRankCardsAdapter.tsx`（6）、`VenireWidgetCardShell.tsx`（6）、`PtiloArtistNovelSeriesSectionAdapter.tsx`（5）、`PtiloShaftRankControls.tsx`（5）、`PtiloTagActionMenuRow.tsx`（4）、`PtiloOverlayArtworkCard.tsx`（3）、`DetailLaneBPrimitives.tsx`（3）、`VenireWidgetInspector.tsx`（3），以及 `VenireExpressiveAvatar.tsx:218` 等另外 23 个文件。
   - Showcase：`WidgetBoardShowcase.tsx`（9）、`ExpressiveShowcase.tsx`（2）。
   - 建议：核对 NSH `Text` 组件截断 API（移除 `style` 对象内无效 `numberOfLines`，改为官方支持属性或容器约束）。
2. **`numberOfLines={N}` JSX prop 残留（8 处 / 3 文件）**
   - `nsh/packages/venire-ui/src/components/settings/PtiloCardsSettingControls.tsx`（5 处：103, 164, 348, 681, 871）
   - `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafInputs.tsx`（2 处：329, 444）
   - `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafSections.tsx`（1 处：249）
   - 建议：与 NSH `Text` 类型定义交叉核验是否生效，避免静默忽略导致长文本溢出。
3. **硬编码十六进制颜色与暗/亮主题对比度风险（Top 15 文件）**
   - `detail_tokens.ts`: 154、`PtiloSettingsPage.tsx`: 143、`chrome_tokens.ts`: 110、`bubbles/types.ts`: 98、`me_tokens.ts`: 92、`VenireEnergyDecorators.tsx`: 85、`PtiloLibraryPage.tsx`: 72、`PtiloRecommendPage.tsx`: 64、`PtiloDownloadStorageTilesAdapter.tsx`: 56、`search_tokens.ts`: 52、`WulfperlSkwirTabView.tsx`: 51、`settings_tokens.ts`: 49、`VenireSidebarNavItem.tsx`: 47、`ExpressiveShowcase.test.tsx`: 44、`PtiloDiscoverPage.tsx`: 38。
   - 具体示例：`VenireExpressiveAvatar.tsx:196` 在线绿点硬编码 `theme().isDark ? "#4ADE80" : "#15803D"`，应优先收敛至语义 token 或受控状态色板。
   - 建议：优先清理页面与共享组件内的裸 `#FFFFFF` / `rgba(0,0,0,0.52)` 等固定色，替换为 `theme().colors.*`（`surface`、`onSurface`、`onSurfaceVariant`、`outlineVariant`、`scrim` 等），并逐页核验亮/暗主题对比度。

### P2（视觉一致性 / 伪图标打磨）
- **Unicode 伪图标（19 处 / 6 文件）**
  - `ConnectedButtonGroup.tsx`（12 处，作为 `LEGACY_GLYPH_SVGS` 键名）
  - `ConnectedSettingsToolbar.tsx`（3 处，如 L22 `"▤"`）
  - `VenireSidebarWorkspaceHeader.tsx`（1 处，L127 `" ★"`）
  - `PtiloSearchTypeSwitcher.tsx`（1 处，L198 `"✓"`）
  - `BubblesShowcase.test.tsx`（1 处）、`SidebarShowcase.test.tsx`（1 处）
  - 建议：迁移为 `nsh-m3/icons/rounded` 图标，避免跨平台字体回退导致的基线偏移与字重不一致。

---

## 3. 写域与热点归属说明（未修改）

以下热点/受限文件本轮仅记录变更建议，未动任何一行代码：
- `nsh/workbench/App.tsx`（禁改）
- `nsh/theme.json`（禁改）
- `nsh/packages/venire-ui/src/index.ts`（禁改）
- `nsh/migration/ledger/`、`vendor/`、`flutter/`（禁改）
- 后续并行修复建议拆分：
  - 页面侧（`PtiloDiscoverPage.tsx`、`PtiloRecommendPage.tsx`、`PtiloMePage.tsx`）→ 由对应页面负责人替换图标与清理 `style.numberOfLines`
  - 公共组件侧（`ConnectedButtonGroup.tsx`、`VenireControlDial.tsx`、`VenireTriCheckbox.tsx`、`VenireExpressiveAvatar.tsx`、`VenireNonModalSideDrawer.tsx`）→ 按单一负责人批次切换至 `nsh-m3/icons/rounded`

---

## 4. 命令、退出码与当前阻塞

| 命令 / 操作 | 退出码 | 结果 |
| --- | ---: | --- |
| Python `os.walk` 静态扫描（548 TS/TSX 文件） | `0` | 完成 SVG、`numberOfLines`、硬编码颜色、Unicode 伪图标统计 |
| Python 核对 `~/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/{index,rounded}.ts` | `0` | 确认 4,116 个 `rounded` 导出且均为 `data:image/svg+xml,...` URI |
| `client:view_file`（4 个 expressive 组件 + `PtiloDiscoverPage.tsx` + `PtiloRecommendPage.tsx` + `PtiloMePage.tsx` + `ConnectedButtonGroup.tsx`） | 成功 | 精确核对行号与调用方式 |

**当前阻塞**：
1. `zeron status` 显示 IPC 未监听（`127.0.0.1:27654`），MCP 接口返回 `401 Unauthorized`，无法经 Zeron 派发宿主测试。
2. 本机 sandbox 执行 `nsh test --offline --target macos --headless` 仍受 `com.apple.hiservices-xpcservice` 与 dev server 权限限制阻塞，本轮未产出运行时 `App.test.tsx` 复现日志与截图。
3. 因此本轮不标 `VERIFIED`，仅交付静态巡检证据与精确修复方案。

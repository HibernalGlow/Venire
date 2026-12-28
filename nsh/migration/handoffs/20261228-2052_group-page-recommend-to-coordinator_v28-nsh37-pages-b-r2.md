# [V28-NSH37-PAGES-B-R2] 移除 `PtiloMePage` 与 `PtiloLibraryPage` 硬编码 `#ACD28B` 绿色种子

- **发件组**：`group-page-recommend`
- **收件方**：`coordinator`
- **任务**：按 NSH-37 变更单，移除 `PtiloMePage.tsx` 与 `PtiloLibraryPage.tsx` 中写死的 `#ACD28B` 绿色种子（设置页留给 13:58 Neon 动态舞台攻坚）
- **时间**：`2026-12-28 20:52`

## 改动文件与替换清单

1. **`nsh/workbench/pages/PtiloMePage.tsx`**
   - 移除 `ThemeProvider`（`nsh-m3`）直接导入，改为导入 `VenireExpressiveThemeProvider`（`../../packages/venire-ui/src/components/expressive/expressive_theme`）。
   - L692–698：将 `<ThemeProvider seed="#ACD28B" scheme="expressive" colors={colorOverrides()} containerColor="surface" style={...}>` 替换为 `<VenireExpressiveThemeProvider scheme="expressive" extraColors={colorOverrides()} containerColor="surface" appearanceOverride={isDark() ? "dark" : "light"}>`（并将 `flex: 1, width: "100%", height: "100%"` 移至内层 `ptilo_me_page` `<View>` 上）。
   - 同步更新闭合标签为 `</VenireExpressiveThemeProvider>`。

2. **`nsh/workbench/pages/PtiloLibraryPage.tsx`**
   - 导入 `useVenireExpressiveTheme`（`../../packages/venire-ui/src/components/expressive/expressive_theme`），在 `LibraryArtworkCard` 与 `PtiloLibraryPage` 中调用 `const theme = useVenireExpressiveTheme();`。
   - 替换全部 5 处硬编码 `#ACD28B`：
     - L390：`borderColor` 选中态 → `theme().colors.primary`
     - L471：Keep 角标图标颜色 → `theme().colors.primary`
     - L525：已关注画师头像底色 → `theme().colors.primary`（未关注分支保留 `#7EC8C3`）
     - L1146：标签筛选栏标题文字颜色 → `theme().colors.primary`
     - L1376：Keep 分区标题图标颜色 → `theme().colors.primary`

## 验证命令与退出码

1. **`grep -rn -i "#ACD28B"` 检查上述 2 个文件**：`exit_code=0`，**零命中**。
2. **临时将 2 个页面加入 `group_page_recommend/tsconfig.json` 后运行 `nsh check --offline`**：
   - 过滤 `nsh-m3/icons/` 沙箱路径不可读（`Operation not permitted`）报错后，**零其他类型错误**（`PtiloMePage.tsx` 与 `PtiloLibraryPage.tsx` 对 `VenireExpressiveThemeProvider` / `useVenireExpressiveTheme` 的引用与类型全部通过）。
   - 原始命令 `exit_code=1`（仅因沙箱禁止 `tsc` 读取 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts` 导致的 `TS2305`）。
3. **还原 `group_page_recommend/tsconfig.json` 后**：`nsh check --offline` 同样仅剩沙箱 `nsh-m3/icons/rounded` `TS2305`（`exit_code=1`）。

## 边界说明

- **仅修改**：`nsh/workbench/pages/PtiloMePage.tsx`、`nsh/workbench/pages/PtiloLibraryPage.tsx`（及本只追加 handoff）。
- **未修改**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未提交**：未执行 `git commit`。

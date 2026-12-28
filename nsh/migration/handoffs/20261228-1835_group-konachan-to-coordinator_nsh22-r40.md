# [V28-IMPL-NSH22-KONACHAN-R40] `NSH-22` Konachan 分页边界 / 长标签截断 / 三主题适配

- **时间**: 2026-12-28T01:38:00-08:00
- **任务**: 完善 `group_konachan/KonachanRealParity.tsx` 分页边界禁用态、长标签换行/截断保护与 Dark / Light / Energy 三主题适配，扩充 `KonachanRealParity.test.tsx` 断言
- **写域边界**: 仅修改 `group_konachan/KonachanRealParity.tsx`、`group_konachan/KonachanRealParity.test.tsx` 及新增本 handoff；未修改 `ledger/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 实作改动明细

1. **`nsh/migration/screenshots/group_konachan/KonachanRealParity.tsx`**
   - **修复死主题开关并接入三主题**：原 `nsh-m3` `ThemeProvider` 未消费 `isDark` signal，现改为 `VenireExpressiveThemeProvider` + `useVenireExpressiveTheme()`，真实支持 **Dark / Light / Energy Dark / Energy Light**。新增 `isEnergy` signal、`toggle-energy` 测试控制与顶栏 `konachan-theme-badge`（`"常规 · 暗"` / `"常规 · 亮"` / `"Energy · 暗"` / `"Energy · 亮"`）。
   - **长标签截断保护（零 `numberOfLines`）**：新增码点安全截断函数 `truncateKonachanLabel(text, maxChars)`，应用于卡片标题（移动 `20` / 桌面 `34`）与画师名（移动 `12` / 桌面 `20`），并补齐 `flexShrink: 1, minWidth: 0`。
   - **分页边界与窄屏保护**：`konachan-pagination` 补齐 `flexWrap: "wrap", rowGap: 6, columnGap: 8`；`konachan-page-prev` / `konachan-page-next` 在 `disabled` 边界下输出明确无障碍语义（`"上一页（已到首页）"` / `"下一页（已到末页）"`）。

2. **`nsh/migration/screenshots/group_konachan/KonachanRealParity.test.tsx`**
   - 新增分页越界钳位断言：首页再点 `konachan-page-prev` 仍停留 `"第 1 / 2 页"`；末页再点 `konachan-page-next` 仍停留 `"第 2 / 2 页"`。
   - 新增三主题切换与截图断言：`常规 · 亮`、`Energy · 暗`（`nsh/konachan_desktop_energy_dark.png`）、`Energy · 亮`（`nsh/konachan_desktop_energy_light.png`），现共采集 **10 张** NSH 截图。
   - 新增移动端 `293×604` 下的 `"第 1 / 2 页"` 分页显示断言。

## 2. 验证状态与解锁命令

锁释放后可执行：

```bash
cd nsh/migration/screenshots/group_konachan && nsh check --offline && nsh build --offline && nsh test --offline --target macos --headless KonachanRealParity.test.tsx
```

当前未跑无头构建与测试，未标 `VERIFIED`。

# [V28-IMPL-NSH22-KONACHAN-FIX-R39] `NSH-22` Konachan 实作加固（评级 / 分页 / 空态 / 无障碍）

- **时间**: 2026-12-28T01:32:00-08:00
- **任务**: 完善 `nsh/migration/screenshots/group_konachan/KonachanRealParity.tsx` 与 `KonachanRealParity.test.tsx`，对齐 `nsh-m3@0.3.3`
- **写域边界**: 仅修改 `group_konachan/KonachanRealParity.tsx`、`group_konachan/KonachanRealParity.test.tsx` 及新增本 handoff；未触碰 `ledger/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 实作改动明细

1. **`nsh/migration/screenshots/group_konachan/KonachanRealParity.tsx`**（`656` 行，`diff{()[]}=(0, 0, 0)`，`a11y=28`，较前增 7 处）
   - **评级角标三档覆盖与语义增强**：`SAMPLE_ITEMS` 原 4 项均为 `"S"`，已调整 `375203` 为 `"Q"`（`tertiaryContainer`/`onTertiaryContainer`）、`375204` 为 `"E"`（`errorContainer`/`onErrorContainer`），并将 `accessibilityLabel` 细化为 `"评级 S 全年龄"` / `"评级 Q 敏感"` / `"评级 E 限制级"`。
   - **分页交互状态重置**：在切换分栏（`selectedTabId`）、输入/提交/清空搜索（`onQueryChange`/`onSubmit`/`onClearQuery`）与切换快捷标签（`onToggleTag`）时统一执行 `currentPage.set(1)`，避免停留在旧页码。
   - **分页指示器升级为 `nsh-m3@0.3.3` `Badge`**：`konachan-page-indicator` 从 `<Text>` 升级为 `<Badge inline containerColor="surfaceContainerHigh" contentColor="onSurface" accessibilityLabel="当前第 X 页，共 Y 页" />`，与 `GelbooruPaginationBar` 对齐。
   - **无障碍补全**：补齐顶栏原型/引擎徽标、卡片收藏数徽标、分页容器 `konachan-pagination` 的 `accessibilityLabel`。
   - **空态显式触发器**：新增 `toggle-empty-state` 控制项并接入 `effectiveState`，确保空态 UI 与 `konachan-empty-reset` 可被自动化测试确定性触发。

2. **`nsh/migration/screenshots/group_konachan/KonachanRealParity.test.tsx`**（`141` 行，`diff{()[]}=(0, 0, 0)`）
   - 新增 **4b** 断言：校验第 1 页含 `S` / `Q` 评级与 `"第 1 / 2 页"`，翻至第 2 页校验 `"第 2 / 2 页"` 与 `E` 评级，再翻回第 1 页。
   - 新增 **4c** 断言：触发 `toggle-empty-state` 断言 `"暂无匹配壁纸"`、新增空态截图 `nsh/konachan_desktop_dark_empty.png`，并点击 `konachan-empty-reset` 校验恢复（现共采集 **8 张** NSH 截图）。

## 2. 验证状态与解锁命令

全部改动文件 `<= 1000` 行、`diff{()[]}=(0, 0, 0)`，零硬编码 hex / `numberOfLines` / 内联 `<svg>`。因共享 `nsh` 锁未在 R39 重跑无头构建与测试（不标 `VERIFIED`），锁释放后可执行：

```bash
cd nsh/migration/screenshots/group_konachan && nsh check --offline && nsh build --offline && nsh test --offline --target macos --headless KonachanRealParity.test.tsx
```

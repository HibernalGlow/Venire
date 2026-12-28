# Handoff: V28-BIG-NSH42-BACK-IMPL-R26 (`NSH-42` Predictive Back 多文件闭环)

- **时间**: 2026-12-28 17:35
- **方向**: worker → coordinator
- **任务**: `V28-BIG-NSH42-BACK-IMPL-R26`（推进 `NSH-42` AC #3 Predictive Back）
- **状态**: `PARTIAL`（组件契约、独立 Showcase/单测与静态校验已完成；`App.tsx` 接入清单已就绪，沙箱无 `nsh` CLI 未运行 `nsh check` / `nsh test`）

## 1. 规范依据

- `.agents/skills/nsh-mobile-adaptation/SKILL.md`
- `.agents/skills/nsh/references/rust-ui.md`（lines 321-322 `dialog().on_cancel`、lines 407-425 `navigation().on_dismiss` / `.pop_on_back(false)` + `.on_back_press(..)`）

## 2. 本轮修改与新增文件

### 修改（R26 补齐 `search_workspace/` 剩余 4 个适配器）
1. `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSourceScopeSheetAdapter.tsx`（324 行）
   - 在已有 `onDismiss?: () => void` 基础上补齐 `onCancel?: () => void` 与 `onBackPress?: () => boolean` 可选 props。
2. `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchTypeSwitcher.tsx`（226 行）
   - 补齐 `onDismiss?` / `onCancel?` / `onBackPress?: () => boolean`。
   - `<Overlay>` 接入 `onPressOutside={closeMenu}`、`onCancel={handleOverlayCancel}`，菜单开启时优先关闭内部弹层，再按 `onBackPress` → `onCancel` → `onDismiss` 逐级回调。
3. `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSourceScopeStrip.tsx`（626 行）
   - 补齐 `onDismiss?` / `onCancel?` / `onBackPress?: () => boolean`。
   - 双 `<Overlay>`（`sourceMenuOpen` / `toolsSheetOpen`）接入 `closeSourceMenu` / `closeToolsSheet` 与 `handleOverlayCancel("source" | "tools")`，优先消费当前打开的内部弹层。
4. `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchPresetAdapters.tsx`（689 行）
   - `PtiloSearchPresetChipProps` 与 `PtiloSearchPresetCardAdapterProps` 均补齐 `onDismiss?` / `onCancel?` / `onBackPress?: () => boolean`。
   - 两处 `<Overlay>`（预设操作菜单 / 站点作用域菜单）均接入内部优先关闭与返回回调链。

### 新增
5. `nsh/workbench/PredictiveBackShowcase.tsx`（181 行）
   - 导出纯状态转移函数 `resolvePredictiveBackStep` 与交互演示组件 `PredictiveBackShowcase`。
   - 严格按 `searchOverlay -> switcherPopover -> activeDetail -> settingsSubPage -> subTab(回 recommend) -> root(返回 false 交由系统)` 顺序消费。
6. `nsh/workbench/PredictiveBackShowcase.test.tsx`（154 行）
   - 3 个 `nsh/test` 单测：
     - `Popover -> 详情 -> 子Tab -> 根(false)` 四步 `app.back()` 链断言；
     - 内层搜索浮层与设置子页优先消费返回断言；
     - `onBackPress` 返回 `true` 截断 vs 返回 `false` 回退 `onCancel -> onDismiss` 契约断言。

### 更新
7. `backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`

### 复核（R25 已完成，R26 静态回归确认）
- `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`（914 行）：`onDismiss`, `onCancel`, `onBackPress`
- `nsh/workbench/pages/PtiloSettingsPage.tsx`（990 行，`<= 1000`）：`onDismiss`, `onCancel`, `onBackPress`
- `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx`（419 行）：`onDismiss`, `onCancel`, `onBackPress`
- `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBar.tsx`（619 行）：`onDismiss`, `onCancel`, `onBackPress`

## 3. `App.tsx` 精确接入 diff 清单（供协调者执行，本轮未触碰 `App.tsx`）

1. **导入 `resolvePredictiveBackStep`**（来自 `./PredictiveBackShowcase`）或在 `App.tsx` 根层定义等价 `handleRootBackPress(): boolean`：
   ```ts
   const handleRootBackPress = (): boolean => {
     const step = resolvePredictiveBackStep({
       switcherOpen: switcherOpen() || topCustomizerOpen(),
       activeDetailId: activeDetailId(),
       selectedNav: selectedNav(),
       searchOverlayOpen: searchOverlayOpen(),
       settingsSubPage: settingsSubPage(),
     });
     if (!step.consumed) return false; // 交由 Android 系统 Predictive Back
     if (step.action === "close_search_overlay") setSearchOverlayOpen(false);
     if (step.action === "close_popover") {
       setSwitcherOpen(false);
       setTopCustomizerOpen(false);
     }
     if (step.action === "close_detail") setActiveDetailId(null);
     if (step.action === "close_settings_subpage") setSettingsSubPage(null);
     if (step.action === "return_recommend") setSelectedNav("recommend");
     return true;
   };
   ```
2. **原生 Navigation Stack 同步（遵循 `rust-ui.md` L408, L416-417, L424-425）**：
   - 详情页 / 设置子页若挂载在原生导航栈上：加 `pop_on_back(false)` + `on_back_press(handleRootBackPress)`，并强制绑定 `on_dismiss` 同步 `activeDetailId` / `settingsSubPage` 信号。
   - 若为根容器外的 Android 返回键：挂 `on_back_press(handleRootBackPress)`。
3. **透传各组件无破坏可选回调**：
   - `<VenireWorkspaceSwitcherPopover ... onDismiss={() => setSwitcherOpen(false)} onCancel={() => setSwitcherOpen(false)} onBackPress={() => { setSwitcherOpen(false); return true; }} />`
   - `<PtiloImageDetailPage ... onDismiss={() => setActiveDetailId(null)} onCancel={() => setActiveDetailId(null)} onBackPress={handleDetailBackPress} />`
   - `<PtiloSettingsPage ... onDismiss={() => setSettingsSubPage(null)} onCancel={() => setSettingsSubPage(null)} onBackPress={handleSettingsBackPress} />`
   - `<PtiloSearchBar ... />`、`PtiloSearchTypeSwitcher`、`PtiloSearchSourceScopeStrip`、`PtiloSearchSourceScopeSheetAdapter`、`PtiloSearchPresetAdapters`：透传 `onDismiss` / `onCancel` / `onBackPress` 与浮层开关信号保持同步。

## 4. 命令退出码与静态校验结果

- `python3` 静态审计（10 个 R25+R26 目标文件） → **`exit 0`**
  - 全部 10 个文件：`brace_diff=0`, `paren_diff=0`
  - `PtiloSettingsPage.tsx`: 990 行（未超 1000 行上限）
  - `PtiloSearchPresetAdapters.tsx`: 689 行（未超 700 行子模块上限）
- `which nsh` → **`nsh_not_on_path`**
- 禁改边界检查：`git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/` → 仅存在任务启动前已有的 `M nsh/workbench/App.tsx` 与 `? vendor/ptilo`，本轮未修改任何禁改路径，未执行 `git commit`。

## 5. 阻塞与待办

- **阻塞**：当前执行环境无 `nsh` CLI（`nsh_not_on_path`），无法在本机直接执行 `nsh check --offline` 与 `nsh test PredictiveBackShowcase.test.tsx`。
- **建议下一步**：
  1. 在具备 `nsh` CLI 的环境运行 `cd nsh/workbench && nsh check --offline && nsh test PredictiveBackShowcase.test.tsx`；
  2. 由协调者按第 3 节清单完成 `App.tsx` 的 `pop_on_back(false)` / `on_back_press` / `on_dismiss` 接线并在 Android 真机复测 Predictive Back 手势。

# NSH-42 + NSH-39 `App.tsx` 主壳层合入补丁清单（V28-BIG-NSH42-APP-CHECKLIST-R29）

- **时间**: 2026-12-28
- **目标文件（本轮未修改，供 coordinator 逐块应用）**: `nsh/workbench/App.tsx`（当前 1099 行）
- **关联契约单测**: `nsh/workbench/Nsh42ShellContract.test.tsx`
- **关联任务**: `NSH-42`（Safe Area / Predictive Back / 隐藏 `wulfperl`）、`NSH-39`（顶部自定义系统）、`NSH-37`（动态色种子透传）

## 0. 顶部导入补齐（`App.tsx` L16–60）

```diff
-import { mount, Scroll, signal, Text, View } from "nsh";
+import { accentColor, mount, Scroll, signal, Text, View } from "nsh";
 import { platform } from "os";
+import {
+  VenireExpressiveThemeProvider,
+  type VenirePalettePreset,
+} from "../packages/venire-ui/src/components/expressive/expressive_theme";
+import { resolvePredictiveBackStep } from "./PredictiveBackShowcase";
```

---

## 1. Block 1：`safe_area().bottom` → 5 个移动页面与 `VenireEnergyFloatingDock`

### 现状（精确行号）
- `App.tsx` L906：`paddingTop: isCompact() ? 32 : 0`（硬编码顶部状态栏避让）
- `App.tsx` L931/935/939/943/947/951/955/959/967：9 处 `<View class="flex-1 pb-[88px]">`（含 5 个核心移动页 `search` / `discover` / `recommend` / `following` / `library` 及 `me` / `settings` / `wulfperl` / fallback）
- `App.tsx` L980：`bottomInset={20}`（硬编码 Dock 底边距）
- `App.tsx` L1076：`paddingTop: isCompact() ? 36 : 0`（硬编码顶栏编辑器顶部避让）

### 补丁（`App.tsx` `App()` 内部）
```ts
// Safe Area insets（优先读取平台原生 safe_area() 注入，回退到保守默认）
const safeTop = () => (isMobileOs ? 32 : 0);
const safeBottom = () => (isMobileOs ? 20 : 0);
// 建议在原生壳层通过 safe_area() / onInsetsChange 更新：
// const safeBottom = signal(isMobileOs ? 20 : 0);
// const safeTop = signal(isMobileOs ? 32 : 0);
const mobileDockBottomInset = () => Math.max(12, safeBottom());
const mobileDockClearance = () => mobileDockBottomInset() + 68;
```

```diff
-      {currentDetailData() && activeDetailArtwork() ? (
-        <View class="flex-1" style={{ paddingTop: isCompact() ? 32 : 0 }}>
+      {currentDetailData() && activeDetailArtwork() ? (
+        <View class="flex-1" style={{ paddingTop: isCompact() ? safeTop() : 0 }}>
```

```diff
-          {selectedNav() === "search" ? (
-            <View class="flex-1 pb-[88px]">
+          {selectedNav() === "search" ? (
+            <View class="flex-1" style={{ paddingBottom: mobileDockClearance() }}>
               {renderSearchWorkspace(true)}
             </View>
-          ) : selectedNav() === "discover" ? (
-            <View class="flex-1 pb-[88px]">
+          ) : selectedNav() === "discover" ? (
+            <View class="flex-1" style={{ paddingBottom: mobileDockClearance() }}>
               {renderDiscoverWorkspace(true)}
             </View>
-          ) : selectedNav() === "recommend" ? (
-            <View class="flex-1 pb-[88px]">
+          ) : selectedNav() === "recommend" ? (
+            <View class="flex-1" style={{ paddingBottom: mobileDockClearance() }}>
               {renderRecommendWorkspace(true)}
             </View>
-          ) : selectedNav() === "following" ? (
-            <View class="flex-1 pb-[88px]">
+          ) : selectedNav() === "following" ? (
+            <View class="flex-1" style={{ paddingBottom: mobileDockClearance() }}>
               {renderFollowingWorkspace(true)}
             </View>
-          ) : selectedNav() === "library" ? (
-            <View class="flex-1 pb-[88px]">
+          ) : selectedNav() === "library" ? (
+            <View class="flex-1" style={{ paddingBottom: mobileDockClearance() }}>
               {renderLibraryWorkspace(true)}
             </View>
// 同理替换 me (L951)、settings (L955)、wulfperl (L959)、fallback (L967)
```

```diff
           <VenireEnergyFloatingDock
             destinations={mobileDockTabs()}
             activeId={selectedNav}
             onSelect={handleSelectNav}
             isDark={isDark}
             workspaceShort={() => activeWorkspace().icon}
             workspaceAccent={() => activeWorkspace().accentColorHex}
             onPressWorkspace={() => switcherOpen.update((v) => !v)}
-            bottomInset={20}
+            bottomInset={mobileDockBottomInset()}
           />
```

> **Rust 侧同步**：按 `.agents/skills/nsh/references/rust-ui.md`，原生容器改用 `.pt_safe_area()` / `.pb_safe_area_plus(px(68.0))`，并在 `open({ safeArea: { top, bottom } })` 下验证不遮挡。

---

## 2. Block 2：Android Predictive Back 四级返回链

消费顺序（严格复用 R26 `resolvePredictiveBackStep`）：
1. **搜索子浮层 / 顶部定制器 / 工作区 Popover** → 关闭弹层，返回 `true`
2. **详情页（`activeDetailId`）** → 关闭详情并清空 `detailDataOverride`，返回 `true`
3. **非 `recommend` 子 Tab** → 回退到 `recommend`，返回 `true`
4. **根页面（`recommend` 且无浮层）** → 返回 `false`，交由 Android 系统执行 Predictive Back 动画/退出

```ts
const handleRootBackPress = (): boolean => {
  const step = resolvePredictiveBackStep({
    switcherOpen: switcherOpen() || topCustomizerOpen(),
    activeDetailId: activeDetailId(),
    selectedNav: (selectedNav() === "discover" ||
      selectedNav() === "search" ||
      selectedNav() === "me"
      ? selectedNav()
      : selectedNav() === "recommend"
        ? "recommend"
        : "search"),
  });
  if (!step.consumed) return false;
  if (step.action === "close_popover") {
    if (topCustomizerOpen()) {
      topCustomizerOpen.set(false);
    } else {
      switcherOpen.set(false);
    }
    return true;
  }
  if (step.action === "close_detail") {
    activeDetailId.set(null);
    detailDataOverride.set(null);
    return true;
  }
  if (step.action === "return_recommend") {
    handleSelectNav("recommend");
    return true;
  }
  return false;
};
```

### 组件可选回调接线（全部已在 R25/R26 完成无破坏可选 props）
- `PtiloImageDetailPage`（L907–925）：透传 `onDismiss` / `onCancel` / `onBackPress={() => { activeDetailId.set(null); detailDataOverride.set(null); return true; }}`
- `PtiloSettingsPage`（L879–883）：透传 `onDismiss` / `onCancel` / `onBackPress={handleRootBackPress}`
- `VenireWorkspaceSwitcherPopover`（L1055–1065）：已有 `onDismiss={() => switcherOpen.set(false)}`，补齐 `onCancel={() => switcherOpen.set(false)}` 与 `onBackPress={() => { switcherOpen.set(false); return true; }}`
- `PtiloTopBarCustomizerPanel`（L1078–1091）：已有 `onCancel={() => topCustomizerOpen.set(false)}`，外层遮罩与原生 `dialog()` 需绑定 `.pop_on_back(false)` + `.on_back_press(handleRootBackPress)` + `.on_dismiss(...)`。

---

## 3. Block 3：`NSH-39` 顶部自定义系统与 `NSH-37` 动态色种子透传

### 现状（精确审计）
- `App.tsx` 当前 **0 处**引用 `VenireExpressiveThemeProvider` / `resolveThemeSeedConfig` / `customSeedColor` / `useDynamicColor` / `themePreset`。
- `NSH-39` 顶栏编辑器状态已接入：`topCustomizerOpen`（L358）、`topBarConfig`（L398）、`topBarBubblePlacement`（L399）、`PtiloTopBarCustomizerPanel`（L1078–1091）。

### 补丁
```ts
const resolvedSeed = () => sharedStore.resolveThemeSeedConfig(accentColor());
```

在 `App()` 最外层 `return (` 包裹 `<VenireExpressiveThemeProvider>`：
```tsx
  return (
    <VenireExpressiveThemeProvider
      preset={resolvedSeed().preset as VenirePalettePreset}
      customSeedColor={resolvedSeed().source === "customSeedColor" ? resolvedSeed().seed : null}
      amoledBlack={sharedStore.amoledBlack()}
      appearanceOverride={isDark() ? "dark" : "light"}
      containerColor="surface"
    >
      <View
        class="flex-1 relative"
        style={{ backgroundColor: bg() }}
        ...
      >
        {/* 现有主壳层 */}
      </View>
    </VenireExpressiveThemeProvider>
  );
```

> `NSH-39` `PtiloTopBarCustomizerPanel`（L1078）保持 `saveTopBarCustomizationToStore(sharedStore, next, bubble)` 写回 `~/.freya/`；补齐外层 `paddingTop: isCompact() ? safeTop() : 0`。

---

## 4. Block 4：隐藏无 Skwir 构建下 `wulfperl` Tab 及启动回退 `recommend`

### 现状（精确行号）
- `App.tsx` L300：`type PtiloShellNavId` 含 `"wulfperl"`
- `App.tsx` L316–317：`normalizeNavId` 直接放行 `"wulfperl"`
- `App.tsx` L395–396：`resolveDesktopDestinations()` / `resolveMobileDockTabs()` 未显式传 `includeWulfperl`
- `App.tsx` L577/586/688：`startupTab` 与切换工作区目标 Tab 未按 `skwirEnabled` 过滤
- `App.tsx` L958（移动端）/ L1041（桌面端）：`selectedNav() === "wulfperl"` 无条件渲染 `<WulfperlSkwirTabView>`

### 补丁
```ts
const skwirEnabled = () =>
  !isMobileOs && sharedStore.boolValue("wulfperlBackend.skwirEnabled", false);
```

```diff
-function normalizeNavId(raw: string | null | undefined): PtiloShellNavId {
+function normalizeNavId(
+  raw: string | null | undefined,
+  allowWulfperl = false,
+): PtiloShellNavId {
   switch ((raw ?? "").trim()) {
     case "discover":
       return "discover";
     case "following":
       return "following";
     case "library":
       return "library";
     case "me":
       return "me";
     case "settings":
       return "settings";
     case "search":
       return "search";
     case "wulfperl":
-      return "wulfperl";
+      return allowWulfperl ? "wulfperl" : "recommend";
```

```diff
-  const desktopDestinations = () => sharedStore.resolveDesktopDestinations();
-  const mobileDockTabs = () => sharedStore.resolveMobileDockTabs();
+  const desktopDestinations = () =>
+    sharedStore.resolveDesktopDestinations(undefined, skwirEnabled());
+  const mobileDockTabs = () =>
+    sharedStore.resolveMobileDockTabs(undefined, skwirEnabled());
```

```diff
-          ) : selectedNav() === "wulfperl" ? (
+          ) : skwirEnabled() && selectedNav() === "wulfperl" ? (
             <View class="flex-1" style={{ paddingBottom: mobileDockClearance() }}>
               <WulfperlSkwirTabView
                 compact={true}
                 isDark={isDark}
                 onToggleTheme={handleToggleDarkMode}
               />
             </View>
```

桌面端 L1041 同理改为 `skwirEnabled() && selectedNav() === "wulfperl"`；`bootOriginalRustBackend`（L586）与 `handleSwitchWorkspace`（L688）均传入 `normalizeNavId(..., skwirEnabled())`。

---

## 5. 合入后验证命令

```bash
cd nsh/workbench
nsh check --offline
nsh test --offline Nsh42ShellContract.test.tsx
nsh test --offline PredictiveBackShowcase.test.tsx
nsh test --offline FreyaSharedStore.test.tsx
```

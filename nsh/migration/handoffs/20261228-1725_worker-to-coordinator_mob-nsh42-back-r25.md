# Handoff: 【V28-MOB-NSH42-BACK-R25】`NSH-42` 移动端返回键 / 预测性返回组件契约审计与 `App.tsx` 接入清单

- **From**: `worker`
- **To**: `coordinator`
- **Task**: `NSH-42`（移动端适配：返回键 / Predictive Back 契约补齐，**不改 `App.tsx`**）
- **Timestamp**: `2026-12-28T17:25`

## 1. 改动文件（严格遵循写入边界）
- `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`
- `nsh/workbench/pages/PtiloSettingsPage.tsx`
- `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx`
- `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBar.tsx`
- `nsh/migration/handoffs/20261228-1725_worker-to-coordinator_mob-nsh42-back-r25.md`（本文件，只追加）

未触碰：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 规范依据
- `.agents/skills/nsh-mobile-adaptation/SKILL.md` §3（Predictive Back 四级消费顺序与 `dialog().on_cancel`）
- `.agents/skills/nsh/references/rust-ui.md`：
  - L321–322：`dialog().on_cancel` 响应 Escape、Android 返回键、遮罩点击与下滑关闭；不置 `open=false` 会保持打开。
  - L408, L416–417：原生 `navigation()` 栈**必须**绑定 `.on_dismiss` 同步裁剪路由信号。
  - L424–425：拦截返回退出需提前设置 `.pop_on_back(false)` + `.on_back_press(..)`；栈外根页面使用 `on_back_press(|| { ..; true })`。

## 3. 组件级返回契约审计与补齐（全部为无破坏可选 props）

| 组件 | 原有接口 | 本轮补齐 / 接线 |
|---|---|---|
| `detail/PtiloImageDetailPage.tsx` | `onClose: () => void` | 新增可选 `onDismiss?` / `onCancel?` / `onBackPress?: () => boolean`；新增分层 `handleBackClose()`（先关桌面 `drawerOpen` / 移动 `mobilePanel` / `dialExpanded`，再调用 `onBackPress` → `onDismiss` / `onCancel` / `onClose`），已接管返回按钮、关闭按钮与底部 `VenireDetailCollapsePill`。 |
| `pages/PtiloSettingsPage.tsx` | `onBack?: () => void` | 新增可选 `onDismiss?` / `onCancel?` / `onBackPress?: () => boolean`；移动端 `settings-home-back` 按钮改为任意回调存在时渲染，按 `onBackPress` → `onBack` / `onDismiss` / `onCancel` 派发。 |
| `bubbles/VenireWorkspaceSwitcherPopover.tsx` | `onDismiss?: () => void` | 新增可选 `onCancel?` / `onBackPress?: () => boolean`；统一 `emitDismiss()` 接线至原生 `<Popover onOpenChange>`（`!ev.open` 时）与受控遮罩 `onPress`。 |
| `search_workspace/PtiloSearchBar.tsx` | `onClear: () => void`（已有 `<Overlay onCancel>`） | 新增可选 `onDismiss?` / `onCancel?` / `onBackPress?: () => boolean`；`<Overlay onPressOutside>` 与 `onCancel` 同步关闭下拉联想并派发上述回调。 |

## 4. `App.tsx` 接入清单（只读文档，未改 `App.tsx`）

按 `nsh-mobile-adaptation` §3 四级消费优先级，在 `nsh/workbench/App.tsx` 建议接入以下最小改动：

1. **定义根级返回分发函数 `handleRootBackPress(): boolean`**（放于 `App()` 内 `bootOriginalRustBackend()` 之后）：
   ```ts
   const handleRootBackPress = (): boolean => {
     // 1. 先关闭顶栏定制器与工作区切换 Popover
     if (topCustomizerOpen()) {
       topCustomizerOpen.set(false);
       return true;
     }
     if (switcherOpen()) {
       switcherOpen.set(false);
       return true;
     }
     // 2. 再关闭图片详情覆层
     if (activeDetailId() !== null) {
       activeDetailId.set(null);
       detailDataOverride.set(null);
       return true;
     }
     // 3. 非 recommend 子 Tab 回到 recommend
     if (selectedNav() !== "recommend") {
       handleSelectNav("recommend");
       return true;
     }
     // 4. 已在 recommend 根态：交还系统执行 Predictive Back 退出
     return false;
   };
   ```
2. **原生返回拦截与导航栈同步（Rust/NSH 宿主接入点）**：
   - 若后续将 `App.tsx` 迁入原生 `navigation()` 栈：
     - 详情覆层/设置子页路由均显式绑定 `.on_dismiss` 同步清理 `activeDetailId` / `selectedNav`。
     - 需要拦截未保存退出（如 `topCustomizerOpen()` 或详情侧栏未关闭）时提前调用 `.pop_on_back(false)` + `.on_back_press(handleRootBackPress)`。
   - 若保持当前单壳层条件渲染：在根节点挂载 `on_back_press(handleRootBackPress)`（Android 栈外根页面返回拦截）。
3. **传参挂接点（`App.tsx` 现有调用处）**：
   - `PtiloImageDetailPage`：补传 `onDismiss={() => { activeDetailId.set(null); detailDataOverride.set(null); }}` 与 `onCancel={() => { activeDetailId.set(null); detailDataOverride.set(null); }}`。
   - `PtiloSettingsPage`：移动端补传 `onBack={() => handleSelectNav("recommend")}` 与 `onDismiss={() => handleSelectNav("recommend")}`。
   - `VenireWorkspaceSwitcherPopover`：补传 `onCancel={() => switcherOpen.set(false)}`（已有 `onDismiss={() => switcherOpen.set(false)}`）。
   - `PtiloTopBarCustomizerPanel`：已有 `onCancel={() => topCustomizerOpen.set(false)}`，在 Android 宿主层包裹 `dialog` 时需同步绑定 `.on_cancel`。
4. **验收测试补充（待宿主侧执行）**：
   - `open({ platform: "android", width: 390, height: 844, safeArea: { top: 28, bottom: 24, left: 0, right: 0 } })`
   - 验证 `app.back()` 严格按「`topCustomizer` / `switcher` → `activeDetailId` → 非 `recommend` Tab → 返回 `false` 退回桌面」顺序消费。

## 5. 退出码与阻塞
- `python3` 审计与钩子核验：**`exit 0`**。
- 阻塞：当前沙箱无 `nsh` CLI（未伪造 `nsh check` / `nsh test`），待宿主侧按上述清单合入 `App.tsx` 并运行 Android `app.back()` 自动化测试。

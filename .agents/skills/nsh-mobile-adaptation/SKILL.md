---
name: nsh-mobile-adaptation
description: Venire NSH 移动端（Android/iOS）适配与平台规范技能。在修改 NSH 移动端导航、隐藏桌面专属功能（如 Skwir/Wulfperl）、处理 Android Freya 数据目录与登录态、接入 Predictive Back（预测性返回）/原生返回拦截、Safe Area / Edge-to-Edge 避让或编写 app.back() / safeArea 测试时必须读取。
---

# Venire NSH 移动端适配规范

本技能补充 `nsh`、`nsh-design-guides` 与 `flutter-to-nsh-migration`，聚焦 Venire NSH 在 Android / iOS 上的平台差异与硬约束。

## 1. 平台能力裁剪（禁止暴露未构建的功能）

- **Skwir / Wulfperl**：Android NSH APK 默认**不含 Skwir**（`libskwir*` 未打入，桌面文件树/本地标签能力不可用）。
- `mobileDockTabs()` 与 `desktopDestinations()` 必须根据真实平台能力（`wulfperlBackend.skwirEnabled` 且非 Android）过滤 `"wulfperl"` Tab。
- `normalizeNavId(raw)` 遇到当前平台不可用的 Tab（如历史会话在 macOS 停留在 `"wulfperl"`，但 Android 端加载同一份快照）必须静默回退到 `"recommend"`，禁止渲染空壳错误页或死入口。
- 所有针对 Skwir 的单测断言应显式区分 `platform: "macos"` 与 `platform: "android"`。

## 2. Freya 数据目录与登录态（macOS ≠ Android）

- **macOS**：Flutter 与 NSH 共享 `~/.freya/` 目录下的设置、工作区与 Pixiv/Booru 登录态。
- **Android**：
  - 每个 APK 拥有独立私有沙盒（`/data/user/0/<applicationId>/files/`）。
  - NSH 包名 `io.github.hibernalglow.venire` 与 Flutter 三件套 `com.hibernalglow.{venire,ptilo,rossi}` **不共享沙盒**。
  - 严禁在 Android 上假设 `~/.freya/` 可直接读取，也严禁尝试绕过 Android 沙盒访问其他应用私有目录。
- **正确做法**：
  1. 在 `venire-ptilo-native` Android 初始化路径中显式传入/设置 app `filesDir` 作为 `FREYA_HOME` / `HOME` 兜底，避免 `ptilo-engine` SQLite 与配置文件落入不可写路径。
  2. 需要继承原 Flutter 登录态时，走**合规路径**：用户主动授权的 SAF（Storage Access Framework）目录 / 导出-导入 JSON 或凭证包 / 或在 NSH Android 内重新登录。参考 Flutter 对照组件 `_FreyaAndroidPermissionPrompt`（`nsh/workbench/src/app/main.gen.tsx`）。
  3. 必须在 UI 上清晰区分「未初始化后端」「未登录」「登录态已失效」，不得用空白列表或假数据掩盖。

## 3. 预测性返回（Predictive Back）与返回栈一致性

依据 `.agents/skills/nsh/references/rust-ui.md`：

- **导航栈页**：使用原生 `navigation()` 栈时**必须**实现 `.on_dismiss`，确保用户通过 Android 系统侧滑/预测性返回手势弹出页面时，JS/Rust 路由信号同步移除对应路由，防止状态残留在已关闭页面。
- **自定义拦截 / 弹层 / 未保存退出**：
  - 在需要拦截返回时，提前设置 `.pop_on_back(false)` 与 `.on_back_press(..)`（由原生在系统询问前决定是否消费）。
  - 栈外根页面（如 `App.tsx` 的桌面/移动主壳层）按层级消费 Android 返回键：
    1. 关闭已打开的 `VenireWorkspaceSwitcherPopover` / 菜单 / 弹窗；
    2. 关闭 `activeDetailId` 图片详情覆层；
    3. 退出 `search` / `settings` / 子 Tab 回到 `recommend`；
    4. 已在 `recommend` 根状态时返回 `false`，交由 Android 系统执行预测性退回桌面。
- **`dialog()` 组件**：必须绑定 `.on_cancel` 将 `open` 设为 `false`，自动响应 Escape、Android 返回键、遮罩点击与下滑关闭。

## 4. Safe Area、Edge-to-Edge 与软键盘避让

- **禁止硬编码**固定像素替代系统安全区（例如 `bottomInset={20}`、`pb-[88px]`）。
- 使用 NSH 原生安全区样式与响应式读取：
  - 容器：`.p_safe_area()`、`.px_safe_area()`、`.pt_safe_area()`、`.pb_safe_area()`、`.pb_safe_area_plus(px(16.0))`；
  - 浮层 Dock / 页面滚动底部：`safe_area()` + 实际 Dock 高度动态计算；
  - 背景色铺满整个根节点，内容区域负责 safe area 内边距（Edge-to-Edge）。
- 导航栈内部页面使用 `cx.insets()` 读取内边距（避免与原生 header 重复叠加）。

## 5. 验证要求

- **类型与构建**：`cd nsh/workbench && nsh check --offline --format json`（0 errors, 0 warnings）。
- **自动化测试**（参考 `.agents/skills/nsh/references/rust-testing.md`）：
  - 使用 `open({ platform: "android", width: 390, height: 844, safeArea: { top: 28, bottom: 24, left: 0, right: 0 } })` 验证：
    1. 移动端 `wulfperl` Tab 已隐藏且历史状态回退 `recommend`；
    2. `app.back()` 按「Popover → 详情覆层 → 非推荐 Tab → 系统退出」顺序逐级响应；
    3. 底部 Dock 与末行内容在 `safeArea.bottom > 0` 时不遮挡。
- **Android 打包校验**：
  - 使用 `nsh/workbench/scripts/package_android_nsh.sh`（须含 `--abi arm64-v8a`），校验 `libnsh.so` + `libptilo_uniffi.so` 均存在且 **0 Skwir**，经 Infisical 正式证书签名。

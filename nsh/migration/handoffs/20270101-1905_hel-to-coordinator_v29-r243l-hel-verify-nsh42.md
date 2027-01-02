# [V29-R243L-HEL-VERIFY-NSH42] 只读静态盘点交接：NSH-42 移动端适配

- **任务标记**：`[V29-R243L-HEL-VERIFY-NSH42]`
- **卡片**：`NSH-42` — 移动端适配：隐藏 Skwir Tab、打通 Android Freya 登录态与数据目录、接入 Predictive Back 与 Safe Area
- **卡片状态**：`In Progress`｜优先级：`high`｜依赖：`NSH-32`、`NSH-41`｜标签：`nsh`, `android`, `mobile`, `predictive-back`, `freya`, `skwir`, `p0`
- **AC 状态**：`#1 [ ]`、`#2 [x]`（源码与单测已落地，宿主 `cargo test` / `nsh test` / 真机冒烟待补）、`#3 [ ]`、`#4 [ ]`、`#5 [ ]`
- **执行模式**：只读静态盘点（零源码改动，零共享热点文件改动）
- **生成时间**：2027-01-01T19:07-08:00（glow-air）

## 1. 环境与磁盘告警（严禁构建与截图）

- `df -h / /Users/glow/Base/Code/Freya/Venire` 实测可用空间：**`4.8Gi`**（460Gi 总量，73% 已用），低于本轮 `<5Gi` 禁建红线。
- 严格执行约束：**未运行** Cargo 构建、`nsh test`、Android 打包或截图采样，**未生成** `compare_parity.py` 四联图。
- 无截图与四联图实测 MAE/Match，本轮**不得标为 `VERIFIED`**。
- 注：仓库内 `openspec/` 已迁移至 `backlog/docs/specs/`，本盘点对齐最新 spec：
  - `backlog/docs/specs/navigation.md`（`doc-7`）
  - `backlog/docs/specs/shared-data.md`（`doc-12`）

## 2. 逐项静态盘点结果

### 2.1 隐藏 Skwir / `wulfperl` Tab

| 层级 | 文件与位置 | 现状 | 差距 / 风险 |
| --- | --- | --- | --- |
| 外壳过滤 | `nsh/workbench/App.tsx` | `skwirEnabled = computed(() => !isMobileOs && sharedStore.boolValue("wulfperlBackend.skwirEnabled", true))`；多处显式向 `normalizeNavId(..., false)`、`sharedStore.resolveDesktopDestinations(undefined, false)`、`sharedStore.resolveMobileDockTabs(undefined, false)` 传 `false` | 基本满足移动端隐藏，但需关注默认参数防回归 |
| 共享存储 | `nsh/workbench/src/freyaSharedStore.ts` | `resolveDesktopDestinations`（line 395）仍默认 `includeWulfperl = true`；`resolveMobileDockTabs`（line 503）默认 `includeWulfperl = false`；过滤保护在 lines 434, 443, 446–447, 458, 540, 551–552 | 桌面调用方若遗漏参数会误启 `wulfperl`；应统一收敛到 Rust Core `filter_nav_tabs` |
| 原生清单 | `nsh/workbench/nsh.json` | 仍无条件声明 `"venire-wulfperl-native": { "path": "ext/venire-wulfperl-native" }` 与 `"venire-skwir-native": { "path": "ext/venire-skwir-native" }` | **GAP（P0）**：Android 构建/配置层未剥离 Skwir/Wulfperl 原生扩展声明 |
| 打包闸门 | `nsh/workbench/scripts/package_android_nsh.sh` | 内嵌 `lib/arm64-v8a/libptilo_uniffi.so`（`zip -u -0`），注入 `android:enableOnBackInvokedCallback="true"`，含 Python/unzip `skwir` 产物拦截闸门 | 闸门存在，但受限于磁盘空间本轮未实跑验证 |

### 2.2 Android Freya 登录态与数据目录

| 层级 | 文件与位置 | 现状 | 差距 / 风险 |
| --- | --- | --- | --- |
| Rust 原生桥 | `nsh/workbench/ext/venire-ptilo-native/src/lib.rs` | 已实现 `DEFAULT_ANDROID_SHARED_FREYA_ROOT = "/storage/emulated/0/.freya"`、`DEFAULT_ANDROID_PRIVATE_FILES_DIR = "/data/user/0/io.github.hibernalglow.venire/files"`、`validate_android_abs_dir`、`resolve_android_shared_ptilo_db_path`、`probe_android_shared_freya_root`、`build_android_freya_env_plan`、`format_android_env_plan_json`、`apply_android_freya_env_if_unset`（`OnceLock` + `RwLock`）、`auto_init_android_freya_if_needed`、`PtiloBackend::init_android_paths`、`PtiloBackend::android_path_status` 及 6 个单测 | 源码完备；受磁盘限制本轮未跑 `cargo test` |
| 权限声明 | `nsh/workbench/nsh.json` | 已声明 `MANAGE_EXTERNAL_STORAGE`、`READ_EXTERNAL_STORAGE`（`maxSdkVersion: 32`）、`WRITE_EXTERNAL_STORAGE`（`maxSdkVersion: 29`）、`com.hibernalglow.freya.permission.SHARED_STORE` | 需结合 Android 11+ 真机验证授权/未授权降级路径 |
| TS 调用链 | `nsh/workbench/src/ptiloBackendAuth.ts` | `bootstrapAndroidFreyaPaths`（lines 271–291）已定义，但在 `nsh/workbench/src/` **外部调用点为 0**；`init_android_paths` 调用点亦为 **0** | **GAP（P0）**：目前仅靠 Android `dlopen` 时触发 Rust `auto_init_android_freya_if_needed()`，TS 启动链未显式调用并回传状态 |
| OpenSpec 对齐 | `backlog/docs/specs/shared-data.md`（`doc-12`） | 规范要求 Android 宿主机根目录 `/storage/emulated/0` 下按 `.freya/projects/{venire,rossi,ptilo}` 隔离并启用 `registerVenire: true` | 需在真机联调时验证登录态与跨应用共享存储权限行为 |

### 2.3 Predictive Back（预测性返回）

| 层级 | 文件与位置 | 现状 | 差距 / 风险 |
| --- | --- | --- | --- |
| 根壳绑定 | `nsh/workbench/App.tsx` + `nsh/workbench/src/appMobileShell.ts` | `App.tsx` 调用 `bindAppRootBackHandler(...)`，底层通过 `nsh/mobile` 的 `BackHandler.on("press", ...)` 注册 | 已接入基础返回栈拦截 |
| 策略状态机 | `nsh/workbench/src/predictiveBackPolicy.ts` | 纯 TS 实现 `resolvePredictiveBackStep` 与 `createPredictiveBackDispatcher`，对齐 `vendor/ptilo/flutter/lib/shell/ptilo_structural_back_policy.dart` | **架构 GAP**：与 Rust Core `mobile_adapt.rs` 存在平行实现，未切换到 Rust 单源 |
| 设置页 | `nsh/workbench/pages/PtiloSettingsPage.tsx` | lines 321 与 330 已接入 `onBackPress` | 需在真机验证设置子页预测性返回动画与退回层级 |
| Manifest | `nsh/workbench/scripts/package_android_nsh.sh` | 打包注入 `android:enableOnBackInvokedCallback="true"` | 待磁盘恢复后打 APK 实机校验 |

### 2.4 Safe Area / Edge-to-Edge / IME / 触控目标

| 层级 | 文件与位置 | 现状 | 差距 / 风险 |
| --- | --- | --- | --- |
| 壳层 Safe Area | `nsh/workbench/src/appMobileShell.ts` | `createAppMobileSafeArea` 封装 `nsh` 的 `safeArea()` 与 `keyboardFrame()`；`shouldHideMobileBottomDock` 在 `settings`、非固定路由、键盘弹出或覆盖层时隐藏底部 Dock | 已具备基础能力；数值归一化逻辑尚未改走 Rust Core |
| 站点 Chrome | `nsh/workbench/src/MobileSiteChrome.tsx` | 已应用 `safeTop/safeLeft/safeRight`、IME `contentBottomPadding()`、键盘弹出隐藏 Dock，并接入 Rust `StateFacade.scrollChromeCreate/Reset/Detail`（对齐 `navigation.md` `doc-7` 的 `topBarHideOnScroll` / `bottomBarHideOnScroll`） | 符合最新 `navigation.md` 滚动隐藏要求 |
| 底部工作区切换器 | `nsh/packages/venire-ui/src/components/bubbles/VenireMobileWorkspaceSheet.tsx` + `nsh/workbench/App.tsx` | R237n 已在 `VenireMobileWorkspaceSheet` 中支持 `safeAreaBottom?: number \| (() => number)`，并将 chip/管理按钮抬高至 `min-h-[44px] h-[44px] px-[14px]` | **GAP（P1）**：`App.tsx` 渲染 `<VenireWorkspaceSwitcherStage ... />` 时**未传入 `safeAreaBottom`**，导致底部安全区在真实入口处未透传 |
| 设置页适配 | `nsh/workbench/pages/PtiloSettingsPage.tsx` | 检索 `safeArea`：**0 命中**；检索 `fontScale`：**0 命中** | **GAP（P1）**：移动端设置页缺少 Safe Area 与动态字体缩放（`fontScale`）适配 |

## 3. Rust Core（`core/venire_state_core`）与 `venire-state-nshm` 下沉边界盘点

- **已落地切片**：`core/venire_state_core/src/domain/mobile_adapt.rs` 已完整实现 framework-agnostic（零 Flutter/NSH/FRB/UniFFI/JNI/I/O）的 4 大领域能力及 `revision` 单调递增不可变状态机：
  1. `filter_nav_tabs` / `normalize_nav_tab_id`（`MOBILE_DOCK_MAX_SLOTS = 5`，强制剔除 `wulfperl` 并支持历史配置回退 `recommend`）
  2. `validate_android_abs_dir` / `build_android_freya_env_plan` / `resolve_backend_auth_state`（含 `PrivateSandbox` / `SharedAuthorized` 与 4 态鉴权）
  3. `resolve_predictive_back_step`（8 级优先级：`searchOverlay -> modal -> drawer -> switcherPopover -> detailSubModule -> detail -> settingsSubPage -> rootNav -> yieldToSystem`，带 `back_cooldown_ms` 防连点）
  4. `normalize_safe_area_edge(s)` / `resolve_mobile_dock_bottom_offset` / `resolve_mobile_bottom_padding` / `should_hide_mobile_bottom_dock`
  5. `MobileAdaptState` + `MobileAdaptEvent` + `MobileAdaptView` + 7 个 Rust 单元测试（含非法路径 `revision` 原子性校验）。
- **关键缺口（P0 架构债）**：
  - `nsh/workbench/ext/venire-state-nshm/src/lib.rs` 中检索 `mobile_adapt` 为 **0 命中**。
  - 这意味着 Rust Crux 切片已写好，但 **NSHM 桥层尚未导出**，TS 侧（`predictiveBackPolicy.ts`、`appMobileShell.ts`、`freyaSharedStore.ts`）仍在运行平行业务逻辑，违反「业务放纯 Rust Crux，NSH 仅绘制」铁律。

## 4. 可派发任务清单（待磁盘恢复 `>5Gi` 及热点文件窗口后执行）

| 优先级 | 任务 | 涉及文件 / 边界 | 依赖 / 备注 |
| --- | --- | --- | --- |
| P0 | 将 `core/venire_state_core/src/domain/mobile_adapt.rs` 通过 `venire-state-nshm` 导出为可调用 RPC，供 TS 侧薄壳调用 | `nsh/workbench/ext/venire-state-nshm/src/lib.rs`、`nsh/workbench/src/predictiveBackPolicy.ts`、`nsh/workbench/src/appMobileShell.ts`、`nsh/workbench/src/freyaSharedStore.ts` | 消除 TS/Rust 双轨状态机 |
| P0 | 在 TS 启动链显式接线 `bootstrapAndroidFreyaPaths` / `init_android_paths`，并将存储模式与路径诊断结果同步到 UI 状态 | `nsh/workbench/src/ptiloBackendAuth.ts`、`nsh/workbench/src/appBackendController.ts`（或后端初始化入口） | 避免仅依赖 Android `dlopen` 副作用 |
| P0 | 在 `nsh/workbench/nsh.json` 对 Android 构建/运行目标剥离或条件化 `venire-wulfperl-native` 与 `venire-skwir-native` | `nsh/workbench/nsh.json`、`nsh/workbench/scripts/package_android_nsh.sh` | 需配合 Android 打包 `skwir` 拦截闸门复测 |
| P1 | 从 `App.tsx` 向 `VenireWorkspaceSwitcherStage` → `VenireMobileWorkspaceSheet` 透传 `safeAreaBottom={mobileShell.safeBottom}` | `nsh/workbench/App.tsx`（热点文件，需调度协调）、`VenireWorkspaceSwitcherStage` 对应组件 | 补齐真实入口底部安全区 |
| P1 | 为 `PtiloSettingsPage.tsx` 补齐 `safeArea` 边距与 `fontScale` 缩放适配 | `nsh/workbench/pages/PtiloSettingsPage.tsx` | 移动端设置页可读性与防遮挡 |
| P1 | 修复 `r216_hel_nsh42_tests/` 中 3 条旧断言（历史交接 R237n 记录与收紧后的 `siteArchetype.ts` 不一致） | `FreyaSharedStore.test.tsx:333,372`、`Nsh42MobileParity.test.ts:139` | 磁盘恢复后重跑 `nsh test` |
| P2 | 收敛 `freyaSharedStore.ts` 中 `resolveDesktopDestinations` 默认参数策略与平台门禁 | `nsh/workbench/src/freyaSharedStore.ts` | 防止桌面/移动混用误启 Skwir |

## 5. 既有历史阻塞与未验证项

- **本轮未验证（磁盘 `4.8Gi < 5Gi`）**：
  - `cargo test`（`venire_state_core` / `venire-ptilo-native`）
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline <Test>.test.tsx`
  - Android APK 打包与 `package_android_nsh.sh` `skwir` 拦截闸门实跑
  - Flutter 原版 vs NSH 移动端真实截图采样与 `compare_parity.py` 四联图（MAE / Match(<=12)）
- **历史交接已知阻塞（沿用待解）**：
  - R219：`nsh/workbench` 离线 Cargo 构建曾因缺少 `Wulfperl.git?rev=2d118cf2892e62827286b87d1dd62088c47104da` 阻塞。
  - R223/R237n：`FreyaAndroidAuthGuide.test.tsx` 截图测试在受限沙箱中报 `cannot start a dev server: Operation not permitted (os error 1)`。

## 6. 唯一标记与文件路径

- **唯一标记**：`[V29-R243L-HEL-VERIFY-NSH42]`
- **源码变更文件**：无（只读静态盘点）
- **交接文件**：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/handoffs/20270101-1905_hel-to-coordinator_v29-r243l-hel-verify-nsh42.md`
- **截图/四联图文件**：无（本机可用磁盘 `4.8Gi < 5Gi`，严禁构建与截图采样）

---
id: 20270101-2015_hel-to-coordinator_v29-r243w-hel-verify-nsh42-readonly-inventory
from: hel
to: coordinator
task: NSH-42
type: handoff
status: open
created: 2027-01-01 20:15
tag: V29-R243W-HEL-VERIFY-NSH42
---

## 摘要

已完成 `[V29-R243W-HEL-VERIFY-NSH42]` **NSH-42 移动端适配**全量只读复检（覆盖 Skwir Tab 隐藏、Android Freya 登录态与数据目录、Predictive Back、Safe Area/IME 与 Rust Core/nshm 下沉边界），对照 Flutter 原版 `ptilo_structural_back_policy.dart`、最新 `backlog/docs/specs/navigation.md` 与 `core/venire_state_core/src/domain/mobile_adapt.rs`。本轮严格遵守磁盘告警与只读边界：**未执行 Cargo/nsh 构建、未采样截图、未修改任何源码或共享热点文件**，仅追加本独立交接文件。

**核心新发现**：
1. 相比 2026-12-31 `R223` 盘点，`VenireMobileWorkspaceSheet.tsx`（331 行）**已补齐** `normalizeSafeAreaBottom` 动态底边距，并将管理按钮与分类筛选 Chip 提升至 `min-h-[44px] h-[44px]`。
2. **双实现语义漂移（高优）**：`core/venire_state_core/src/domain/mobile_adapt.rs` 与 `nsh/workbench/ext/venire-ptilo-native/src/lib.rs` 的 `build_android_freya_env_plan` 对 `freya_home` 定义不一致（`{files}/.freya` vs `{files}` / `shared_root`）。
3. **Rust Core 未接线（高优）**：`mobile_adapt.rs` 切片已完整实现 4 大支柱及单测，但在 `nsh/workbench/ext/venire-state-nshm/src`、`nsh/workbench/src`、`nsh/workbench` 均 **0 引用**，TSX/TS 仍维护平行逻辑。
4. 因磁盘限制（可用 `6.0Gi`）未跑构建、单测与四联对照图，**不宣称 `VERIFIED`**，任务卡维持 `In Progress`。

## 实测与验收证据

- **环境与磁盘检查（`glow-air`）**：
  - `df -h /` → `exit_code: 0`：`/dev/disk3s1s1 460Gi 13Gi 6.0Gi 68% /`（按任务指令严格跳过 Cargo/nsh 构建与截图采样）。
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`：`Mode: synced`、`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`。
  - 仓库版本：`Venire` `04953204 (feat/nsh-ui-migration)`；`vendor/ptilo` `ac43ba8b3 (venire)`。
- **OpenSpec / DESIGN / 原版对照**：
  - `backlog/docs/specs/navigation.md`（`doc-7`）：主导航 Tab 集合、紧凑布局滚动收起、切换标签展开态及键盘避让规则已对照；`MobileSiteChrome.tsx` 已通过 `StateFacade.scrollChrome*` 接入。
  - `vendor/ptilo/flutter/lib/shell/ptilo_structural_back_policy.dart`：已对照 `resolvePtiloStructuralBackAction`、`PtiloNestedBackScope` 与 `PtiloCoveredSurfaceBackScope`。
- **4-Panel Parity（路径与 `Match(<=12px)` 数值）**：本轮按磁盘告警严禁截图采样，**未产出新 NSH 截图与四联对照图，无实测 MAE / Match 数值**（既有 Flutter 移动端基线 `nsh/migration/screenshots/flutter_latest/ptilo/mobile/` 确认存在 `73` 张 PNG）。
- **Motion Keyframe Filmstrip**：`N/A`（只读盘点，严禁采样）。
- **测试命令与结果**：未执行 Cargo/nsh 测试（磁盘可用 `6.0Gi`，严禁构建/采样）。已执行只读 Python 静态扫描脚本（`exit_code: 0`），量化结果见下文。

## 一、四大支柱逐项盘点（已落地 vs 剩余缺口）

### 1. 隐藏 Skwir (`wulfperl`) Tab（AC #1）

- **已落地（源码已核实）**：
  - `nsh/workbench/App.tsx`：`skwirEnabled = computed(() => !isMobileOs && sharedStore.boolValue("wulfperlBackend.skwirEnabled", true))`；`resolveDesktopDestinations(undefined, false)`、`resolveMobileDockTabs(undefined, false)`、`normalizeNavId(..., false)` 均已显式禁用 `wulfperl`。
  - `nsh/workbench/src/freyaSharedStore.ts`：`resolveMobileDockTabs` 默认 `includeWulfperl = false`，且 `if (id === "wulfperl" && !includeWulfperl) return;` 严格拦截历史配置。
  - `nsh/workbench/src/appNavHelpers.ts`：`normalizeNavId("wulfperl", false)` 回退 `"recommend"`。
  - `nsh/workbench/src/appBackendController.ts`：启动时 `normalizeNavId(rawStartupTab, false)` 回退 `"recommend"`。
  - `nsh/workbench/src/specialWorkspaces.ts`：移动端（`!desktop`）已过滤 `telegram` 工作区。
  - `nsh/workbench/scripts/package_android_nsh.sh`（456 行）：仅编译 `-p ptilo-uniffi`（L77/85/102），且 L369-382 内置 APK 内 Skwir 产物 grep 拦截。
- **剩余缺口**：
  - `nsh/workbench/src/freyaSharedStore.ts`：`resolveDesktopDestinations` 默认参数仍为 `includeWulfperl = true`（虽 `App.tsx` 显式传 `false`，直接调用方存在误露风险）。
  - `nsh/workbench/src/freyaSharedStoreHelpers.ts`：`workspaceAllowsTab(ws, "wulfperl")` 仍无条件返回 `true`；且 `resolveStartupTab()` 未接受 `includeWulfperl` 参数，单测直接调用时对历史 `"wulfperl"` 会原样返回。
  - `nsh/workbench/nsh.json`：仍无条件声明 `venire-wulfperl-native` 与 `venire-skwir-native` 本地路径依赖，未来若走 `nsh package --target android` 存在误打包风险。

### 2. Android Freya 登录态与数据目录（AC #2）

- **已落地（源码已核实）**：
  - `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`：已实现 `validate_android_abs_dir`、`build_android_freya_env_plan`、`probe_android_shared_freya_root`、`apply_android_freya_env_if_unset`（`OnceLock` 单次写入 `HOME`/`FREYA_HOME`/`PTILO_RUST_DB_PATH`/`XDG_CONFIG_HOME`/`XDG_DATA_HOME`）、`RwLock<Option<AndroidFreyaEnvPlan>>`（支持 `private_sandbox` ↔ `shared_authorized` 升级/回退）、`PtiloBackend::init_android_paths` 与 `android_path_status`，含 6 条 Rust 单测。
  - `nsh/workbench/src/appBackendController.ts`：启动时调用 `getAndroidBackendPathStatus()` 并写入 `androidStorageMode` signal。
  - `nsh/workbench/src/freyaAuthMigration.ts`：已实现 `FREYA_AUTH_BUNDLE_SCHEMA` v1 导入/导出、Base64 编解码、过期检测与 `redactSecret` 脱敏防泄漏。
  - `nsh/workbench/nsh.json`：已声明 `MANAGE_EXTERNAL_STORAGE`、`READ/WRITE_EXTERNAL_STORAGE`、`com.hibernalglow.freya.permission.SHARED_STORE`。
- **剩余缺口**：
  - **路径语义漂移（高优）**：`core/venire_state_core/src/domain/mobile_adapt.rs` 中 `build_android_freya_env_plan` 始终把 `freya_home` 设为 `{private_dir}/.freya`，`shared_root` 仅放入 `platform_override_root`；而 `ext/venire-ptilo-native/src/lib.rs` 在 `private_sandbox` 下设为 `{clean_files}`（无 `/.freya`），在 `shared_authorized` 下直接覆盖为 `shared_root`。两处必须收口为单一真源。
  - **真机与基线缺口**：待 Android 真机实测 `filesDir`/SAF 权限授权与 SQLite 打开路径；`flutter_latest/ptilo/mobile/` 尚无 Android 专属 `_FreyaAndroidPermissionPrompt` 原图基线。

### 3. Android Predictive Back 与导航栈（AC #3）

- **已落地（源码已核实）**：
  - `nsh/workbench/src/predictiveBackPolicy.ts`：纯策略 `resolvePredictiveBackStep`（8 级优先级：`searchOverlay → modal → drawer → switcherPopover → detailSubModule → detail → settingsSubPage → rootNav → yieldToSystem`）与 `createPredictiveBackDispatcher` 冷却防连点。
  - `nsh/workbench/src/appMobileShell.ts`：`bindAppRootBackHandler` 绑定 `BackHandler.on("press", ...)`（`nsh/mobile`）与 `cleanup()` 自动解绑。
  - `nsh/workbench/App.tsx`：已调用 `bindAppRootBackHandler` 串联 `topCustomizerOpen || navCustomizerOpen`、`switcherOpen`、`activeDetailId`、`selectedNav`、`rootNav`、`onBubbleBack`。
- **剩余缺口**：
  - `nsh/workbench/App.tsx` 调用 `bindAppRootBackHandler` 时 **未传入** `searchOverlayOpen`、`drawerOpen`、`detailSubModule`、`settingsSubPage` 四个回调，二级子页/搜索浮层/详情子模块尚未全链路纳入根级返回栈。
  - 与 Flutter 原版 `ptilo_structural_back_policy.dart` 对照：原版包含 `hasQuickHub`、`closeRecommendR18`、`confirmExit`，且明确区分 `PtiloNestedBackScope` / `PtiloCoveredSurfaceBackScope`，并强调展开态气泡栏优先级高于聚焦工作区；NSH 当前在 `!searchOpen && !modalOpen && !drawerOpen && !switcherOpen` 后直接调 `onBubbleBack`，尚未建模 `PtiloCoveredSurfaceBackScope`。
  - 缺乏 `app.back()` 自动化与真机预测性返回动画实证。

### 4. Safe Area / Edge-to-Edge / 键盘避让 / 触控与字体缩放（AC #4）

只读 Python 扫描实测表：

| 文件 | 行数 | Safe Area 引用 | 硬编码 `bottomInset={20}` / `pb-[88px]` | `fontScale` 引用 | 偏小高度 (`<36px`) | 偏小字号 (`<=11.5px`) | 返回回调引用 |
|---|---:|---:|---:|---:|---|---|---:|
| `mobile/mobileDockLayout.ts` | 45 | 12 | 无 | 0 | 无 | 无 | 0 |
| `mobile/VenireEnergyFloatingDock.tsx` | 365 | 6 | 无 | 0 | 无 | 无 | 0 |
| `expressive/VenireFloatingDock.tsx` | 256 | 7 | 无 | 0 | 无 | 无 | 0 |
| `bubbles/VenireMobileWorkspaceSheet.tsx` | 331 | **8**（已修复） | 无 | 0 | **无**（已提至 44px） | `10.5/11/11.5px` | 2 |
| `workbench/App.tsx` | 711 | 4 | 无 | 0 | 无 | 无 | 4 |
| `workbench/src/MobileSiteChrome.tsx` | 424 | 2 | 无 | 0 | 无 | 无 | 0 |
| `workbench/pages/PtiloRecommendPage.tsx` | 652 | 3 | 无 | 0 | 无 | `11px` | 0 |
| `workbench/pages/PtiloDiscoverPage.tsx` | 473 | 3 | 无 | 0 | 无 | 无 | 0 |
| `workbench/pages/PtiloFollowingPage.tsx` | 585 | 3 | 无 | 0 | 无 | 无 | 2 |
| `workbench/pages/PtiloLibraryPage.tsx` | 742 | 4 | 无 | 0 | 无 | 无 | 0 |
| `workbench/pages/PtiloMePage.tsx` | 598 | 4 | 无 | 0 | 无 | 无 | 0 |
| `workbench/pages/PtiloSettingsPage.tsx` | 519 | **0** | 无 | 0 | 无 | `10.5/11/11.5px` | 6 |

- **已落地**：`App.tsx`、`MobileSiteChrome.tsx`、两套 FloatingDock、`VenireMobileWorkspaceSheet.tsx` 与 5 个主页面均已接入动态 Safe Area，零硬编码 `bottomInset={20}` / `pb-[88px]`。
- **剩余缺口**：
  - `nsh/workbench/pages/PtiloSettingsPage.tsx` 内部 `SA=0`，需核验脱离 `MobileSiteChrome` 独立挂载或设置子页场景下底部避让。
  - 全部 12 个受审文件 **`fontScale` 覆盖为 0**，且 `VenireMobileWorkspaceSheet.tsx` / `PtiloRecommendPage.tsx` / `PtiloSettingsPage.tsx` 存在 `10.5–11.5px` 偏小字号，缺 `fontScale > 1.0` 防溢出测试。

## 二、Rust Core / `venire-state-nshm` 下沉边界

| 能力域 | `core/venire_state_core/src/domain/mobile_adapt.rs` 状态 | NSH / `venire-state-nshm` 接线状态 | 边界建议 |
|---|---|---|---|
| Tab 过滤与 `wulfperl` 回退 | 已实现 `filter_nav_tabs` / `normalize_nav_tab_id`（含单测） | **0 引用**（TS 平行实现在 `freyaSharedStore.ts` / `appNavHelpers.ts`） | 经 `venire-state-nshm` 暴露统一过滤接口，TS 仅保留渲染列表与点击事件 |
| Android Freya 目录计划与认证态 | 已实现 `build_android_freya_env_plan` / `resolve_backend_auth_state` | **0 引用**（`ext/venire-ptilo-native/src/lib.rs` 平行实现且语义不一致） | **先统一 `freya_home` 语义**，由 `venire-ptilo-native` 直接复用 Core 函数 |
| Predictive Back 8 级栈与冷却 | 已实现 `resolve_predictive_back_step` + `PressBack` cooldown | **0 引用**（TS 平行实现在 `predictiveBackPolicy.ts`） | 下沉至 `venire-state-nshm` 维护 `revision` 单调递增快照；TSX 仅将 `BackHandler` 事件转发并执行返回的 `action` |
| Safe Area / IME / 底栏可见性 | 已实现 `normalize_safe_area_edges` / `resolve_mobile_*` / `should_hide_mobile_bottom_dock` | **0 引用**（TS 平行实现在 `mobileDockLayout.ts` / `appMobileShell.ts`） | Safe Area 原始值采集留在 `nsh`；归一化、IME 避让与 Dock 显示决策收口至 Core |

## 三、可派发任务清单（待磁盘释放至安全阈值后执行）

- [ ] **T1（P0 · 收口目录语义）**：统一 `core/venire_state_core/src/domain/mobile_adapt.rs` 与 `nsh/workbench/ext/venire-ptilo-native/src/lib.rs` 的 `freya_home` / `platform_override_root` 定义，消除双实现漂移并让 `venire-ptilo-native` 直接调用 Core。
- [ ] **T2（P0 · `venire-state-nshm` 桥接）**：在 `nsh/workbench/ext/venire-state-nshm` 暴露 `mobile_adapt` 切片命令（Tab 过滤、Back 栈同步与 `PressBack`、Safe Area/IME 计算），替换 `appMobileShell.ts` / `predictiveBackPolicy.ts` / `mobileDockLayout.ts` 平行逻辑。
- [ ] **T3（P1 · Skwir 默认防漏与 `nsh.json` 隔离）**：将 `freyaSharedStore.ts` `resolveDesktopDestinations` 默认 `includeWulfperl` 改为 `false`；修复 `workspaceAllowsTab` 与 `resolveStartupTab` 对 `wulfperl` 的无条件放行；按 target/profile 隔离 `nsh.json` 中的 `venire-wulfperl-native` 与 `venire-skwir-native`。
- [ ] **T4（P1 · Predictive Back 完整接线）**：在 `App.tsx` 为 `bindAppRootBackHandler` 补齐 `searchOverlayOpen`、`drawerOpen`、`detailSubModule`、`settingsSubPage` 回调，并对齐 Flutter 原版 `PtiloCoveredSurfaceBackScope` 与 `confirmExit` 语义。
- [ ] **T5（P2 · 设置页安全区与 `fontScale`）**：核查并补齐 `nsh/workbench/pages/PtiloSettingsPage.tsx` 底部安全区避让；为 `VenireMobileWorkspaceSheet.tsx`、`PtiloRecommendPage.tsx`、`PtiloSettingsPage.tsx` 评估最小可读字号并补齐 `fontScale=1.0/1.3/1.5` 回归用例。
- [ ] **T6（P1 · 真机与四联图验收）**：磁盘释放后，在 `glow-air` 运行 `CARGO_TARGET_DIR=.../nsh/workbench/target` 的 `cargo test`、`nsh test`、`app.back()` 与 `open({ safeArea })` 用例；对齐 `flutter_latest/ptilo/mobile/`（73 张基线）产出 `585×1209` 四联图并记录实测 `MAE` / `Match(<=12)`。

## 涉及改动文件

- 新增（只追加）：`nsh/migration/handoffs/20270101-2015_hel-to-coordinator_v29-r243w-hel-verify-nsh42-readonly-inventory.md`
- 未修改任何源码文件、共享热点文件或任务卡；未执行 `git commit`。

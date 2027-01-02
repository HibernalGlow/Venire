---
id: 20270101-2021_hel-to-coordinator_v29-r243z-hel-verify-nsh42
from: hel
to: coordinator
task: NSH-42
type: handoff
status: open
created: 2027-01-01 20:21
tag: V29-R243Z-HEL-VERIFY-NSH42
---

## 摘要

已完成 `[V29-R243Z-HEL-VERIFY-NSH42]` 对 **NSH-42 移动端适配（隐藏 Skwir Tab、打通 Android Freya 登录态与数据目录、接入 Predictive Back 与 Safe Area）** 的独立只读复核与缺口收敛。逐项核对了任务卡 `backlog/tasks/nsh-42`、前序最新交接（`r243w` / `r223` / `r212h`）、迁移后的最新 OpenSpec（`backlog/docs/specs/navigation.md` `doc-7`、`shared-data.md` `doc-12`）与实时源码。

**关键实测状态**：
- 本机可用磁盘已降至 **`2.2Gi`**（`/System/Volumes/Data` `427Gi / 460Gi`, **`100%`**），远低于 `5.5Gi` 构建红线且比 `r243w` 记录的 `6.0Gi` 更紧。本轮严格只读：**未执行 Cargo/nsh 构建、未采样截图、未修改源码或共享热点文件、未执行 `git commit`**。
- 因未执行构建、单测与四联对照图，**不宣称 `VERIFIED`**，任务卡保持 **`In Progress`**。

## 环境与磁盘实测（`glow-air`）

- `df -h / /Users/glow/Base/Code/Freya/Venire` → `exit_code: 0`：
  - `/dev/disk3s1s1`：`460Gi` 总量 / `13Gi` 已用 / **`2.2Gi` 可用** / `86%`
  - `/dev/disk3s5`（`/System/Volumes/Data`）：`460Gi` 总量 / `427Gi` 已用 / **`2.2Gi` 可用** / **`100%`**
- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`：`Mode: synced`、`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`。
- `git -C /Users/glow/Base/Code/Freya/Venire log -1 --format="%ci %h %d %s"` → `2027-01-02 12:25:45 +0800 936dc115 (HEAD -> feat/nsh-ui-migration) docs(handoffs): archive V29-R243U NSH-120 readonly inventory handoff`。
- OpenSpec 目录核验：原根路径 `openspec/` 已不存在，长期规范已迁移至 `backlog/docs/specs/`（13 份文档，含 `navigation.md` `doc-7`、`shared-data.md` `doc-12`）。
- 既有 Flutter 移动端基线：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/` 确认含 **`73` 张 PNG**。
- 本轮未执行 `compare_parity.py`，无新增截图、四联对照图及 MAE / Match(<=12) 实测值。

## 一、已确认结论与剩余缺口逐项复核

### 1. 隐藏 Skwir (`wulfperl`) Tab（AC #1）

- **已确认（源码复核通过）**：
  - `nsh/workbench/App.tsx`（711 行）：L100-101 `skwirEnabled = computed(() => !isMobileOs && sharedStore.boolValue("wulfperlBackend.skwirEnabled", true))`；L115/268/313/324 显式调用 `normalizeNavId(..., false)`；L200/208 显式调用 `resolveDesktopDestinations(undefined, false)` 与 `resolveMobileDockTabs(undefined, false)`。
  - `nsh/workbench/src/freyaSharedStore.ts`（738 行）：`resolveMobileDockTabs` 默认 `includeWulfperl = false`（L503），且 L540 `if (id === "wulfperl" && !includeWulfperl) return;`、L551 严格守卫追加。
  - `nsh/workbench/scripts/package_android_nsh.sh`（456 行）：仅交叉编译 `-p ptilo-uniffi`（L77/85/102），L369-382 内置 APK 内 `skwir` 产物拦截门禁，L387-447 执行 `zipalign` 与 `apksigner verify`。
- **剩余缺口**：
  - `nsh/workbench/src/freyaSharedStore.ts` L395：`resolveDesktopDestinations` 默认参数仍为 `includeWulfperl = true`。
  - `nsh/workbench/src/freyaSharedStoreHelpers.ts` L346-347：`workspaceAllowsTab(ws, "wulfperl")` 仍无条件返回 `true`。
  - `nsh/workbench/nsh.json` L13-14、L19-20：仍无条件声明 `venire-wulfperl-native` 与 `venire-skwir-native` 本地路径依赖。

### 2. Android Freya 登录态与数据目录（AC #2）

- **已确认（源码复核通过）**：
  - `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`：已实现 `validate_android_abs_dir`、`build_android_freya_env_plan`、`probe_android_shared_freya_root`、`apply_android_freya_env_if_unset`（`OnceLock` 单次写入）、`RwLock<Option<AndroidFreyaEnvPlan>>`（支持 `private_sandbox` / `shared_authorized` 切换）、`PtiloBackend::init_android_paths` 与 `android_path_status`，含 6 条 Rust 单测。
  - `nsh/workbench/nsh.json` L40-50：已声明 `MANAGE_EXTERNAL_STORAGE`、`READ_EXTERNAL_STORAGE`、`WRITE_EXTERNAL_STORAGE`、`com.hibernalglow.freya.permission.SHARED_STORE`。
  - `shared-data.md`（`doc-12`）明确规定 Android 宿主根目录为 `/storage/emulated/0` 并据布局版本定位 `.freya`。
- **剩余缺口**：
  - **双实现语义漂移（P0）**：`core/venire_state_core/src/domain/mobile_adapt.rs` L175 固定设 `freya_home = format!("{private_dir}/.freya")`，`shared_root` 仅放入 `platform_override_root`（L179-185）；而 `nsh/workbench/ext/venire-ptilo-native/src/lib.rs` 在 `private_sandbox` 下设 `freya_home = clean_files`（无 `/.freya`），在 `shared_authorized` 下直接覆盖为 `shared_root`。两处必须收敛为单一真源。
  - Android 真机 `filesDir` / SAF 授权与 SQLite 打开路径实测仍缺，且 `flutter_latest/ptilo/mobile/` 尚无 Android 专属 `_FreyaAndroidPermissionPrompt` 原图基线。

### 3. Android Predictive Back 与导航栈（AC #3）

- **已确认（源码复核通过）**：
  - `nsh/workbench/App.tsx` L338-362 已调用 `bindAppRootBackHandler`，串联 `topCustomizerOpen` / `navCustomizerOpen`、`switcherOpen`、`activeDetailId`、`selectedNav`、`rootNav`、`onBubbleBack` 与 `onReturn*`。
- **剩余缺口**：
  - `App.tsx` 调用 `bindAppRootBackHandler` 时**未传入** `searchOverlayOpen`、`drawerOpen`、`detailSubModule`、`settingsSubPage` 四个回调。
  - 缺 `app.back()` 自动化与真机预测性返回动画实证。

### 4. Safe Area / Edge-to-Edge / `fontScale`（AC #4）

本轮 Python 只读扫描实测（12 个受审文件，**全部 `hardcoded=0`**，无残留 `bottomInset={20}` / `pb-[88px]`）：

| 文件 | 行数 | SA 引用 | `hardcoded` | `fontScale` | 偏小字号 (`<=11.5px`) | 返回回调引用 |
|---|---:|---:|---:|---:|---|---:|
| `mobileDockLayout.ts` | 45 | 12 | 0 | 0 | 无 | 0 |
| `VenireEnergyFloatingDock.tsx` | 365 | 6 | 0 | 0 | 无 | 0 |
| `VenireFloatingDock.tsx` | 256 | 7 | 0 | 0 | 无 | 0 |
| `VenireMobileWorkspaceSheet.tsx` | 331 | 8 | 0 | 0 | `text-[10.5px]`, `text-[11.5px]`, `text-[11px]` | 2 |
| `App.tsx` | 711 | 4 | 0 | 0 | 无 | 4 |
| `MobileSiteChrome.tsx` | 424 | 2 | 0 | 0 | 无 | 0 |
| `PtiloRecommendPage.tsx` | 652 | 3 | 0 | 0 | `fontSize: 11` | 0 |
| `PtiloDiscoverPage.tsx` | 473 | 3 | 0 | 0 | 无 | 0 |
| `PtiloFollowingPage.tsx` | 585 | 3 | 0 | 0 | 无 | 2 |
| `PtiloLibraryPage.tsx` | 742 | 4 | 0 | 0 | 无 | 0 |
| `PtiloMePage.tsx` | 598 | 4 | 0 | 0 | 无 | 0 |
| `PtiloSettingsPage.tsx` | 519 | **0** | 0 | 0 | `fontSize: 10.5`, `fontSize: 11`, `fontSize: 11.5` | 6 |

- **剩余缺口**：`PtiloSettingsPage.tsx` 内部 `SA=0`（需确认独立挂载/子页底部手势条避让）；全部 12 个受审文件 `fontScale=0`，缺 `fontScale > 1.0` 防溢出回归。

## 二、Rust Core / `venire-state-nshm` 下沉边界

`core/venire_state_core/src/domain/mobile_adapt.rs`（860 行）已实现以下纯 Rust 切片能力及 `apply()` / `view()`：
- Tab 过滤与回退：`filter_nav_tabs`（L42）、`normalize_nav_tab_id`（L94）
- Android Freya 目录与认证态：`validate_android_abs_dir`（L148）、`build_android_freya_env_plan`（L169）、`resolve_backend_auth_state`（L217）
- Predictive Back：`resolve_predictive_back_step`（L298）
- Safe Area / IME / 底栏显隐：`normalize_safe_area_edge`（L400）、`normalize_safe_area_edges`（L410）、`resolve_mobile_dock_bottom_offset`（L424）、`resolve_mobile_bottom_padding`（L433）、`should_hide_mobile_bottom_dock`（L446）

**实测接线缺口**：全量扫描 `nsh/workbench/ext/venire-state-nshm/src` 与 `nsh/workbench/src` 对 `mobile_adapt` 的引用数均为 **`0`**。TS/TSX 侧与 `venire-ptilo-native` 仍维持平行实现。

## 三、可直接派发的闭环任务清单（待磁盘释放至安全阈值后执行）

1. **T1（P0 · 收口目录单一真源）**：统一 `core/venire_state_core/src/domain/mobile_adapt.rs`（L169-195）与 `nsh/workbench/ext/venire-ptilo-native/src/lib.rs` 的 `freya_home` / `platform_override_root` 语义，并让 `venire-ptilo-native` 直接调用 Core 函数。
2. **T2（P0 · `venire-state-nshm` 桥接下沉）**：在 `nsh/workbench/ext/venire-state-nshm` 暴露 `mobile_adapt` 切片命令（Tab 过滤、Back 栈同步与 `PressBack`、Safe Area/IME 计算），替换 TS 侧平行逻辑并维持 `revision` 单调递增快照。
3. **T3（P1 · Skwir 默认防漏与 `nsh.json` 隔离）**：`freyaSharedStore.ts` L395 `resolveDesktopDestinations` 默认 `includeWulfperl` 改为 `false`；修复 `freyaSharedStoreHelpers.ts` L346-347 `workspaceAllowsTab` 对 `wulfperl` 的无条件放行；按 target/profile 隔离 `nsh.json` L13-20 的 `venire-wulfperl-native` 与 `venire-skwir-native`。
4. **T4（P1 · Predictive Back 完整接线）**：在 `App.tsx` L338-362 为 `bindAppRootBackHandler` 补齐 `searchOverlayOpen`、`drawerOpen`、`detailSubModule`、`settingsSubPage` 回调，并对齐 Flutter 原版覆盖面与退出确认语义。
5. **T5（P2 · 设置页安全区与 `fontScale` 回归）**：核验并补齐 `PtiloSettingsPage.tsx` 底部安全区避让；评估并处理 `VenireMobileWorkspaceSheet.tsx`、`PtiloRecommendPage.tsx`、`PtiloSettingsPage.tsx` 的 `10.5–11.5px` 偏小字号，补齐 `fontScale=1.0/1.3/1.5` 回归用例。
6. **T6（P1 · 磁盘释放后的构建、单测与四联图验收）**：磁盘释放后使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 跑通 `cargo test`、`nsh test --target macos --offline`、`app.back()`、`open({ safeArea })` 用例，并基于 `flutter_latest/ptilo/mobile/`（73 张）产出 `585×1209` 四联对照图与实测 MAE / Match(<=12)。

## 变更/交接文件

- 新增（只追加）：`nsh/migration/handoffs/20270101-2021_hel-to-coordinator_v29-r243z-hel-verify-nsh42.md`
- 未修改任何源码文件、共享热点文件或任务卡；未执行 Cargo/nsh 构建、截图采样或 `git commit`。

# [V29-R243T-HEL-VERIFY-NSH111] 只读静态盘点：NSH-111 Crux 插件与发现域

- **任务标记**：`[V29-R243T-HEL-VERIFY-NSH111]`
- **任务类型**：只读静态盘点（不改源码、不改 backlog 卡、不触碰共享热点文件、严禁 Cargo/nsh 构建与截图采样）
- **日期**：2027-01-01 20:05 (-08:00)
- **来源**：`hel-verify-nsh111` → `coordinator`
- **工作目录**：`/Users/glow/Base/Code/Freya/Venire`
- **核对卡信息**：`backlog/tasks/nsh-111 - Crux-插件与发现域-云端更新-字节码缓存-动态筛选Schema与追更订阅巡检.md`
  - `id`: `NSH-111`
  - `status`: `Done`（AC #1–#3 均已勾选 `[x]`）
  - `milestone`: `m-2`
  - `priority`: `medium`
  - `ordinal`: `111000`
  - `dependencies`: `[NSH-108, NSH-109]`
- **审计结论**：**NOT VERIFIED（不得标为 `VERIFIED`）**。虽然代码现状已明显超前于旧交接（`r239c` / `r239q`），但仍存在宿主 Effect 空实现（`HostAck::Ok` 桩）、字节码缓存失效与 WebLogin 闭环未接线、动态筛选 Schema 解析与投影缺失、追更漫画（`sub == false`）逻辑未下沉、`catalog.rs` 内联重复策略与独立 `SNAPSHOT` 状态、渲染期副作用派发，以及因磁盘告警未执行的构建/单测/四联图证据。

## 1. 环境与只读约束记录

- `df -h /Users/glow/Base/Code/Freya/Venire`（退出码 `0`）：
  ```
  /dev/disk3s5   460Gi   427Gi   5.8Gi    99%    7.3M   61M   11%   /System/Volumes/Data
  ```
  本机磁盘可用约 `5.8Gi`（`99%`），严格遵守禁令：**未执行任何 Cargo/nsh 构建、测试或截图采样**。
- `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：
  - `Data dir`: `/Users/glow/.zeron`
  - `Mode`: `synced`
  - `Engine`: `running (pid 69143)`
  - `IPC`: `not listening on 127.0.0.1:27654`
- `git status --short`（退出码 `0`，限定 NSH-111 相关路径）：无未提交改动。
- 未触碰共享热点文件（`app.rs`、`lib.rs`、`effect.rs`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
- 未触碰任何原生 Telegram 对话或远程浏览器/Quill 会话。

## 2. 对旧交接（`r239c` / `r239q`）的过期结论纠偏

对照当前实盘源码，两份旧交接（`20270101-1042_hel-to-coordinator_v29-r239c-nsh111-rossi-plugins.md` 与 `20270101-1108_hel-to-coordinator_v29-r239q-verify-nsh111.md`）中的部分「未接线」描述已**过期**：

1. **`nsh/workbench/src/rossiCruxBridge.ts`（第 594–706 行）已实现 Section 5 导出**：
   - `compareRossiPluginVersions`（594）
   - `hydrateRossiPluginRegistry`（606）
   - `applyRossiCloudCatalog`（623）
   - `setRossiPluginEnabledCrux`（630）
   - `reorderRossiPluginsCrux`（638）
   - `invalidateRossiPluginBytecodeCrux`（645）
   - `hydrateRossiSubscriptions`（652）
   - `markRossiSubscriptionReadCrux`（674）
   - `requestRossiWebLoginCrux`（682）
   - `completeRossiWebLoginCrux`（690）
   - `failRossiWebLoginCrux`（698）
   - `getRossiPluginsView`（706）
2. **`nsh/workbench/src/rossiCruxBridge.test.ts`（第 311–328、486–489 行）已包含插件域桥接单测**与页面接线源码断言（但尚未覆盖 `completeRossiWebLoginCrux` / `failRossiWebLoginCrux` / `SetSceneFilters`）。
3. **`nsh/workbench/pages/rossi/RossiPluginsPage.tsx` 已接入部分 Crux（双写镜像模式）**：已调用 `applyRossiCloudCatalog`（57）、`hydrateRossiPluginRegistry`（78）、`reorderRossiPluginsCrux`（127）、`compareRossiPluginVersions`（195）、`requestRossiWebLoginCrux`（273）、`setRossiPluginEnabledCrux`（286），但实际持久化与网络请求仍直走 `rossiBackend.ts`。
4. **`nsh/workbench/pages/rossi/RossiUpdatesPage.tsx` 已接入部分 Crux（双写镜像模式）**：已调用 `hydrateRossiSubscriptions`（56）与 `markRossiSubscriptionReadCrux`（162），但仍直调 `checkBreezeUpdates()` 与 `queryBookshelf(...)`。
5. **`nsh/workbench/ext/venire-breeze-ffi/src/updates.rs`（第 11–14、108–118、173–191 行）已调用 Rust Core 纯函数**：搜索订阅（`sub == true`）已使用 `rossi_plugins::resolve_search_subscription_check` 与 `resolve_search_subscription_read`。

## 3. 逐项盘点矩阵（Flutter 原版 vs Rust Core vs FFI/nshm vs NSH TSX）

| 子域能力 | Flutter 原版依据（`vendor/rossi/lib/`） | Rust Core（`core/venire_state_core/`） | `venire-breeze-ffi` / `venire-state-nshm` | NSH TSX（`nsh/workbench/`） | 状态 |
| --- | --- | --- | --- | --- | --- |
| 插件注册表、启停、排序 | `plugin/plugin_registry_service.dart`、`cubit/plugin_registry_cubit.dart`、`page/discover/view/plugin_order_dialog.dart` | `domain/rossi_plugins.rs`：`HydrateRegistry`、`SetPluginEnabled`、`ReorderPlugins`；产出 `HostOperation::PersistRossiPluginState` | `nshm/src/lib.rs` `dispatch_and_resolve` **直接返回 `HostAck::Ok`，无真实落盘 I/O** | `RossiPluginsPage.tsx` 双写：`rossiBackend.ts` 落盘 + Crux 镜像；未读取 `getRossiPluginsView()` 作为唯一真相源 | **部分接线（宿主空实现 + 双写）** |
| 云端目录、版本比对、安装 | `plugin/plugin_cloud_update_service.dart`、`plugin/plugin_install_service.dart`、`page/plugin_store/cubit/plugin_store_cubit.dart` | `rossi_plugins.rs`：`compare_version`、`ApplyCloudCatalog`、`RossiPluginsView.updatable_count` | `nshm/src/rossi.rs`：`RossiQuery::CompareVersion`；`breeze-ffi/src/catalog.rs` 独立维护 `static SNAPSHOT: Mutex<Vec<Value>>` 且内联重复 `visible(item, show_restricted)` 策略，未复用 `rossi_policy::is_restricted_source` | `RossiPluginsPage.tsx` 使用 `compareRossiPluginVersions` 与 `applyRossiCloudCatalog`；下载/安装直走 `rossiBackend.ts`（jsDelivr / GitHub Release `.cjs`/`.cjs.br`） | **部分接线（策略重复 + 双状态）** |
| 字节码缓存失效与重编译 | `plugin/plugin_bytecode_cache.dart`（版本化 `<BC_VERSION>_<hash>_<rev>.bc`、原子写 `.tmp`、`_sweep` 清理旧版/删除时清空、调试模式跳过） | `rossi_plugins.rs`：`InvalidateBytecodeCache` 事件；`effect.rs:103` `HostOperation::InvalidateRossiPluginBytecode` | `nshm/src/lib.rs` **未执行真实文件清理，直接 `HostAck::Ok`** | `rossiCruxBridge.ts:645` 已导出 `invalidateRossiPluginBytecodeCrux`，但 **页面零调用**（`RossiPluginsPage.tsx` 删除/更新插件时未触发） | **缺口（未接线 + 宿主空实现）** |
| 发现域快捷入口与标签 | `page/plugin_home/cubit/plugin_home_cubit.dart`、`page/discover/service/plugin_function_kind.dart` | `domain/rossi_plugins/discover.rs`：`shortcuts(raw: &str) -> Vec<Value>`（含 3 个单测） | `venire-breeze-ffi/src/lib.rs:172` 在 `BreezeFacade::list_plugins()` 中调用 `discover::shortcuts(info)` | `RossiPluginHome.tsx` 直接消费 `plugin.shortcuts`；若无本地快捷方式则调用 `fetchBreezeHomeTabs` | **已下沉（发现快捷入口）** |
| 动态筛选 Schema（树形多级联动、`core`/`extern`/`flatResult`） | `page/comic_list/scene_filter/plugin_list_filter_schema.dart`（`PluginListFilterSchema`、`PluginChoiceField`、`PluginChoiceOption`、`buildVisibleLevels`、`resolve`） | `rossi_plugins.rs:263,312,346,488` 仅有扁平 `DynamicFilterField` 与 `SetSceneFilters`；**无 Schema 解析器、`RossiPluginsView` 未暴露 `scene_filters`** | `nshm/src/rossi.rs` **无筛选 Schema 解析查询** | `nsh/workbench/` **零调用** `SetSceneFilters`（仅 `stateContracts/inputs.d.ts:243,550` 存在类型定义） | **严重缺口（核心未实现 + View 未投影 + 零消费）** |
| 搜索订阅巡检与已读基线对齐（`sub == true`） | `page/comic_follow/cubit/search_subscription_detection.dart`（`resolveSearchSubscriptionCheck`、`resolveSearchSubscriptionSyncFromPage`、`resolveSearchSubscriptionRead`） | `rossi_plugins.rs`：导出同名纯函数 + `HydrateSubscriptions` / `ApplySubscriptionCheck` / `MarkSubscriptionRead` / `unread_subscription_count` | `venire-breeze-ffi/src/updates.rs:11-14,108-118,173-191` 已调用 `resolve_search_subscription_check` 与 `resolve_search_subscription_read`；但直写 SQLite，未走 Crux 事件 | `RossiUpdatesPage.tsx:56,162` 调用 `hydrateRossiSubscriptions` 与 `markRossiSubscriptionReadCrux`（**注意：第 56 行在 getter 内存在渲染期副作用派发**） | **部分接线（缺 `SyncFromPage` + 渲染期副作用）** |
| 追更漫画巡检与确认（`sub == false`） | `vendor/rossi/lib/` 追更同步逻辑 | **无对应 Rust Core 纯函数或 Crux 事件** | `venire-breeze-ffi/src/updates.rs:108-112,216-226` 在 SQLite 更新层内联计算 `hasUpdate` 与 `acknowledge()` 兜底清零 | `RossiUpdatesPage.tsx` 混合展示 `follows.list` 与 `subscriptions.list` | **缺口（逻辑未下沉 Core）** |
| 插件 Web 登录与表单设置 | `plugin_settings_web_login` / 登录表单 bundle | `rossi_plugins.rs`：`WebLoginStatus`、`RequestWebLogin`、`CompleteWebLogin`、`FailWebLogin`；`effect.rs:106` `PersistRossiPluginCookies`、`effect.rs:220` `ShellBridgeOperation::OpenPluginWebLogin` | `nshm/src/lib.rs` **未消费 `OpenPluginWebLogin`、`PersistRossiPluginCookies` 直接 `HostAck::Ok`** | `RossiPluginsPage.tsx:273` 仅调用 `requestRossiWebLoginCrux`；`RossiPluginForm.tsx` 直调 `pluginFormCall` / `savePluginField`，**完全未调用 `completeRossiWebLoginCrux` / `failRossiWebLoginCrux`** | **缺口（状态机未闭环 + 宿主空实现）** |

## 4. 关键缺陷与架构违反清单

1. **宿主 Effect 执行器空实现（`nsh/workbench/ext/venire-state-nshm/src/lib.rs`）**：
   - `dispatch_and_resolve` 对 `PersistRossiPluginState`、`InvalidateRossiPluginBytecode`、`PersistRossiPluginCookies` 全部直接回 `HostAck::Ok`，无真实磁盘/SQLite/Cookie 存储 I/O。
   - `ShellBridgeOperation::OpenPluginWebLogin` 在 `venire-state-nshm/src/` 中**完全未检索到处理分支**（`rg` 零命中）。
2. **动态筛选 Schema 缺位（违反 OpenSpec/原版对齐）**：
   - `core/venire_state_core/src/domain/rossi_plugins.rs` 仅保存扁平 `DynamicFilterField`，缺少 Flutter `plugin_list_filter_schema.dart` 的嵌套 `children`、`buildVisibleLevels`、以及 `core` / `extern` / `flatResult` 参数拆解。
   - `RossiPluginsView` 未包含 `scene_filters` 字段，TSX 无法订阅筛选快照。
3. **字节码缓存失效未接线**：
   - `RossiPluginsPage.tsx` 在插件更新或卸载时未调用 `invalidateRossiPluginBytecodeCrux(uuid)`；Flutter 侧 `plugin_bytecode_cache.dart` 的版本前缀校验、原子写入与 `_sweep` 清理能力尚未下沉或映射至宿主。
4. **WebLogin 状态机未闭环**：
   - `RossiPluginForm.tsx` 提交登录成功/失败后直接 `props.onClose()` 或提示文案，未派发 `completeRossiWebLoginCrux` / `failRossiWebLoginCrux`。
5. **`venire-breeze-ffi/src/updates.rs` 边界未彻底收口**：
   - 追更漫画（`sub == false`）的更新判定与已读确认仍在 `updates.rs` 内联实现。
   - 缺少 Flutter `resolveSearchSubscriptionSyncFromPage`（进结果页即确认基线）的 Rust Core 对等函数。
   - `acknowledge()` 在 `resolve_search_subscription_read` 返回 `None` 时仍兜底清空 `hasUpdate`/`lastCheckFailed`（需核查软删行边界）。
6. **`venire-breeze-ffi/src/catalog.rs` 重复策略与平行状态**：
   - 维护独立 `static SNAPSHOT: Mutex<Vec<Value>>`，与 Crux `RossiPluginsState` 脱离。
   - 内联 `visible(item, show_restricted)` 重复了 `source_visibility_policy.dart` 规则，应复用 `venire_state_core::domain::rossi_policy::is_restricted_source`。
7. **`RossiUpdatesPage.tsx:56` 渲染期副作用**：
   - 在响应式读取函数 `subscriptions()` 内部调用 `hydrateRossiSubscriptions(...)` 派发 Crux 事件，违背单向数据流规范，应在数据拉取回调中派发。
8. **单测覆盖缺口**：
   - `nsh/workbench/src/rossiCruxBridge.test.ts` 未覆盖 `completeRossiWebLoginCrux`、`failRossiWebLoginCrux`、`SetSceneFilters`、`RossiPluginsView.scene_filters`。

## 5. 现有截图资产盘点

- `nsh/migration/screenshots/flutter_latest/rossi/`：**空目录**（无 Flutter 原版 Rossi 截图基线）。
- `nsh/migration/screenshots/rossi_latest/macos/`：**空目录**（无 NSH Rossi 截图基线）。
- `nsh/migration/screenshots/` 下以 `discover` / `following` / `update` 命名的现有截图均属于 **Ptilo / 发现页 / 关注页**（如 `group_page_discover/`、`r240g_hel_nsh79_following_parity/`），**不存在 Rossi 插件商店、插件列表、插件设置/登录弹窗、追更订阅页的对照原图或四联图**。

## 6. 可派发后续任务清单（按独立边界切片，避开共享热点）

1. **任务 A（Rust Core 纯域补齐 — `core/venire_state_core/src/domain/rossi_plugins.rs`）**
   - 对齐 `vendor/rossi/lib/page/comic_list/scene_filter/plugin_list_filter_schema.dart`，补齐嵌套 `children`、`buildVisibleLevels`、`resolve`（`core`/`extern`/`flatResult`）纯函数及单测。
   - 在 `RossiPluginsView` 增加 `scene_filters` 投影（需与热点拥有者协调契约再生成）。
   - 对齐 `search_subscription_detection.dart` 补齐 `resolve_search_subscription_sync_from_page`，并新增追更漫画（`sub == false`）的 `resolve_comic_follow_check` / `resolve_comic_follow_read` 纯函数及单测。
2. **任务 B（FFI 收口 — `nsh/workbench/ext/venire-breeze-ffi/src/{catalog.rs,updates.rs}`）**
   - `catalog.rs` 移除重复 `visible()` 逻辑，改复用 `venire_state_core::domain::rossi_policy::is_restricted_source`。
   - `updates.rs` 将 `sub == false` 追更漫画切换至任务 A 的纯函数；核查 `acknowledge()` 对 `None` 的兜底清零边界。
3. **任务 C（宿主 Effect 真实执行器 — `nsh/workbench/ext/venire-state-nshm/src/`）**
   - 为 `PersistRossiPluginState`、`InvalidateRossiPluginBytecode`、`PersistRossiPluginCookies` 与 `ShellBridgeOperation::OpenPluginWebLogin` 接入真实宿主实现（或明确返回 `Err` / `HostAck` 失败态而非静默 `Ok`）。
4. **任务 D（TSX 页面闭环与去副作用 — `nsh/workbench/pages/rossi/` & `rossiCruxBridge.test.ts`）**
   - `RossiPluginsPage.tsx`：删除/更新插件时调用 `invalidateRossiPluginBytecodeCrux(uuid)`；逐步以 `getRossiPluginsView()` 取代双写读取。
   - `RossiPluginForm.tsx`：登录成功/失败调用 `completeRossiWebLoginCrux` / `failRossiWebLoginCrux`。
   - `RossiUpdatesPage.tsx`：将 `hydrateRossiSubscriptions` 从 `subscriptions()` 读取器移出至异步拉取回调。
   - `rossiCruxBridge.test.ts`：补齐 `completeRossiWebLoginCrux`、`failRossiWebLoginCrux` 与动态筛选测试用例。
5. **任务 E（释放磁盘后的验证闭环）**
   - 清理磁盘至安全水位后，执行：
     - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire_state_core rossi_plugins`
     - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline rossiCruxBridge.test.ts`
     - 补采 Flutter 原版 Rossi 与 NSH `RossiPluginsPage` / `RossiUpdatesPage` / `RossiPluginForm` 同尺寸同主题同状态截图，使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联对照图并记录实测 MAE / Match(<=12)。

## 7. 未验证项与阻塞原因

- **Cargo 单测、nsh test、构建验证、四联图 MAE/Match**：全部**未执行**。直接阻塞为本机磁盘剩余 `5.8Gi`（`99%`）以及本任务指令严禁执行构建与截图采样。
- **Flutter 原版 Rossi 截图基线**：`nsh/migration/screenshots/flutter_latest/rossi/` 与 `rossi_latest/macos/` 均为空，暂无现成对照原图。
- 因此本轮结论严格保持为 **只读静态盘点完成，NSH-111 当前代码状态不得标为 `VERIFIED`**。

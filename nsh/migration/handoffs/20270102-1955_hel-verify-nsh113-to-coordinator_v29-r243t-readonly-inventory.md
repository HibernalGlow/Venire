---
id: 20270102-1955_hel-verify-nsh113-to-coordinator_v29-r243t-readonly-inventory
from: group-hel-verify-nsh113
to: coordinator
task: NSH-113
type: handoff
status: open
created: 2027-01-02 19:55
---

# [V29-R243T-HEL-VERIFY-NSH113] 只读静态盘点：NSH-113 Crux 阅读器会话域

- **任务卡**: `backlog/tasks/nsh-113 - Crux-阅读器会话域-单书偏好-跨书导航-自动裁边与AI增强状态纳管.md`
  - `status`: `Done` | `ordinal`: `113000` | `milestone`: `m-2` | `priority`: `medium`
  - `dependencies`: `NSH-108`、`NSH-93`
  - 联动引用：`NSH-98`（OCR 翻译）、`NSH-99`（超分/上色）、`NSH-100`（视频页）
- **本轮约束执行**: 严格只读盘点，未修改任何源码或共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 均未触碰）；遵循本机磁盘告警（~5.8Gi / 99%），**未执行任何 Cargo/nsh 构建、单测或截图采样**。
- **验收状态结论**: **`PARTIAL / NEEDS_WIRING`（禁止标为 `VERIFIED`）**。

## 1. 现状盘点（核实于当前最新源码）

### 1.1 Rust Core (`core/venire_state_core`)
- **`core/venire_state_core/src/domain/rossi_reader_session.rs`**（真实非占位 Crux 状态机）：
  - 单书偏好：`GlobalReadPreference` / `ComicReadPreferenceOverride`（10 字段：含 `trim_threshold`、`ocr_display_mode`）+ `resolve_with()` 回退语义。
  - 超分条件策略：`evaluate_super_resolution_condition()`，已对齐 OpenSpec `rossi-reader-enhancements`：`force_upscale` 绕过 `1.1x` 增益门控与 `48_000_000` 像素预算；尺寸或倍率 `== 0` 仍返回 `SkipExceedsOutputBudget`。
  - 会话级强制超分：`RossiReaderSessionEvent::SetForceUpscale { enabled: bool }` 已落地（`OpenBook` / `CloseBook` 自动归零，`SetBookPreferenceOverride { sr_enabled: Some(false) }` 联动清零，切换时清空 `enhancement_page_status` 触发重评）。
  - 快速阅读与跨书导航：`resolve_quick_read()`（上次阅读章节 → 首个未读章节 → 首个有序章节，计算 `use_offline`）；`view()` 从 `shelf_context_keys` 推导 `prev_book_key` / `next_book_key`。
  - Epoch 隔离与视频停播：`OpenBook` / `CloseBook` 自增 `session_epoch` 并清理 OCR/增强/对比/视频状态；`SetOcrPageStatus` / `SetEnhancementPageStatus` 强校验 `epoch == self.session_epoch`；`TurnPage` 翻页离开视频页自动置 `paused = true, active = false`。
- **`core/venire_state_core/src/app.rs`**：`compose!` 已挂载 `RossiReaderSession`、`RossiReaderEngine`、`RossiPages`、`RossiPolicy`、`RossiShelf`、`RossiPlugins`、`RossiDownload`、`RossiSyncConfig`。
- **`core/venire_state_core/src/app/rossi_reader_session.rs`**：仅 `SetBookPreferenceOverride` 发出 `HostOperation::PersistRossiBookPreference { unique_key }`。
- **关联但尚未挂载的独立切片**：
  - `core/venire_state_core/src/domain/rossi_ocr.rs`（`NSH-98`：`RossiOcrState` + `OcrTaskScheduler` + LRU 缓存）与 `core/venire_state_core/src/domain/rossi_video_page.rs`（`NSH-100`：`RossiVideoPageModel` + 手势/AB 循环/倍速）已在 `domain/mod.rs` 导出，但**均未接入 `app.rs` `compose!`**。
  - `core/venire_state_core/src/domain/reader_preferences.rs` 已有 40+ 项稀疏设置模型（`SWITCHES` / `INT_RANGES` / `STRING_ENUMS` / `FIT` / `ORDER`），`is_layout()` 区分单书布局覆写与全局继承。

### 1.2 NSHM 桥接与 TS 层 (`nsh/workbench/ext/venire-state-nshm`, `nsh/workbench/src`)
- **`nsh/workbench/ext/venire-state-nshm/src/rossi.rs`**：`StateFacade::rossi_query` 已暴露 `eval_sr_condition`、`resolve_quick_read`，以及 `reader_resolve_spread` / `reader_step_page_turn` / `reader_compute_prefetch_window` / `reader_compute_virtualized_viewport` / `reader_progress_metrics`。
- **`nsh/workbench/src/rossiCruxBridge.ts`**：已实现 `buildGlobalReadPreference`、`toBookPreferenceOverride`、`mergeRossiReaderPreferences`，并导出 `setRossiBookPreferenceOverride`、`setRossiOcrPageStatus`、`setRossiEnhancementPageStatus`、`toggleRossiOriginalCompare`、`updateRossiVideoState`、`evalRossiSuperResolutionCondition`、`resolveRossiQuickRead`。
- **`nsh/workbench/src/PtiloReaderHost.tsx`**：已暴露可选 `shelfContextKeys?: readonly string[]` 并传给 `openRossiReaderSession()`；`onSavePreferences` 在 `breezeComic` 场景按 `perWork` / `global` 分别调用 `setRossiBookPreferenceOverride` 与 `hydrateRossiReaderGlobalPreference`。

## 2. 缺口与架构边界清单（对照 Flutter 原版 & OpenSpec）

| 编号 | 级别 | 缺口描述 | 源码依据 |
| --- | --- | --- | --- |
| G1 | P1 | `SetForceUpscale` 事件已进入 Rust Core，但 `rossiCruxBridge.ts` 未封装导出 | `core/venire_state_core/src/domain/rossi_reader_session.rs` vs `nsh/workbench/src`（0 命中） |
| G2 | P1 | `rossiCruxBridge.ts` 导出的 5 个状态事件与 2 个无状态查询在 UI 侧零消费（`setRossiOcrPageStatus`、`setRossiEnhancementPageStatus`、`toggleRossiOriginalCompare`、`updateRossiVideoState`、`evalRossiSuperResolutionCondition`、`resolveRossiQuickRead`） | `nsh/workbench/src` 与 `nsh/packages/reader-kit/src/rossi` 定向检索均为 0 命中 |
| G3 | P1 | `mergeRossiReaderPreferences` 仅回写 6 项字段（`readMode`、`doublePageMode`、`doublePageLeadingBlank`、`autoTrimPageMargins`、`upscaleAutoEnabled`、`translateAutoPage`），丢失 `trim_threshold`、`sr_model`、`colorize_enabled`、`ocr_display_mode` | `nsh/workbench/src/rossiCruxBridge.ts` |
| G4 | P1 | `HostOperation::PersistRossiBookPreference` 无真实宿主落盘处理器；`dispatch_and_resolve` 直接以 `HostAck::Ok` 确认；`PtiloReaderHost.tsx` 仍绕过 Crux 直接调 `saveRossiReaderPreferences` / `Storage.setItem` | `core/venire_state_core/src/effect.rs:120`、`core/venire_state_core/src/app/rossi_reader_session.rs:18`、`nsh/workbench/ext/`（0 命中） |
| G5 | P1 | `rossi_ocr.rs`（`NSH-98`）与 `rossi_video_page.rs`（`NSH-100`）未挂载进 `app.rs` `compose!`，且未与 `rossi_reader_session` 收口；TS 侧仍存在 `rossi_ocr_controller.ts` 与 `rossi_video_page_contract.ts` 并行状态镜像 | `core/venire_state_core/src/app.rs`、`core/venire_state_core/src/domain/mod.rs` |
| G6 | P2 | `rossi_reader_session.rs`（10 项偏好）与 `reader_preferences.rs`（40+ 项稀疏设置）尚未统一，且缺原版 `comic_read_preference_cubit.dart` 的稀疏 `keys` 集合 + `deleted` tombstone LWW 同步语义 | `vendor/rossi/lib/cubit/comic_read_preference_cubit.dart`、`core/venire_state_core/src/domain/reader_preferences.rs` |
| G7 | P2 | 自动裁边参数未完整对齐原版：`auto_trim_settings.dart` 定义 `tolerance`（0..64, 默认 24）、`maxCropPercent`（0..20, 默认 20）、`safetyMarginPermille`（6..40, 默认 6）与 `protect()` 外扩保护；Crux 当前仅存 `auto_trim_enabled: bool` + `trim_threshold: u8`（默认 16） | `vendor/rossi/lib/reader/auto_trim_settings.dart`、`core/venire_state_core/src/domain/rossi_reader_session.rs` |
| G8 | P2 | 条件超分规则未对齐原版 `super_resolution_condition.dart` 的规则列表模型（`ConditionMatch` 尺寸/MP/时间/路径正则/元数据表达式 + `ConditionAction` skip/modelId/scale/tileSize/noise/gpuId/tta）；Crux 当前仅含开关/动图/尺寸<=0/48MP/1.1x 增益门控 | `vendor/rossi/lib/page/setting/real_sr/model/super_resolution_condition.dart` |
| G9 | P0 (验证) | 缺少本轮实测单测与双端四联图证据（受本轮只读禁构建与磁盘 5.8Gi 限制，未运行 Cargo/nsh/截图）；`nsh/migration/screenshots/` 下无 `NSH-113` 独立基线 | 本轮未运行（`nsh/migration/screenshots/` 既有目录无 `nsh113`） |

## 3. 可派发后续任务清单（按优先级）

1. **任务 A（Bridge 补齐 · 小改）**：在 `nsh/workbench/src/rossiCruxBridge.ts` 补齐 `setRossiForceUpscale(enabled)` 与 `mergeRossiReaderPreferences` 剩余 4 字段回写，补齐 `rossiCruxBridge.test.ts` 用例。
2. **任务 B（UI 会话接线 · 中改）**：在 `RossiNativeReader.tsx` / `RossiOcrOverlay.tsx` / `RossiReaderVideoPage.tsx` / `RossiUpscalePopover.tsx` 消费 `setRossiOcrPageStatus`、`setRossiEnhancementPageStatus`、`toggleRossiOriginalCompare`、`updateRossiVideoState`、`setRossiForceUpscale`、`evalRossiSuperResolutionCondition`、`resolveRossiQuickRead`，消除 `rossi_ocr_controller.ts` 与 `rossi_video_page_contract.ts` 的并行状态镜像。
3. **任务 C（HostOperation 真实落盘 · 中改）**：为 `HostOperation::PersistRossiBookPreference` 实现 Rust 宿主落盘 handler（对齐 `comic_read_preference_cubit.dart` 的稀疏 `keys` 与 `deleted` tombstone 语义），使 `PtiloReaderHost.tsx` 不再绕过 Crux 直写存储。
4. **任务 D（Crux 域合并与策略对齐 · 大改）**：评估将 `rossi_ocr.rs`、`rossi_video_page.rs` 挂载进 `app.rs` `compose!`；收敛 `rossi_reader_session.rs` 与 `reader_preferences.rs` 偏好模型；下沉 `auto_trim_settings.dart` 三参数与 `protect()` 保护逻辑及 `super_resolution_condition.dart` 条件规则引擎。
5. **任务 E（验证补齐 · 待磁盘释放后执行）**：在可用磁盘恢复且具备 GUI WindowServer 会话的宿主终端补跑 `cargo test --offline`（`venire_state_core` / `venire-state-nshm`）、`bun test nsh/workbench/src/rossiCruxBridge.test.ts`、阅读器 `.test.tsx` 与 `compare_parity.py` 双端四联图，再评估将 `NSH-113` 标记为 `VERIFIED`。

## 4. 变更与证据路径

- 新增交接文件：`nsh/migration/handoffs/20270102-1955_hel-verify-nsh113-to-coordinator_v29-r243t-readonly-inventory.md`
- 代码改动：无（纯只读静态盘点）
- 截图/四联图：未生成（受磁盘 ~5.8Gi / 99% 与只读禁构建限制，未伪造 `MAE` / `Match(<=12)`）
- 唯一标记：`[V29-R243T-HEL-VERIFY-NSH113]`

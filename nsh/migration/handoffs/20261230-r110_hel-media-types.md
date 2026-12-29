---
id: 20261230-r110_hel-media-types
from: group-hel-media-types
to: coordinator
task: V29-R110-HEL-MEDIA-TYPES
type: handoff
status: done
created: 2026-12-29 11:20
---

## 摘要

已只读解析 `core/venire_media_core/src/contracts.rs`（`c8731711`），新建纯 TS 类型与常量镜像文件 `nsh/packages/venire-ui/src/components/media/media_player_mpv_types.ts`，完整覆盖播放状态、路由决策、命令联合类型、网络错误分类与默认参数常量（零副作用、零 DOM/Node 依赖、零运行时导入）。未修改任何 Rust 文件或共享热点，未执行 `git commit`。

## 实测与验收证据

- 源文件核对：`core/venire_media_core/src/contracts.rs` 已逐行对照：
  - 范围与节流常量：`PLAYBACK_RATE_MIN/MAX/STEP`、`VOLUME_MIN/MAX/BOOST_MAX_PERCENT`、`FILTER_MIN/MAX/NEUTRAL`、`SUBTITLE_SIZE_MIN/MAX_EM`、`SUBTITLE_BG_OPACITY_MIN/MAX`、`SUBTITLE_BOTTOM_MIN/MAX_PERCENT`、`PROGRESS_THROTTLE_MS`
  - 默认参数常量：`DEFAULT_MPV_BACKEND_ID`、`DEFAULT_PLAYBACK_RATE`、`DEFAULT_SUBTITLE_*`、`DEFAULT_MPV_*`、`DEFAULT_MEDIA_FILTER_STATE`、`DEFAULT_MEDIA_SUBTITLE_STYLE`、`DEFAULT_MPV_PROFILE`、`DEFAULT_PLAYBACK_SNAPSHOT`、`MEDIA_BACKEND_CAPABILITIES_LIBMPV_DEFAULT`、`MEDIA_BACKEND_CAPABILITIES_L1_MINIMAL`
  - 路由与错误码：`MediaRouteTier` / `MEDIA_ROUTE_TIERS`、`MediaRouteReason` / `MEDIA_ROUTE_REASONS`、`MediaBackendCapabilities`、`MediaRouteInput`、`MediaRouteDecision`、`NetworkFailureKind` / `NETWORK_FAILURE_KINDS`
  - 播放状态：`VideoEnginePhase` / `VIDEO_ENGINE_PHASES`、`MediaLoopMode` / `MEDIA_LOOP_MODES`、`MediaTrack`、`MediaChapter`、`MediaAbLoop`、`MediaFilterState`、`MediaSubtitleStyle`、`MpvProfile`、`MediaOpenOptions`、`PlaybackSnapshot`、`MpvProbeResult`
  - 命令联合类型：`MediaTransportCommand`（19 个分支，严格对齐 `#[serde(tag = "type", rename_all = "camelCase")]` 及 `positionMs`/`deltaMs`/`delayMs`/`trackId` 字段名）与 `MEDIA_TRANSPORT_COMMAND_TYPES` / `MediaTransportCommandType`
- 约束核对：
  - 未修改 Rust 文件、未碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx`
  - 无 DOM/Node 导入、无副作用、无 `node:*` 导入
  - 未执行 `nsh test` / `cargo build`（按磁盘余量提醒严格跳过）
  - 未执行 `git commit`

## 涉及改动文件

- 新增：`nsh/packages/venire-ui/src/components/media/media_player_mpv_types.ts`
- 新增：`nsh/migration/handoffs/20261230-r110_hel-media-types.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 后续如需在 `venire-ui/src/index.ts` 统一重导出，请由共享文件负责人按需挂载。
- [ ] 待磁盘空间恢复后，可按需在 CI 或本地运行轻量 TS 类型检查确认编译通过。

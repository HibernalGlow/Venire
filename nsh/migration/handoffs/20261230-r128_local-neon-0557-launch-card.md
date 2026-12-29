# R128 `05:57` `Neon` 启动总控卡（实测签名补齐版）

- **Date**: `2026-12-30T05:36+08:00`（距 `05:57:11+08:00` 5h 额度重置约 **21 分钟**）
- **基线**: `HEAD=dd1f00ab`（`35/35` 测试套件 `210/210 PASS`，`CHECK_RC=0 ok=True errors=0 warnings=0`，`App.tsx=448` 行，BOX 余 `231Gi` / 内盘余 `4.9Gi`）
- **铁律**: 仅在实测 `gemini-web-cli --compact quotas --scope quota` 确认 `current_5h >= 20% && weekly >= 10%` 后才启用 `Neon`；严禁 `Carbon` / `use_overage_ai_credits`；宿主机构建一律带 `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1`。

## 1. Wave 1（立即可并行，零文件碰撞）

1. **`NSH-43`（Rust FRB 解耦）**：
   - 依据：`20261230-r125_hel-bubbles-frb-map.md`、`20261230-r125_hel-novel-frb-map.md`、`20261230-r127_local-frb-consumers-wulf-hex.md`。
   - 结论：全仓仅 `venire-bubbles-nshm/Cargo.toml:14` 与 `venire-novel-nshm/Cargo.toml:13` 引用两个 crate，且均**已** `default-features = false`；剥离 `default = ["frb"]`（先 `venire_bubbles_core`，再 `venire_novel_core`）并核对 Flutter FRB codegen。
2. **`NSH-76B`（TSX 站点切换联动）**：
   - `VenireSidebar.tsx`（299 行）+ `siteSwitchCoordinator.ts`（已导出 `normalizeRouteId`, `resolveSiteIdentity`, `resolveDefaultRouteForArchetype`, `resolveDefaultRouteForSite`, `isRouteAllowedForSite`, `resolveFallbackRoute`, `classifySidebarRoute`, `filterSidebarRoutesForSite`, `groupSidebarRoutesForSite`, `resolveSidebarRouteLabel`, `coordinateSiteSwitch`；`SiteSwitchCoordinator.test.ts` 已 `7/7 PASS`）。
   - 接线目标：在侧栏切换站点时调用 `coordinateSiteSwitch` + `groupSidebarRoutesForSite` 并补跨 archetype 契约测试（不动 `App.tsx`）。
3. **`NSH-85`（Reader UI 收口）**：
   - 依据：`20261230-r119_hel-ledger-nsh85.md`（105 项）+ `20261230-r125_hel-nsh85-top10.md`（Top-10 最小 `PARTIAL` 项）。
   - 输出 handoff 版账本，禁直接写 `nsh/migration/ledger/`。

## 2. Wave 2（实测签名已齐备）

- **`NSH-60`**：依据 `20261230-r125_hel-nsh60-audit.md`。
- **`NSH-44` (`venire-state-nshm`)**：已暴露 4 大 UI Facade API：`dispatch(event_json: String) -> String`、`subscribe(since_revision: u32) -> String`、`get_view_model() -> String`、`execute(command_json: String) -> String`（`async`）；依赖仅 `nsh-core = "0.11.1"`、`serde`、`serde_json`、`venire_state_core`。留意 `subscribe` 入参为 `u32` 而内部 `revision` 为 `u64`（长期运行需留意一致性）。
- **`NSH-84` (`venire-reader`)**：依据 `20261230-r126_hel-nsh84-ext-audit.md`（14 个 `nshm` 方法 + `VENIRE_OPTRACE` + G1–G3 实机缺口）。
- **`NSH-83` (`rossi_reader_contract.ts`)**：`clampRossiPageIndex`, `clampRossiZoom`, `normalizeRossiRotationDeg`, `resolveRossiTopBarLayout` 等纯计算函数需对照 Rust `reader_engine/src/` 评估下沉。
- **`NSH-86` (`skwirReaderBridge.ts`)**：已导出 `buildSiblingBookNavigation`, `resolveSkwirEntryClickAction`, `stepBookNavigation`, `createSkwirReturnContext`, `updateReturnContextPage`, `resolveReturnRestorePlan`, `buildRossiReaderPages`, `formatSkwirReaderSubtitle`, `SkwirReaderSessionController`。

## 3. Wave 3（中后段）

- **`NSH-69A`**：依据 `20261230-r125_hel-nsh69a-audit.md`（`pub mod thumb_pool;`）。
- **`NSH-74` (`core/venire_media_core/src/mpv_commands.rs`)**：已定义 `enum MpvOp { SetOptionString, SetPropertyString, SetPropertyDouble, SetPropertyFlag, Command }`、`resolve_media_route(&MediaRouteInput) -> MediaRouteDecision`、`clamp_playback_rate`、`to_mpv_filter_delta`、`to_mpv_sub_pos`、`to_mpv_sub_back_color`、`format_mpv_sub_color`、`format_seconds`、`format_signed_seconds`。
- **附带主题清理**：`WulfperlSkwirTabView.tsx` 硬编码 Hex 完整行号见 `20261230-r127_local-frb-consumers-wulf-hex.md`（重点替换 L130 `#3AD17A/#0B8A42` 与 L344 `#00B853`）。
- **`NSH-70A`**：核销草稿已备（`20261230-r125_hel-nsh70a-closeout.md`）。

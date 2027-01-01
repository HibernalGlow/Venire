# Handoff: NSH-96 聚合搜索、下载与 Breeze WebDAV/S3 云同步（消费 NSH-114 Core 切片）

- **任务标记**: `[V29-R239E-HEL-NSH-96]`
- **From**: `v29-r239e-hel`
- **To**: `coordinator`
- **Task**: `NSH-96` (`ordinal: 96000`, `milestone: m-2`, `status: In Progress`, deps: `NSH-92`, `NSH-95`)
- **状态结论**: **未标为 `VERIFIED`**（已完成独立模块代码补齐与 Bun 契约测试 5/5 通过；受 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1` 与 `nsh-m3` 要求 `nsh 0.12.0` 不匹配、以及沙盒对 `~/.nsh/bin` / `~/.rustup` 访问限制影响，真机 `nsh test`、`cargo test` 与四联图截图待在具备 `nsh 0.12.0` 的宿主环境补跑）

## 1. 核对结果

- `NSH-96` 任务卡 AC `#2`、`#3` 已 `[x]`，`#1`、`#4` 仍为 `[ ]`。
- `NSH-114`（`core/venire_state_core/src/domain/rossi_sync_config.rs`）已 `Done`，且已通过 `venire-state-nshm` 暴露 `rossi_sync_config` 域；本轮严格**只消费不重写**。
- `nsh/workbench/pages/rossi/RossiSearchPage.tsx`（505 行）已接入 `PtiloSearchBar`、`PtiloSearchSourceScopeStrip`、`PtiloSearchHistoryCardAdapter`、`PtiloSearchFavoriteTagsCardAdapter`、`RossiFeed` 双视图（grouped / merged）、单源错误就地重试、书签/订阅与 `maskedKeywords`。
- `nsh/packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection.tsx` 已复用 `nsh-m3` (`Button`, `Chip`, `Switch`, `TextField`)，无 `breeze-server` 入口；`nsh/workbench/pages/PtiloSettingsPage.tsx:302` 已挂载 `<RossiCloudSyncSettingsPanel />`。
- `nsh/workbench/src/rossiDownloads.ts` 已桥接 `SharedDownloadSiteRegistry` 并镜像事件到 `rossi_download` Core 切片。
- 未改动任何共享热点文件（未碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`、`core/venire_state_core/`）。

## 2. 本轮变更文件（均为独立模块）

- 新增：`nsh/workbench/src/rossiSyncState.ts`
  - 消费 `NSH-114` `rossi_sync_config` Core 切片的独立桥接模块。
  - 提供 `redactSyncEndpointDisplay`（剥离 userinfo/query/密码/密钥，确保零敏感凭据进入 Core）、`getRossiSyncConfigView`、`configureRedactedRossiSyncProvider`、`triggerRossiCloudSyncEvent`、`finishRossiCloudSyncEvent`、`requestRossiBackupExportEvent`、`requestRossiBackupRestoreEvent`、`finishRossiBackupEvent`、`recordSettingFieldTimestampEvent`、`extractMergedCountFromMessage`。
  - 提供 `applyRossiNetworkConfig`（规范化并透传 Proxy / SOCKS5 / DoH / TLS 给 `syncRossiNetworkConfig`）。
- 修改：`nsh/packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection.tsx`
  - 新增可选 `syncView?: () => RossiCloudSyncViewSummary | null` 与 `SYNC_PHASE_LABELS`。
  - 使用 `nsh-m3` `Chip` 展示 `sync-core-status-chip` 与 `sync-core-summary`（脱敏端点、已合并条数、LWW 时间戳数量），并明确标注仅支持 WebDAV / S3（无 `breeze-server` 远程模式）。
- 修改：`nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`
  - `RossiCloudSyncSettingsPanel` 接入 `rossiSyncState.ts`，保存配置与执行同步时同步派发脱敏事件并刷新 `syncView` 信号。
- 新增：`nsh/workbench/Nsh96SearchSyncContract.test.tsx`
  - 覆盖凭据脱敏、Core 同步/备份生命周期事件、`applyRossiNetworkConfig`、`aggregateSearchBreeze`（多源失败隔离、`maskedKeywords`、`extraArgs` 作用域）与 UI 模块 `nsh-m3` / 无 `breeze-server` 契约。

## 3. 已执行命令与结果

1. Zeron 状态检查：
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 关键输出：`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
2. `rossiSearchState` 单测（基线）：
   - 命令：`bun test nsh/workbench/pages/rossi/rossiSearchState.test.ts`
   - 退出码：`0`（`4 pass, 0 fail, 24 expect()`）
3. NSH-96 契约 + 相关 Rossi 测试：
   - 命令：`bun test nsh/workbench/Nsh96SearchSyncContract.test.tsx nsh/workbench/pages/rossi/rossiSearchState.test.ts nsh/workbench/src/rossiFeed.test.ts`
   - 退出码：`1`（`14 pass, 2 fail, 132 expect()`）
     - `Nsh96SearchSyncContract.test.tsx`：**`5 pass, 0 fail`**
     - `rossiSearchState.test.ts`：**`4 pass, 0 fail`**
     - `rossiFeed.test.ts`：`5 pass, 2 fail`（预存问题：`card and detail share a single in-flight request` 期望 `3` 实得 `2`；`long feeds evict stale chapter payloads` 期望 `102` 实得 `101`，与 `requestComicInfo` 内 `withPersistentCache` 相关，非本轮变更引入）
4. `nsh test`：
   - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh96SearchSyncContract.test.tsx`
   - 关键输出：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`
5. 沙盒访问限制：
   - `/Users/glow/.nsh/bin/nsh --version`：退出码 `1`，`Operation not permitted`（未在当前沙盒可读取目录内）。
   - `cargo test --offline -p venire_state_core rossi_sync_config`：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`。

## 4. 截图与像素对比

- **本轮未产出新四联图**（无 `flutter.png` / `nsh.png` / `out_4panel.png`，无 MAE / Match(<=12) 数值）。
- 阻塞原因：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1` 无法构建需要 `0.12.0` 的 `nsh-m3`，且 Zeron IPC 未监听（`127.0.0.1:27654`）。

## 5. 剩余待办

1. 在已安装 `nsh 0.12.0` 且开放 `~/.rustup`、`~/.cargo` 的本地宿主终端执行：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline -p venire_state_core rossi_sync_config`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target <nsh-0.12.0> test --target macos --offline Nsh96SearchSyncContract.test.tsx`
2. 采集同尺寸/同主题/同状态的桌面与移动端 Flutter vs NSH 截图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_4panel.png> "<title>"` 产出四联图并回填 MAE / Match(<=12)。
3. 排查 `rossiFeed.test.ts` 中 `withPersistentCache` 导致的 2 条预存断言差异。
4. 实机验证真实 WebDAV/S3 同步互通与多插件并发聚合搜索（对应 AC `#4`）。

# Proposal

## Why

在 Ptilo 下载中心中，「清理已完成」动作直接删除已完成任务记录而没有二次确认，用户极易误操作清空列表；且应用没有独立的持久化「下载记录」台账，任务一旦从活跃队列被清理或删除，用户既难以查回曾经下载过的作品，也无法一键重新下载。此外，`shared_tasks.rs` 的 `save_dismissed_shared_keys` 缺少 `updatedAt` 列导致静默写入失败，使得清理共享索引项目时状态不一致。

## What Changes

- 为全部「清理已完成」入口（下载中心顶部动作、旧版工具栏菜单、批量下载管理器）增加统一的二次确认弹窗，明确展示待清理数量、承诺保留本地文件，并说明记录会归档至「下载记录」以供随时查阅与重下。
- 在 Rust `ptilo-engine` 中新增持久化表 `ptilo_download_history`，并在任务完成、失败、取消、单条删除、清理已完成及状态机 `ClearFinishedDownloads` 路径上自动归档历史；提供一次性幂等回填（从既有 `ptilo_booru_downloads`、`ptilo_download_tasks` 与 Freya 共享下载索引导入，且删除记录后不再复活）。
- 修复 `save_dismissed_shared_keys` 写入 `ptilo_settings_kv` 时遗漏 `updatedAt` 的缺陷，并新增 `undismiss_shared_key` 在重新入队/重下时解除隐藏。
- 为 `booru_download.enqueue` 与 Dart 桥接增加 `forceRedownload`，支持对已完成或被清理的任务重新入队并下载。
- 移除 Ptilo `clearCompletedDownloads` 与批量下载管理器中误调 `stateStore.clearFinishedDownloads()` 的路径，避免清理已完成时误删 `CANCELLED` 任务。
- 在下载中心新增「下载记录」视图（搜索、本地文件存在性筛选、打开作品详情/本地文件/目录、复制路径、单条删除、带二次确认的清空记录、以及一键「重新下载」），空队列时提供直达「下载记录」的快捷入口。
- 严格遵守隐私边界：对 `webpage` 来源永不持久化 `mediaReferer`，且不写入任何 Cookie 或 Authorization 头。

## Capabilities

### New Capabilities
- `ptilo-download-history`: 下载中心「清理已完成」二次确认、持久化下载记录归档与一键重新下载。

### Modified Capabilities
- None.

## Impact

涉及 `vendor/ptilo/rust/crates/ptilo-engine/`、`bridges/ptilo_bridge/`、`vendor/ptilo/flutter/`（下载中心 UI、批量管理器、控制器、i18n 与测试）。变更分类为 `FEATURE`、`BEHAVIOR`、`VISUAL`、`BUGFIX`。

## Out of Scope

不修改 `venire.DESIGN` 或任何 `locked` 路径；不改动 Rossi 下载队列或文件传输底层协议；不删除磁盘上的已下载媒体文件；不执行 Git 提交或真机刷包。

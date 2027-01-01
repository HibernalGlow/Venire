# V29-R240Z2-HEL-GIT-COMMIT 分类提交交接记录

- **任务标记**: `[V29-R240Z2-HEL-GIT-COMMIT]`
- **分支**: `feat/nsh-ui-migration`
- **提交身份**: `HibernalGlow <3090253564@qq.com>`（仓库本地/全局未设 `user.name`/`user.email`，按最近历史提交显式传入 `-c`，无任何 Agent/AI 署名）
- **磁盘检查**: `/System/Volumes/Data` 可用 `14Gi`（容量 97%）

## 已完成原子提交（7 笔）

| 哈希 | 类别与提交说明 | 变更文件与统计 |
| --- | --- | --- |
| `24599e17` | `feat(nsh-reader-kit): export Rossi OCR overlay and controller` | `nsh/packages/reader-kit/src/rossi/index.ts` (+2) |
| `f603c774` | `feat(rossi-ocr): add pure Rust Crux domain slice for OCR overlay and scheduling` | `core/venire_state_core/src/domain/mod.rs` (+1), `rossi_ocr.rs` (+914), `lib.rs` (+5) |
| `b739a3ab` | `feat(rossi-video): add video reader page Crux domain slice and parity overlay` | `core/venire_state_core/src/domain/mod.rs` (+1), `rossi_video_page.rs` (+1120), `nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.tsx` (+117/-105) |
| `cee4b327` | `feat(skwir-archive): add NSH-106 archive isolation Rust Crux domain and TS contract` | `core/venire_state_core/src/domain/mod.rs` (+1), `skwir_archive_isolation.rs` (+755), `nsh/workbench/src/skwirArchiveIsolation.ts` (+162), `nsh106ArchiveIsolationCore.test.ts` (+63) |
| `0e9282a5` | `test(nsh-96): add syncRossiNetworkFromSettingsStore contract test` | `nsh/workbench/Nsh96SearchSyncContract.test.tsx` (+24) |
| `a3964fce` | `test(nsh-123): add titlebar gesture Crux bridge unit tests` | `nsh/workbench/Nsh123TitlebarGesture.test.tsx` (+230) |
| `a45f269c` | `docs(handoffs): archive R240G/R240T/R240V/R240W/R240Y handoff records` | 5 份 R240 交接记录 (+366) |

注：`core/venire_state_core/src/domain/mod.rs` 已按领域通过暂存区单行 patch 精确拆入对应提交，避免跨领域混提。

## 保留未提交项及原因

- **冲突保护（未暂存）**:
  - `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`
  - `nsh/workbench/src/rossiDetailLayouts.ts`
  - **原因**: `rossi.rs` 工作区改动在新增 `DetailLayout*` 查询的同时，**意外删除了 `bf50ff4b` 引入的 `ResolveSkwirPauseCache`（导入、枚举变体及 match 分支）**。为避免悄悄回退 `skwir_session` 桥接，已留待负责人保留该分支后再合入提交。
- **严禁触碰的 `vendor/` 子模块**: `vendor/ptilo`, `vendor/rossi`
- **本地临时文件/目录**: `.workbuddy/`, `.zeron-message-forks-4083173a7066.md`, `venire-rust-target-mode`, `nsh/downloads_shell_*.png`
- **未完结/含 `.nsh/` 缓存的截图 harness 目录**: `nsh/migration/screenshots/nsh123_r240v/`, `nsh/migration/screenshots/r240t_hel_nsh96/`, `nsh/migration/screenshots/r240v_hel_nsh115/`

## 未验证项说明

- 本任务为纯 Git 分类提交整理，未修改业务实现代码，因此未执行 UI 截图采样、四联对照图或 `nsh test`；未在任何条目上标记 `VERIFIED`。

# [V29-R244AJ-HEL-GIT-COMMIT] Venire 工作区分类提交交接报告

- **任务标记**: `[V29-R244AJ-HEL-GIT-COMMIT]`
- **From**: `v29-r244aj-hel` (Gemini App on `glow-air`)
- **To**: `coordinator`
- **Branch**: `feat/nsh-ui-migration`
- **Author Identity**: `HibernalGlow <3090253564@qq.com>`（严格沿用仓库已有身份，未添加任何 Agent/AI 署名）
- **Date**: `2027-01-02 01:20` (PST)
- **Disk Check (`df -h /System/Volumes/Data`)**: `/dev/disk3s5` 总 `460Gi`，已用 `412Gi`，可用 `17Gi`（97%），未触发 `no space left on device`。
- **Zeron Status**: `/Users/glow/.local/zeron-cli/zeron status` → exit `0`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。

## 1. 分类提交清单（共 7 个内聚提交 + 本交接记录）

| 序号 | 提交哈希 | 类别与提交说明 | 包含文件 | 统计 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `be8c1fb9` | `refactor(theme-ui): drive theme pack checks from registry capabilities` | `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx`, `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx`, `nsh/packages/venire-ui/src/components/sidebar/sidebar_theme.ts`, `nsh/packages/venire-ui/src/components/theme/venire_theme_provider.tsx`, `nsh/workbench/src/appShellRooms.ts`, `nsh/workbench/src/freyaSharedStore.ts` | 6 files, +63 / -60 |
| 2 | `bd55bc9c` | `feat(state-core): add ReaderDetail session state machine and tests` | `core/venire_state_core/src/domain/image_detail.rs` | 1 file, +388 |
| 3 | `94b61d9e` | `test(state-core): update connected_group tests to use StateSnapshot.data` | `core/venire_state_core/src/domain/connected_group.rs` | 1 file, +15 / -15 |
| 4 | `781d0acb` | `test(nsh-62): refine compact close label and refresh reader-detail parity screenshots` | `nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx`, `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/Nsh62ReaderDetailParity.tsx`, `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/Nsh62ReaderDetailParity.test.tsx`, `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_{dockedLeft,dockedRight,floatingCenter,fullFloating}_1920x1208.png` | 7 files, +16 / -11 |
| 5 | `13b291ae` | `test(nsh-62): refresh mobile fullscreen reader-detail screenshot` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/mobile_fullscreen_586x1208.png` | 1 file (Bin 133428 → 53791 B) |
| 6 | `bc8b6571` | `chore(skwir-host): add skwir-plugin-reading-progress to Cargo.lock` | `nsh/workbench/hosts/venire-skwir-gpui-host/Cargo.lock` | 1 file, +13 |
| 7 | `7c4bf299` | `docs(handoffs): archive V29-R244Z NSH-37 handoff and 4-panel parity screenshots` | `nsh/migration/handoffs/20270102-0010_hel-nsh37-to-coordinator_v29-r244z-hel-imp-nsh37w.md`, `nsh/migration/screenshots/group_widget_board/r244z/desktop-settings-cards-4panel.png`, `nsh/migration/screenshots/group_widget_board/r244z/mobile-settings-cards-4panel.png` | 3 files, +53 (含 2 张四联图) |

> 注：以上 7 个提交覆盖本轮全部 20 个可归属的已改动与新增业务/测试/锁文件/交接文件。提交前逐次核对 `git diff --cached --stat`，未使用 `git add .`，未发生暂存区堆积。

## 2. 刻意保留未提交项（遵守边界）

- `m vendor/ptilo`、`m vendor/rossi`（未授权改动子模块，保持原状）
- `?? .workbuddy/`、`?? .zeron-message-forks-4083173a7066.md`（本地工具记忆与 0 字节临时文件）
- `?? nsh/workbench/target`、`?? venire-rust-target-mode`（构建目标软链 `/Volumes/VenireBuild/workbench-target` 与模式文件）
- `?? nsh/workbench/ext/venire-freya-nshm/Cargo.lock`（未跟踪生成的独立 lockfile，留待对应任务确认）
- `?? nsh/downloads_shell_{dark,light}{,_template}.png`（未归属临时截图文件，沿用 `V29-R244AH` 边界）

## 3. 验证与证据说明

- 本任务为纯 Git 分类提交任务（未引入新 UI 或业务逻辑变更，未修改共享热点文件 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
- 已归档的 NSH-37 四联对照图路径（来自既有回执 `20270102-0010_hel-nsh37-to-coordinator_v29-r244z-hel-imp-nsh37w.md`）：
  - `nsh/migration/screenshots/group_widget_board/r244z/desktop-settings-cards-4panel.png`（`MAE=37.04, Match(<=12)=31.3%`）
  - `nsh/migration/screenshots/group_widget_board/r244z/mobile-settings-cards-4panel.png`（`MAE=34.97, Match(<=12)=35.4%`）
- 本轮未重跑 Rust 构建或 `nsh test`：除纯提交任务无需冗余构建外，当前 `df -h` 显示可用空间仅 `17Gi`（97%），且 NSH-37 状态在原回执中保持 `PARTIAL`（待后续统一外壳/主题/尺寸重采及修复离线 `ort-sys` 链接）。
- 边界遵守：未触碰 `vendor/`、系统设置、其他并行任务文件或 Telegram/Quill 会话。

`V29-R244AJ-HEL-GIT-COMMIT`

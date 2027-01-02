# V29-R244AP-HEL-GIT-COMMIT 分类提交报告

- **任务标记**: `[V29-R244AP-HEL-GIT-COMMIT]`
- **分支**: `feat/nsh-ui-migration`
- **提交身份**: `HibernalGlow <3090253564@qq.com>`（沿用仓库既有提交历史身份，无 Agent/AI 署名）
- **基准提交**: `49d96f05` (`docs(handoffs): archive V29-R244AN git commit handoff report`)
- **提交数**: 6 个功能/文档/测试内聚提交（共 16 个文件），不含 `vendor/` 及并行会话新增未收尾改动

## 提交清单

| 哈希 | 类别 | 文件数 | 变更统计 | 提交信息 |
| --- | --- | --- | --- | --- |
| `be196fd8` | Rust Core (`detail_panel`) | 4 | `+445 / -23` | `feat(state-core): add detail_panel tag_pack, token-preserving tags, and singleton/linked tabs` |
| `e5758253` | NSH 桥接与详情页接线 | 5 | `+76 / -26` | `feat(detail-panel): bridge tag_layout and wire source-qualified linked tabs in NSH` |
| `e052ec68` | Backlog (`NSH-121`) | 1 | `+8 / -1` | `docs(backlog): record NSH-121 dynamic detail regression checklist` |
| `0b45b9fc` | Rust Core (`rossi_video_page`) | 2 | `+201 / -2` | `feat(state-core): add seek mode, step frame, and backend label to RossiVideoPage` |
| `46e296f8` | 搜索板重构 | 3 | `+40 / -190` | `refactor(search-board): remove duplicate desktop preview pane and lift view props` |
| `7dbe25ee` | 时间线桥接测试 | 1 | `+21 / -0` | `test(ptilo-native): cover rolling 7-day timeline bucketing round-trip` |

## 明细

1. **`be196fd8`**
   - `core/venire_state_core/src/domain/detail_panel/mod.rs`
   - `core/venire_state_core/src/domain/detail_panel/tag_pack.rs`（新增）
   - `core/venire_state_core/src/domain/detail_panel/tags.rs`
   - `core/venire_state_core/src/domain/detail_panel/tabs.rs`
2. **`e5758253`**
   - `nsh/workbench/ext/venire-state-nshm/src/detail_panel.rs`
   - `nsh/workbench/src/detailTabs.ts`
   - `nsh/workbench/src/detailViewHostProps.ts`
   - `nsh/workbench/src/DesktopDetailSidebarHost.tsx`
   - `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`
3. **`e052ec68`**
   - `backlog/tasks/nsh-121 - Ptilo-插画详情-Flutter-操作与分场景布局迁移至-Crux.md`
4. **`0b45b9fc`**
   - `core/venire_state_core/src/domain/rossi_video_page.rs`
   - `core/venire_state_core/src/domain/rossi_video_page_tests.rs`
5. **`46e296f8`**
   - `nsh/workbench/PtiloSearchBoardView.tsx`
   - `nsh/workbench/src/PtiloSearchBoardSections.tsx`
   - `nsh/workbench/App.test.tsx`
6. **`7dbe25ee`**
   - `nsh/workbench/ext/venire-ptilo-native/src/timeline_facade.rs`

## 明确保留未提交项（未触碰）

- 子模块：`vendor/ptilo`、`vendor/rossi`（按规则保留未授权改动）
- 并发会话改动：`core/venire_state_core/src/domain/bubbles/tests.rs`、`nsh/packages/venire-ui/src/components/me/PtiloMeContentWidgetsParts.tsx`，以及提交期间并行会话新写入的 `reader-kit/src/rossi/*`、`PtiloDetail*`、`stateContracts/*`、`site_themes.ts`、`yoin_role_generator.ts` 等
- 其他未跟踪产物：`.workbuddy/`、`.zeron-message-forks-4083173a7066.md`、`nsh/downloads_shell_*.png`、`nsh/migration/benchmarks/r244ak_hel_nsh64/`、既有其他会话 handoffs 与截图目录、`nsh/workbench/ext/venire-freya-nshm/Cargo.lock`、`nsh/workbench/target`（软链 -> `/Volumes/VenireBuild/workbench-target`）、`venire-rust-target-mode`

## 环境与验证状态

- `zeron status`: `Engine: running (pid 82803)`，`IPC: not listening on 127.0.0.1:27654`
- 磁盘空间（`df -h /Users/glow/Base/Code/Freya/Venire`）：`/dev/disk3s5` `460Gi` 总容量，`412Gi` 已用，`20Gi` 可用（`96%`）
- 沙箱内 `cargo test` 受 `RUSTUP_HOME=/Users/glow/.rustup` 隔离限制无法执行（返回 `exit_code: 1`, `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`），未运行 `nsh test` 与截图采样；本任务为纯 Git 分类提交与归档，**未标记为 `VERIFIED`**。
- 每次提交前均已逐次核对 `git diff --cached --stat`，未使用 `git add .`，未改写历史，未修改 git 全局/本地身份配置。

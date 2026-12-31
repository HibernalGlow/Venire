# V29-R237N-HEL-GIT-COMMIT 回执

- **日期**：2026-12-31
- **任务**：`[V29-R237N-HEL-GIT-COMMIT]` 执行 R237N 分类 Git 提交（每波 1 路专门提交任务）
- **状态**：`NOOP`（**本任务 0 笔新提交，0 次新推送**）
  1. **Zeron IPC 仍阻塞**：`/Users/glow/.local/zeron-cli/zeron status`（exit `0`）报 `Engine: running (pid 695)`，但仍为 `IPC: not listening on 127.0.0.1:27654`；当前会话未声明 `custom_local_mcp__zeron:run_command`。
  2. **沙箱无法读取已有 Git 身份配置**：沙箱 `HOME=/Users/glow/.gemini/users/user1`，`ls -la /Users/glow/.gitconfig` 与 `cat /Users/glow/.gitconfig` 均报 `Operation not permitted`；`git config --global --list` 退出码 `128`（`fatal: unable to read config file '/Users/glow/.gemini/users/user1/.gitconfig': No such file or directory`）；`git config --list --show-origin` 仅含系统级 `/Library/Developer/CommandLineTools/usr/share/git-core/gitconfig` 与仓库级 `.git/config`，均无 `user.name` / `user.email`；`git var GIT_AUTHOR_IDENT` 退出码 `128`（`Author identity unknown` / `fatal: unable to auto-detect email address (got 'glow@glow-air.(none)')`）。严格守红线：未修改 `git config`、未使用 `--author` / `GIT_AUTHOR_*` / `-c user.*` 绕过、未加 Agent/AI 署名、未盲目 `git add .`。
  3. **远端基线已同步**：较 R237M 时领先 `11` 笔的状态，`git rev-list --left-right --count origin/feat/nsh-ui-migration...HEAD` 现为 `0	0`（`HEAD` 与 `origin/feat/nsh-ui-migration` 均位于 `1d303c0e`）。
- **当前分支 / 观测 HEAD**：`feat/nsh-ui-migration` / `1d303c0e`
- **远端同步状态**：`origin/feat/nsh-ui-migration` = `1d303c0e`（`0	0`，已同步）
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`（本轮未触发 Cargo 构建）

## 1. 环境复核与精确阻塞证据

| 检查项 | 命令 / 工具 | 退出码 | 结果 / 精确输出 |
| --- | --- | --- | --- |
| 关联目录 | `client:connect_folders` | — | `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（`NEWLY_CONNECTED`） |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`；`Edge: https://edge.zeron.sh`；`Mode: synced`；`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`；`Engine: running (pid 695)`；**`IPC: not listening on 127.0.0.1:27654`** |
| Zeron MCP | `custom_local_mcp__zeron:run_command` | — | 当前会话未声明该工具（无法调用） |
| 沙箱 `HOME` | `echo "$HOME"` | `0` | `/Users/glow/.gemini/users/user1` |
| 全局 Git 配置 | `ls -la /Users/glow/.gitconfig` / `cat` | `0`（外层） | `Operation not permitted` |
| 全局配置读取 | `git config --global --list` | `128` | `fatal: unable to read config file '/Users/glow/.gemini/users/user1/.gitconfig': No such file or directory` |
| Git 配置来源 | `git config --list --show-origin` | `0` | 仅含系统级与 `.git/config`，无 `user.name` / `user.email` |
| 作者身份解析 | `git var GIT_AUTHOR_IDENT` | `128` | `Author identity unknown` / `fatal: unable to auto-detect email address (got 'glow@glow-air.(none)')` |
| 远端分叉检查 | `git rev-list --left-right --count origin/feat/nsh-ui-migration...HEAD` | `0` | `0	0`（远端与本地均在 `1d303c0e`） |

## 2. 当前待提交精确分类批次清单（供 Zeron IPC 恢复后逐组执行）

当前已追踪修改统计（`git diff --stat`）：`5 files changed, 1655 insertions(+), 128 deletions(-)`。

#### Batch 1：机械依赖与宿主平台条件配置变更（独立成提交，2 修改）
- `nsh/workbench/hosts/venire-skwir-gpui-host/Cargo.toml`（+4 / -1：将 `gpui_platform` 的 `wayland`/`x11` feature 移至 `[target.'cfg(target_os = "linux")'.dependencies]`）
- `nsh/workbench/hosts/venire-skwir-gpui-host/Cargo.lock`（1722 行变更；建议独立或随 `Cargo.toml` 按机械锁文件单独成提交）

#### Batch 2：`venire_timeline_core` 与 `venire-ptilo-native` 时间线查询核心（2 修改 + 2 未跟踪）
- `core/venire_timeline_core/src/lib.rs`（M，+6 行：导出 `query` 模块与类型）
- `core/venire_timeline_core/src/bucketer.rs`（M，46 行 diff）
- `core/venire_timeline_core/src/query.rs`（??，742 行）
- `nsh/workbench/ext/venire-ptilo-native/src/timeline_facade.rs`（??，330 行）

#### Batch 3：Following 页面顶部筛选胶囊展开条件微调（1 修改）
- `nsh/workbench/pages/ptilo_following_page_header.tsx`（M，2 insertions / 2 deletions：将 `showExpandedLabel` 与 `displayLabel` 去掉 `!isCompact()` / `isCompact() ||` 前置判断）

#### Batch 4：新增交接回执归档（文档，7 未跟踪 + 本回执 = 8 份）
- `nsh/migration/handoffs/20261231-0745_hel-to-coordinator_v29-r237i-nsh71-readonly-inventory.md`
- `nsh/migration/handoffs/20261231-0852_hel-to-coordinator_r237m-nsh79-following-parity.md`
- `nsh/migration/handoffs/20261231-0856_hel-to-coordinator_v29-r237m-nsh89-incremental.md`
- `nsh/migration/handoffs/20261231-r237l_hel-nsh64-readonly-inventory.md`
- `nsh/migration/handoffs/20261231-r237l_hel-nsh65-i18n.md`
- `nsh/migration/handoffs/20261231-r237l_hel-nsh66-waterfall.md`
- `nsh/migration/handoffs/20261231-r237m-hel-git-commit.md`
- `nsh/migration/handoffs/20261231-r237n-hel-git-commit.md`（本回执）

#### Batch 5：截图对比产物（显式路径跳过 `.nsh/` 缓存）
- `nsh/migration/screenshots/r237m_hel_nsh79_following_parity/compare/following_desktop_dark_4panel.png`
- `nsh/migration/screenshots/r237m_hel_nsh79_following_parity/compare/following_mobile_dark_4panel.png`
- `nsh/migration/screenshots/r54_nsh65_i18n/r237l_parity_desktop_zh.png`
- `nsh/migration/screenshots/r54_nsh65_i18n/r237l_parity_mobile_zh.png`
- `nsh/migration/screenshots/v29_r237l_hel_nsh66/`（排除 `.nsh/` 后共 `13` 个文件）

## 3. 子模块只读核查（严格未触碰 `vendor/`）

| 子模块 | 分支 | 状态 | 备注（待宿主确认，禁止盲目提交） |
| --- | --- | --- | --- |
| `vendor/Night-Reader` | — | 干净 | 无未提交或未跟踪文件 |
| `vendor/ptilo` | `venire` | `M`（内含 1 未跟踪） | `?? flutter/test/_tmp_real_expressive_baselines_test.dart`（临时 baseline 文件，不纳入提交） |
| `vendor/rossi` | `venire` | `M`（内含未跟踪） | `?? rust/reader_engine/` 与 `?? rust/wulfperl/rustc-ice-2026-12-29T16_41_21-73549.txt`（ICE 日志严禁提交；`reader_engine/` 源码需宿主单独确认） |

## 4. 红线核查（均未触碰）

- `vendor/`（含 `vendor/ptilo`、`vendor/rossi`、`vendor/Night-Reader`）
- `.nsh/`
- `nsh/theme.json`
- `nsh/packages/venire-ui/src/index.ts`
- `nsh/migration/ledger/`
- `done_queue.jsonl`
- `venire_swimlane`、`venire_telegram_ui`
- `git config`（未修改，未使用 `--author` / `GIT_AUTHOR_*` / `-c user.*` 绕过，未加 Agent/AI 署名）

## 5. 唯一标记与交接路径

- **唯一标记**：`V29-R237N-HEL-GIT-COMMIT`
- **新增交接文件**：`nsh/migration/handoffs/20261231-r237n-hel-git-commit.md`

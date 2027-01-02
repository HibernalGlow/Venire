# Handoff: V29-R243N-HEL-GIT-COMMIT — Venire 工作区分类提交

- **Date**: 2027-01-01 19:10 PST
- **Unique Marker**: `[V29-R243N-HEL-GIT-COMMIT]`
- **Branch**: `feat/nsh-ui-migration`（提交前 `ahead 195`，提交后 `ahead 199` vs `origin/feat/nsh-ui-migration`）
- **Git Identity**: `HibernalGlow <3090253564@qq.com>`（沿用仓库既有提交作者身份；当前 shell 环境 `git config user.name/email` 为空，通过 `-c user.name` / `-c user.email` 显式对齐，未添加任何 Agent/AI 署名）
- **Disk Space (`df -h /`)**: `/` 可用 `4.8Gi`（`460Gi` 总量，已用 `73%`），严格遵守不触发任何 Cargo/nsh 构建或截图采样。
- **Zeron Status**: `Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`。

## 1. 本轮已提交（4 个最小内聚提交，共 13 个文件）

1. **`507aa7d465dc1dd4e932eb05bcc192c38d7836e3`**（`507aa7d4`）— `refactor(venire-ui/detail): use semantic scrim tokens instead of hardcoded overlay colors`
   - 文件（3 files, +8/-5）：
     - `nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModulesParts.tsx`
     - `nsh/packages/venire-ui/src/components/detail/ptilo_artist_workspace.tsx`
     - `nsh/packages/venire-ui/src/components/detail/ptilo_detail_novel_inspector.tsx`
   - 说明：将 detail 组件中硬编码的 `"rgba(0, 0, 0, 0.56)"` / `"#FFFFFF"` / `"#000000"` 兜底替换为 `detail_tokens.ts` 中已定义的语义 token `mediaScrim` / `onMediaScrim` / `c().scrim`（已核对 `detail_tokens.ts` 字段存在）。

2. **`65be887db64623924e3323dc33c753d8da3d950a`**（`65be887d`）— `docs(handoffs): archive V29-R243J git commit handoff report`
   - 文件（1 file, +47）：
     - `nsh/migration/handoffs/20270101-1854_gemini-git-commit-to-coordinator_v29-r243j-hel-git-commit.md`
   - 说明：独立归档上一轮 `V29-R243J` Git 分类提交交接报告（对齐 `ea0ebbe6` / `d6000b89` 规范）。

3. **`f06bf61621b53199d97c173426366897cae916f2`**（`f06bf616`）— `docs(handoffs): archive R243F NSH-55, NSH-57, and NSH-58 audit handoffs`
   - 文件（3 files, +287）：
     - `nsh/migration/handoffs/20270101-1848_hel-to-coordinator_v29-r243f-hel-verify-nsh58.md`（108 行）
     - `nsh/migration/handoffs/20270101-r243f_hel-verify-nsh57-translation-audit.md`（60 行）
     - `nsh/migration/handoffs/20270102-1850_hel-verify-nsh55-to-coordinator_v29-r243f-nsh55-readonly-inventory.md`（119 行）
   - 说明：归档 `R243F` 批次 NSH-55 / NSH-57 / NSH-58 只读审计交接报告。

4. **`9ed1a603ef945672a7f4776b841e2aa4089f01e4`**（`9ed1a603`）— `docs(handoffs): archive R243H/K/L/M readonly inventory and audit handoffs`
   - 文件（6 files, +550）：
     - `nsh/migration/handoffs/20270101-1855_hel-nsh62-verify-to-coordinator_v29-r243h-reader-detail-audit.md`（87 行）
     - `nsh/migration/handoffs/20270101-1900_hel-verify-nsh68-to-coordinator_v29-r243k-nsh68-readonly-inventory.md`（106 行）
     - `nsh/migration/handoffs/20270101-1903_hel-nsh44-audit-to-coordinator_v29-r243l-hel-verify-nsh44.md`（78 行）
     - `nsh/migration/handoffs/20270101-1904_hel-to-coordinator_v29-r243m-nsh46-readonly-inventory.md`（94 行）
     - `nsh/migration/handoffs/20270101-1905_hel-to-coordinator_v29-r243l-hel-verify-nsh42.md`（97 行）
     - `nsh/migration/handoffs/20270101-1908_hel-verify-nsh43-to-coordinator_v29-r243l-nsh43-readonly-inventory.md`（88 行）
   - 说明：归档 `R243H/K/L/M` 批次 6 份只读盘点与审计交接报告。

## 2. 刻意保留未暂存项（未修改、未触碰）

- **`nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx`**（`M`, +4）：`</ThemeProvider>` 后存在重复的 `);` 语法错误；本轮只读盘点不改代码、不触发构建，保留未暂存待所属组修复。
- **`vendor/ptilo`（`?`）、`vendor/rossi`（`m`）**：严禁触碰 `vendor/` 未授权子模块改动。
- **`nsh/migration/screenshots/r242a_hel_nsh67_detail/`**（9 个未跟踪文件 + `.nsh/` 缓存，修改时间 Jan 2 11:05–11:07，`compare/` 与 `nsh/` 目录为空）：属并行任务进行中 harness，未贸然提交。
- **环境/临时杂项与未引用散落截图（与历史各轮一致）**：
  - `.workbuddy/memory/2027-01-01.md`
  - `.zeron-message-forks-4083173a7066.md`
  - `venire-rust-target-mode`
  - `nsh/downloads_shell_dark.png`
  - `nsh/downloads_shell_dark_template.png`
  - `nsh/downloads_shell_light.png`
  - `nsh/downloads_shell_light_template.png`
- **提交过程中并行新写入（留待下一轮归档）**：
  - `nsh/migration/handoffs/20270101-1908_hel-to-coordinator_v29-r243m-hel-verify-nsh45.md`

## 3. 未验证项说明

- 按本任务范围（纯 Git 分类提交、只读盘点不改代码、不触发构建，且本机可用磁盘 `4.8Gi < 5Gi` 严禁 Cargo/nsh 构建或截图采样），未执行 `cargo` / `nsh test` 构建、截图采样或 `compare_parity.py` 四联图生成。
- `507aa7d4` 为已有未提交的 detail 组件语义 token 替换（已静态确认 `detail_tokens.ts` 存在 `mediaScrim`/`onMediaScrim`），因不触发构建未运行测试或截图核验，不标为 `VERIFIED`。

## 4. 变更与交接文件路径

- 交接文件：`nsh/migration/handoffs/20270101-1910_gemini-git-commit-to-coordinator_v29-r243n-hel-git-commit.md`
- 截图文件：无（未触发截图采样）
- 唯一标记：`[V29-R243N-HEL-GIT-COMMIT]`

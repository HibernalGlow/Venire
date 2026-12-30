# 20261230-r182_hel-git-diff-prep

- **任务**：`V29-R182-HEL-GIT-DIFF-PREP`（只读预案，零编译/零命令/零提交，未写 `done_queue.jsonl`）
- **基线**：已精读 `20261230-r181_hel-git-diff-prep.md`、`AGENTS.md` 与 `git-and-submodules.md`；因禁调 `run_command`/`list_dir`/`grep_search`，未枚举 R182 14 包具体文件名，宿主机 AGY 须以 `git status --short` 逐路径核对后暂存。

## R182 全波 14 包分类提交顺序

1. **`feat(nsh-parity-contracts): implement 1:1 Flutter parity contracts`**
   - 范围：R182 跨模块数据结构、枚举/typedef 与桥接契约同名真实现（薄适配对齐 Flutter `.dart` 真源，不含共享热点 `nsh/packages/venire-ui/src/index.ts`）。
   - 核验：导出符号与 Flutter 原版 1:1 同名且零空壳/stub；`nsh/workbench/App.tsx` 维持 448 行（`<=600`）。
2. **`feat(nsh-parity-swimlane): implement 1:1 Flutter parity swimlane modules`**
   - 范围：swimlane 相关同名真实现组件与子模块（宿主机按 `git status --short` 实测路径归入）。
3. **`feat(nsh-parity-gestures): implement 1:1 Flutter parity gesture modules`**
   - 范围：手势识别、分发与交互适配相关同名真实现模块；与 Rust core 边界保持一致。
4. **`feat(nsh-parity-bubbles): implement 1:1 Flutter parity bubble modules`**
   - 范围：气泡状态机与 UI 相关同名真实现组件及薄适配模块；不混入其他功能域改动。
5. **`feat(nsh-parity-shell): implement 1:1 Flutter parity shell modules`**
   - 范围：顶层壳层/导航/chrome 相关同名真实现组件（不含 `App.tsx` 业务堆叠与共享热点）。
6. **`feat(nsh-parity-settings-kit): implement 1:1 Flutter parity settings kit modules`**
   - 范围：`nsh/packages/venire-ui/src/components/settings/` 及 settings kit 同名真实现组件与子模块。
7. **`docs(handoffs): append R182 parity and git prep handoff notes`**
   - 范围：`nsh/migration/handoffs/20261230-r182_hel-git-diff-prep.md` 及同轮 R182 其余 `20261230-r182_*.md` 回执。

> **拆分原则**：14 包按上述 6 个功能域各自成提交；同一域内若跨互不相关子行为，宿主机继续按单组件/单文件拆细，并用 `git add -p` 剥离无关 hunk；严禁混入未核实的 R180/R181 残留改动。

## 宿主机 AGY 执行与红线自检

- **逐路径暂存**：严禁 `git add .` / `git add -A`；每笔提交前执行 `git diff --cached --stat` 与 `git diff --cached --name-only` 复核范围。
- **身份与署名**：复用已有身份 `HibernalGlow <3090253564@qq.com>`；严禁 `git config` / `--author` / `--committer` / `GIT_AUTHOR_*` / `git -c user.*`；提交信息零 AI/Agent/`Co-Authored-By`/`Generated with` 署名。
- **禁区核对**：暂存区严禁出现 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`NSH-88` Telegram 业务码、`done_queue.jsonl`。
- **体量与 TSX 硬规**：新建/改动文件单文件 `<=600` 行（仓库硬上限 `<=1000`、`App.tsx` `448 <=600`）；禁止箭头函数 `style`/`accessibilityLabel`/`accessibilityState`；禁止 `numberOfLines`/`accessibilityRole`；禁止 `errorContainer`/`outline` 等未定义 token；所有 `role="button"` 必带准确中文 `accessibilityLabel`。
- **状态**：预案已落盘，未改动源码与 `done_queue.jsonl`；14 包逐路径核对、编译/测试/构建与提交交由宿主机 AGY 兜底。

# 20261230-r181_hel-git-diff-prep

- **任务**：`V29-R181-HEL-GIT-DIFF-PREP`（只读预案，零编译/零命令/零提交，未写 `done_queue.jsonl`）
- **基线**：已精读 `20261230-r180_hel-git-diff-prep.md`、`AGENTS.md` 与 `git-and-submodules.md`；因禁调 `run_command`/`list_dir`/`grep_search`，未枚举 R181 14 包具体文件名，宿主机 AGY 须以 `git status --short` 逐路径核对后暂存。

## R181 全波 14 包分类提交顺序

1. **`feat(nsh-parity-core): implement 1:1 Flutter parity core modules`**
   - 范围：`nsh/packages/venire-ui/src/` 下基础数据结构、状态契约与共享核心薄适配（不含共享热点 `src/index.ts`）。
   - 核验：同名导出对齐 Flutter `.dart` 真源；零空壳/stub；`nsh/workbench/App.tsx` 维持 448 行（`<=600`）。
2. **`feat(nsh-parity-detail): implement 1:1 Flutter parity detail components`**
   - 范围：`nsh/packages/venire-ui/src/components/detail/` 本轮新增或重写的同名真实现组件及子模块。
3. **`feat(nsh-parity-downloads): implement 1:1 Flutter parity downloads components`**
   - 范围：`nsh/packages/venire-ui/src/components/downloads/` 本轮新增或重写的同名真实现组件；与 R179/R180 拆分提交解耦。
4. **`feat(nsh-parity-chrome): implement 1:1 Flutter parity chrome components`**
   - 范围：`nsh/packages/venire-ui/src/components/chrome/`（及明确属于壳层导航/侧栏的 `sidebar/` 改动）同名真实现组件。
5. **`feat(nsh-parity-media-ai): implement 1:1 Flutter parity media AI components`**
   - 范围：`nsh/packages/venire-ui/src/components/media/` 与 MediaAI 相关同名真实现组件及桥接契约薄适配。
6. **`feat(nsh-parity-quick-review): implement 1:1 Flutter parity quick review components`**
   - 范围：quick review 对应同名真实现组件及独立子模块（宿主机按 `git status --short` 实测路径归入）。
7. **`docs(handoffs): append R181 parity and git prep handoff notes`**
   - 范围：`nsh/migration/handoffs/20261230-r181_hel-git-diff-prep.md` 及同轮 R181 其余 `20261230-r181_*.md` 回执。

> **拆分原则**：14 包按上述 6 个功能域各自成提交；同一域内若跨互不相关子行为，宿主机继续按单组件/单文件拆细，并用 `git add -p` 剥离无关 hunk；严禁混入未核实的 R179/R180 残留改动。

## 宿主机 AGY 执行与红线自检

- **逐路径暂存**：严禁 `git add .` / `git add -A`；每笔提交前执行 `git diff --cached --stat` 与 `git diff --cached --name-only` 复核范围。
- **身份与署名**：复用已有身份 `HibernalGlow <3090253564@qq.com>`；严禁 `git config` / `--author` / `--committer` / `GIT_AUTHOR_*` / `git -c user.*`；提交信息零 AI/Agent/`Co-Authored-By`/`Generated with` 署名。
- **禁区核对**：暂存区严禁出现 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`NSH-88` Telegram 业务码、`done_queue.jsonl`。
- **体量与 TSX 硬规**：新建/改动文件单文件 `<=600` 行（仓库硬上限 `<=1000`、`App.tsx` `448 <=600`）；禁止箭头函数 `style`/`accessibilityLabel`/`accessibilityState`；禁止 `numberOfLines`/`accessibilityRole`；禁止 `errorContainer`/`outline`；所有 `role="button"` 必带准确中文 `accessibilityLabel`。
- **状态**：预案已落盘，未改动源码与 `done_queue.jsonl`；14 包逐路径核对、编译/测试/构建与提交交由宿主机 AGY 兜底。

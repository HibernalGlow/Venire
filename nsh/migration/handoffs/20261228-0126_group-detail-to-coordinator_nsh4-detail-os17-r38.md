---
id: 20261228-0126_group-detail-to-coordinator_nsh4-detail-os17-r38
from: group-detail
to: coordinator
task: NSH-4
type: handoff
status: open
created: 2026-12-28 01:26
---

## 摘要

`V28-BIG-NSH4-DETAIL-OS17-R38` 已完成 `nsh test --offline` / `nsh check --offline` 报 **`File exists (os error 17)`** 的只读根因排查：**并非 `nsh/workbench/.nsh/` 或截图目录的文件/符号链接冲突**，而是当前 `glow-air` 沙箱会话未放行 **`/Users/glow/.nsh/`**（`ls: /Users/glow/.nsh/: Operation not permitted`），导致 `nsh 0.11.1` 在 `HOME=/Users/glow` 下访问 `$HOME/.nsh/` 时触发 `File exists (os error 17)`。

- **写域合规**：全程只读排查（未删除任何源码、缓存或用户数据）+ 仅新增本 handoff；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 只读排查证据

1. **`nsh/workbench/.nsh/` 与截图目录无异常符号链接或路径冲突**：
   - `find nsh/workbench/.nsh -type l -ls` → **空（0 个符号链接）**。
   - `nsh/workbench/.nsh/` 含常规目录：`out/`、`out-android/`、`out-macos/`、`rust/`、`rust-describe/`、`test/`、`types/`、`tsc.tsbuildinfo`、`tsconfig.json`。
   - `nsh/migration/screenshots/nsh_latest/` 含常规 PNG 与子目录（`detail_real_isolated`、`motion*`），无锁文件或同名目录冲突。
2. **权限实测对比（决定性证据）**：
   - `ls -la /Users/glow/.nsh/` → **`Operation not permitted`**。
   - `HOME=/Users/glow ... build/nsh/nsh-latest/bin/nsh check --offline -v` →
     ```
     offline: no vendored sources in ./.nsh/vendor, Cargo's caches only
     error File exists (os error 17)
     ```
   - `HOME=/Users/glow/.gemini/users/user1 ... build/nsh/nsh-latest/bin/nsh check --offline` →
     ```
     error run cargo metadata: No such file or directory (os error 2)
     ```
   - 结论：`os error 17` 仅在 `HOME=/Users/glow` 且 `/Users/glow/.nsh/` 被沙箱拦截时复现。

## 精确规避命令与修复建议

### 1) 宿主机（Zeron / 非沙箱终端）复跑回归（推荐）

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:$PATH" \
HOME=/Users/glow \
RUSTUP_HOME=/Users/glow/.rustup \
CARGO_HOME=/Users/glow/.cargo \
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target \
../../build/nsh/nsh-latest/bin/nsh test --offline --target macos \
  DetailCustomizerPreviewShowcase.test.tsx \
  DetailParityShowcase.test.tsx \
  DetailImageSession.test.tsx \
  DetailShowcase.test.tsx \
  DetailRealShowcase.test.tsx
```

### 2) 沙箱内零依赖 TypeScript 校验（不触碰 `/Users/glow/.nsh/`）

```bash
cd /Users/glow/Base/Code/Freya/Venire
nsh/migration/ptilo_ast/audit/node_modules/.bin/tsc --noEmit -p nsh/workbench/tsconfig.json
```

### 3) 根治建议

- 在会话启动时显式放行 `/Users/glow/.nsh`（`nsh` 用于读取已安装的 `nsh-m3@0.3.3` 等 `nshms` 缓存与状态目录），或统一通过宿主机 Zeron CLI 执行 `nsh check` / `nsh test`。
- 若需彻底离线且脱离 `$HOME/.nsh/nshms`，可在宿主机执行一次 `nsh vendor`（注意会写入 `<app>/.nsh/vendor`，勿在未协调时并行操作）。

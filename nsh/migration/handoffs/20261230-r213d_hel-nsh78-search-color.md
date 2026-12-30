---
id: 20261230-r213d_hel-nsh78-search-color
from: r213d_hel
to: coordinator
task: NSH-78
type: blocker
status: open
created: 2026-12-30 05:38
---

## 摘要

已完成 `NSH-78`（`backlog/tasks/nsh-78 - 视觉对照修复-搜索页接入动态主题色消除硬编码橄榄绿青色.md`，`ordinal: 78000`，`dependencies: []`）源码复核、静态检查与实机 `nsh test` / `nsh check` 执行验证。工作区 `nsh/workbench/PtiloSearchBoardView.tsx` 已接入 `useVenireExpressiveTheme()` 并清零全部 13 处硬编码橄榄绿/青色 Hex，子组件与契约测试零裸 token 字符串且通过 Bun 转译；但 `nsh test --offline`（含 `--target macos` 与 headless）在编译 7 个 Rust crate 时因 `Wulfperl.git#2d118cf2` 离线更新失败而中断（退出码 `1`），未能产出新 NSH 实机截图与四联图（`compare_parity.py`），**严格保持非 `VERIFIED`（`PARTIAL / BLOCKED`）**。

## 核查范围与源码状态（未重复改写已完成源码）

- **主文件**：`nsh/workbench/PtiloSearchBoardView.tsx`（`623` 行，`<= 1000`）
  - 第 142–158 行已调用 `useVenireExpressiveTheme()` 并通过 `c = () => theme().colors` 动态派生 13 处色槽：
    - `rootBg = () => c().surface`
    - `sidePaneBg = () => c().surfaceContainerLow`
    - `pillBg = () => c().surfaceContainer`
    - `pillBorder = () => c().outlineVariant`
    - `activePillBg = () => c().secondaryContainer`
    - `activePillText = () => c().onSecondaryContainer`
    - `searchCardBg = () => c().primaryContainer`
    - `historyCardBg = () => c().tertiaryContainer`
    - `textPrimary = () => c().onSurface`
    - `textSecondary = () => c().onSurfaceVariant`
    - `textMuted = () => c().onSurfaceVariant`
    - `accentGreen = () => c().primary`
    - `catTeal = () => c().onTertiaryContainer`
- **子组件与红线核查**：
  - `nsh/workbench/App.tsx`: `466` 行（`<= 600`）
  - `nsh/workbench/src/PtiloSearchBoardSections.tsx`: `547` 行（`<= 1000`）
  - `nsh/workbench/search/SearchResultsPane.tsx`: `465` 行（`<= 1000`）
  - `nsh/workbench/search/SearchFilterDialog.tsx`: `152` 行（`<= 1000`）
  - `nsh/workbench/Nsh78SearchThemeContract.test.ts`: `313` 行（`<= 1000`，承接 `r90` / `r92`）
- **基线截图核查**：
  - 已查看 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`（原图 `1920×1209`，`ptiloSage` 深色主题，呈现搜索主卡橄榄绿与历史卡深青色基线）。
- **对比脚本**：`nsh/migration/tools/compare_parity.py` 存在，本地有 `/opt/homebrew/bin/uv`。

## 实测命令与退出码

1. **`/Users/glow/.local/zeron-cli/zeron status`** → `exit 0`
   - 输出：`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`（`custom_local_mcp__zeron:whoami` 报 `401 Unauthorized`）。
2. **`grep -rnE '#[0-9a-fA-F]{3,8}' nsh/workbench/PtiloSearchBoardView.tsx nsh/workbench/src/PtiloSearchBoardSections.tsx nsh/workbench/search/SearchResultsPane.tsx nsh/workbench/search/SearchFilterDialog.tsx nsh/workbench/search/SearchIcons.tsx`** → `exit 0`
   - 输出：`ZERO_HEX_MATCHES`。
3. **`grep -rnE 'color\s*:\s*["'\''](primary|secondary|tertiary|surface|onSurface|outline|primaryContainer|secondaryContainer|tertiaryContainer)' ...`** → `exit 0`
   - 输出：`ZERO_BARE_TOKEN_STRINGS`。
4. **`cd nsh/workbench && bun build --no-bundle PtiloSearchBoardView.tsx src/PtiloSearchBoardSections.tsx search/SearchResultsPane.tsx search/SearchFilterDialog.tsx Nsh78SearchThemeContract.test.ts --outdir /tmp/nsh78-bun-check`** → `exit 0`
   - 输出：5 个文件在 `51ms` 内全部转译成功（`BUN_EXIT=0`）。
5. **连接 `/Users/glow/.nsh`、`/Users/glow/.rustup`、`/Users/glow/.cargo` 前运行 `nsh check --offline` / `nsh test --offline --target macos Nsh78SearchThemeContract.test.ts`** → `exit 1`
   - 报错：未指定 `HOME=/Users/glow` 时寻找 `/Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml` 并因离线 DNS 失败；指定 `HOME=/Users/glow` 但未连接目录时报 `error File exists (os error 17)`。
6. **连接上述 3 个目录后运行 `cd nsh/workbench && HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo NSH_HOME=/Users/glow/.nsh /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`** → 已解除 `os error 17`，进入 `Checking venire-novel-nshm…` 后台编译。
7. **连接上述 3 个目录后运行 `cd nsh/workbench && HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo NSH_HOME=/Users/glow/.nsh /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos Nsh78SearchThemeContract.test.ts`**（及无 `--target macos` 的 headless 复跑）→ `exit 1`
   - 报错：`Building 7 Rust crates failed` — `failed to get local-adjust-core as a dependency of package wulfperl v0.1.0`：`unable to update https://github.com/HibernalGlow/Wulfperl.git?rev=2d118cf2892e62827286b87d1dd62088c47104da#2d118cf2: can't checkout from ... you are in the offline mode (--offline)`。
   - 备注：检查 `/Users/glow/.cargo/git/checkouts/wulfperl-edbfca4a85d284d5/` 可见已有 `2d118cf` 目录，但 Cargo 离线解析仍试图更新远端 git 源。

## 4-Panel Parity 与截图状态

- 原图（Flutter 基线）：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`（`1920×1209`）
- 本轮 NSH 实机截图：**未生成**（阻塞于上述 `nsh test --offline` 的 `Wulfperl.git` 离线依赖错误与 Zeron IPC 未监听）
- 本轮四联图 / MAE / `Match(<=12)`：**无（未执行）**

## 剩余风险与待办

- [ ] 协调者/宿主环境排查 `nsh/workbench` 离线构建为何在已有 `/Users/glow/.cargo/git/checkouts/wulfperl-edbfca4a85d284d5/2d118cf` 的情况下仍触发 `Wulfperl.git` 远端更新（或使用在线/vendored 依赖跑完 `Building 7 Rust crates…`）。
- [ ] 在可正常完成 `Building 7 Rust crates…` 的环境中复跑：
  - `cd nsh/workbench && nsh check --offline`
  - `cd nsh/workbench && nsh test --offline --target macos Nsh78SearchThemeContract.test.ts`
  - 双动态种子色（`ptiloSage` 与蓝青系）× 深/浅模式搜索页桌面/移动端截图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图核验 `MAE` 与 `Match(<=12)`。
- [ ] 确认未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`，未执行 `git add` 或提交。

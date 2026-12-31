# V29-R237N-HEL-NSH-36 — NSH-36 M3E 基础能力补齐（Batch 1）核查与验证回执

- **任务标记**：`V29-R237N-HEL-NSH-36`
- **任务卡**：`backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md`（`ordinal: 36000`，`dependencies: []`，原状态 `In Progress` / `PARTIAL`）
- **日期**：`2026-12-31`
- **执行设备**：`glow-air`
- **状态结论**：**PARTIAL（源码与热点边界核查通过；但因当前沙盒无法访问 `~/.rustup` 且无 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 会话环境，未能重跑 `nsh test --target macos --offline`；且缺同尺寸/同主题/同内容 Flutter `ExpressiveShowcase` 基线，未生成四联图，严禁标为 `VERIFIED`）**

## 1. 边界与现状核查

| 检查项 | 实测结果 | 状态 |
| --- | --- | --- |
| `nsh/theme.json` | 未修改（`git status --short` 无改动） | PASS |
| `nsh/packages/venire-ui/src/index.ts` | 未修改（`git status --short` 无改动） | PASS |
| `nsh/workbench/App.tsx` | `555` 行（`<= 600`），未修改 | PASS |
| `nsh/packages/venire-ui/src/components/expressive/` | `26` 个文件，最大 `582` 行（`VenireEnergyDecorators.tsx`），全目录 `<= 1000` 行 | PASS |
| 复用 `nsh-m3@0.3.3` | `17` 个文件 / `17` 处 `from "nsh-m3"` 导入（`index.ts` 保持局部 barrel，无新增平行通用 M3 控件） | PASS |
| 禁止项与无障碍扫描 | `svg=0`、`numberOfLines=0`、`#6B8E42=0`、`accessibilityLabel=53`（注：仅扫描 `expressive/` 目录） | PASS |
| 新发现（未擅自改动） | `nsh/workbench/ExpressiveShowcase.tsx` 第 `155` / `158` 行仍在 `Text.style` 中残留 `numberOfLines: 1`，与 `r219f` 记录的移动端副标题截断一致 | 待修复 |
| 近期基线提交 | `1d303c0e docs(nsh): archive stable R234-R237 handoff receipts` | 已知 |

> 前置交接 `20261231-r227_hel-nsh36-m3e-bridge.md` 已修复 `VenireSurfaceTint.tsx`（改用 `resolveVenireM3ThemeSafe`），本轮核查工作区无未提交脏改，未重复覆盖源码。

## 2. 命令与退出码

统一构建目标：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `client:connect_folders`（`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`） | `0` | 3 个目录均返回 `NEWLY_CONNECTED` |
| 2 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: listening on 127.0.0.1:27654` |
| 3 | `echo '{"command":"echo ZERON_OK && which cargo && cargo --version && rustc --version"}' \| /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| 4 | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target PATH="/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:$PATH" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ExpressiveShowcase.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| 5 | `ls -la /opt/homebrew/opt/rustup/bin /Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin` | `0` | `/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin: Operation not permitted`（`/opt/homebrew/opt/rustup/bin` 可见但工具链目录被沙盒拦截） |
| 6 | Python 扫描 `nsh/packages/venire-ui/src/components/expressive/` 全目录 26 文件 | `0` | 全部 `<= 582L`，`svg=0`、`nol=0`、`#6B8E42=0`、`a11y=53` |
| 7 | Python PIL 核对 `nsh/migration/screenshots/group_m3e_expressive/*.png` 尺寸 | `0` | 见第 3 节 |
| 8 | `git status --short nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/workbench/App.tsx nsh/packages/venire-ui/src/components/expressive/` | `0` | 空输出（热点文件与 `expressive/` 无未提交改动） |

## 3. 原图与四联图状态

### 既有 NSH 截图（`nsh/migration/screenshots/group_m3e_expressive/`）

- `expressive_desktop_dark.png`: `1920x1440` RGBA, `366774` bytes
- `expressive_desktop_energy_dark.png`: `1920x1956` RGBA, `553766` bytes
- `expressive_desktop_light.png`: `1920x1440` RGBA, `358924` bytes
- `expressive_mobile_dark.png`: `780x1688` RGBA, `315114` bytes
- `expressive_mobile_light.png`: `780x1688` RGBA, `305214` bytes

### 候选 Flutter 基线（仅做存在性确认，严禁跨页/跨尺寸混比）

- `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png` (`331674` bytes)
- `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-appearance.png` (`173638` bytes)
- `flutter_latest/` 下无同内容 `ExpressiveShowcase` 基线（与 `20261231-r219f-hel-parity-m3e.md` 结论一致）。

### 四联图（`compare_parity.py`）

- **未生成**（`MAE` / `Match(<=12)` = N/A）：缺同尺寸（桌面 `1920×1209` / 移动 `585×1209`）、同主题、同内容的 Flutter 与 NSH 配对截图。

## 4. 阻塞与宿主机剩余步骤

1. 在具备 `~/.rustup` 访问与非沙盒 GUI 监听端口权限的宿主机终端（或真实 Zeron MCP 会话）执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo \
     CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     PATH="/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:$PATH" \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ExpressiveShowcase.test.tsx
   ```
   确认 `11/11` 全绿（`r227` 中已验证 6 项纯逻辑用例全绿，仅 5 项 `open()` 被沙盒拦截）。
2. 按 `nsh/migration/tools/README_harness_template.md` 在 `nsh/migration/screenshots/group_m3e_expressive/` 下建立独立零依赖 shim harness，并对齐桌面 `1920×1209` 与移动 `585×1209` 视口。
3. 清理 `nsh/workbench/ExpressiveShowcase.tsx` 第 `155` / `158` 行的 `numberOfLines: 1`。
4. 补采同尺寸/同主题/同内容 Flutter `ExpressiveShowcase` 基线，再运行：
   ```bash
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"
   ```
   记录真实 `MAE` / `Match(<=12)` 并核对 `>=95%` 后再由 `coordinator` 合入热点文件并评估 `VERIFIED`。

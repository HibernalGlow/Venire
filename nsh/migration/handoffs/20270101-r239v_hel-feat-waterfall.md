# 【V29-R239V-HEL-FEAT-WATERFALL】瀑布流样式自定义与默认样式对齐 Freya 标准

- **日期**：2027-01-01
- **任务唯一标记**：`[V29-R239V-HEL-FEAT-WATERFALL]`
- **关联任务卡**：`NSH-66`（`backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`，status: `In Progress`）
- **前置依赖**：`NSH-32`、`NSH-35`
- **前序交接**：`20261231-r237l_hel-nsh66-waterfall.md`、`20261230-r213c_hel-nsh66-waterfall.md`（未覆盖，按 append-only 规则新建本回执）
- **交接方**：`worker (r239v_hel)` → `coordinator`
- **结论状态**：`PARTIAL`（**缺真实同尺寸 NSH↔Flutter 截图与四联图，`MAE`/`Match(<=12)` 未产出，不得标为 `VERIFIED`**）
- **约束检查**：未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、任务卡、`vendor/`、`flutter/`、`done_queue.jsonl`；未修改系统设置、未主动重启应用、未打开新标签；未触碰 Telegram 对话及其远程浏览器/Quill 会话；未执行 `git add` / `git commit`。

## 1. 本轮核对与源码修复

1. **消除 `CardDensityCustomizerShowcase.tsx` 静态主题残留（前序 R213C / R237L 均标记的待清理项）**：
   - 文件：`nsh/workbench/CardDensityCustomizerShowcase.tsx`（560 行，遵守 `<= 1000` 行红线）
   - 问题：虽已包裹 `<VenireExpressiveThemeProvider preset={preset()} appearanceOverride={isDark() ? "dark" : "light"}>`，但内部直接读取静态 `VENIRE_EXPRESSIVE_SURFACES.dark/light`，切换 `ptiloSage` / `energy` 预设时画布背景、标题、状态文案及 `below` 页脚底色无法响应动态主题。
   - 修复：移除 `VENIRE_EXPRESSIVE_SURFACES` 静态导入与全部引用，拆出子组件 `CardDensityCustomizerContent` 消费 `useVenireExpressiveTheme()` 的 `colors().surface`、`colors().onSurface`、`colors().onSurfaceVariant`、`colors().surfaceContainer`。
2. **`PtiloMasonryGrid.tsx` 核对**：
   - 已具备视口虚拟化（`itemKey` 启用时按列挂载 `<List viewport="parent" estimatedItemSize={...}>`）、最小卡片高度钳制（`PTILO_MASONRY_MIN_CARD_HEIGHT = 144`）、列宽与间距边界钳制（`PTILO_WATERFALL_MIN_WIDTH_DEFAULT = 210`、`PTILO_WATERFALL_SPACING_DEFAULT = 12`、`[140, 320]` / `[4, 24]`），以及 `sameMasonryCell` 最小粒度复用。

## 2. 执行命令、退出码与实测结果

| 命令 | 退出码 | 结果 / 错误摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `sqlite3 -readonly /Users/glow/.freya/projects/ptilo/database/ptilo_rust.db "SELECT key, value FROM ptilo_settings_kv WHERE key LIKE 'cards.%' ORDER BY key;"` | `1` | `Error: unable to open database "/Users/glow/.freya/projects/ptilo/database/ptilo_rust.db": authorization denied`（当前沙盒无权直读 `~/.freya` 数据库文件；前序 R237L 已核对 23/23 非 detail 键与 `FREYA_PTILO_DEFAULTS.cards` 零差异） |
| `CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target .../nsh test --target macos --offline src/waterfall_custom_ui_contract.test.ts` | **`0`** | **`4 tests: 4 passed, 0 failed`（首轮 771ms，改后复跑见终端输出）** |
| `CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup PATH="/Users/glow/.cargo/bin:/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:$PATH" CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target .../nsh test --target macos --offline Nsh66MasonryStyleContract.test.ts` | `1` | **`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`**（明确工具链版本阻塞） |

## 3. 截图、四联图与 Parity 状态

- **本轮原图 / 四联图**：无。
  - 原因 1：Zeron IPC 未监听（`127.0.0.1:27654`），遵守 `AGENTS.md` 后台隔离红线，不在用户当前桌面直接启动图形测试宿主（`nsh-macos-host`）。
  - 原因 2：独立 harness `nsh/migration/screenshots/v29_r237l_hel_nsh66/Nsh66MasonryParity.test.tsx` 已就绪，需在隔离 GUI runner + 匹配 `nsh-m3` 版本（`0.12.0`）的环境下执行。
- **`MAE` / `Match(<=12)`**：未产出。
- **已有可对照 Flutter 基线**：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/{tab-recommend,discover-recommend,settings-cards}.png`（`1920×1209`）与 `mobile/{tab-recommend,discover-recommend,settings-cards}.png`（`585×1209`）。

## 4. 变更文件与交接文件

- 修改：`nsh/workbench/CardDensityCustomizerShowcase.tsx`
- 新增交接：`nsh/migration/handoffs/20270101-r239v_hel-feat-waterfall.md`

## 5. 待调度者接力步骤

1. 升级/对齐 `build/nsh/nsh-latest/bin/nsh` 至 `0.12.0`（或确认 `nsh-m3` 锁版本）后，复跑：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh66MasonryStyleContract.test.ts
   ```
2. 在具备隔离 macOS GUI 会话 / Zeron IPC 的 runner 上运行 `nsh/migration/screenshots/v29_r237l_hel_nsh66/Nsh66MasonryParity.test.tsx`，再用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出桌面与移动端四联图并记录 `MAE` / `Match(<=12)`。

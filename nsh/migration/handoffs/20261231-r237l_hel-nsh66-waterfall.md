# 【V29-R237L-HEL-NSH-66】NSH-66 瀑布流样式自定义与默认样式对齐（以 `~/.freya/` 为唯一标准）

- **日期**：2026-12-31
- **任务唯一标记**：`[V29-R237L-HEL-NSH-66]`
- **关联任务卡**：`NSH-66`（`backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`，status: `In Progress`，priority: `high`）
- **前置依赖**：`NSH-32`、`NSH-35`
- **前序交接**：`20261230-r213c_hel-nsh66-waterfall.md`、`20261231-r219b-hel-nsh66-contract.md`（未覆盖，按 append-only 规则新建本回执）
- **交接方**：`worker (r237l_hel)` → `coordinator`
- **结论状态**：`PARTIAL`（**缺真实同尺寸 NSH↔Flutter 截图与四联图，`MAE`/`Match(<=12)` 未产出，不得标为 `VERIFIED`**）
- **约束检查**：未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、任务卡、`vendor/`、`flutter/`、`done_queue.jsonl`；未修改系统设置、未主动重启应用、未打开新标签；未执行 `git add` / `git commit`。

## 1. `~/.freya/` 实测与代码核对结论

1. **实时 SQLite 对账（`sqlite3 -readonly /Users/glow/.freya/projects/ptilo/database/ptilo_rust.db`）**：
   - `cards.*` 共返回 36 行，其中非 `detail*` 键 **23/23** 与 `FREYA_PTILO_DEFAULTS.cards` 完全一致（零差异）：
     - `cards.feedLayoutMode = "masonry"`、`cards.cardAspectMode = "MASONRY"`、`cards.cardCornerRadiusDp = 8`、`cards.cardGridSpacingDp = 12`、`cards.cardMinWidthDp = 210`、`cards.cardInfoStyle = "overlay"`、`cards.cardCompactBookmarkCount = true`、`cards.cardShowTags = true`、`cards.cardTagDisplayMode = "FAVORITES_ONLY"`、`cards.cardShowAiBadge = true`、`cards.masonryHorizontalMode = false`、`cards.masonryMultiImageCarousel = true`、`cards.masonrySwipeStepScroll = false` 等全部吻合。
2. **`freyaSharedStorePersistence.ts` / `freyaSharedStoreTypes.ts` 核对**：
   - `createFreyaCardReaders` 与 `createFreyaStorePersistence` 均完整覆盖上述 `cards.*` canonical 键的读写与边界钳制（圆角 `[0, 32]`、间距 `[4, 24]`、最小宽度 `[140, 320]`、密度偏移 `[-1, 2]`），并保留 `cards.aspectMode` / `cards.infoStyle` 旧键回退兼容。
   - `FreyaCardDensityConfig` / `FreyaCardDensityPatch` 类型契约对称完整。
3. **`PtiloMasonryGrid.tsx` / `PtiloOverlayArtworkCard.tsx` / `PtiloArtworkBadgeRow.tsx` 核对**：
   - `PtiloMasonryGrid.tsx` 导出常量与 `FREYA_PTILO_DEFAULTS.cards` 对齐（`PTILO_WATERFALL_MIN_WIDTH_DEFAULT = 210`、`PTILO_WATERFALL_SPACING_DEFAULT = 12`、`PTILO_MASONRY_MIN_CARD_HEIGHT = 144`），`resolvePtiloWaterfallColumns` / `resolvePtiloGridSpacing` / `distributePtiloMasonryColumns` 映射正确。
   - `PtiloOverlayArtworkCard.tsx` 与 `PtiloArtworkBadgeRow.tsx` 均消费 `useVenireExpressiveTheme()`，支持 `cornerRadius`（默认 `8`）、`infoStyle`（`overlay` / `classic` / `below` / `pure` / `minimal`）、`showTags` / `tagDisplayMode`、`showAiBadge`、`compactBookmarkCount`、`enableMultiCarousel` 与 `[8, 2]` 多图预览。
   - 已知待后续清理项：`nsh/workbench/CardDensityCustomizerShowcase.tsx` 仍直接读取静态 `VENIRE_EXPRESSIVE_SURFACES.dark/light` 而非 `useVenireExpressiveTheme()`（本轮保持最小范围未改动共享 showcase）。

## 2. 本轮新建的独立截图 Harness

目录：`nsh/migration/screenshots/v29_r237l_hel_nsh66/`（隔离输出，不覆盖任何并行任务产物）：
- `App.tsx`
- `Nsh66MasonryParityDesktop.tsx`（桌面 `1920×1209`，使用真实 `PtiloMasonryGrid` + `PtiloOverlayArtworkCard` + `FREYA_PTILO_DEFAULTS.cards` 默认值，支持切换 `dark`/`light` 及 `overlay`/`classic`/`pure`）
- `Nsh66MasonryParityMobile.tsx`（移动 `585×1209`，复用同一视图）
- `Nsh66MasonryParity.test.tsx`（采集 `nsh/nsh66_desktop_dark_1920x1209.png`、`nsh66_desktop_light_1920x1209.png`、`nsh66_desktop_classic_dark_1920x1209.png`、`nsh66_desktop_pure_dark_1920x1209.png`、`nsh66_mobile_dark_585x1209.png`、`nsh66_mobile_light_585x1209.png`）
- `nsh.json`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`assets/art_{0..5}.jpg`（来自 `group_discover_shell_real/assets/`）

## 3. 执行命令、退出码与实测结果

| 命令 | 退出码 | 结果 / 错误摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `sqlite3 -readonly /Users/glow/.freya/projects/ptilo/database/ptilo_rust.db "SELECT key, value FROM ptilo_settings_kv WHERE key LIKE 'cards.%' ORDER BY key;"` | `0` | 23/23 非 detail `cards.*` 键与 `FREYA_PTILO_DEFAULTS.cards` 零差异 |
| `CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup PATH=".../nightly-aarch64-apple-darwin/bin:$PATH" CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target .../nsh test --target macos --offline src/waterfall_custom_ui_contract.test.ts` | **`0`** | **`4 tests: 4 passed, 0 failed (652ms)`** |
| 同上运行 `Nsh66MasonryStyleContract.test.ts` | `1` | `error run cargo metadata: No such file or directory (os error 2)`（沙盒阻断访问 `/Users/glow/.cargo/bin` 与 `/Users/glow/.rustup`） |
| `.../nsh test --target macos --offline Nsh66MasonryParity.test.tsx`（无网络权限） | `1` | `cannot start a dev server: Operation not permitted (os error 1)` |
| `.../nsh test --target macos --offline Nsh66MasonryParity.test.tsx`（开启本地回环） | `9`（超时终止） | `nsh-macos-host` 启动后 GUI 会话被沙盒阻断：`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice`，60s 未连接 |

## 4. 截图、四联图与 Parity 说明

- **本轮原图 / 四联图**：无（因 Zeron IPC 未监听且 `client:run_command` 沙盒阻断 `com.apple.hiservices-xpcservice`，未生成 NSH 渲染 PNG）。
- **`MAE` / `Match(<=12)`**：未产出。
- **已有可对照 Flutter 真实基线**（2026-12-27）：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/{tab-recommend,discover-recommend,settings-cards}.png`（`1920×1209`）与 `mobile/{tab-recommend,discover-recommend,settings-cards}.png`（`585×1209`）。

## 5. 剩余阻塞与待调度者接力步骤

在具备 macOS GUI 会话 / Zeron IPC 或 unsandboxed 终端的 runner 上依次执行：
1. 复跑工作台契约测试：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh66MasonryStyleContract.test.ts
   ```
2. 采集桌面 `1920×1209` 与移动 `585×1209` NSH 真实截图：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/v29_r237l_hel_nsh66
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh66MasonryParity.test.tsx
   ```
3. 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并记录 `MAE` 与 `Match(<=12)`。

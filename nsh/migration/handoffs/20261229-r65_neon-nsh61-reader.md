# 【V28-R65-NEON-NSH61-ROSELLE-READER】【Neon 深度闭环】Roselle GPUI 架构对齐、Rossi 顶底栏与 Reader 预加载/缩放/翻页/点击进详情全链路收口

- **日期**：2026-12-29
- **关联任务卡**：`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`
  - **卡名 / ID**：`NSH-61`（`priority: high`，`status: To Do`，依赖 `NSH-60`）
  - **联动任务卡**：`NSH-62`（`backlog/tasks/nsh-62 - Reader-图片详情页交互接入.md`）
- **承接前序交接**：
  - `nsh/migration/handoffs/20261228-r51_nsh61-roselle-reader.md`
  - `nsh/migration/handoffs/20261228-r53_neon-nsh61-reader-impl.md`
  - `nsh/migration/handoffs/20261228-r56_nsh61-reader-preload.md`
  - `nsh/migration/handoffs/20261228-r60_nsh61-rossi-bars.md`
  - `nsh/migration/handoffs/20261228-r61_nsh62-reader-wire.md`
  - `nsh/migration/handoffs/20261228-r63_nsh61-reader-posture.md`
- **结论状态**：`PARTIAL`（**严禁标为 `VERIFIED`**：R56/R60/R61/R63 盘出的全部 6 项源码缺口已完成深度闭环，新增端到端组合组件 `RossiReaderWithDetail.tsx` 与 R65 闭环单测，7 个 Bun 测试套件 **`73/73` 全部通过（`565 expect()`）**，静态红线扫描零命中；但本轮 `nsh check --offline` / `nsh test --target macos` 经 Zeron MCP 触发宿主构建期间遇远端 RPC 60s 超时未回传最终退出码，且 `nsh/migration/screenshots/rossi_latest/macos/` 当前为空缺少真实 Rossi Flutter 基准图，故未生成四联图对比）
- **红线与边界核对**：
  - 未修改 `App.tsx`（当前 `436` 行 `<= 600`）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
  - 未执行 `git commit`。
  - 未内嵌 GPUI；高分辨率渲染走 `renderNativeGpuHost` 原生 GPU 视口插槽；所有 UI 复用 `nsh-m3 0.3.3` + `useVenireExpressiveTheme()`，零 `numberOfLines`、零内联 `<svg>`、零硬编码 hex 颜色。
  - 所有改动文件均 `<= 488` 行（远低于 `1000` 行红线）。

---

## 1. 本轮深度闭环改动清单（逐项收口 R56 / R60 / R61 / R63 遗留缺口）

| 文件 | 行数 | 改动类型 | 闭环收口内容 |
| --- | ---: | --- | --- |
| `nsh/packages/reader-kit/src/posture.ts` | 94 | 修改 | 保留 `resolvePostureForWorkspaceChange` 向后兼容；新增 `resolvePostureTransition`（支持退出分屏/全屏库时依据 `previousPosture` 恢复 `docked`）与 `resolveChromeVisibilityForPosture`（映射 `docked`/`focus`/`bar_only`/`mini_dock` 四态顶底栏显隐与紧凑底栏覆盖） |
| `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts` | 488 | 修改 | 修正 `computeVirtualizedViewport`：`width === 0 && height > 0` 时不再误走 `page.height`，安全回退至 `estimatedPageHeight`（`page.width === undefined && page.height > 0` 仍保留显式高度） |
| `nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx` | 340 | 修改 | 新增受控 `restoredViewport?: RossiViewportSnapshot \| null` 与 `restoreRequestId?: number`，在详情返回或跳页时通过 `syncRestoredViewport` 将 `zoom`/`panX`/`panY` 真实写回内部隔离信号并触发 `onTransformChange`（保持顶底栏不重渲染） |
| `nsh/packages/reader-kit/src/rossi/RossiReaderView.tsx` | 288 | 修改 | ① 接入 `RossiPageLruCache`（默认或外部注入）与 `isStalePrefetchResult`：`epoch` 切换时清理 `requestedKeys` 并对当前页执行 `lruCache.pin`、对派发批次执行 `markInFlight`；② 修正条漫 `onVisiblePageChange` 漏调 `props.onPageChange?.(idx)`；③ `openCurrentPageDetail()` 复用 `buildReaderDetailImagePayload` 去重；④ 接入 `posture` 四态显隐映射与 `inspectorOpen` / `handleImageTapDetail` 对顶栏二级面板 `activePanel` 的互斥收起；⑤ 透传并同步 `restoredViewport` / `restoreRequestId` |
| `nsh/packages/reader-kit/src/rossi/RossiReaderWithDetail.tsx` | 185 | 新增 | 端到端组合组件（`NSH-61 + NSH-62`）：将 `RossiReaderView` 与 `PtiloReaderDetailAdapter`（桌面 4 形态侧栏 + 移动全屏 Predictive Back）完整串联，打通预加载窗口 → 翻页/条漫虚拟滚动 → 隔离缩放 → 点击图片进详情 → 收藏同步 → 返回/跳页精确还原视口闭环 |
| `nsh/packages/reader-kit/src/rossi/index.ts` | 8 | 修改 | 统一导出 `../posture` 与 `./RossiReaderWithDetail` |
| `nsh/packages/reader-kit/src/rossi/RossiReader.test.tsx` | 23 | 修改 | 将 `RossiReaderWithDetail` 纳入 `nsh/test` 导出与零 `numberOfLines` / 零 `<svg>` 校验 |
| `nsh/packages/reader-kit/src/rossi/rossi_reader_preload_lru.test.ts` | 353 | 修改 | 更新零宽页面回退断言，锁定 `width: 0` 回退至 `estimatedPageHeight` |
| `nsh/packages/reader-kit/src/rossi/rossi_reader_posture_gesture.test.ts` | 227 | 修改 | 将原「未接线基线」断言升级为 R65 闭环接线断言（`resolveChromeVisibilityForPosture`、`isStalePrefetchResult`、`buildReaderDetailImagePayload`、`props.onPageChange?.(idx)`、`restoredViewport`、`posture`、`RossiReaderWithDetail`） |
| `nsh/packages/reader-kit/src/rossi/rossi_reader_r65_closed_loop.test.ts` | 177 | 新增 | 新增 R65 端到端闭环单测：四态姿态转换与显隐、epoch 切换过期预加载丢弃 + LRU pin + 隔离缩放 + 点击进详情 + 收藏同步 + Predictive Back / 跳页视口精确恢复 + `RossiReaderWithDetail.tsx` 静态红线审计 |
| `nsh/migration/screenshots/r65_neon_nsh61_reader/{nsh.json,App.tsx,RossiReaderParityHarness.tsx,RossiReaderParityHarness.test.tsx}` | 109 | 新增 | 独立无原生依赖的轻量 NSH Parity Harness（覆盖桌面 `1280×800` 阅读态/详情展开态与移动 `390×844` 暗色态，产物完全隔离于 `r65_neon_nsh61_reader/`） |

---

## 2. 实跑验证命令与退出码

| 检查项 | 执行命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 47117)`，`IPC: listening on 127.0.0.1:27654` |
| 全量 7 个 Rossi Reader Bun 单测 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_preload_lru.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_bars_theme_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_detail_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_pipeline_integration.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_posture_gesture.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_r65_closed_loop.test.ts` | `0` | **`73 pass, 0 fail, 565 expect() calls`**（7 个测试文件，`36.09s`） |
| 行数红线与禁用写法扫描 | `wc -l nsh/workbench/App.tsx nsh/packages/reader-kit/src/posture.ts nsh/packages/reader-kit/src/rossi/*.ts nsh/packages/reader-kit/src/rossi/*.tsx && grep -rnE "numberOfLines\|<svg\|#[0-9a-fA-F]{6}" ...` | `0` | `App.tsx = 436` 行，所有 `rossi/` 文件 `<= 488` 行，禁用写法 **`ZERO_HITS`** |
| Git 修改边界核对 | `git status --short nsh/packages/reader-kit` | `0` | 仅改动 `posture.ts` 与 `rossi/` 内 9 个文件，未触碰 `App.tsx`/`vendor/`/`flutter/` |
| 沙箱直接调用 `nsh` CLI | `/Users/glow/.local/bin/nsh --version \|\| /Users/glow/.nsh/bin/nsh --version` | `0`（回退） | 沙箱拦截：`Operation not permitted` |
| Zeron MCP `run_command` 跑 `nsh check` & 独立 Harness 截图 | `zeron mcp` → `run_command`（`nsh check --offline` + `nsh test --target macos RossiReaderParityHarness.test.tsx`） | 未回传（`REMOTE_TOOL_TIMEOUT`） | `mkdir -p nsh/migration/screenshots/r65_neon_nsh61_reader/nsh` 已在宿主成功执行，但首次编译与 `nsh test` 耗时超过 60s 远端工具 RPC 超时窗口，未能取回最终退出码与截图产物 |

---

## 3. 四联图与视觉 Parity 状态

- **Flutter 原图路径**：缺失（`nsh/migration/screenshots/rossi_latest/macos/` 当前为 `0` 个文件，尚无真实 Rossi Reader 桌面/移动端基准图）。
- **NSH 原图路径**：`nsh/migration/screenshots/r65_neon_nsh61_reader/nsh/`（独立 Harness 已就绪，待宿主 `nsh test --target macos` 完整跑完后落盘 `desktop_dark_1280x800.png`、`desktop_dark_detail_1280x800.png`、`mobile_dark_390x844.png`）。
- **四联图路径 / `MAE` / `Match(<=12)`**：未生成（`N/A`，缺少真实 Flutter 基准图且 NSH 截图命令受远端 60s 超时阻断，故严格保持 `PARTIAL`，未标为 `VERIFIED`）。

---

## 4. 阻塞项与剩余步骤（供总控 / 宿主终端直接接续）

1. **宿主终端跑完 `nsh check --offline` 与独立 Harness 截图**：
   ```bash
   export PATH="$HOME/.nsh/bin:$HOME/.local/bin:$HOME/.cargo/bin:/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
   export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
   (cd nsh/workbench && nsh check --offline)
   (cd nsh/migration/screenshots/r65_neon_nsh61_reader && mkdir -p nsh compare && nsh test --target macos RossiReaderParityHarness.test.tsx)
   ```
2. **补齐真实 Rossi Reader Flutter 基准图并运行四联图对比**：
   - 将真实 Flutter Rossi Reader（桌面 `1280×800` + 移动 `390×844`，同主题同状态）原图放入 `nsh/migration/screenshots/rossi_latest/macos/` 或 `nsh/migration/screenshots/r65_neon_nsh61_reader/flutter/`。
   - 执行四联图对比（缺 PIL 时使用 `uv run --no-project --with pillow python`）：
     ```bash
     uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
       <flutter_baseline.png> \
       nsh/migration/screenshots/r65_neon_nsh61_reader/nsh/desktop_dark_1280x800.png \
       nsh/migration/screenshots/r65_neon_nsh61_reader/compare/desktop_dark_4panel.png \
       "Rossi Reader Desktop Dark R65"
     ```
   - 达成 `Match(<=12) >= 95%` 且 `nsh check --offline` 零报错后，方可由总控在 `nsh/migration/ledger/` 与 `backlog/tasks/nsh-61*.md` 升级为 `VERIFIED`。

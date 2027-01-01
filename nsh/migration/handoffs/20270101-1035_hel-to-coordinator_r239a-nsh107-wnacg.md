# Handoff: R239A — NSH-107 Rossi 绅士漫画 (WNACG) 独立站点适配

- **Marker**: `[V29-R239A-HEL-NSH-107]`
- **From**: `hel`
- **To**: `coordinator`
- **Task**: `NSH-107` — Rossi 绅士漫画实站详情、评论与站内搜索（status: **In Progress**, **NOT VERIFIED** — 缺真实 Flutter 基线与图形宿主截图）
- **Date**: `2027-01-01`
- **Hotspots touched**: **None**（未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx` 或任何并行已改文件）

## 核对结论

1. **任务卡与现有代码**:
   - 已核对 `backlog/tasks/nsh-107 - Rossi-绅士漫画实站详情评论与站内搜索.md`（ordinal: `107000`, status: `In Progress`, dependencies: `[]`）。
   - 现有 `nsh/workbench/src/rossiDetail.ts`、`rossiBackend.ts`、`pages/rossi/RossiComicPage.tsx`、`RossiSearchPage.tsx`、`ptilo/imageDetail.ts` 已具备基础元数据、预览与评论加载能力。
   - **发现回归（未擅自改动共享文件 `rossiBackend.ts`）**：运行现有 7 个 Rossi 测试文件（37 tests）时，35 pass / **2 fail**（`nsh/workbench/src/rossiFeed.test.ts`）：
     - `card and detail share a single in-flight request, without side effects or sticky failures`：`releaseBreezeCard(book)` 后 `expect(calls).toBe(3)` 收到 `2`。
     - `long feeds evict stale chapter payloads, retaining recent items and rejecting invalid replies`：逐出后 `expect(calls).toBe(102)` 收到 `101`。
     - 根因：commit `4111147c` 在 `requestComicInfo` 外层包裹了 `withPersistentCache({ scope: "rossi.detail", ... })`，导致 `viewportRequests` 释放或 LRU 逐出后仍命中持久缓存。建议 `coordinator` 或后续专单在 `rossiBackend.ts` 中对齐缓存失效策略或更新测试预期。

2. **真实基线核对**:
   - `nsh/migration/screenshots/flutter_latest/rossi/` 为空（0 文件），仓库内无现成 Rossi / 绅士漫画详情、评论与站内搜索的 Flutter 基线 PNG。
   - 因此 **未伪造基线、未执行 `compare_parity.py` 凑数、未标 `VERIFIED`**。`MAE` / `Match(<=12)` = `N/A（缺真实 Flutter 基线）`。

## 新增文件（独立站点适配目录与隔离 harness）

### 独立站点适配目录：`nsh/packages/venire-ui/src/components/rossi/wnacg/`
- `wnacg_contract.ts`：纯 TS 契约，含作者/社团/标签/分类解析（保留 `[Studio]` 字面括号名，仅过滤完整旧版 SDK 示例元组 `example-author` + `["example","placeholder"]`）、评论能力门控状态机（`disabled | idle | loading | empty | error | ready`、置顶/嵌套回复/分页去重）、以及单源标签搜索与独立聚合搜索请求构造（强制忽略插件 `onTap` 中的跨源 `pluginId`）。
- `WnacgCommentSection.tsx`：基于 `nsh` + `nsh-m3` (`0.3.3`) 的评论区组件，区分无评论能力（不发请求）、加载中、空评论、错误+重试、真实评论+嵌套回复+加载更多。
- `WnacgDetailAndSearchView.tsx`：基于 `nsh` + `nsh-m3` (`0.3.3`) 的详情页（封面、作者/社团、标签单源搜索、独立 Rossi 聚合搜索入口、章节列表）+ 评论区 + 站内搜索面板组合视图。
- `WnacgSiteAdapter.test.ts`：单元测试覆盖上述全部契约边界。

### 隔离截图 Harness：`nsh/migration/screenshots/r239a_hel_nsh107_wnacg/`
- `nsh.json`, `App.tsx`, `WnacgParityHarness.tsx`, `DesktopDark.tsx`, `DesktopLight.tsx`, `MobileDark.tsx`, `WnacgParity.test.tsx`, `nsh-m3.shim.tsx`, `nsh-m3-icons.shim.ts`

## 验证命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status`
   - Exit code: `0`
   - 输出：`Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654`
2. `/opt/homebrew/bin/bun test nsh/packages/venire-ui/src/components/rossi/wnacg/WnacgSiteAdapter.test.ts`
   - Exit code: `0`
   - 结果：**5 pass, 0 fail** (32 expect calls, 33.65s)
3. `/opt/homebrew/bin/bun test nsh/workbench/src/rossiContract.test.ts nsh/workbench/src/rossiCruxBridge.test.ts nsh/workbench/src/rossiFeed.test.ts nsh/workbench/src/rossiIntegration.test.ts nsh/workbench/src/rossiReaderPreview.test.ts nsh/workbench/src/rossiTopBar.test.ts nsh/workbench/pages/rossi/rossiSearchState.test.ts`
   - Exit code: `1`
   - 结果：**35 pass, 2 fail** (273 expect calls, 46.32s；失败项均为上述 `rossiFeed.test.ts` 的 `withPersistentCache` 回归)
4. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WnacgParity.test.tsx`（cwd: `nsh/migration/screenshots/r239a_hel_nsh107_wnacg`）
   - 无网络权限时 Exit code: `1`（`cannot start a dev server: Operation not permitted (os error 1)`）
   - 开启本地回环网络权限后阻塞超时（60s），**具体错误**：
     - `IORegisterForSystemPower failed`
     - `Connection Invalid error for service com.apple.hiservices-xpcservice.`
     - `Error received in message reply handler: Connection invalid`
   - 已手动终止挂起进程；未能产出 `nsh/desktop_dark_1920x1209.png`、`nsh/desktop_light_1920x1209.png`、`nsh/mobile_dark_585x1209.png`。

## 剩余步骤（阻塞解除后）

1. 在允许 macOS GUI / `com.apple.hiservices-xpcservice` 的真实宿主会话中运行 `nsh/migration/screenshots/r239a_hel_nsh107_wnacg/WnacgParity.test.tsx` 采集三张 NSH 截图。
2. 在实站环境采集真实 Flutter Rossi（绅士漫画）同尺寸、同主题、同状态的详情、评论与站内搜索基线到 `nsh/migration/screenshots/flutter_latest/rossi/`。
3. 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并记录 `MAE` 与 `Match(<=12)`；达标前保持 `In Progress`，不标 `VERIFIED`。
4. 决策并修复 `rossiBackend.ts` 中 `requestComicInfo` 的 `withPersistentCache` 与 `rossiFeed.test.ts` 2 条缓存释放/逐出断言不一致问题。

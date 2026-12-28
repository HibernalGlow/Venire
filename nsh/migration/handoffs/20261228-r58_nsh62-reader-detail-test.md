# 【V28-R58-NSH62-READER-DETAIL-TEST】Reader 图片详情页与返回保留视口完整契约测试

- **日期**：2026-12-28
- **关联任务卡**：`NSH-62`（Reader 图片详情页交互接入：桌面可调侧边栏 + 移动全屏 Predictive Back）
- **依赖任务**：`NSH-61`、`NSH-53`
- **前序交接**：`nsh/migration/handoffs/20261228-r51_nsh62-reader-detail.md`
- **状态**：`PARTIAL`（`reader-kit` 完整契约测试已补齐并由 `bun test` 全部通过；`nsh check --offline` 因缺少 `cargo` 阻塞，且 Zeron IPC `127.0.0.1:27654` 未监听，未采集真实 Flutter/NSH 四联图，**未**标为 `VERIFIED`）
- **边界声明**：仅新增 `nsh/packages/reader-kit/src/rossi/rossi_reader_detail_contract.test.ts` 与本 handoff 文件；未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 缺口盘点

盘点 `nsh/packages/reader-kit/src/rossi/` 与 `nsh/packages/venire-ui/src/components/detail/` 后确认：

- 现有 `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts` 仅包含 1 条 `buildReaderDetailImagePayload` 基础快照测试。
- 缺少从 `reader-kit` 侧串联到 `PtiloReaderDetailAdapter` 契约的完整端到端契约测试，具体缺口包括：
  1. `buildReaderDetailImagePayload` 的标题回退链（`title -> caption -> fileName -> 第 N 页`）与边界/非法值夹紧（`pageIndex`、`totalPages`、`zoom`、`NaN`/`Infinity` 平移、`rotationDeg`）。
  2. Rossi 隔离缩放/平移（`updateZoomPanIsolated` 只递增 `transformRevision`、不动 `chromeRevision`）进入详情页并关闭后精确还原原视口。
  3. 桌面 4 形态侧栏（`dockedLeft` / `dockedRight` / `floatingCenter` / `fullFloating`）全链路切换、宽度夹紧（`280..820`）、`computeSidebarLayoutMetrics` 矩形断言、窄屏回退（`800px` 宽 + `420px` 侧栏自动退让 `floatingCenter`）及两段式 `collapseBeforeClose` Predictive Back。
  4. 移动端全屏（`720px` 断点与 `isPhone` 覆盖）、未打开时 `yield_to_reader` 放行、打开时 `close_mobile_fullscreen` 立即关闭并还原精确视口、重复点击其他图片不覆盖原始阅读锚点（`savedViewport`）。
  5. 详情内收藏切换、跳页边界夹紧（保留 `zoom`/`panX`/`panY`/`rotationDeg`）、元信息行格式化与详情自身缩放/旋转不污染原阅读视口。

## 2. 新增文件与静态审计

| 文件 | 行数 | `numberOfLines` | 内联 `<svg` | 说明 |
| --- | ---: | ---: | ---: | --- |
| `nsh/packages/reader-kit/src/rossi/rossi_reader_detail_contract.test.ts` | 360 | 0 | 0 | 补齐 9 条 NSH-62 完整契约测试（payload + 隔离缩放 + 桌面 4 形态侧栏 + 移动全屏 Predictive Back + 返回保留视口） |

其余关联文件静态审计均通过：`rossi_reader_contract.ts`（488 行）、`RossiReaderView.tsx`（247 行）、`RossiReaderSurface.tsx`（320 行）、`reader_detail_adapter_contract.ts`（368 行）、`PtiloReaderDetailAdapter.tsx`（430 行），全部 `numberOfLines=0`、`inline_svg=0`。

## 3. 实跑命令与结果

1. **Zeron CLI 状态检查**
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 结果：`Mode: synced`、`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`
2. **NSH CLI 版本检查**
   - 命令：`/Users/glow/.local/bin/nsh --version`
   - 退出码：`0`
   - 结果：`nsh 0.11.1 (9b9260c)`
3. **Reader-Kit 完整契约与 LRU 单元测试（`bun test`）**
   - 命令：`/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_detail_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_preload_lru.test.ts`
   - 退出码：`0`
   - 结果：`36 pass, 0 fail, 260 expect() calls`（3 个测试文件，耗时 `28.61s`）
     - `rossi_reader_detail_contract.test.ts`: 9/9 pass
     - `rossi_reader_preload_lru.test.ts`: 14/14 pass
     - `rossi_reader_contract.test.ts`: 13/13 pass
4. **静态卫生审计（`python3`）**
   - 退出码：`0`
   - 结果：6 个相关文件全部 `<= 488` 行、`numberOfLines=0`、`inline_svg=0`。
5. **`nsh check --offline`（阻塞）**
   - 命令：`cd nsh/workbench && nsh check --offline`（`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）
   - 输出：`error run cargo metadata: No such file or directory (os error 2)`（当前环境 `PATH` 下未找到 `cargo`）。

## 4. 阻塞项与剩余步骤

- **阻塞项**：
  1. 当前环境未找到 `cargo`，导致 `nsh check --offline` 与 `nsh test`（针对 `.tsx` 组件挂载测试 `RossiReader.test.tsx`）无法执行。
  2. Zeron IPC（`127.0.0.1:27654`）未监听，无法在本轮自动驱动真实 Flutter 与 NSH 独立 harness 进行桌面 4 形态与移动全屏截图及四联图对比。
- **剩余步骤**（宿主机恢复 `cargo` 与 Zeron IPC 后）：
  ```bash
  export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
  cd nsh/workbench && nsh check --offline
  nsh test nsh/packages/reader-kit/src/rossi/RossiReader.test.tsx
  nsh test nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.test.tsx
  ```
  之后使用独立 Reader-Detail harness 采集同尺寸/同主题/同状态的桌面与移动端原图，运行 `nsh/migration/tools/compare_parity.py` 生成四联图并回填 `MAE`、`Match(<=12)` 与差异说明后再升级为 `VERIFIED`。

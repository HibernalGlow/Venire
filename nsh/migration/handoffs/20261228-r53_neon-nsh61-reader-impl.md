# [V28-NEON-NSH61-READER-IMPL-R53] 跨端 Roselle/Rossi NSH Reader 核心组件实现与单元测试交接

- **日期**：2026-12-28
- **任务卡**：`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`
  - **卡名 / ID**：`NSH-61`（`priority: high`，`labels: [nsh, rossi, roselle, reader, performance, p0]`）
  - **前置依赖**：`NSH-60`（`venire_novel_nshm` 最小验证 NSH Native Module 官方桥接规范）
- **承接前序交接**：`nsh/migration/handoffs/20261228-r51_nsh61-roselle-reader.md`
- **交接方**：`worker (r53)` → `coordinator`
- **结论状态**：`PARTIAL`（核心 TSX 组件、纯 TS 契约/调度器/虚拟视口/缩放隔离与单元测试均已完成且单测 `13/13` 通过；因本机环境未安装/未暴露 `nsh` CLI、Zeron IPC `127.0.0.1:27654` 未监听、且缺少真实 Rossi Reader 页面 `flutter_latest` 基准截图，**未执行 `nsh check --offline` 与四联图采集，不得标为 `VERIFIED`**）
- **红线约束核对**：
  - 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
  - 未执行 `git commit`。
  - 未内嵌 GPUI；高分辨率原生渲染通过 `renderNativeGpuHost` 预留 `nsh_gpu::GpuRenderer` 插槽，零像素数组过桥。
  - 复用 `nsh-m3 0.3.3` + `useVenireExpressiveTheme()`，零 `numberOfLines`、零内联 `<svg>`、零硬编码 hex 颜色。

---

## 1. 新增文件清单（`nsh/packages/reader-kit/src/rossi/`）

| 文件 | 行数 | 职责 |
|---|---:|---|
| `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts` | 488 | 纯 TS 框架无关契约（零 NSH/DOM/FRB 导入）：顶栏/底栏断点与宽屏限宽公式、交错邻页预取窗口（`FORWARD=8`, `BACKWARD=4`, 在线并发上限 `3`, `epoch` 防过期）、虚拟视口切片（`overscanPx` + `estimatedHeights` 零抖动回退）、缩放/平移隔离状态更新（仅递增 `transformRevision`）、双页/RTL 配对、对齐 `NSH-62` 的详情回调载荷 `buildReaderDetailImagePayload` |
| `nsh/packages/reader-kit/src/rossi/RossiReaderTopBar.tsx` | 414 | 对齐 Rossi 分离式悬浮岛顶栏（返回岛 / 标题进度胶囊 / 外部源专属岛 / 阅读工具岛 + 互斥展开二级面板 `layout`/`zoom`/`rotate`/`sort`/`slideshow`/`magnifier`），复用 `nsh-m3` `Card`/`Chip`/`Button`/`ButtonGroup`/`Icon`/`IconButton` |
| `nsh/packages/reader-kit/src/rossi/RossiReaderBottomBar.tsx` | 255 | 对齐 Rossi 融合底栏面板（`clamp(580 + (w - 600) * 0.45, 580, 880)`、`92dp`/`84dp` 胶卷缩略图条支持 RTL 镜像、`Slider` 进度条、`ButtonGroup variant="connected"` 工具条、`<400dp` 窄屏外源设置钮移入更多菜单、适配 `safeAreaBottom`） |
| `nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx` | 321 | 隔离式视口画布：内部持有 `zoom`/`panX`/`panY`/`scrollY` 信号，缩放平移不触发顶栏/底栏全树重渲染；条漫模式仅渲染 `computeVirtualizedViewport` 可见 + overscan 窗口；点击图片触发 `onImageTapDetail`；预留 `renderNativeGpuHost` 原生 GPU 视口插槽 |
| `nsh/packages/reader-kit/src/rossi/RossiReaderView.tsx` | 247 | 组合顶栏、隔离视口与融合底栏的核心容器，驱动邻页预取调度 `onPrefetchRequest(batch, epoch)` 与详情回调 `onImageTapDetail`（`latestTransform` 用普通 ref 保存，杜绝缩放/平移导致 Chrome 重渲染） |
| `nsh/packages/reader-kit/src/rossi/index.ts` | 5 | 统一导出入口 |
| `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts` | 210 | `bun:test` 单元测试（13 个用例 / 68 个断言） |
| `nsh/packages/reader-kit/src/rossi/RossiReader.test.tsx` | 21 | `nsh/test` 组件导出与静态规范检查测试（待 `nsh` CLI 恢复后执行） |

**总行数**：1,961 行，所有文件均 `<= 488` 行（远低于 `1000` 行红线）。

---

## 2. 验证命令与实测结果

| 检查项 | 执行命令 | 退出码 | 结果摘要 |
|---|---|---:|---|
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| `nsh` CLI 探测 | `which nsh`（含 `/opt/homebrew/bin`、`~/.local/bin`、`~/.cargo/bin`、`~/.nsh/bin`） | `0` | 未找到 `nsh` 二进制（`~/.nsh` 访问受 macOS 权限限制 `Operation not permitted`） |
| 契约与调度器单测 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts` | `0` | **`13 pass, 0 fail, 68 expect() calls`** |
| 静态规范检查 | `grep -rnE "numberOfLines\|<svg\|#[0-9a-fA-F]{6}" nsh/packages/reader-kit/src/rossi/` | `0` | 业务代码零命中（仅 `RossiReader.test.tsx` 中的反向断言字符串） |

**四联图与视觉 Parity**：
- 原图 / 四联图路径：无（缺少真实 Rossi Reader 页面 `flutter_latest` 基准截图，且 `nsh` CLI 不可用，无法执行同尺寸/同主题/同状态截图对比）。
- `MAE` / `Match(<=12)`：未产生（`N/A`）。

---

## 3. 阻塞项与后续步骤

1. **恢复 `nsh` CLI / Zeron IPC 后补跑**：
   - 在 `nsh/workbench/` 下执行 `nsh check --offline` 与 `nsh test`（含 `RossiReader.test.tsx`）。
2. **Rust `nshm` 桥接对接（依赖 `NSH-60`）**：
   - 待 `venire_novel_nshm` PoC 收敛后，由 `rossi_reader_nshm` 承接 `onPrefetchRequest` 与 `renderNativeGpuHost`（`nsh_gpu::GpuRenderer`），并将状态机统一并入 Crux `venire_state_core`。
3. **真实 Rossi Reader 基准截图与四联图门禁**：
   - 采集桌面/移动、亮/暗主题、单/双行顶栏与融合底栏缩略图条的真实 Flutter 基准截图后，使用 `nsh/migration/tools/compare_parity.py` 生成四联图并验证 `Match(<=12) >= 95%`。
4. **注意**：未改动 `nsh/packages/reader-kit/src/reader/*`（保留 `ptilo_manga_reader_view.tsx` 等既有回退实现），避免与并行任务冲突；待总控按需在 `reader-kit` 入口与 `App.tsx`/工作台路由接入。

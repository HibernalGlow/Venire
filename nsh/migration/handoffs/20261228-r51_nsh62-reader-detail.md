# 【V28-NEW-NSH62-READER-DETAIL-R51】Reader 点击图片打开详情页薄适配器交接

- **日期**：2026-12-28
- **关联任务卡**：`NSH-62`（Reader 图片详情页交互接入：桌面可调侧边栏 + 移动全屏 Predictive Back）
- **依赖任务**：`NSH-61`、`NSH-53`
- **状态**：`PARTIAL`（薄适配器、纯 TS 状态机契约、单元测试与静态规范审计已完成；`nsh check --offline`、`nsh test` 与 4-Panel 截图因沙盒权限限制阻塞，**未**标为 `VERIFIED`）
- **参考源码（只读）**：
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`
  - `nsh/packages/venire-ui/src/components/detail/detail_sidebar_modes_contract.ts`
  - `nsh/packages/venire-ui/src/components/chrome/VenireFloatingBackButton.tsx`
  - `nsh/packages/reader-kit/src/reader/ptilo_manga_reader_view.tsx`
- **边界声明**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`*.gen.ts`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 新增文件与行数（全部 `<= 1000`）

| 文件 | 行数 | 硬编码 Hex | `numberOfLines` | `<svg` | 说明 |
| --- | ---: | ---: | ---: | ---: | --- |
| `nsh/packages/venire-ui/src/components/detail/reader_detail_adapter_contract.ts` | 368 | 0 | 0 | 0 | 纯 TS 契约与状态机（零 NSH 运行时依赖，便于下沉 Rust `venire_state_core` / `nshm`） |
| `nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx` | 430 | 0 | 0 | 0 | 桌面复用 `PtiloDetailSidebarModes` 4 形态侧栏 + 移动全屏 Predictive Back 薄适配器与共享元数据面板 |
| `nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.test.tsx` | 168 | 0 | 2* | 1* | 单元测试（覆盖视口快照/还原、Predictive Back、4 形态切换、收藏/跳页/元数据格式化与静态规范） |

*\* 注：`PtiloReaderDetailAdapter.test.tsx` 中 `nl=2` / `svg=1` 仅为 `expect(src).not.toContain(...)` 的断言字符串字面量。*

## 2. 已实现能力

- **纯契约与状态机 (`reader_detail_adapter_contract.ts`)**：
  - `openReaderImageDetail`：打开任意图片详情时快照 Reader 原 `pageIndex`、`totalPages`、`zoom`、`panX`、`panY`、`rotationDeg`，重置详情内临时 `detailZoom = 1.0` / `detailRotationDeg = 0`（不污染原阅读视口）。
  - `closeReaderImageDetail`：关闭详情时返回精确的 `restoredViewport` 供 Reader 原位恢复页码与缩放。
  - `resolveReaderDetailBackStep`：Predictive Back 消费链——未打开返回 `yield_to_reader`（`consumed: false`）；移动端全屏立即返回 `close_mobile_fullscreen` 并还原视口；桌面端支持默认直接关闭 `close_detail` 或 `collapseBeforeClose` 两段式先收起侧栏 `collapse_sidebar`（保留 `savedViewport`）再关闭。
  - `updateReaderDetailSidebar` / `updateReaderDetailTransform` / `toggleReaderDetailBookmark` / `jumpReaderDetailToPage` / `buildReaderDetailMetaRows`：覆盖 4 形态侧栏切换与调宽、缩放/旋转夹紧归一化、收藏切换、跳页边界夹紧与元信息行格式化。
- **薄适配器 UI (`PtiloReaderDetailAdapter.tsx`)**：
  - **桌面端**（`availableWidth >= 720` 且非 `isPhone`）：复用 `PtiloDetailSidebarModes` 4 形态侧栏（`dockedLeft` / `dockedRight` / `floatingCenter` / `fullFloating`），将 `readerContent` 固定置于 Slot 1，切换形态与开合绝不重挂载 Reader 背景。
  - **移动端**（`isPhone === true` 或 `availableWidth < 720`）：保留 Reader 挂载于底层，详情页全屏弹出并接入 `VenireFloatingBackButton`（Predictive Back 返回按钮）及安全区适配。
  - 全部复用 `useVenireExpressiveTheme()`、`detailHexAlpha()` 与 `nsh-m3`（`Button`、`Card`、`Chip`、`Icon`、`IconButton`），零硬编码色值、零 `numberOfLines`、零内联 `<svg>`。

## 3. 实跑命令与校验结果

1. **Zeron CLI 状态检查**：
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Mode: synced`、`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`
2. **静态规范与行数审计**：
   - 命令：`python3` 扫描 3 个新增文件
   - 退出码：`0`
   - 输出：
     - `reader_detail_adapter_contract.ts: lines=368 hex=0 nl=0 svg=0 arrow_back=0`
     - `PtiloReaderDetailAdapter.tsx: lines=430 hex=0 nl=0 svg=0 arrow_back=0`
     - `PtiloReaderDetailAdapter.test.tsx: lines=168 hex=0 nl=2 svg=1 arrow_back=0`
     - `STATIC_AUDIT_PASSED`
3. **`nsh` 工具探测（阻塞）**：
   - 命令：`/Users/glow/.local/bin/nsh --version`
   - 结果：`/bin/sh: line 1: /Users/glow/.local/bin/nsh: Operation not permitted`
   - 另：`nsh/node_modules/.bin/tsc` 与 `nsh/workbench/node_modules/.bin/tsc` 均不存在。

## 4. 阻塞说明与剩余步骤

当前沙盒无法调用 `/Users/glow/.local/bin/nsh`，且 Zeron IPC（`127.0.0.1:27654`）未监听，故本轮未执行 `nsh check --offline`、`nsh test` 与真实 Flutter/NSH 四联图对比（未标为 `VERIFIED`）。请在宿主机终端执行：

```bash
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
nsh check --offline
nsh test nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.test.tsx
nsh test nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.test.tsx
```

并在接入独立 Reader-Detail harness 后，采集同尺寸/同主题/同状态的桌面与移动端截图，运行 `nsh/migration/tools/compare_parity.py`（缺 PIL 时使用 `uv run --no-project --with pillow python`）生成四联图并回填 `MAE`、`Match(<=12)` 与差异。

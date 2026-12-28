# V28-NSH53-COMMENTS-SWIPE-R47 — 评论区闭环与左右滑动手势切换

- **日期**: 2026-12-28
- **状态**: `In Progress` / `PARTIAL`（本机沙盒仍拦截 `/Users/glow/.local/bin/nsh`，Zeron IPC 未监听 `127.0.0.1:27654`，未采集运行态截图与四联图 MAE；已完成组件实现、单元测试、静态规范审计与 `tsc --noEmit` 校验）
- **禁区核查**: 未执行 `git commit`，未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 1. 新增文件

| 文件 | 行数 | 说明 |
|---|---:|---|
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailCommentsAndSwipe.tsx` | **690L** | 评论区闭环组件 + 左右滑动手势状态机与容器 |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailCommentsAndSwipe.test.tsx` | **154L** | 覆盖滑动阈值/高速轻扫/边界阻尼、键盘左右键与 Esc、点赞/回复展开/去重追加/本地评论构建的单元测试 |

## 2. 核心功能实现（对齐 `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_comments_pane.dart`）

1. **评论区闭环 (`PtiloDetailCommentsPane`)**：
   - 顶栏仅保留 `全部评论 (N)` 标题，返回按钮收拢至底部输入栏左侧胶囊 (`ptilo_comments_bottom_back`)，与原版设计一致；
   - 楼层列表、本地刚发送评论乐观置顶 (`buildLocalCommentEntry`)、子楼层回复展开/收起 (`toggleCommentExpanded` / `onLoadReplies`)、主评论与子回复点赞状态及计数切换 (`toggleCommentLike`)；
   - 完整加载中 (`LoadingIndicator`)、空态、错误重试 (`onRetry`)、分页「加载更多评论」(`onLoadMore`) 与输入发送回调 (`onSendComment`)。
2. **左右滑动手势状态机与容器 (`PtiloDetailSwipeContainer`)**：
   - `resolveSwipeDeltaOutcome`：支持距离阈值 (`thresholdPx=72`) 与速度阈值 (`velocityThreshold=420`) 判定、首尾边界阻尼偏移 (`boundaryResistance=0.32`) 与回弹提示文案（`已经是第一项` / `已经是最后一项`）；
   - `resolveKeyboardNavKey`：`ArrowLeft` / `ArrowRight` 切页与边界提示、`Escape` 返回协同。
3. **主题与组件规范**：全程复用 `nsh-m3` 语义组件与 `useVenireExpressiveTheme()` 动态语义色，零硬编码 `#hex` / `numberOfLines` / `<svg` / `key="index"`。

## 3. 校验结果

- **行数检查**：690L + 154L = 844L，均严格 `<= 1,000` 行。
- **静态规范扫描**：`ZERO_VIOLATIONS`。
- **TypeScript 校验**（`tsc --noEmit -p nsh/workbench/tsconfig.json`，过滤 `PtiloDetailCommentsAndSwipe` 与环境级 `nsh-m3/icons/rounded` paths 噪音）：**`ZERO_R47_TSC_ERRORS`**。

## 4. 阻塞与后续

- `zeron status`：`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`。
- 待 IPC / 宿主机终端恢复后：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire && \
    /Users/glow/.local/bin/nsh test nsh/packages/venire-ui/src/components/detail/PtiloDetailCommentsAndSwipe.test.tsx
  ```
  并采集 Flutter 与 NSH 同尺寸/同主题/同状态截图，运行 `nsh/migration/tools/compare_parity.py` 生成四联图并回填 MAE 与 `Match(<=12)`。

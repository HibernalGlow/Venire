---
id: 20261228-r59_nsh67-wire-noops
from: gemini-nsh67-r59
to: coordinator
task: NSH-67
type: handoff
status: open
created: 2026-12-28 04:25
---

## 摘要

已读取 `nsh/migration/handoffs/20261228-r57_nsh59-noop-hunt.md` 并对 `nsh/packages/venire-ui/src/components/detail/`（排除 `.nsh`、测试文件与 `PtiloDetailSidebarModes.tsx`）完成二次全量扫描：目录内 `onXxx={() => {}}` 空箭头回调、`TODO`/`FIXME` 及 `.catch(() => {})` 均为 0（r57 命中的 3 处 `() => {}` 位于 `quick_review/PtiloQuickReviewPageAdapter.tsx`）；但发现 **148 处**可选透传回调 `onPress={() => props.onXxx?.()}` 在宿主缺省回调时为无反馈死点击，以及 `PtiloNovelExternalOpenAdapter.tsx` 的 `openNovelUrl` 在缺省 `webLauncher` 时静默返回。本轮针对排名前列的 5 个核心文件完成 **10 项真实状态/反馈回调接线**，未修改 `App.tsx`、`PtiloDetailSidebarModes.tsx` 及 `vendor/`，未执行 `git commit`。

## 10 项接线清单

| # | 文件 | 组件 / 位置 | 原问题 | 本轮接线方案 |
| ---: | --- | --- | --- | --- |
| 1 | `ptilo_detail_spatial_dock.tsx` | `PtiloDetailThumbnailDockBar` 页码按钮 | `props.onSelectPage?.(page)` 缺省时点击无响应，`activePage` 静止 | 新增 `localActivePage` signal，支持非受控切页并继续透传 `props.onSelectPage`；补 `testID`/`accessibilityLabel` |
| 2 | `ptilo_detail_spatial_dock.tsx` | `PtiloDetailThumbnailDockBar` 展图/恢复 | `props.onRestoreToFull?.()` 缺省无反馈，单图胶囊右端 `<Chip label="恢复" />` 无 `onPress` | 新增 `handleRestore` 与 `localRestoreCount` 反馈文案，并将 `<Chip label="恢复" />` 接入 `onPress={handleRestore}` |
| 3 | `ptilo_detail_spatial_dock.tsx` | `PtiloDetailQuickStripRow` 拖拽握把与「更多/收起」 | `isExpanded` 为静态布尔，握把 `onToggleExpand?.()` 缺省无反馈，且缺省回调时隐藏展开按钮 | 新增 `localExpanded` signal，`isExpanded()` 兼容受控/非受控；按钮常驻并切换展开/收起状态 |
| 4 | `ptilo_detail_spatial_dock.tsx` | `PtiloDetailQuickStripRow`「作者·推荐」 | `isSideDrawerOpen` 为静态布尔，缺省 `onOpenArtist` 时点击无反应 | 新增 `localSideOpen` signal，`isSideOpen()` 兼容受控/非受控并继续透传 `props.onOpenArtist` |
| 5 | `VenireDetailIdentityActionCard.tsx` | Keep 保留按钮 | 仅调 `props.onToggleKeep?.()`，缺省 `isKept` 时按钮静止无反馈 | 新增 `localKept` signal，`kept()` 兼容受控/非受控；补 `testID="detail-action-keep-btn"` 与动态 `accessibilityLabel` |
| 6 | `VenireDetailIdentityActionCard.tsx` | Download 下载按钮 | 仅调 `props.onDownload?.()`，缺省时无队列状态反馈 | 新增 `localDownloadQueued` signal，缺省回调时切换高亮态与 `accessibilityLabel="已加入下载队列"` |
| 7 | `ptilo_detail_novel_inspector.tsx` | 小说检查器 `+ 关注` Chip | 仅调 `props.onToggleFollow?.()`，缺省时静态无变化 | 新增 `localFollowed` signal，`followed()` 兼容受控/非受控并透传回调 |
| 8 | `ptilo_detail_novel_inspector.tsx` | 小说检查器 `收藏` 按钮 | 仅调 `props.onToggleBookmark?.()`，缺省时收藏态与计数不更新 | 新增 `localBookmarked` signal，`bookmarked()` 与 `bookmarkCount()` 在非受控模式下实时联动 |
| 9 | `PtiloDetailMediaModules.tsx` | `PtiloDetailMediaStage` 缩放 `−` / `100%` / `+` | 仅调 `props.onZoomChange?.(...)`，缺省时按钮无状态变化 | 新增 `localZoom` signal、`effectiveZoom()` 与 `applyZoom()`，受控优先、非受控本地兜底缩放 |
| 10 | `PtiloNovelExternalOpenAdapter.tsx` | `openNovelUrl` 网页外开 | `if (!props.webLauncher) return;` 静默吞掉无反馈，且 `webLauncher` 返回 `false` 无提示 | 补齐缺省 `webLauncher` 与返回 `false` 时的 `onNotify` 错误提示，与 `openPtiloNovelWithSystem`（L204 `未接入 novel.read`）行为一致 |

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/detail/ptilo_detail_spatial_dock.tsx`
- `nsh/packages/venire-ui/src/components/detail/VenireDetailIdentityActionCard.tsx`
- `nsh/packages/venire-ui/src/components/detail/ptilo_detail_novel_inspector.tsx`
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModules.tsx`
- `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx`

## 实测与验收证据

- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status` exit `0`（Engine running pid `47117`，IPC `not listening on 127.0.0.1:27654`）。
- **静态扫面与边界核对**：
  - `git diff --stat -- nsh/packages/venire-ui/src/components/detail/`：`5 files changed, 177 insertions(+), 55 deletions(-)`
  - 确认未修改 `App.tsx`、`PtiloDetailSidebarModes.tsx` 及 `vendor/`；未执行 `git commit`。
  - Python 括号与 `signal` 导入核对通过。
- **单测与截图阻塞（未标 `VERIFIED`）**：
  - 执行 `/Users/glow/.nsh/bin/nsh test packages/venire-ui/src/components/detail/PtiloDetailMediaModules.test.tsx packages/venire-ui/src/components/detail/PtiloImageDetailWiring.test.tsx` 返回 `exit_code: 126`（`Operation not permitted`；当前会话沙盒未挂载 `/Users/glow/.nsh/bin`）。
  - 本轮未采集真实 Flutter vs NSH 四联图（`compare_parity.py`），**不标记 `VERIFIED`**。

## 需要对方处理的事项 / 剩余步骤

- [ ] 在已放行 `/Users/glow/.nsh/bin` 的终端执行：`nsh test packages/venire-ui/src/components/detail/PtiloDetailMediaModules.test.tsx packages/venire-ui/src/components/detail/PtiloImageDetailWiring.test.tsx`
- [ ] 对涉及 UI 的 4 个交互组件补跑真实 Flutter vs NSH 四联图（`compare_parity.py`）后再标 `VERIFIED`
- [ ] 后续轮次可继续推进 `quick_review/PtiloQuickReviewPageAdapter.tsx`（r57 命中的 3 处真·`() => {}`）及 `ptilo_artist_selection_bar.tsx` 等其余可选透传组件

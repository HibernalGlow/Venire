# R44 Handoff — `quick_review/` (7) 与 `web_media/` (4) 全部 11 个 `.gen.tsx` 原地重写

- **任务编号**: `V28-GEN-REWRITE-QR-WEBMEDIA-R44`
- **日期**: 2026-12-28
- **状态**: `STATIC_PASS` + `TSC_PASS`（`npx tsc --noEmit -p nsh/workbench/tsconfig.json` 过滤目标目录与 `BaselineAuditApp` 零报错，退出码 `0`；未跑截图对比，未标记为 `VERIFIED`）
- **边界遵守**: 仅只读查阅 `vendor/ptilo/flutter/lib/`；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`；未执行 `git commit`

## 1. 重写前后指标总表（11/11 文件）

| 文件路径 | 原行数 → 新行数 | `⟦nX⟧` 消除 | `props.scope?.` 消除 | 空 `<View />` 消除 | `key="index"` 消除 | 新文件 `diff` / `hex` |
|---|---:|---:|---:|---:|---:|---|
| `quick_review/ptilo_quick_review_chrome.gen.tsx` | 148 → 420 | 12 → 0 | 35 → 0 | 12 → 0 | 0 → 0 | `(0,0,0)` / `0` |
| `quick_review/ptilo_quick_review_control_dial.gen.tsx` | 37 → 338 | 0 → 0 | 2 → 0 | 5 → 0 | 0 → 0 | `(0,0,0)` / `0` |
| `quick_review/ptilo_quick_review_page.gen.tsx` | 68 → 325 | 2 → 0 | 24 → 0 | 13 → 0 | 0 → 0 | `(0,0,0)` / `0` |
| `quick_review/ptilo_quick_review_page_actions.gen.tsx` | 30 → 183 | 3 → 0 | 11 → 0 | 5 → 0 | 0 → 0 | `(0,0,0)` / `0` |
| `quick_review/ptilo_quick_review_stage.gen.tsx` | 163 → 434 | 12 → 0 | 28 → 0 | 14 → 0 | 1 → 0 | `(0,0,0)` / `0` |
| `quick_review/ptilo_scoped_quick_review.gen.tsx` | 22 → 131 | 0 → 0 | 2 → 0 | 2 → 0 | 0 → 0 | `(0,0,0)` / `0` |
| `quick_review/ptilo_stack_review_playground_pane.gen.tsx` | 134 → 275 | 16 → 0 | 24 → 0 | 9 → 0 | 1 → 0 | `(0,0,0)` / `0` |
| `web_media/ptilo_browser_bubble.gen.tsx` | 23 → 229 | 0 → 0 | 4 → 0 | 4 → 0 | 0 → 0 | `(0,0,0)` / `0` |
| `web_media/ptilo_browser_tab_view.gen.tsx` | 11 → 139 | 0 → 0 | 2 → 0 | 1 → 0 | 0 → 0 | `(0,0,0)` / `0` |
| `web_media/ptilo_web_media_browser.gen.tsx` | 37 → 206 | 3 → 0 | 3 → 0 | 3 → 0 | 0 → 0 | `(0,0,0)` / `0` |
| `web_media/ptilo_web_media_models.gen.tsx` | 29 → 177 | 4 → 0 | 8 → 0 | 1 → 0 | 2 → 0 | `(0,0,0)` / `0` |
| **合计** | **702 → 2,857** | **52 → 0** | **143 → 0** | **69 → 0** | **4 → 0** | 全部归零 / 全部 ≤ 434 行 |

## 2. 关键功能还原点

- **`quick_review/`（7 个）**：
  - `chrome`：还原 Expressive 顶栏（返回键/徽标、标题、已回顾计数胶囊、进度条、动作条）+ 开始回顾卡片（来源标签、类型/批次/已读指标胶囊、错误横幅、开始/设置/返回上一批操作）。
  - `control_dial`：接入 `ptilo_quick_review_models.ts` 的 `DEFAULT_QUICK_REVIEW_CONTROL_CONFIG`、`isQuickReviewDialActionAvailable`、`resolveQuickReviewDialPlacement` 等纯逻辑，还原 5 槽位轮盘、自定义卡片与统一设置面板（视图切换、自动下一批/自动开批、停靠位置与手势绑定）。
  - `page` & `page_actions`：完整编排顶栏、开始卡片、信息流/瀑布流/网格/卡片栈视图切换、结束批次确认弹窗、选项面板与轮盘分发；所有回调均为强类型可选 props。
  - `stage`：还原卡片栈状态（`collapsed`/`dragging`/`expanded`/`settlingReturn`）、撤销历史栈、拖拽阈值指示胶囊、多卡展开空间与底部操作条。
  - `scoped_quick_review`：还原限定范围回顾路由视图（标题、篇数徽标、关闭/详情回调与 `renderBody` 插槽）。
  - `stack_review_playground_pane`：还原卡片栈交互原型实验室（切卡/撤销/展开/重置/收藏与默认模式开关），移除硬编码旧绿与纯黑渐变，全面改用动态 `ColorScheme` 语义色。
- **`web_media/`（4 个）**：
  - `ptilo_browser_bubble`：复用 `isValidPtiloBrowserInitialUrl` 拦截非法/含凭据 URL，支持浮窗/全屏/紧凑全屏快捷控制、`active`/`sending` 守卫与 `releaseSourceHeaders()` 瞬时请求头释放、下载状态提示胶囊。
  - `ptilo_browser_tab_view`：还原首次激活才挂载、切换标签后保活的懒加载逻辑与 URL 安全守卫。
  - `ptilo_web_media_browser`：还原不可用适配器降级卡片（重试/返回回调）与带 AppBar/地址徽标的浏览器页面脚手架。
  - `ptilo_web_media_models`：还原不可转交媒体项拦截对话框，使用函数键 `<Each key={(item, idx) => ...}>` 与 `item.localizedRejectionReason()` 逐项展示媒体类型徽标与原因。
- **向后兼容**：全部原有 `export function Tree_...` 导出名保留且 props 均为可选，已确认 `nsh/migration/ptilo_ast/lanes/G/BaselineAuditApp.tsx` 3 处引用零报错。

## 3. 校验命令与结果

- **Zeron 状态**: `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`，`Engine: running (pid 47117)`
- **TypeScript 校验**:
  ```bash
  npx tsc --noEmit -p nsh/workbench/tsconfig.json 2>&1 | grep -E "(quick_review|web_media|BaselineAuditApp)" || echo "ZERO_TS_ERRORS_IN_TARGET_FILES"
  ```
  结果：`exit 0`，`ZERO_TS_ERRORS_IN_TARGET_FILES`
- **静态扫描**: 11/11 文件均满足 `ph=0`、`bulk_emit.py=0`、`props.scope?.=0`、空 `<View />=0`、`key="index"=0`、`hex=0`、`diff=(0,0,0)`、`lex=(0,0)`、行数 `<= 434`。

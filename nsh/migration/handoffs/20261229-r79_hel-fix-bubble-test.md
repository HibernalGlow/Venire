---
id: 20261229-r79_hel-fix-bubble-test
from: hel-r79
to: coordinator
task: V29-R79-HEL-FIX-BUBBLE-TEST
type: handoff
status: open
created: 2026-12-29 07:05
---

## 摘要

修复 `nsh/workbench/VenireBubbleInlineEntryMotion.test.tsx` 第 126–129 行 `VenireBubbleInlineEntry onPress and onKeyDown trigger contract audit (read-only)` 中因 regex 未匹配 NSH 编译产物格式导致的 `expected 0 to be greater than or equal to 2` 失败。仅改动该测试文件，未改动 `VenireBubbleInlineEntry.tsx`，也未执行 `git commit`。

## 根因与修复

- **真实源码 (`nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`)**：
  - 展开态行：`onPress` (第 160 行) 与 `onKeyDown` (第 163 行)
  - 展开态关闭按钮：`onPress` (第 232 行)
  - 折叠态项：`onPress` (第 249 行) 与 `onKeyDown` (第 252 行)
  - 共计 **3 处 `onPress`**、**2 处 `onKeyDown`**。
- **失败原因**：NSH 编译器将 JSX 事件属性编译为 `prop(node, "onPress", ...)` 与 `prop(node, "onKeyDown", ...)`（已由 `nsh/workbench/.nsh/out/bundle.js` 中 `function VenireBubbleInlineEntry` 的 `prop(__nsh_hv1, "onPress", ...)` / `prop(__nsh_hv5, "onPress", ...)` 证实）。原测试 regex 仅匹配 `onPress:` / `onPress\s*=` 与 `onKeyDown:` / `onKeyDown\s*=`，导致对 `VenireBubbleInlineEntry.toString()` 匹配数为 `0`。
- **修复**：将断言 regex 更新为兼容 NSH 编译产物 `prop(..., "on*")` 与原始 TSX/对象字面量写法：
  - `src.match(/prop\([^,]+,\s*"onPress"\s*,|onPress\s*[:=]/g) ?? []`
  - `src.match(/prop\([^,]+,\s*"onKeyDown"\s*,|onKeyDown\s*[:=]/g) ?? []`

## 实测与验收证据

- OpenSpec / DESIGN 核对：仅修改只读契约审计测试正则，未改变组件行为与既有 R75 §2 P2 `keyDownEnterCallsTriggerSelect === false` 断言。
- 4-Panel Parity：`N/A`（仅测试文件正则修复，无 UI 变更）。
- Motion Keyframe Filmstrip：`N/A`（无动画变更）。
- 测试命令与结果：
  - Python 正则核对：
    - `VenireBubbleInlineEntry.tsx` 源码：`onPress` = **3**、`onKeyDown` = **2**（均 `>= 2`）。
    - 旧缓存 `workbench/.nsh/out/bundle.js`（2026-12-28 14:18 构建，早于 `onKeyDown` 合入）：`onPress` = **3**（证实 `prop(__nsh_hv*, "onPress", ...)` 命中）。
  - Zeron 状态：`/Users/glow/.local/zeron-cli/zeron status` 返回 `Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
  - 宿主 `nsh test`：**待宿主复跑**（当前沙箱对 `/Users/glow/.nsh/bin/nsh` 返回 `Operation not permitted` / exit 126，已按任务要求完成其余可跑项并注明）。
    - 待宿主复跑命令：`cd /Users/glow/Base/Code/Freya/Venire/nsh && /Users/glow/.nsh/bin/nsh test VenireBubbleInlineEntryMotion.test.tsx`

## 涉及改动文件

- `nsh/workbench/VenireBubbleInlineEntryMotion.test.tsx`（仅修改第 125–129 行注释与正则）
- `nsh/migration/handoffs/20261229-r79_hel-fix-bubble-test.md`（新建 handoff）

（注：`git status` 中原有的 `VenireBubbleInlineEntry.tsx` 改动非本任务所做，本任务未编辑该文件。）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主复跑 `cd /Users/glow/Base/Code/Freya/Venire/nsh && /Users/glow/.nsh/bin/nsh test VenireBubbleInlineEntryMotion.test.tsx` 确认通过。

---
id: 20261229-r79_hel-fix-dl-panel
from: hel-r79
to: coordinator
task: V29-R79-HEL-FIX-DL-PANEL
type: handoff
status: open
created: 2026-12-29 07:13
---

## 摘要

修复宿主 `nsh check --offline` 检出的 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx` 中 **80 条 TS 报错**。仅改动 `ptilo_download_storage_panel.tsx`（654 行），未改动 `ptilo_download_storage_tiles.tsx`、`vendor/`、`App.tsx` 或任何共享热点（`theme.json`、`venire-ui/src/index.ts`、`ledger/`），未执行 `git commit`，未写 `done_queue.jsonl`。

## 根因与修复

1. **`nsh` 未导出 `Each` / `Pressable` / `Show`**
   - 核对同仓 `components/settings/`、`components/detail/` 现成 TSX 写法及 `nsh/workbench/.nsh/types/nsh/types.d.ts` 后确认：`ViewProps` 继承 `CommonProps` / `HostProps` 并支持 `role="button"`、`accessibilityState={{ disabled }}` 与 `onPress`。
   - 将导入从 `import { Each, Pressable, Show, signal, Text, View } from "nsh"` 改为 `import { signal, Text, View, type JSX } from "nsh"`。
   - 全部 `<Each>` 替换为 `.map(...)`。
   - 全部 `<Show>` 替换为 JSX 三元表达式（`cond ? (...) : null` 或 fallback 三元）。
   - 全部 `<Pressable>` 替换为 `<View role="button" accessibilityState={{ disabled: ... }} onPress={() => { if (!...) ... }}>`，并在 `onPress` 内保留禁用保护与透明度降暗。

2. **`VenireExpressiveThemeState` 无 `.scheme` 属性**
   - 核对 `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx`（`VenireResolvedColors` 定义）后，将所有 `theme().scheme.*` 替换为 `theme().colors.*`。
   - 对 `VenireResolvedColors` 中缺失的 4 个颜色角色按 `settings_tokens.ts` 对齐回退：
     - `errorContainer`: `() => (theme().isDark ? "#93000A" : "#FFDAD6")`
     - `onErrorContainer`: `() => (theme().isDark ? "#FFDAD6" : "#410002")`
     - `inverseSurface`: `() => (theme().isDark ? "#E2E3D8" : "#2E312A")`
     - `inversePrimary`: `theme().colors.primary`
   - `inverseOnSurface` 已存在于 `VenireResolvedColors`，直接使用 `theme().colors.inverseOnSurface`。

3. **`style` 不接受返回对象的函数 `() => ({ ... })`**
   - 将所有 `style={() => ({ ... })}` 改为直接对象 `style={{ ... }}`。
   - 保留 `DownloadGlyph` 的 `color={() => theme().colors.*}`（`DownloadGlyph.tsx` 明确接受 `string | (() => string)`）。

4. **`nsh-m3 0.3.3` `Card` / `Badge` 颜色角色类型对齐**
   - 核对 `nsh/workbench/.nsh/types/nsh-m3.d.ts`：`CardProps.containerColor`、`BadgeProps.containerColor`、`BadgeProps.contentColor` 均仅接受 `ColorRole | null`。
   - 将 `Card` 的 `containerColor` 改为字面量 `"surfaceContainerLow"`，`Badge` 的 `containerColor` / `contentColor` 改为 `"surfaceContainerHigh"` / `"onSurfaceVariant"`。

## 实测与验收证据

- OpenSpec / DESIGN 核对：保持既有组件交互与视觉层级，仅修复 TSX/类型契约以匹配 `nsh` 与 `nsh-m3 0.3.3` `.d.ts`。
- 4-Panel Parity：`N/A`（类型与 API 适配修复，待宿主构建后按需验收）。
- Motion Keyframe Filmstrip：`N/A`（无动画变更）。
- 静态扫描与命令结果：
  - Python 静态扫描（`ptilo_download_storage_panel.tsx`，共 **654** 行）：
    - `Each`: **0**
    - `Pressable`: **0**
    - `Show`: **0**
    - `theme().scheme`: **0**
    - `style={() =>`: **0**
    - `containerColor={`: **0**
    - `contentColor={`: **0**
  - Zeron 状态：`/Users/glow/.local/zeron-cli/zeron status` 返回 `Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`、`Mode: synced`。
  - 宿主 `nsh check --offline`：**待宿主复跑**（当前沙箱对 `/Users/glow/.nsh/bin/nsh` 返回 `Operation not permitted`，已按任务要求完成其余可跑项并注明）。
    - 待宿主复跑命令：`cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/.nsh/bin/nsh check --offline`

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx`（654 行，已修复上述 TS/NSH API 问题）
- `nsh/migration/handoffs/20261229-r79_hel-fix-dl-panel.md`（新建 handoff）

（注：`git status` 中 `ptilo_download_storage_tiles.tsx` 原有的 `M` 状态非本任务所做，本任务未编辑该文件。）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主复跑 `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/.nsh/bin/nsh check --offline` 确认 `ptilo_download_storage_panel.tsx` 80 条 TS 报错已清零。

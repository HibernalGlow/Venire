# [V28-DETAIL-R2-DEEP] 工具栏实时排序接线 + 侧栏宽度切换 + 回归断言补齐

- **任务编号**：`V28-DETAIL-R2-DEEP`
- **角色**：`group-page-me` → `coordinator`
- **状态**：`PARTIAL`（代码改造与回归断言已落盘；因当前 shell 沙箱禁止直接调用 `~/.cargo/bin/cargo`，`nsh check/test --offline` 待宿主环境复跑）
- **边界核查**：仅修改 `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx` 与 `nsh/workbench/DetailParityShowcase.test.tsx` 并追加本 handoff；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

---

## 一、`PtiloImageDetailPage.tsx` 最小接线与精确行号
1. **接通 `toolbarActions` 上移/下移排序与实时渲染**：
   - 核查结论：上轮仅实现显隐 `Chip` 切换（`toggleToolbarAction`），**尚未**实现排序上移/下移与顶部工具栏按顺序渲染。
   - **已补齐**（并移除已不使用的 `isToolbarActionVisible` 避免警告）：
     - `moveToolbarAction(id, delta)`：上移/下移并写回 `globalZone.toolbarActions`（约 L263）。
     - Inspector 内「工具栏排序与显隐」卡片：为每项提供上移/下移/显隐 `IconButton`（约 L568）。
     - 顶部 `detail-toolbar`：改为按 `activeZone().toolbarActions.filter((r) => r.visible)` 实时顺序渲染（约 L915），并支持 `customize` / `layout` / `close` / `pin` / `bubble` / `danmaku` 全部 6 个动作。
2. **补齐桌面端 `sideDrawer` 宽度/形态切换**：
   - Inspector 自定义面板内新增 `ButtonGroup`（`桌面检视 (340)` ↔ `横屏分栏 (320)`），约 L511。
3. **空评论显式空态核查**：
   - `renderCommentsList()` 在 `comments.length === 0` 时渲染「暂无评论」占位卡片（约 L436）。

---

## 二、`DetailParityShowcase.test.tsx` 新增回归断言
保留原有 `DetailParityShowcase matches real VenireBentoDetailSurface Dark/Light/Wide` 用例不变，新增 2 个测试：
1. `DetailCustomizerPreviewShowcase verifies sideDrawer visibility/width toggle and mobile ControlDial`：
   - 验证桌面 `Inspector 340px` → 切换 `横屏分栏 (320)` → 断言 `Inspector 320px`
   - 验证 `收起侧栏` → `打开侧栏` 显隐切换
   - 验证切换至 `移动转盘`（`Dial R92`）及 `右下转盘` 交互（`转盘位置 → dial_bottom_right`）
2. `detail_customizer_contract preserves toolbarActions reordering and empty comments fallback`：
   - 验证 `toolbarActions` 自定义顺序（`customize -> layout -> bubble(hidden)`）在 `resolvePtiloDetailZone` 与 `encode/decode` round-trip 后保持不变。

---

## 三、命令与退出码
- `python3` 接通 `PtiloImageDetailPage.tsx` 工具栏排序与侧栏宽度切换 + 括号平衡校验：**exit 0**
- `python3` 移除未使用 `isToolbarActionVisible`：**exit 0**
- `client:write_to_file` 更新 `DetailParityShowcase.test.tsx`：**success**
- 未在本沙箱重复跑 `nsh check/test --offline`（已知沙箱限制：`error run cargo metadata: No such file or directory (os error 2)`），交由宿主复跑：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless DetailParityShowcase.test.tsx
  ```

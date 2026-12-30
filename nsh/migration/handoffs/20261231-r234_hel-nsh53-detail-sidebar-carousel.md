---
id: 20261231-r234_hel-nsh53-detail-sidebar-carousel
from: group-hel-nsh53-r234
to: coordinator
task: NSH-53
type: handoff
status: open
created: 2026-12-31 08:15
tag: V29-R234-HEL-NSH53
---

## 摘要

承接 `V29-R234-HEL-NSH53`，核对 `NSH-53` 详情侧边栏常驻全形态、全局轮播图、横纵图自适应响应式与返回/互动细节闭环，并在独立组件目录补齐两处明确缺失的原生手势/滚轮/键盘事件绑定。**未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。**

因当前沙盒拦截 `/Users/glow/.cargo/bin/`（`Operation not permitted`）导致 `nsh test` 报 `error run cargo metadata: No such file or directory`，且 Zeron IPC 未监听 `127.0.0.1:27654`，**本轮未标为 `VERIFIED`**，保持 `In Progress`。

## 已核对的现状与本轮代码修复

### 1. 本轮实际修改（仅独立组件目录）

- **`nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarousel.tsx`**（`642` 行，`<= 1000`，`hex=0`）
  - 新增 `handleWheel`（支持水平/垂直滚轮翻页，含 `220ms` 防抖避免触控板惯性连跳）与 `handleDragCancel`，并为 `handleDragStart` / `handleDragEnd` 增加 `Number.isFinite` 校验。
  - 在主舞台 `<View>` 上补齐 `onWheel`、`onTouchStart`、`onTouchEnd`、`onTouchCancel`、`onPressDown`、`onPressUp` 绑定，接通此前已定义但未挂接的左右滑动手势。
- **`nsh/packages/venire-ui/src/components/detail/PtiloDetailCommentsAndSwipe.tsx`**（`502` 行，`<= 1000`，`hex=0`）
  - 从 `PtiloDetailCommentsParts` 引入 `resolveKeyboardNavKey`。
  - 在 `PtiloDetailSwipeContainer` 补齐 `dragStartX`、`handleDragStart`、`handleDragEnd`、`handleDragCancel`、`handleKeyDown`，并将 `onKeyDown` 绑定至容器根 `<View>`、`onTouchStart` / `onTouchEnd` / `onTouchCancel` / `onPressDown` / `onPressUp` 绑定至滑动舞台 `<View>`。

### 2. 其余模块核对结论（未改动）

- **`PtiloDetailSidebarResizeHandle.tsx`**（`576` 行，`hex=0`）：较 `r81` 审计时已拆分独立并补齐 `onTouchStart` / `onTouchMove` / `onTouchEnd` / `onTouchCancel` 与 `onMouseMove` / `onMouseUp` / `onMouseLeave` 拖拽调宽（`PtiloFloatingDragHeader` 亦已绑定拖拽事件）。
- **`PtiloDetailSidebarModes.tsx`**（`461` 行，`hex=0`）：已由原 `933` 行拆分至合规范围。
- **`PtiloResponsiveMediaStage.tsx`**（`179` 行，`hex=0`）：纯布局与舞台容器就位。
- **`VenireFloatingBackButton.tsx`**（`246` 行，`hex=0`）：桌面悬浮返回按钮就位。

## 实测命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `exit_code: 0`（`nsh 0.11.1 (9b9260c)`）
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline packages/venire-ui/src/components/carousel/VenireGlobalCarousel.test.tsx`（cwd: `Venire/nsh`）→ `exit_code: 1`（`no app around it (an App.tsx or nsh.json)`）
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh53DetailCarouselContract.test.ts`（cwd: `Venire/nsh/workbench`）→ `exit_code: 1`（`error run cargo metadata: No such file or directory (os error 2)`）
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PredictiveBackShowcase.test.tsx`（cwd: `Venire/nsh/workbench`）→ `exit_code: 1`（`error run cargo metadata: No such file or directory (os error 2)`）
- 沙盒定位：`ls -la /Users/glow/.cargo/bin/` → `Operation not permitted`（`PATH` 内仅有 managed python3，无 `cargo` / `rustc` / `uv` / `bun` / `node`）。
- 静态卫生检查（local managed `python3`）→ `exit_code: 0`：
  - `VenireGlobalCarousel.tsx`: `lines=642 (<=1000:True) hex=0 events={'onTouchStart': 1, 'onTouchEnd': 1, 'onWheel': 1, 'onKeyDown': 1, 'onPressDown': 1, 'onPressUp': 1}`
  - `PtiloDetailCommentsAndSwipe.tsx`: `lines=502 (<=1000:True) hex=0 events={'onTouchStart': 1, 'onTouchEnd': 1, 'onWheel': 0, 'onKeyDown': 1, 'onPressDown': 1, 'onPressUp': 1}`
  - `PtiloDetailSidebarModes.tsx`: `lines=461 (<=1000:True) hex=0`
  - `PtiloDetailSidebarResizeHandle.tsx`: `lines=576 (<=1000:True) hex=0`
  - `PtiloResponsiveMediaStage.tsx`: `lines=179 (<=1000:True) hex=0`
  - `VenireFloatingBackButton.tsx`: `lines=246 (<=1000:True) hex=0`

## 待宿主闭环（剩余步骤）

1. 在具备 `~/.cargo/bin` 读取权限及 Zeron IPC 监听的宿主终端复跑：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh53DetailCarouselContract.test.ts`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PredictiveBackShowcase.test.tsx`
2. 使用真实 Flutter 桌面基线（`nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-{center,dockedLeft,dockedRight,floatingLeft,floatingRight,comments,customize}.png`）与移动端基线（`.../mobile/detail-{comments,ranking}.png`）补采新 NSH 截图并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图，核验 `MAE` 与 `Match(<=12)` 后再评估是否标记 `VERIFIED`。
3. 共享热点文件接线（留由 `coordinator` 统一处理）：`App.tsx` 传入 `viewportHeight`、`sidebarWidth`、`floatingPosition`、`moduleOrderJson`、`onSelectArtworkId`、`onSaveModuleOrderJson`；`DesktopDetailSidebarHost.tsx` 透传 `moduleOrder` 与评论回调，并评估接入 `PtiloResponsiveMediaStage` 与 `VenireFloatingBackButton`。

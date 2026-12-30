# V29-R194-HEL-REAL-BUBBLES-SHOT 回执（含真实交互闭环）

- **任务**：NSH-11 真实弹窗真截图返工（`group_b_bubbles_real`）
- **原因**：原 `BubblesRealParity.tsx` 为硬编码 `RealLeftRailCanvas`，未挂载真实组件；首版 `RealBubblesPopover.tsx` 的部分回调为空实现，已补齐真实状态与交互闭环。
- **已完成改动**（未触碰任何禁改文件 / 共享热点）：
  1. `nsh/migration/screenshots/group_b_bubbles_real/nsh.json`：补齐 `"dependencies": { "nsh-m3": "0.3.3" }`
  2. `nsh/migration/screenshots/group_b_bubbles_real/nsh.lock`：复用 `group_c_topbar_real/nsh.lock` 供 `--offline` 解析
  3. `nsh/migration/screenshots/group_b_bubbles_real/RealBubblesPopover.tsx`：直接挂载真实 `VenireWorkspaceSwitcherPopover` + `VenireExpressiveThemeProvider`，并将全部回调接入真实响应式状态：
     - `onSelectWorkspace`：切换当前工作空间并联动舞台标题、副标题与徽章
     - `onToggleFullscreen`：切换全屏模式（隐藏/显示 70px 侧栏并调整锚点）
     - `onManageWorkspaces`：打开管理面板，支持置顶/取消置顶与 `+ 新建工作空间`（写入 `workspaces` signal 并自动切换）
     - `onDismiss` / `id="open-switcher"`：关闭与重开弹窗
     - `id="toggle-theme"`：切换 Dark/Light 双态
  4. `nsh/migration/screenshots/group_b_bubbles_real/RealBubblesPopover.test.tsx`：1920×1209 断言切换空间、全屏切换、新建工作空间、关闭/重开弹窗 4 条真实交互路径，并截取 `nsh/real_bubbles_popover_dark.png` 与 `nsh/real_bubbles_popover_light.png`
- **执行与状态**：
  - 使用工具：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos RealBubblesPopover.test.tsx`
  - 环境变量：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1`
  - 后台任务 ID：`cmd-9c7cdbf06f60@bfbf4bcc-56ab-4202-afb8-864f86446650`（仍在宿主 `glow-air` 编译 `nsh-m3` 依赖，已确认 `rustc` 正在编译 `usvg` / `harfrust` / `nsh-package` 等 crate，未死锁；受并行 `task nsh NSH_TARGET=gpui` 与 `CARGO_BUILD_JOBS=1` 拖慢，两张 PNG 尚未落盘）
  - 注意：`cmd-9c7cdbf06f60` 启动于交互补齐前，待其完成 `nsh-m3` 编译缓存后，需重跑一次 `RealBubblesPopover.test.tsx` 以验证新增的 4 条交互断言并覆盖出图。
- **合规自检**：
  - 未修改 `BubblesRealParity.tsx`、`App.tsx`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`
  - 未使用 `numberOfLines`/`accessibilityRole`/`errorContainer`/`outline`/`key`

---
id: 20270101-r239x_hel-nsh53-detail-sidebar
from: group-hel-nsh53-r239x
to: coordinator
task: NSH-53
type: handoff
status: open
created: 2027-01-01 11:28
tag: V29-R239X-HEL-FEAT-DETAIL-SIDEBAR
---

## 摘要

承接 `V29-R239X-HEL-FEAT-DETAIL-SIDEBAR`（`NSH-53`：详情侧边栏常驻全形态复原、全局轮播图、横纵图自适应响应式与返回/互动细节闭环）。本轮在独立隔离目录 `nsh/migration/screenshots/r239x_hel_nsh53_detail/` 复用零依赖 harness，修复因近期 `VenireExpressiveCarousel.tsx` 接入 `nsh-m3` 导致的 `Carousel` / `CarouselItem` 缺失导出，**离线实跑通过全部 13/13 `Nsh53ContractRunner.test.ts` 契约测试**；完成 13 个核心文件静态卫生与原生手势/滚轮/键盘事件绑定核验，确认真实 Flutter 基线尺寸。

遵守 `AGENTS.md` 桌面隔离约束（且 `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`），未在用户桌面启动 `nsh-macos-host` GUI 采图，**未伪造截图，未生成四联对照图，状态保持 `In Progress`（未标 `VERIFIED`）**。未修改任何共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未覆盖 `r237q` 或并行产物，未执行 `git commit`。

## 本轮新增/变更文件

- 新建独立目录：`nsh/migration/screenshots/r239x_hel_nsh53_detail/`（隔离复制自 `r237q_hel_nsh53_detail/`，未修改原 `r237q` 目录）
  - `nsh-m3.shim.tsx`（`519` 行）：补齐 `Carousel` 与 `CarouselItem` 导出以匹配 `VenireExpressiveCarousel.tsx` 的最新 `nsh-m3` 引用。
  - `App.tsx`、`Nsh53ContractRunner.test.ts`、`Nsh53DetailParity.test.tsx`、`Nsh53DetailParity.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`nsh.json`
  - `nsh/`、`compare/` 空输出目录（待隔离宿主采图写入）
- 追加独立交接：`nsh/migration/handoffs/20270101-r239x_hel-nsh53-detail-sidebar.md`

## 实测命令与退出码

| 命令 | 退出码 | 结果 / 摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline Nsh53ContractRunner.test.ts`（cwd: `r237q_hel_nsh53_detail`） | `1` | `[MISSING_EXPORT] "Carousel" / "CarouselItem" is not exported by "../../nsh-m3.shim.tsx"` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline Nsh53ContractRunner.test.ts`（cwd: `r239x_hel_nsh53_detail`） | `0` | **13 passed, 0 failed (445ms)** |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --offline --locked --manifest-path core/venire_state_core/Cargo.toml --lib detail_gesture` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙盒 rustup 限制） |
| 静态卫生审计（`<=1000` 行、`hex=0`） | `0` | 全部 13/13 文件通过 |
| 事件绑定核查 | `0` | `VenireGlobalCarousel.tsx`、`PtiloDetailCommentsAndSwipe.tsx`、`PtiloDetailSidebarResizeHandle.tsx` 手势/滚轮/键盘事件均完整挂接 |
| Flutter 基线 IHDR 尺寸核验 | `0` | 桌面 12 张均为 `1920x1209`，移动 2 张（`detail-comments.png`、`detail-ranking.png`）均为 `585x1209` |
| `python3 -c "import PIL; print('PIL:', PIL.__version__)"` | `0` | `PIL: 13.0.0`（支持直接生成四联图） |

## 静态卫生与事件绑定明细

- `VenireGlobalCarousel.tsx`: `922` 行, `hex=0`, events=`{'onTouchStart': 1, 'onTouchEnd': 1, 'onTouchCancel': 1, 'onWheel': 1, 'onKeyDown': 1, 'onPressDown': 1, 'onPressUp': 1}`
- `VenireExpressiveCarousel.tsx`: `364` 行, `hex=0`
- `PtiloDetailSidebarModes.tsx`: `433` 行, `hex=0`
- `PtiloDetailSidebarTabsAndOrder.tsx`: `595` 行, `hex=0`
- `PtiloDetailSidebarResizeHandle.tsx`: `575` 行, `hex=0`, events=`{'onTouchStart': 2, 'onTouchMove': 2, 'onTouchEnd': 2, 'onTouchCancel': 2, 'onPressDown': 1, 'onPressUp': 1, 'onMouseMove': 1, 'onMouseUp': 1, 'onMouseLeave': 1}`
- `PtiloDetailSidebarModeSwitcher.tsx`: `210` 行, `hex=0`
- `PtiloResponsiveMediaLayout.ts`: `546` 行, `hex=0`
- `PtiloResponsiveMediaStage.tsx`: `178` 行, `hex=0`
- `PtiloDetailTagGroups.tsx`: `383` 行, `hex=0`
- `PtiloDetailTagGroupsParts.tsx`: `569` 行, `hex=0`
- `PtiloDetailCommentsAndSwipe.tsx`: `421` 行, `hex=0`, events=`{'onTouchStart': 1, 'onTouchEnd': 1, 'onTouchCancel': 1, 'onKeyDown': 1, 'onPressDown': 1, 'onPressUp': 1}`
- `PtiloDetailCommentsParts.tsx`: `451` 行, `hex=0`
- `VenireFloatingBackButton.tsx`: `245` 行, `hex=0`

## 未验证项与剩余步骤（隔离宿主执行）

1. **采图与四联图（阻塞原因：AGENTS.md 桌面隔离约束 + Zeron IPC 未监听 `127.0.0.1:27654`）**：
   - 未产出 NSH 原图、`compare_parity.py` 四联图、`MAE` 及 `Match(<=12)`。
   - 在隔离 GUI 宿主终端直跑现成 harness：
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r239x_hel_nsh53_detail
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh53DetailParity.test.tsx
```
   - 生成四联对照图并记录 `MAE` / `Match(<=12)`：
```bash
cd /Users/glow/Base/Code/Freya/Venire
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png \
  nsh/migration/screenshots/r239x_hel_nsh53_detail/nsh/desktop_dockedRight_1920x1209.png \
  nsh/migration/screenshots/r239x_hel_nsh53_detail/compare/desktop_dockedRight_4panel.png \
  "NSH-53 Detail dockedRight 1920x1209"
```
   （对其余 `dockedLeft`、`center`、`floatingRight`/`fullFloating` 与移动端 `585x1209` 基线同理执行；当前缺移动端侧栏基线如 `detail-dockedRight.png`。）
2. **Rust 核心单测复跑（非沙盒环境）**：
```bash
cd /Users/glow/Base/Code/Freya/Venire
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --offline --locked --manifest-path core/venire_state_core/Cargo.toml --lib detail_gesture
```
3. **共享热点接线（由 `coordinator` 统一合入）**：按 `r234` 交接清单处理 `App.tsx` 与 `DesktopDetailSidebarHost.tsx` 的属性透传与挂载评估。

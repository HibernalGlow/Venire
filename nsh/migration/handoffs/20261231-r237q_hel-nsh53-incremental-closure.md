---
id: 20261231-r237q_hel-nsh53-incremental-closure
from: group-hel-nsh53-r237q
to: coordinator
task: NSH-53
type: handoff
status: open
created: 2026-12-31 09:05
tag: V29-R237Q-HEL-NSH-53
---

## 摘要

承接 `V29-R237Q-HEL-NSH-53`（`NSH-53`：详情侧边栏常驻全形态复原、全局轮播图、横纵图自适应响应式与返回/互动细节闭环），严格避让并行运行中的 `NSH-80` 握把/顶栏裁切文件（未修改 `PtiloDetailSidebarResizeHandle.tsx`、`PtiloDetailSidebarModeSwitcher.tsx`、`DesktopDetailSidebarHost.tsx`、`DesktopDetailSidebarHostParts.tsx`），未修改任何共享热点（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未执行 `git commit`。

本轮新建独立零依赖截图/契约 Harness（`nsh/migration/screenshots/r237q_hel_nsh53_detail/`），**离线实跑通过全部 13/13 `Nsh53DetailCarouselContract.test.ts` 纯契约断言**；因沙盒 macOS GUI 通道阻断 `nsh-macos-host`（`com.apple.hiservices-xpcservice` Connection invalid / `IORegisterForSystemPower failed`），真实 NSH 截图与四联图未产出，**状态保持 `In Progress`，未宣称 `VERIFIED`**。

## 已有交接与文件范围核对

- 已核对 `backlog/tasks/nsh-53 - 详情侧边栏常驻全形态复原-全局轮播图-横纵图自适应响应式与返回互动细节闭环.md`、`backlog/tasks/nsh-80 - 视觉对照修复-详情右停靠侧栏握把失效顶栏裁切与徽标遮挡.md`、`20261231-r234_hel-nsh53-detail-sidebar-carousel.md`、`20261231-r237m_hel-nsh80-incremental-closure.md`。
- `git status -s` 对 NSH-53 作用域目录仅见既有无关改动 `M nsh/packages/venire-ui/src/components/detail/translation/translation_theme_and_credentials.test.tsx`，其余 NSH-53 源码干净。
- 静态卫生检查（`<=1000` 行且 `hex=0` 全部通过）：
  - `VenireGlobalCarousel.tsx`: `641` 行, `hex=0`
  - `PtiloDetailSidebarModes.tsx`: `460` 行, `hex=0`
  - `PtiloDetailSidebarTabsAndOrder.tsx`: `620` 行, `hex=0`
  - `PtiloResponsiveMediaLayout.ts`: `546` 行, `hex=0`
  - `PtiloResponsiveMediaStage.tsx`: `178` 行, `hex=0`
  - `PtiloDetailTagGroups.tsx`: `328` 行, `hex=0`
  - `PtiloDetailTagGroupsParts.tsx`: `564` 行, `hex=0`
  - `PtiloDetailCommentsAndSwipe.tsx`: `501` 行, `hex=0`
  - `PtiloDetailCommentsParts.tsx`: `451` 行, `hex=0`
  - `VenireFloatingBackButton.tsx`: `245` 行, `hex=0`

## 本轮新增隔离 Harness 产物

目录：`nsh/migration/screenshots/r237q_hel_nsh53_detail/`
- `nsh.json`（零原生依赖，通过 `resolve.alias` 指向本地 `nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`）
- `nsh-m3.shim.tsx`（复制自 `group_recommend_shell_real/` 并补齐 `LinearProgressIndicator` export）
- `nsh-m3-icons.shim.ts` / `venire-ptilo-native.mock.ts`
- `App.tsx` / `Nsh53DetailParity.tsx`（真实挂载 `VenireExpressiveThemeProvider`、`PtiloDetailSidebarModes`、`PtiloResponsiveMediaStage`、`PtiloDetailSidebarTabStrip`、`PtiloDetailModuleOrderCustomizer`、`VenireGlobalCarousel`、`VenireFloatingBackButton`）
- `Nsh53DetailParity.test.tsx`（桌面 `1920×1209` 四形态 + 移动 `585×1209` 窄屏回退）
- `Nsh53ContractRunner.test.ts`（直接引入 `../../../workbench/Nsh53DetailCarouselContract.test`）

## 实测命令与退出码

| 命令 | 退出码 | 结果 / 错误摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654`，已登录 `synced` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`（非 Zeron 会话无法直接调 `tool call run_command`） |
| `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target .../nsh test --target macos --offline Nsh53DetailCarouselContract.test.ts`（cwd: `nsh/workbench`） | `1` | `failed to get local-adjust-core`：offline 模式下缺 `https://github.com/HibernalGlow/Wulfperl.git?rev=2d118cf2892e62827286b87d1dd62088c47104da` 检出 |
| 同环境 `.../nsh test --target macos --offline Nsh53ContractRunner.test.ts`（cwd: `nsh/migration/screenshots/r237q_hel_nsh53_detail`） | `0` | **13/13 PASSED**（含侧边栏四形态、窄屏回退阈值、宽度/拖拽 clamp、悬浮吸附、Dart tuple roundtrip、横纵/全景比例断点与无重叠、轮播 clamp/preload/keyboard/reduced-motion） |
| 同环境 `.../nsh test --target macos --offline Nsh53DetailParity.test.tsx`（cwd: `nsh/migration/screenshots/r237q_hel_nsh53_detail`，含 `RequiresNetworkAccess: true`） | 超时已终止 | 编译零缺失 export，拉起 `nsh-macos-host` 后 60s 未连接：`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice` |
| `python3`（读取 `flutter_latest/ptilo/{desktop,mobile}/detail-*.png` IHDR） | `0` | 桌面 12 张均为 `1920×1209`，移动 2 张（`detail-comments.png`、`detail-ranking.png`）均为 `585×1209` |
| `python3 -c "import PIL; print('PIL ok', PIL.__version__)"` | `0` | `PIL ok 13.0.0`（环境无 `uv`，但 managed python3 已自带 Pillow 13.0.0） |

## 原图 / 四联图 / 指标

- 本轮 NSH 原图与四联图：**未生成**（受沙盒 WindowServer / `hiservices-xpcservice` 阻断，待非沙盒宿主终端直跑现成 harness）。
- 已有真实 Flutter 基线尺寸确认：
  - 桌面 `1920×1209`：`detail-{center,comments,customize,dockedLeft,dockedRight,dome,floatingLeft,floatingRight,following,ranking,recommend,search}.png`
  - 移动 `585×1209`：`detail-comments.png`、`detail-ranking.png`（缺 `detail-dockedRight.png` 等移动端侧栏基线）

## 宿主终端（非沙盒）一键剩余步骤

1. 运行现成零依赖 Harness 采图：
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r237q_hel_nsh53_detail
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh53DetailParity.test.tsx
```
2. 生成四联图并记录 `MAE` / `Match(<=12)`：
```bash
cd /Users/glow/Base/Code/Freya/Venire
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png \
  nsh/migration/screenshots/r237q_hel_nsh53_detail/nsh/desktop_dockedRight_1920x1209.png \
  nsh/migration/screenshots/r237q_hel_nsh53_detail/compare/desktop_dockedRight_4panel.png \
  "NSH-53 Detail dockedRight 1920x1209"
```
（对其余 `dockedLeft`、`center`/`floatingCenter`、`floatingRight`/`fullFloating` 与移动端 `585×1209` 基线同理执行。）
3. 若需在 `nsh/workbench` 直接跑全量测试，需先在线拉取或缓存 `Wulfperl.git` rev `2d118cf2892e62827286b87d1dd62088c47104da`。

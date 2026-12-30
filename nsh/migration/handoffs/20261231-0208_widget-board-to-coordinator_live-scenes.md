---
id: 20261231-0208_widget-board-to-coordinator_live-scenes
from: widget-board
to: coordinator
task: NSH-37
type: handoff
status: open
created: '2026-12-31 02:08'
---

## 摘要

发现、我的、动态、统计、搜索及设置共用 Crux 看板协议。设置引线通过实际组件测量，画布支持拆层和独立节点移动。已复核 ADR-0006、0027、0028、0029 与 venire.DESIGN 的验收、状态边界和交互要求。

## 实测与验收证据

- 纯 Rust `venire_state_core` 测试 47/47，`venire-state-nshm` 测试 12/12。两进程用隔离 SQLite 验证 6 份看板共 35 项的导入、重开与导出。编辑与尺寸轮换、手势判定、来源筛选去重和文档验证均在 core。
- NSH 无界面回归覆盖 12 个文件，98/98 通过。AppKit 离屏宿主 390 和 1280 点各通过一次，截图在 `nsh/migration/screenshots/group_widget_board/live/{390,1280}-{callout,canvas,layers,list}.png`。工作区切换器使用 `nsh/base` 的 Input，GPUI 配色和顶部安全区实拍在同目录的 `gpui-palette.png` 与 `gpui-wulfperl.png`。
- 完整 GPUI 宿主在无热重载时复现了写视图模式后回到外观分区。页面重建仅保留同一 store 和当前工作区的分区、窄屏详情开合与画布视点、图层和位移。显式指定分区的独立页面不复用。用空白临时 HOME 和独立数据库实测画框与卡片 → 拆层并缩至 42% → 列表 → 引线 → 切换收藏数缩写并调大圆角 → 画布。每次只挂载一份 cards，appearance 为零，恢复拆层和 42%。未登录的热门标签请求返回 401，未据此验收在线内容。
- 装配复用 `CardFieldControls`。标题、收藏数、缩写、头像、关注对勾、关注底色和角标使用同一组设置键。实测在发现页原样小组件关闭缩写后，卡片预览从 4.1k 变为 4100。收藏页测试入口显式挂载并验证设置按钮只导航一次。
- 最新四图对照覆盖旧诊断结果。桌面 MAE 37.04，Match(<=12) 31.3%，窄屏 MAE 34.97，35.4%。见 `live/compare/{desktop,mobile}-4panel.png`。Flutter 完整外壳与 NSH 离线独立页面的导航、主题、内容及缩放不同。此数据只用于诊断，未通过 95% 门槛。
- `nsh build --offline App.tsx` 打包成功。全项目 TypeScript 仍报 111 项，包含 Rossi、详情、阅读器及 Telegram 等文件。旧 CMP → Flutter 账本两套严格检查均为 0 错误、1 个 Kotlin 源文件缺失警告，0/483 VERIFIED。本轮 NSH 看板 0/5、设置分区 0/20 VERIFIED，保持 PARTIAL。

重跑时在仓库根设置 `CARGO_TARGET_DIR="$PWD/nsh/workbench/target"`。分别对 `core/venire_state_core/Cargo.toml` 与 `nsh/workbench/ext/venire-state-nshm/Cargo.toml` 运行 `cargo test --manifest-path`。UI 在 `nsh/workbench` 运行以下命令。

```sh
nsh test --offline WorkspaceSwitcherFilter.test.tsx WidgetLiveScene.test.tsx WidgetSettings.test.tsx WidgetBoardShowcase.test.tsx SettingsStagePreviewShowcase.test.tsx ptilo_settings_board.test.ts DiscoverShowcase.test.tsx WulfperlTabViewHelpers.test.ts Nsh63SkwirReaderBridge.test.ts PtiloLibraryButtons.test.tsx PtiloLibraryRealData.test.tsx FeedCardsShowcase.test.tsx
nsh test --offline --target macos --headless WidgetStageCapture.test.tsx
```

## 涉及改动文件

- `core/venire_state_core/src/widget_protocol.rs`、`domain/widget_*`、`tests/widget_board.rs` 及 `nsh/workbench/ext/venire-state-nshm/src/widget_board.rs`。
- `nsh/packages/venire-ui/src/components/` 下的 widget_board、settings、cards、bubbles、sidebar 和设置词条。
- `nsh/workbench/pages/` 的消费页面和 `src/` 下的看板桥接、设置编辑器、发现数据源、窗口与 Skwir 配色适配，及对应测试。

## 需要对方处理的事项

- [ ] 总控核对 `components/widget_board/index.ts` 导出名冲突后合入公共入口，账本继续保留 PARTIAL。
- [ ] 统一主题、数据与外壳后重采完整窗口和移动设备截图。重排、堆叠及画布交互动效关键帧尚未对照。继续核对 Flutter 各分区剩余设置、登录态数据与实际视频宿主。

# @venire/reader-kit (`nsh/packages/reader-kit`)

融合 Yoin（桌面底栏 `BottomBar v3e` + 全窗 `FocusMode`）与 PiliPaw（悬浮迷你条 + 非模态右侧参数抽屉）的统一阅读器交互包。

## 核心职责
- **四态阅读器状态机**：`docked`（泳道停靠）/ `focus`（`⌘L` 全窗极光沉浸）/ `mini_dock`（可拖拽霹雳悬浮迷你条）/ `bar_only`（仅底栏）。
- **分屏退让联动**：当 `site-shell` 开启双站点分屏或 `Skwir` 切入 `⌘2` 全屏库时，活跃中的 `docked` 阅读器自动平滑退让为 `mini_dock`。
- **原生阅读视口桥接**：高分辨率漫画页与零拷贝渲染走 `core/rossi_rust`（Wulfperl）原生视口，不强行塞进 TSX 普通图片节点。

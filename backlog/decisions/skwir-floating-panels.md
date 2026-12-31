# Skwir 窄窗悬浮与面板位置切换

2026-12-31 · FEATURE / BEHAVIOR / VISUAL · 待隔离环境验收

独立窗口与 Venire 内嵌的 Skwir 共用 Wulfperl 的 `vendor/skwir`，由该 fork 的 `crates/ui/src/panel_layout.rs` 和 `shell/panels.rs` 处理悬浮。`nsh/workbench/hosts/venire-skwir-gpui-host/src/skwir_component.rs` 的 `sync_compact_panels` 通过 `Shell::set_compact_panels` 传递紧凑模式，保留原有平台挂载条件。宿主不再改写或备份 `sidebar_hidden`。窄窗左栏临时展开，属性与预览的位置按钮沿用 `ui.layout` 和窗口保存的 `preview_at`。具体交互以 Wulfperl 的 `openspec/changes/add-skwir-floating-panels` 为准。

直接依赖子模块的 GPUI 宿主使用本地源码。通过 `tools/skwir/prepare.py` 构建时，开发验证需用 `SKWIR_SOURCE` 指向该工作树。锁定构建在发布 fork 后同步版本。验收需核实 438 宽竖窗、双窗格、隐藏标题、宽窄往返和会话恢复。纯 TSX 文件浏览回退不提供这套原生面板。

## 独立固定与大小调整

共享 fork 的 `crates/ui/src/view_sizes.rs` 通过 `view_options:grid_sizes` 和 `ui.zoom` 提供网格预设，列表、树形和分栏共用行高，看板、泳道和网格各自保存尺寸。网格的 32、48、64、96、128 像素快捷选择和更细的加减档位都跟随文件区宽度重排。

`ui.layout` 的 `sidebar_pinned`、`preview_pinned` 分开保存。两侧默认悬浮，固定后停靠，预览与属性可以在底部和右侧切换。小于侧栏最低宽度和每窗格最小可操作区域的总和时，临时覆盖并保留图钉。内嵌入口通过 `embed::embedded_shape` 恢复位置、固定开关及尺寸。原生标题栏挂载与视图量测沿用 Skwir 的 Shell 和内置视图，插件仅能贡献菜单命令。文件与函数边界见 Wulfperl 同名变更的 `design.md`。

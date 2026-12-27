# 更多菜单自定义入口可布局
## Why
详情页「更多」菜单底部两个自定义入口（「自定义详情页与工具区」与「自定义此菜单…」）复用了同一个滑块字形，用户无法区分；且「自定义此菜单…」此前是硬追加在列表末尾的固定行，无法置顶、置底、移到常规区或进入图标条，与其它菜单项的定制能力不一致。
## What Changes
- BEHAVIOR、VISUAL、INTEGRATION。`venire_context_menu` 把「自定义此菜单…」注入为普通常驻项，与其它条目同享置顶 / 常规 / 置底、图标条与段内排序，且不允许隐藏或折叠，避免唯一入口被关掉。
- 该项默认仍是底部固定行（保持旧观感），用独立分组与相邻项分隔。
- 底部区段的排序顺序修正为「底部固定行在上、底部图标条在下」，与编辑面板和实际渲染一致。
- 图标：菜单自定义入口使用 `dashboard_customize` 字形；详情页 / 工具区自定义入口改用 `dock`（`AppGlyphs.layoutTabs`）字形，两者不再重叠。
## Capabilities
### New Capabilities
- `shared-context-menu`：共享上下文菜单的三段布局、图标条与自定义入口能力。
### Modified Capabilities
无。
## Impact
涉及 `venire_design_system` 的 context menu 包与 Ptilo 详情页更多菜单、工具条、设置面板的 glyph。范围外（out of scope）为 Rossi 自有上下文菜单实现与新增菜单项。

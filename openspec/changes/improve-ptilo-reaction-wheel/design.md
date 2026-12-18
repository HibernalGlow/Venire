# Design

## Context
共享 VenireReactionWheel 的离散按钮与拖动判定范围不一致。普通触摸可能因 accessibleNavigation 走菜单。现有目录已包含更新时间和自定义标记，最近记录按作用域持久化。

## Goals / Non-Goals
触摸可直接选中整块扇区。Out of scope 包括新增后端、改写轮盘偏好和修改桌面右键兜底。

## Decisions
- 在共享轮盘中用相同的极坐标范围裁切标准 Material 触摸控件并判定滑选。VenireControlDial 与 pie_menu 的单组动作布局无法表示独立的多圈扇区。位置由安全区域和各圈可用角度决定，标签放入扇区，中心保留更多。采用主题配色和 venire.DESIGN 的 `tokens.motion.roles.overlayPopover`。
- 根据实际输入区分触摸与无障碍激活。触摸打开扇区，读屏保留列表。
- 使用现有目录的更新时间和当前作用域最近记录交替填充快捷弧，最新自定义项优先。打开时冻结顺序，避免连选时扇区移动。复用原评价写入、撤销与留存。

## Risks / Trade-offs
编辑旧表情也会更新其时间。超出快捷弧容量的项目可从中心搜索。真机触感与系统读屏仍需验证。

---
id: 20261231-1805_group-b-to-coordinator_ptilo-bubble-crux
from: group-b
to: coordinator
task: NSH-45
type: handoff
status: open
created: 2026-12-31 18:05
---

## Ptilo 气泡交互验收范围

依据 backlog/docs/specs/ptilo-artist-workspace.md、venire.DESIGN components.workspace_bubble 与 ADR-0028。复用 Flutter 的 BubbleEngine，Crux 管理工作区及持久化副作用。NSH 仅渲染投影和转发输入。

- 悬停、按压、选中和关闭按钮沿用 InlineEntry microEffect 与主题色。数量和休眠角标即时更新。
- 展开、收起、溢出及工作区切换沿用 navWorkspace 和布局弹簧。挂起只留下恢复入口。
- 拖动跟手，原位置透明度 0.24，副本缩放 1.08、透明度 0.96。投放高亮时缩放 0.9、透明度 0.72。取消还原，释放关闭并触觉反馈。
- 减少动态效果时禁用过渡和弹簧，保留位移、选中和投放高亮。加载结果沿用页面自身加载反馈。
- 实机动效、桌面与手机明暗截图待隔离环境核对。禁止在用户桌面启动宿主。

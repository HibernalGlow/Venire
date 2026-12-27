# @venire/ui (`nsh/packages/venire-ui`)

Venire NSH 前端的唯一基础 UI 出口。

## 三层封装原则

1. **L0 底层依赖 `nsh-ui 0.2.x`**：复用 Button / Input / Select / Tabs / Dialog / Popover / Menu / Tooltip / Tree / Table 的交互状态机、焦点管理与浮层定位。
2. **L1 `venire.DESIGN` 双主题覆写**：将 CalmUI（M3E 封面染色 / 8 组 seed 预设）与 EnergyUI（极端中性灰 + 中性墨水控件 + 仅在 AI 触点点亮的羽化光晕）映射到 `nsh-ui` theme token，同时强制 `YOI-61` 桌面手感（零回弹临界阻尼、无波纹、无 macOS BottomSheet）。
3. **L2 自研特色组件**：承接 `nsh-ui` 未提供的 Yoin `YOI-93` 形状形变轨道、PiliPaw 悬浮迷你条与粗体分段滑块、点阵画质监控、EnergyUI 羽化 AI 搜索条与 `1+1=3` 图标。

---
id: 20270102-1831_worker-to-coordinator_sidebar-selection-groups
from: worker
to: coordinator
task: NSH-1
type: handoff
status: open
created: 2027-01-02 18:31
---

## 侧栏选中形状与导航分组

本次修复覆盖 NSH 桌面侧栏和两种移动底栏。Flutter 的 `VenireNavigationLayerBuilder` 提供选中、退出和工作区切换的参照。按用户要求，NSH 定制顺序后仍按首个入口的分组顺序稳定聚合，同组保留已存顺序。此处有意区别于 Flutter 的 `!hasCustomTabOrder` 限制。已补充 `backlog/docs/specs/navigation.md`，沿用 `venire.DESIGN` 的选中态和动效令牌。

- `freyaSharedStore.ts` 不再因顺序不同清空组名。按现场七项配置，下载位于工具组的设置之后。
- `navigation_dock_parity_part2.tsx` 按入口 ID 保留上次形状，工作区变更或配置被替换时失效。默认选中换形，固定配置优先。
- `VenireNavigationHighlightLayer.tsx` 使用响应式条件挂载。切换触发既有 navTab 淡入淡出与脉冲，减弱动效取消脉冲，关闭动效立即切换。退出后释放画布。
- `M3EShapes.ts` 与 `material_shape_curves.ts` 沿用 Flutter 的 `material_new_shapes` 1.0.0 三次贝塞尔轮廓。按各轴控制点范围归一化并保留四位小数，原生 Path2D 按需复用，最多 35 条。

## 后台验证

- `NavigationLayers.test.ts` 和 `SiteSwitchRuntimeLinkage.test.ts` 经临时 Bun 适配运行，11 项通过，225 次断言。模拟 NSH 信号、Path2D 和宿主依赖，使用真实导航设置解析、形状选择及曲线数据。35 种形状均闭合、路径互异，120 轮共 4200 次重复读取无缓存丢失。
- 从本机 Flutter 依赖的纯 Dart 多边形计算提取 5728 个坐标逐项对照，84 px 尺寸最大坐标舍入差 0.0042 px。该数值仅衡量坐标舍入。
- 形状组件与测试定向 tsc 通过。扩大至工作台关联依赖后有 10 条本次修改之外的诊断，涉及展开面板、搜索、设置、X 页面和公共导出。
- `SidebarShowcase.test.tsx` 新增开关背景和逐项切换的界面回归。当前桌面禁止 GUI 宿主，界面回归、真实截图和动效关键帧待隔离环境复核。保留账本原状态。

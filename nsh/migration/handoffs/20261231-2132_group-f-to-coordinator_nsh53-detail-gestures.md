---
id: 20261231-2132_group-f-to-coordinator_nsh53-detail-gestures
from: group-f
to: coordinator
task: NSH-53
type: handoff
status: open
created: 2026-12-31 21:32
---

## 图片详情手势

行为与集成修复。对照 Ptilo Flutter 的 ptilo_detail_illust_gestures.dart、ptilo_detail_illust_layout.dart、ptilo_detail_gestures_test.dart 和公共 SpatialAdaptiveEngine。沿用 backlog/docs/specs/motion-tier-system.md、venire.DESIGN、ADR-0028 与 ADR-0006，未更改长期契约、主题和账本。

- 每个详情实例在 core/venire_state_core/src/domain/detail_gesture.rs 持有独立 Crux 会话。venire-state-nshm 暴露创建、采样、事件和释放接口，移动样本使用数字参数。详情页通过 DesktopDetailSidebarHost 中的 PtiloDetailViewHost 接入。
- 堆叠画布上滑展开详情、下拉翻折优先展示评论。底栏右滑打开作者与推荐，左滑先收回抽屉，抽屉关闭时进入当前页阅读器。底部胶囊复位；内容列从顶部反拉收起，内层横向推荐列表保留自己的手势。宽屏侧排保留原生滚动。
- 多图使用原生触控轮播，鼠标拖动和滚轮走同一个选页回调。纵轮按现有图片滚轮偏好决定是否翻页。离散翻页使用共用 ReaderWheel 吸收触控板惯性，和原版连续像素滚动有差异。仅单图按切作品偏好切换。

## 无界面证据

- cargo test --offline --locked --manifest-path core/venire_state_core/Cargo.toml --lib detail_gesture 通过 6 项，含 10000 次边界样本不重复发布。
- cargo test --offline --locked --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib detail_gesture 通过 1 项。
- DetailGesture.test.ts 的 3 组事件用 Node 和临时 Rust CLI 回放，调用真实 StateFacade，验证开关、撤销、方向分流以及阅读器回调页码。适配器单独类型检查通过。
- 用本机缓存的 ort-sys 2.0.0-rc.12 对应 arm64 静态库设置进程级 ORT_LIB_PATH，nsh build --offline 分别生成 ImageInspectorShowcase.tsx 和 App.tsx 字节码。检查两份 bundle 均含 StateFacade、详情手势分区与恢复控件。全仓 tsc 存在其他文件错误，改动文件无诊断；重复的全仓 nsh check 在构建与 tsc 完成后终止。
- 已添加 ImageInspectorShowcase.test.tsx 的交互回归。遵守桌面隔离约束，未运行 GUI，未测真实滚轮/触控、动效帧、明暗四联图或 GPU。待隔离环境验证，NSH-53 仍为 In Progress，不升级 VERIFIED。

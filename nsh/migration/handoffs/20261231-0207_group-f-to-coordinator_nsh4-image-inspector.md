---
id: 20261231-0207_group-f-to-coordinator_nsh4-image-inspector
from: group-f
to: coordinator
task: NSH-4
type: handoff
status: open
created: 2026-12-31 02:07
---

## 本轮范围

接入 NSH 工作台的 Ptilo 图片详情页。推荐、发现等图片卡片优先打开详情，有阅读器入口时保留长按阅读。移动端全屏展示，桌面可停靠或居中。详情读取 Freya 的侧栏宽度和模块顺序。侧栏编辑器和详情自定义面板共用当前视图配置，未新增跨启动写入。

## 实现边界

- 对照 Flutter 的 `ptilo_detail_illust_modes.dart`、`ptilo_detail_illust_layout.dart` 和 `spatial_adaptive_engine.dart`，在 `PtiloDetailSpatialLayout.tsx` 根据实际容器、比例和页数分配媒体与信息卡片。参考图在 `nsh/migration/screenshots/flutter_latest/ptilo/`。
- `core/venire_state_core/src/domain/image_detail.rs` 决定页码、预载窗口和标签选择，`venire-state-nshm` 提供 `StateFacade.imageDetail`。图片、URL 与异步请求留在宿主，避免写入 Crux 快照。
- `nsh/workbench/src/ptilo/imageDetail.ts`、`ptiloBackend.ts`、`appBackendController.ts`、`DesktopDetailSidebarHost.tsx` 接入详情、评论、画师作品、相关推荐、原图下载与阅读器。跨作品切换丢弃过期回包，保留缺页位置。复用 `nsh-m3 0.3.3`、原生轮播和详情组件。

## 实测

- Cargo 离线测试通过。图片导航单测 1 项，`quick_review_zero_rpc_contract_tests` 8 项，`ext/venire-state-nshm` 单测及集成测试 12 项。
- 在 `nsh/workbench` 运行 `nsh test --offline DetailImageSession.test.tsx` 通过 6/6，`nsh test --offline DetailShowcase.test.tsx DetailParityShowcase.test.tsx` 通过 9/9。
- `nsh test --offline --target macos ImageInspectorShowcase.test.tsx` 通过 5/5。覆盖图像几何、缩略图和网格跳页、缩放旋转、标签清空、宽屏抽屉、470 dp 侧栏与模块显隐、居中切换及关联作品标签的打开、返回和关闭。原生截图位于 `nsh/migration/screenshots/group_f_inspector/{wide,narrow,dock,custom}.png`。原生运行时报告 M3 的 `focus-visible:outline-m3-secondary` 类未识别。
- `nsh check --offline` 的原生模块检查通过。工作台全量类型检查仍失败，涉及 Rossi、阅读器类型、导航等。并行工作中的 `side_detail_shell_parity.tsx` 和既有 `DetailLaneBPrimitives.tsx` 存在 `View.onClick` 类型错误，当前主机的 `.nsh/types/nsh/types.d.ts` 声明为 `onPress`。保留其他组修改。

## 尚待验收

本页 PARTIAL，VERIFIED / TOTAL 为 0/1。测试使用本地图片和模拟响应，没有向 Pixiv 账号写入数据或实际下载。未验证真机和同作品四联图，未生成动效关键帧，未达到三套主题 95% 验收证据要求。自动翻译、弹幕、发评与折叠动效未在本次接入。请保持共享账本状态。

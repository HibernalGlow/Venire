---
id: 20270102-1833_group-f-to-coordinator_nsh121-detail-frame-and-navigation
from: group-f
to: coordinator
task: NSH-121
type: handoff
status: open
created: 2027-01-02 18:33
---

## 摘要

按 1 月 2 日动态详情反馈调整主工作区的单作品替换、关联标签、画师气泡本地历史、窄栏空间和字典分类虚线。按用户补充要求在模块布局中加入连续边框强度。默认 0，100 还原 Bento 卡片材质。全局和各场景独立保存。

## 实测与验收证据

- 对照现行导航和 UI 集成规范、venire.DESIGN 及 Flutter 的 ptilo_interactive_workspace、ptilo_workspace_surfaces、ptilo_bubble_workspace_host、ptilo_detail_illust_layout、ptilo_detail_bento_sections、ptilo_detail_tag_auto_pack、ptilo_detail_bento_cards。模块外框默认关闭为用户指定的差异。
- 4-Panel Parity 与 Motion Keyframe Filmstrip 尚未采集，无法确认测试设备与用户桌面隔离。无 Match 数值。实机 VERIFIED / TOTAL 0 / 8，保持 PARTIAL。
- 后台 cargo test 对 venire_state_core 使用 `--lib detail_` 61 项、`--test detail_panel_layout --test detail_translation` 24 项，通过。venire-state-nshm 使用 `--lib detail_` 6 项通过。全库 333 项通过，Skwir 焦点断言失败。
- Node 运行 detail_layout、PtiloDetailSpatialMetrics、reactionOverlay 共 34 项通过。Bun 的 detail_action_metrics 2 项通过。真实桥接回放动态列表、关联作品、同号不同来源、账号和导航隔离、关闭和页码恢复、配置回读、自动分组排布与 9 项动作测试通过。
- 契约已按 Rust 生成，npm check 通过。全量 tsc 仍有 203 条其他诊断。构建卷掉线后在本地临时目录重新构建。

## 涉及改动文件

- Rust 的 detail_panel、detail_gesture、bubbles 与 venire-state-nshm 的详情门面。
- workbench 的详情宿主、detailTabs、detailTabStrip、detailSidebarResize、detailTagActions、AppBubblePages、appBubblesController、App 装配和自动生成的 stateContracts。
- venire-ui 的 detail 组件、dict_detail 和对应 Node 回归。模块布局和画师弹出层共用现有组件。

## 待验收

- [ ] 隔离环境在 0、50、100 及用户旧配置上检查实际卡片颜色、间距、虚线和窄栏换行，验证滑杆拖动跨作用域、保存重启与恢复。
- [ ] 验证动态、搜索、画师气泡和手机的选择、返回、关联作品、轮盘位置及翻译下载联动。完成真实截图和动效检查后由总控更新共享账本。

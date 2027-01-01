---
id: 20270102-0531_group-f-to-coordinator_nsh121-detail-crux-source-parity
from: group-f
to: coordinator
task: NSH-121
type: handoff
status: open
created: 2027-01-02 05:31
---

## 摘要

按 Flutter 源码核对用户截图中的恢复条、工具条、操作卡、标签和评价。轮盘从触发器中心或长按指针位置在根 Overlay 展开，不占用卡片下方布局。Rust 负责位置避让、命中与评分，详情动作按账号、作品、画师与工作区隔离。NSH-121 仍为 PARTIAL，实机 VERIFIED / TOTAL 为 0 / 8。

## 实测与验收证据

- 对照依据见 NSH-121 的 Flutter 文件表、ADR-0028 及仓库 NSH 迁移规则。位置七项、场景九种、标签宽度、模块和工具排序、原文切换及失败回滚有无界面检查。
- 4-Panel Parity 未采集。Flutter 桌面基准在 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-*.png`。没有可报告的 Match 数值。
- Motion Keyframe Filmstrip 待隔离宿主，未在用户桌面启动 GUI、NSH 或 GPUI。
- Rust 测试使用 `cargo test --locked --offline`。状态核心库 204、独立布局 6、翻译 17、nshm 库 24、翻译桥 2、翻译核心库 16、原生翻译 12、词典缓存 1 项通过。Swift 拖出和翻译双架构类型检查通过。
- Node 无宿主组件测试 28，真实 Rust 状态与模拟 RPC 回执 18，Bun 35 项通过。详见 NSH-121 验证记录。工作台全量 tsc 仍有 179 条诊断，聚焦详情相关文件零诊断。

## 涉及改动文件

- `core/venire_state_core/src/domain/detail_panel/` 和 `reactions*.rs`
- `nsh/workbench/ext/venire-state-nshm/src/{detail_panel,reactions}.rs` 以及 `venire-ptilo-native` 的拖出、翻译和缓存适配
- `nsh/workbench/src/` 中的详情、动作、评价、标签、收藏、下载、画师与翻译适配
- `nsh/packages/venire-ui/src/components/{detail,reactions}/`、`nsh/packages/venire-ui/src/i18n/` 和专项回归测试

## 需要对方处理的事项 / 共享文件变更单

- [ ] 协调隔离测试宿主与测试账号。检查轮盘前后标签卡位置、位置切换、窄屏、折叠恢复、长按拖动、失败回滚、跨账号重启、原生翻译和真实下载。补四联图、动画帧、性能数据与实际宿主构建结果。
- [ ] 清理工作台其余类型错误。画师独立批量评价、平铺评论的回复扩展和剩余 TS 适配边界见任务卡，避免将其算入已验证范围。
- [ ] 真实验收和迁移硬门禁通过后由总控更新账本。本次没有修改共享账本、主题或 UI 导出入口。

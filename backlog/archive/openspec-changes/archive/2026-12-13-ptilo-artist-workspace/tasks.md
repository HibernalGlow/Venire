# Tasks

> 状态说明：以下 9 项验证动作均已实际执行并据实勾选；勾选表示「动作已执行」，不代表结论为通过。3.1/3.2 的独立重建判定为 Blocked，已在 design.md「规格完整性检查」中如实记录。

## 1. 规格工件一致性
- [x] 1.1 验证本 delta 的 5 条 Requirement 标题与 openspec/ids.yaml 中对应条目的 requirement 字段逐字一致。验证：ruby 逐条比对 → 全部 15 条（含本页 5 条）逐字一致。
- [x] 1.2 验证 ids.yaml 中本页条目的 design 点路径能在 venire.DESIGN 中解析到。结果：顶层段全部有效；并修正了 `interaction.ptilo.bubble_drag.design` 的笔误（navWorkspace → tokens.motion.roles.microEffect），与 design.md 决策 1 对齐。未做逐段深校验（Unknown）。
- [x] 1.3 验证 ids.yaml 中本页条目的 evidence 路径（49 号 desktop/mobile 成对截图、golden、test）存在且非空。验证：File.exist? 逐项检查 → 全部存在。

## 2. 格式与门禁
- [x] 2.1 运行 `openspec validate --specs --strict --json`：7 个 spec 全部 valid（含归档后的本 capability）；主 spec 无 delta 头、单一 ## Requirements、Scenario 全为 WHEN/THEN。
- [x] 2.2 运行 DESIGN skill 的 VERIFY 流程：spring（380/39、620/49.85、780/55.9、420/41、340/36.9）、duration（160/240/300/260）、radius（4/8/12/16/24/28/999）与源码一致，无 added/removed/modified；本任务未改写 .design、未碰 locked。

## 3. 独立重建检查
- [x] 3.1 独立 Agent 仅凭规格工件（不读业务源码）输出结构化重建报告，覆盖 screen/component/interaction/feature/data、必绑点路径、必调 backend 契约与所需证据；报告已与 ids.yaml/规格对照。
- [x] 3.2 判定：Blocked。独立 Agent 仍需阅读 vendor/ptilo 组件树才能确定大量关键行为（内容细节、三态视觉、吸附规则、RPC、返回机制等），已在本归档 design.md 的「规格完整性检查」中列出缺口并标为 unknown/需要源码；未判为 verified。

## 4. 同步与归档
- [x] 4.1 把本 delta 合并进主 spec `openspec/specs/ptilo-artist-workspace/spec.md`（5 条 Requirement 就位，validate 通过）；ids.yaml 状态与证据路径已核对。
- [x] 4.2 归档：`openspec archive ptilo-artist-workspace -y --json` → `2026-12-13-ptilo-artist-workspace`；归档目录独立于功能提交。

## Unknown / Needs Verification（保留）
- 拖拽阈值 64px、投放热区 24px、longPress 220ms 等手势数值来自源码读取，未实际运行验证。
- 画师工作区四态（loading/ready/empty/error）的实际触发与视觉表现未逐项截图复跑。
- golden `ptilo_desktop_artist_bubble_dark.png` 本轮未重跑，相关条目状态不升级为 verified。
- 进入/单步返回的导航栈行为由源码推断，需交互测试确认。
- 现有成对截图与 golden 只覆盖 ready 态；loading/empty/error 与拖拽/关闭交互无声明证据。

---
id: 20270102-1951_worker-to-coordinator_sidebar-custom-groups
from: worker
to: coordinator
task: NSH-1
type: handoff
status: open
created: 2027-01-02 19:51
---

## 桌面侧栏自定义分组

本轮为功能新增与行为修复。已更新 `backlog/docs/specs/navigation.md`，核对 `venire.DESIGN` 的导航与主题约定。沿用现有定制弹窗与 nsh-m3 控件，未改主题令牌或锁定设计。

- 在导航定制的桌面侧栏页打开「编辑分组」。新建、改名、移动、移出、删除自建组和单独恢复分组只修改草稿。点击保存后按规范站点键写入 `navigation.sidebarGroups.<site>`。隐藏后重新加入保留归属。空组仅在编辑器中显示，侧栏按首个可见组员排序。
- `venire_state_core::domain::sidebar_groups` 按导航目录解析默认归属和用户覆盖值。名称与标识独立。原生模块新增 `StateFacade.sidebar_groups`，需要重建原生模块。契约由 `tools/state-contracts` 生成。TS 保存成功后再发布分组，单独编辑分组不会覆盖导航顺序与移动端布局。
- 构建时发现同一 crate 的 `rossi_retirement.rs` 引用了不存在的错误类型，已在该分支使用现有 `StateError::InvalidArgument`。

## 后台验证

- 分组 2 项、原生桥往返 1 项、Rossi 关联回归 3 项均通过。
- Bun 临时适配器模拟 NSH 信号与控件，实际调用编译后的 Rust StateFacade。3 个导航测试文件 15 项、259 次断言通过。另用弹窗事件回调验证取消、只保存分组、同次添加下载并分组、固定形状与站点隔离，2 项、11 次断言通过。重复读取 250 次未新增分组桥调用。
- 关联 TypeScript 检查另有 24 条诊断，涉及站点顶栏、气泡、设置、搜索、X、公共导出和 Rossi 等文件。本轮编辑器、分组投影和契约未报错。
- 新增 `NavCustomizationDialog.test.tsx` 保存和取消的界面用例。桌面隔离要求下未运行 GUI 测试、未对照实机截图。未修改迁移账本，待隔离环境复核后归档。
- 工作区执行 `npm --prefix tools/state-contracts run generate`、`npm --prefix tools/state-contracts run check` 均通过。五份产物已校验，只有输入和输出声明新增分组契约。核心测试直接运行已编译的测试二进制，桥接测试用 `rustc --test` 链接当次生成契约的真实原生库。

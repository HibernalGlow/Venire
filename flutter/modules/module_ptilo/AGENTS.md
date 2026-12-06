# `flutter/modules/module_ptilo/` Agent 规则（前端 1:1 UI 复刻）

- **前后端职责边界（以 [ADR-0018](../../../docs/adr/0018-ptilo-rustification-and-dual-bindings.md) 为准，[ADR-0011](../../../docs/adr/0011-ptilo-pure-kotlin-cmp-compatibility.md) 保留过渡回退）**：
  1. **Rust 真源与生成绑定**：数据获取、筛选、收藏/Keep/稍后再看/屏蔽、标签池、下载、手势和统计均经 `PtiloCoreClient`；Flutter → Rust 优先使用路由后的 FRB 异步生成绑定，UI 不直接碰 `dart:ffi` 或阻塞式原生调用。Kotlin/CMP → Rust 使用 Gobley + UniFFI，现有纯 Kotlin 实现仅作回退。不得在 UI 塞静态假数据充当完成态，也不得在适配层另写业务实现。
  2. **前端 1:1 复刻**：严格对齐原版 Ptilo 的 11 个主导航 Tab、桌面三形态侧栏（Fushi Expressive / 双悬浮岛 / 经典轨）、移动端悬浮胶囊底栏、4 态画师/3 态标签、原位收藏画师联体快跳胶囊、零外滚便当详情、评论弹幕与 `StackReviewEngine` 快速回顾。
  3. **优先复用 Venire 公共组件**：必须复用 `venire_design_system`、`venire_shell_ui`、`venire_workspace_bubbles`、`venire_bento_detail`、`venire_quick_review`、`venire_network_direct` 与 `venire_contracts`，禁止横向 import `module_rossi` / `module_fushi` / `module_prisma`。
  4. **跨模块移交**：点击看图/全屏阅读通过 `CapabilityDispatcher.dispatch(OpenMediaRequest(...))` 移交 Rossi 阅读器。
- **现成 UI 优先（[ADR-0016](../../../docs/adr/0016-library-first-flutter-ui.md)）**：先从 `venire_design_system` 和已有公共包查现成组件。禁止在 `module_ptilo` 手搓标准按钮、连接式分段、设置行、开关、可点击卡片及其形变、焦点和弹簧。补原版行为时先验证上游控件能否承担；缺口按 ADR 记录，不得降级成只改圆角或静态画皮。
- **手机底栏与动态色**：底栏用 `VenireFloatingNavigation`，模块只提供原版图标、标签、路由状态和减少动效偏好。不得手写标签伸缩或用固定宽度仅显隐文字充当形变；不得为 Ptilo 单独取系统色，组件及上游主题桥统一跟随宿主色板。
- **单文件行数上限**：每个 `.dart` 文件严格 `<= 1000` 物理行，超限前按视图域拆分。

# Tasks

## 1. 触摸轮盘和快捷弧
- [x] 1.1 验证共享扇区几何、手势与无障碍。运行 venire_design_system 的 `flutter test test/venire_reaction_wheel_test.dart`。Needs Verification 为真机触觉。
- [x] 1.2 接入 Ptilo 作品与画师，验证新建、最近记录与重新加载。运行 vendor/ptilo/flutter 的 `flutter test test/library-reactions/ptilo_reaction_shortcuts_test.dart`。Needs Verification 为设备重启。
- [x] 1.3 运行 `openspec validate improve-ptilo-reaction-wheel --strict` 和 `openspec validate --specs --strict`。Needs Verification 为实机截图。

Out of scope 包括其他 capability 与迁移状态变更。

## 2. 验证结果

- 32 项聚焦测试通过，包括 320、360 和 400 dp 布局、横屏、第二圈、滑选、语义激活、创建后未使用即重开和重新加载目录。变更文件通过静态分析。
- 变更严格校验通过。主规格严格校验通过 9/10，`ptilo-reader-auto-save` 的 Purpose 过短。归档需等 `add-ptilo-emoji-reactions` 同步到主规格。
- 额外检查发现 macOS 工作区测试在 `venire_widget_card_shell.dart` 标题行溢出，仓库硬编码文案、动效与原生对话框检查在本次改动以外的文件上失败。
- Needs Verification 包括设备重启、触觉、系统读屏和真机截图。未修改迁移账本。

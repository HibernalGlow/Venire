# Tasks

## 1. 共享动作表面

- [x] 1.1 将超长顶部工作区实现中的自定义器与动作规则列表拆至独立 part 文件；扩展动作项以支持复合内容和更多菜单回退构建器，保留旧 API 与气泡虚位行为。验证 `flutter test test/venire_top_workspace_rule_editor_test.dart test/venire_customizable_action_surface_test.dart`，并标记真实窄屏布局为 Needs Verification。
- [x] 1.2 为共享动作规则补齐排序、显示/更多/隐藏、复合槽位和序列化回归测试，并在 `openspec/ids.yaml` 登记两个动作表面 Requirement。验证 `flutter test test/venire_top_workspace_rule_editor_test.dart test/venire_customizable_action_surface_test.dart` 与 `openspec validate --specs --strict`。

## 2. 共享内容布局

- [x] 2.1 新增消费预排序条目的自适应 Sliver 组件，覆盖等高网格、瀑布流和单列信息流；为三种模式添加列数、顺序与空列表测试。验证 `flutter test test/venire_masonry_grid_test.dart`，并标记桌面/移动端真实滚动性能为 Needs Verification。
- [x] 2.2 在 `openspec/ids.yaml` 登记两个布局 Requirement，并补充 `adaptive-content-layouts` 规范证据映射。验证 `openspec validate --specs --strict`。

## 3. Rossi 视图模型与偏好

- [ ] 3.1 在 Rossi Rust 文件管理器视图模型中加入 `masonry` 与 `stream`，更新每目录状态序列化和 API 映射测试。验证 `cd vendor/rossi/rust && cargo test -p rossi_local_core file_manager` 与 `cargo test -p windcore file_manager`。
- [ ] 3.2 通过 Rossi 统一代码生成流程更新 FRB Dart/Rust 绑定，并补齐 Dart 模式标签与现有模式兼容测试。验证 `cd vendor/rossi && dart ./script/codegen/code_generate.dart` 与 `flutter test test/workspace/file_manager_layout_bridge_test.dart`。
- [ ] 3.3 将动作表面 JSON 配置加入 Rossi `FileManagerSettingState`，覆盖旧配置缺字段、无效 JSON 与重启恢复，并更新文件管理器验收文档。验证代码生成后运行 `flutter test test/workspace/file_manager_toolbar_customization_test.dart`。

## 4. Rossi 文件管理器接入

- [ ] 4.1 将导航、面包屑、视图、排序与浏览偏好接入共享动作表面；面包屑独立占行且默认换行，收入更多时保留路径操作入口。移除重复的二级显隐开关，保留真实动作能力门控。验证 `flutter test test/workspace/file_manager_card_test.dart test/workspace/file_manager_toolbar_customization_test.dart`。
- [ ] 4.2 把原展墙、瀑布流与信息流接入共享布局组件，并为每种视图验证使用同一份 Rust 排序结果及现有条目构建器。验证 `flutter test test/workspace/file_manager_content_layout_test.dart test/workspace/file_manager_card_test.dart`。
- [ ] 4.3 更新 Rossi 文件管理器范围/验收文档，记录新增布局、定制入口、回退行为和未完成的移动端/真实窗口验证。验证文档中的测试命令均可运行，并确认本任务未改写其他并行子模块文件。

## 5. 集成验收

- [ ] 5.1 运行共享包、Rossi 核心、桥接和 UI 聚焦测试及相关 `dart analyze`；报告任何既有失败，不将未运行的真实窗口检查标成通过。验证 `openspec validate --specs --strict`、`git diff --check` 与完整聚焦测试结果。
- [ ] 5.2 对 Rossi 文件管理器原有工具栏和新布局采集非空基线/当前截图并完成并排对账；若运行环境无法启动 Rossi，记录具体阻塞和未验证项。验证截图路径均位于 `docs/parity/screenshots/` 且文件非空。
- [ ] 5.3 按 OpenSpec 流程同步两个长期 capability 规格并校验稳定 ID 与 DESIGN 漂移报告；只有实测证据满足门禁时才归档，不将 Rossi 页面误标为 Ptilo 迁移账本 `VERIFIED`。

## Out of Scope

- 不修改排序算法、路径历史、多选和文件操作语义。
- 不触碰 Ptilo 子模块内现有未提交改动，也不批量迁移其他 workspace 页面。

## Workflow follow-up

- 共享 capability 与行为验收通过后运行 `openspec sync specs --change "customize-rossi-file-manager-command-surface"`、`openspec validate --specs --strict`，再按仓库流程归档并复核归档结果。

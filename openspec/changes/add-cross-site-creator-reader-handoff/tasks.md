# Tasks

## 1. 公共资料页与 X

- [x] 1.1 为公共创作者资料工作区增加可选动作插槽与 Widget 测试，验证缺省兼容和动作呈现。`venire_creator_profile_workspace_test.dart` 3 项通过。
- [ ] 1.2 将通用画师资料页的作品集合移交入口对齐公共资料动作位，并验证 Pixiv 与外部来源作品均可创建集合。
- [ ] 1.3 将 X 用户资料媒体时间线映射为有序 Reader 集合并接入移交入口，运行资料页及分页适配测试。

## 2. Telegram

- [ ] 2.1 为 Telegram 频道/聊天资料页媒体列表增加集合移交，运行 Telegram profile widget 测试。
- [ ] 2.2 为 Telegram 全局消息与频道内搜索结果增加媒体集合移交，验证空结果、纯文本过滤和图片/视频 Reader 解析。

## 3. 集成验证

- [ ] 3.1 运行相关包与 Ptilo 定向测试、严格 OpenSpec 校验和格式检查；记录受并行工作区影响的失败。

## Workflow follow-up

- 评审通过后同步长期规格并归档本变更。

## Out of Scope

- 不更新迁移账本，不做真实 Telegram 登录账号或线上 X 账号截图验证。

## Verification notes

- `openspec validate add-cross-site-creator-reader-handoff --strict` 通过。
- `venire_design_system` 创作者资料页 Widget 测试 3 项通过，覆盖新操作插槽。
- Ptilo 定向 `dart analyze` 未发现错误；仍有一项既有 `ptilo_x_work.dart` protected-member 警告。
- Ptilo Reader 集合及 Telegram/X Widget 测试尚未完成。测试进程在共享 Flutter/Rust 构建启动阶段长时间无输出，避免并行终止其他工作后中止了本次集合测试。
- 全仓库 `git diff --check` 被既有 `customize-ptilo-telegram-link-messages` 规格文件末尾空行提示挡住；对本变更新增的设计系统代码和规格文件单独检查通过。
- Telegram/X Reader 资源生命周期与真实登录媒体仍为 Needs Verification，本变更暂不归档。

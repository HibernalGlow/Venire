## 1. 实施和验证
- [x] 1.1 Rust 记录完成前的差异和批次 ID。通过 `cargo test -p ptilo-engine quick_review` 验证原地完成、批次前进、账号隔离、旧记录和历史裁剪。
- [x] 1.2 公共撤销包接入看板和切卡。通过 `venire_undo`、`venire_widget_grid` 和回顾页面测试验证历史容量、逆序还原、编辑会话隔离与重复触发保护。
- [x] 1.3 回顾顶部工作区接入账号及限定来源历史。通过 `ptilo_quick_review_persistence_test`、`ptilo_review_workspace_regression_test` 和 `ptilo_cmp_control_metrics_test` 验证站点隔离、保存期间换号、卡片与信息流位置、失败重试、旧工具栏、窄屏和键盘激活。
- [x] 1.4 评价撤销复用后端单次令牌。通过 `ptilo_reaction_batch_and_quick_review_test` 和 `ptilo_reaction_card_and_wheel_test` 的单件移除场景验证五秒提示条、批量恢复及账号切换保护。
- [x] 1.5 使用临时数据库运行 `ptilo_frb_runtime_test` 中的 Quick Review 用例，验证重连后恢复批次、提交快照和后续批次。执行 `openspec validate add-workspace-undo --strict` 及迁移门禁。

Out of scope 包括 CMP 截图对账及迁移账本升级。

# 搜索气泡原位保活

## 1. 回归与修复
- [x] 1.1 在 Ptilo 执行 `flutter test --no-pub test/core-behavior/ptilo_surface_retention_test.dart`，从非零位置进入画师，检查后台及返回首帧的滚动状态与作品锚点。普通搜索的系统返回与标签搜索的直接切换均已通过。
- [x] 1.2 在共享设计包修复返回容器并执行 `flutter test --no-pub test/venire_predictive_back_test.dart`，验证禁用时让出返回、重新启用后仅处理一次，并复跑搜索回归。共享组件的 5 项测试通过。两条搜索回归在原实现中均因列表被卸载失败，修复后均通过。

Needs Verification 为真机侧滑返回。范围外（out of scope）包括跨进程恢复与视觉迁移验收。

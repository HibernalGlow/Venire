# 气泡内图片详情的系统返回逐级回退

## 1. 复现与根因
- [x] 1.1 在 `ptilo_surface_retention_test.dart` 增加回归用例：气泡内搜索进入结果模式 → 打开图片详情 → `handlePopRoute`，断言详情被关闭且仍停留在搜索结果。
- [x] 1.2 确认失败原因为背景搜索页的返回拦截器在详情打开时仍启用并先消费返回事件。

## 2. 修复
- [x] 2.1 `ptilo_structural_back_policy.dart` 新增 `PtiloCoveredSurfaceBackScope`（被覆盖表面返回拦截停用）。
- [x] 2.2 气泡宿主 `_withLocalDetail` 在局部详情活跃时用该 scope 包裹背景表面。
- [x] 2.3 搜索、库、设置背景返回拦截器读取 scope；详情区域与评论子页不受影响。

## 3. 验证门禁
- [x] 3.1 新增回归用例单独通过。
- [x] 3.2 `ptilo_behavioral_parity_test.dart` 气泡多层详情回退场景通过。
- [x] 3.3 `ptilo_detail_tab_positions_test.dart` 全部通过。
- [x] 3.4 `flutter analyze` 改动文件仅保留既有 info；`openspec validate fix-bubble-detail-system-back --strict` 通过。

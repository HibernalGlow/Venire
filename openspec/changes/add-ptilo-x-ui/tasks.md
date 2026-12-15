# Tasks

## 1. OpenSpec 规格与桥接加固

- [x] 1.1 创建 `add-ptilo-x-ui` 提案、设计与 `ptilo-x-ui` 规格增量，并在 `openspec/ids.yaml` 注册 `screen.ptilo.x`。验证 `openspec validate --specs --strict` 与 `openspec validate add-ptilo-x-ui --strict`。
- [x] 1.2 在 `bridges/ptilo_bridge/lib/src/ptilo_rust_frb_transport.dart` 加固 `x.*` 异常脱敏及写操作 `X_RESULT_UNKNOWN` 映射，并补充 `bridges/ptilo_bridge/test/ptilo_x_frb_transport_test.dart` 单元测试。

## 2. Ptilo 独立 X 站点与双端页面

- [x] 2.1 在 `vendor/ptilo/flutter` 注册 `PtiloSiteArchetype.social` 与 `kPtiloQuickSiteTemplates` 中的 `x` 站点（位于 `telegram` 之后，保持前 5 项顺序与 13 个主导航 Tab 不变），接入 `ptilo_workspace_sites.dart` 与 `ptilo_workspace_navigation.dart` 的保活/销毁与冷启动恢复。
- [x] 2.2 实现 `vendor/ptilo/flutter/lib/features/x/ptilo_x_page.dart` 与 `x_strings.dart`，复用 `venire_design_system`、`VenireSidebar`、`PtiloMobileWorkspacePill` 与 `PtiloXClient`：支持本地恢复、Cookie Editor JSON 导入、WebDAV 推拉、撤销、`x.capabilities` 停编降级展示，以及在线可用时的查询与受控互动。

## 3. 测试与校验

- [x] 3.1 新增 `vendor/ptilo/flutter/test/sites-platforms/ptilo_x_page_test.dart`（覆盖停编降级态、会话导入/同步/撤销、输入清理、凭据不回显、在线可用模拟查询与 `X_RESULT_UNKNOWN` 不自动重放）。
- [x] 3.2 新增 `vendor/ptilo/flutter/test/sites-platforms/ptilo_x_navigation_test.dart`（覆盖 360dp / 400dp / 1280dp 桌面与移动端切站、选中态、原图库保活、离开销毁与冷启动恢复），并回归 `ptilo_telegram_navigation_test.dart` 与 `ptilo_x_client_test.dart`。
- [x] 3.3 核对 `openspec validate --specs --strict`、`venire.DESIGN` VERIFY 与 Go/xsh 停编边界保持不变。Needs Verification 为 Android 真机及恢复生产 X transport 后的真实账号验收。

## Out of Scope

本轮不恢复 xsh / Go Hub 编译，不接入 Twikit 到生产路径，不批量修改迁移账本，不归档或提交。

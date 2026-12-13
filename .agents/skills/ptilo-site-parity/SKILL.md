---
name: ptilo-site-parity
description: "为 Venire 与独立版 Ptilo 按各外站原网站梳理分类、重排 Tab、接入真实功能并逐项验收。用于 Pawchive、Kemono、Coomer、Booru 等站点的导航优化、QJS / QuickJS 插件开发与测试、同类站迁移、功能补齐和原站对账。"
---

# Ptilo 外站分类与 Tab 适配

以每个站点自己的信息架构和行为为依据。允许调整顺序、层级和控件，保留每项原站功能和 Ptilo 已有扩展。用户要求实施时，沿每个入口接到实际数据和操作结果。仅要求调研、方案或 Skill 时，按该范围交付。

## 从原站建立清单

1. 核实当前站点、规范 sourceId、别名与镜像。记录日期、URL、访问状态和语言。对照桌面侧栏、移动导航、二级页、筛选弹层、详情动作及账户菜单。区分公开可见、需要登录和实测受限。无法访问的部分注明证据缺口，保留待核项。
2. 从原站入口逐项向 Ptilo 映射，再从现有 Ptilo 入口反查遗漏。一个入口含多个独立动作时拆行。对 Pawchive 先读 [原站入口与验收样例](references/pawchive.md)。其他站点重新采集，按站点差异决定能力，不能直接复制同族站点的菜单或接口。
3. 用下表跟踪每项，复用已有任务记录即可。把原站功能、Ptilo 扩展、第三方外链分开记录。合并入口须保留每个动作的可达路径。未接线、受限和待核项留在清单中，不能从验收范围中删除。

| 原站分组、路径和动作 | 前置条件、参数及预期结果 | Ptilo 入口和返回路径 | 实际调用、数据来源 | 测试或截图、剩余差异 |
| --- | --- | --- | --- | --- |
| 帖子 → 热门 | 切换日期与周期，榜单对应变化 | 帖子 → 热门 → 周期 | 追踪至实际请求和排序 | 比较同一日期、周期和页的作品 ID 与顺序 |

## 重排导航

- 独立浏览对象用主 Tab，同一对象的不同列表用次级视图，服务、日期、排序与标签放筛选器。随机跳转、查询、导入等动作放到所属视图。低频入口可收进菜单，写清点击路径，确保窄屏和键盘均可达。
- 分别保存各站点、账户、Tab 的查询、筛选、页码或游标和滚动位置。用稳定标识恢复选择。切站、切账号和快速反向切换时检查旧响应不会覆盖新列表。打开详情、画师页或工作区气泡再返回，恢复来源和上下文。
- 保留已有阅读、快速回顾、气泡、收藏、关注与采集链路。明确区分本地动作和远端同步。只有原站本身指向外部资源的入口可以按外链验收。原生功能只打开网页、显示占位、重复同一列表或只更换标题均算缺口。

## 落到现有代码

涉及站点脚本时，先读 [QJS 开发与实测](references/qjs.md)，再按目标插件的 AGENTS.md 构建。创作者归档站另查 [七个参考仓与源码入口](references/archive-clients.md)，Gelbooru 查 [Booru 客户端对照](references/gelbooru.md)。

- 先读根目录与目标子仓的 AGENTS.md，核实子仓分支和已有改动。Ptilo 页面从 `vendor/ptilo/flutter/lib/features/` 和 `workspace/` 查起。复用 Venire 公共组件、阅读器宿主和已有 Expressive 控件，文案用中英 slang。按能力组装视图，避免在页面散布站点判断。
- 对照 `workspace/ptilo_qjs_site_plugins.dart`、`ptilo_qjs_site_bridge.dart`、外站调用方和 `ptilo_external_work_mapper.dart` 跟踪参数与返回值。两种宿主通过 `venire_source_contracts` 共用 Rossi 的 windcore 和惰性初始化，沿用全局网络策略及配置的站点地址。不要另编 QuickJS 或为独立版分叉。
- 站点脚本负责协议适配。新增领域逻辑放在 `vendor/ptilo/rust/`，经 `PtiloBackendRouter` 和生成绑定消费。无宿主、未覆盖或脚本失败时检查既有 Rust 回退。区分正常空结果和调用失败。写操作结果不明时先读回状态，避免重复切换收藏或关注。

## QuickJS 插件开发

在 `vendor/ptilo/flutter/sites/` 用 pnpm workspace 维护插件。首次运行 `pnpm install --frozen-lockfile`，修改站点的 `index.ts` 后运行 `pnpm -r run build` 和 `pnpm -r test`。测试先检查生成物是否过期，再离线运行内嵌的 CommonJS。版本变更同步更新 `package.json` 和 `getInfo()`。

将 TS、构建脚本、测试、包清单、`pnpm-lock.yaml` 与生成的 `flutter/lib/workspace/ptilo_qjs_pawchive.dart` 一起纳入 Ptilo 版本控制。普通 Flutter 构建直接引用 Dart 常量，不运行 pnpm，不依赖额外的资源路径。

用 `export = {getInfo, ...methods}` 导出脚本，方法接收宿主传入的参数对象，通过 `fetch` 访问配置的 `baseUrl`。在 `ptilo_qjs_site_plugins.dart` 注册版本、bundle 和别名，再经 `ptilo_qjs_site_bridge.dart` 接入真实调用方。逐项核对方法名、参数和映射结果，离线样本通过后仍需验证 windcore 实际调用。

## 验收与交付

1. 对每行检查入口、请求参数、结果语义和返回路径。覆盖加载、空态、失败重试、分页去重、认证变化与窄屏。写操作用受控测试环境验证持久化和失败恢复，未经授权不改变真实账户。
2. 按改动覆盖 Rust、桥接与 Flutter UI 测试。涉及 QuickJS 时，从未打开 Rossi 的冷启动验证首个请求，记录实际命中的站点和方法，另测 Rust 回退。分别列明聚合壳和独立版实测情况。宿主直调通过只能证明该调用成功。
3. 对照原站与 Ptilo 同条件下的行为和截图，写清每个重排决定、剩余缺口和未测条件。涉及 CMP 迁移时另按仓库规则提供 CMP 与 Flutter 真实并排截图，提交或汇报迁移进度时运行 `task verify:migration` 并贴原始输出。原站清单不替代迁移账本，门禁未过不得升为 VERIFIED。

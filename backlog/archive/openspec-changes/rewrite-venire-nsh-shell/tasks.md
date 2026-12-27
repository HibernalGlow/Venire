# Tasks

## 1. 骨架搭建与底座对齐（最小闭环）

- [x] 1.1 在 `Venire/` 根目录建立 `nsh/` 初始目录骨架（`packages/{venire-ui,site-shell,reader-kit}`、`workbench/`、`hosts/desktop-gpui/`）及 OpenSpec 提案文档。
- [ ] 1.2 初始化 NSH 0.11 工具链并安装 `nsh-ui 0.2.x`（`nsh add nsh-ui`），在 `nsh/packages/venire-ui` 中建立唯一导出封装层与 ESLint/TS 导入限制（禁止业务包直接引用 `nsh-ui`）。
- [ ] 1.3 将 `venire.DESIGN` 双主题（CalmUI / EnergyUI）与 `YOI-61` 桌面手感（零回弹阻尼、无波纹、无 BottomSheet）映射到 `venire-ui` 的 `nsh-ui` theme token，产出 Button / Tabs / Popover / Menu / Input 视觉对照截图，确认脱离默认 shadcn 风格。
- [ ] 1.4 在 `nsh/hosts/desktop-gpui` 中验证 Apache Maka 模式（`nsh-platform-gpui` `AppView` 嵌入 `nsh/workbench/`），确认 NSH 0.11 与 Wulfperl 的 GPUI 版本对齐方案，以及原生 Rust 阅读视口（替代空 `MountItem::GpuView`）的同窗合成路径。
- [ ] 1.5 完成 `nsh/spikes/reader-gpu` 小型端到端验证：使用真实 CBZ 归档，经 Rust/Wulfperl 读取和解码后在 NSH GPU view 更新纹理；覆盖页序、翻页边界和损坏归档错误，并记录 NSH GPU 与 GPUI/Swift 平台边界。

## 2. 核心工作台与多站点壳（UI-2）

- [ ] 2.1 在 `nsh/packages/site-shell` 实现按 Ptilo 6 大原型分组的「锚定站点矩阵 Popover」、Keep-Alive 多标签栏（支持同站多开）、分屏双泳道容器与顶部聚合搜索（`all_prisma` + Breeze 源，支持按站泳道 / 混合流切换）。
- [ ] 2.2 实现 `YOI-93` 左侧三态 Skwir 本地库壳（76px 图标轨 ↔ 可拖拽 8px 缝隙面板 ↔ `⌘2` 全屏库），接入 TagSpaces sidecar 与 ADR-175 双语标签显示。
- [ ] 2.3 对接 `bridges/ptilo_bridge` 与新建 `bridges/nsh_rust`（绑定 Wulfperl 7 个统一 Rust 契约及 Host 断连重连协议），验证关闭桌面窗口不中断后台任务、重开窗口可恢复会话。

## 3. 阅读器四态与特色交互组件（UI-3）

- [ ] 3.1 在 `nsh/packages/reader-kit` 实现四态 Reader 状态机（`docked` / `focus` / `mini_dock` / `bar_only`），以及双站点分屏时自动退让为「霹雳悬浮迷你条」的联动规则。
- [ ] 3.2 实现 `BottomBar v3e`、Yoin `FocusMode`（`⌘L` 封面染色极光 + 点阵）、右侧非模态检查器（详情 / 霹雳参数点阵监控与 5 态形变滑块 / 原位 AI 羽化光晕），并挂载原生阅读视口。
- [ ] 3.3 补齐设置页（遵循 `venire-settings-ui` Bento 实时预览与窄屏流式布局）与 `Venire-NSH-Lab` 盘点的 24 个高频组件覆盖校验。

## 4. 性能对照、移动端门禁与渐进切流（UI-4）

- [ ] 4.1 联动 `integrate-rosier-into-wulfperl` 完成 20 万条目目录、冷/热缓存封面、首次开书与连续翻页对照测试，核验核心指标改善 >= 15% 且峰值内存无 > 5% 退化。
- [ ] 4.2 单独验证 `nsh-ui` 编入 Android / iOS ARM64 NSH Runtime SDK 的构建链路与真机触控/内存表现；未通过前移动端继续默认走 `flutter/`。
- [ ] 4.3 确认每个 NSH 页面均具备独立回退到 `flutter/` 的开关，并同步更新 `openspec/ids.yaml` 与迁移账本（仅在真实截图与自动化测试通过后标注 `VERIFIED`）。

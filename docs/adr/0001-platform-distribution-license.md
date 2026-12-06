# ADR-0001：目标平台矩阵、薄壳独立分发与许可证治理

- **状态**：已采纳（独立分发入口于 2026-12-06 经 [ADR-0021](./0021-retire-standalone-app-shells.md) 修订）
- **决策背景**：Venire 需要整合 Rossi、Ptilo、Fushi 与 Prisma 等多个异构项目，同时支持动态切换主入口与随时独立分发 Rossi / Ptilo。

## 决策

1. **平台优先级矩阵**：
   - `flutter/apps/unified`：**macOS + Android** 为一等平台，Windows / Linux 为二等平台。
   - 独立 Rossi 与 Ptilo 由 `vendor/rossi`（Flutter）与 `vendor/ptilo`（Compose Multiplatform）分发，平台工程与发布目标以各子仓库为准。
   - **未来 iOS 扩展预留**：跨语言接口（尤其是 `PtiloCoreTransport`）必须隐藏在纯 Dart 契约后，不在 UI 层硬编码桌面子进程或 Android JNI 细节，确保未来若为 `unified` 补齐 iOS 无需推翻前端架构。
2. **薄分发外壳与动态主入口**：
   - `flutter/apps/*` 仅保留 100–300 行装配代码，不含业务逻辑。
   - `flutter/apps/unified` 通过 `--dart-define=VENIRE_ENTRY=rossi|ptilo` 与运行期配置动态指定默认主入口，未激活模块保持 `dormant` 零驻留。
   - 独立版直接运行子模块，不保留 `flutter/apps` 下的并行壳：`task dev:rossi` 启动 Rossi；`task dev:ptilo` 启动 Compose Desktop，不覆盖 `/Applications` 的现有应用。Flutter Ptilo 用 `task dev ENTRY=ptilo`。
   - `vendor/rossi` 的 `venire` 分支作为 `zephyr` 加入 Venire Pub Workspace，须在 Venire checkout 中构建。`module_rossi` 只保留聚合适配，应用与嵌入式阅读器使用同一源码；播放器和设计系统仍由公共包提供。
3. **统一 GPL-3.0 许可证与源码复用优先**：
   - Venire 根仓统一按 **GPL-3.0** 治理。
   - **硬原则**：代码质量与上游复用优先，禁止为了规避 GPL 而进行 Clean-Room 重写；凡可直接复用的上游源码一律直接复用。

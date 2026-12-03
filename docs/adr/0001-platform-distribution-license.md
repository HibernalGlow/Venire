# ADR-0001：目标平台矩阵、薄壳独立分发与许可证治理

- **状态**：已采纳（2026-12-03）
- **决策背景**：Venire 需要整合 Rossi、Ptilo、Fushi 与 Prisma 等多个异构项目，同时支持动态切换主入口与随时独立分发 Rossi / Ptilo。

## 决策

1. **平台优先级矩阵**：
   - `flutter/apps/unified` 与 `flutter/apps/ptilo_standalone`：**macOS + Android** 为一等平台，Windows / Linux 为二等平台。
   - `flutter/apps/rossi_standalone`：完整保留 **macOS / Android / Windows / Linux / iOS / HarmonyOS NEXT**。
   - **未来 iOS 扩展预留**：跨语言接口（尤其是 `PtiloCoreTransport`）必须隐藏在纯 Dart 契约后，不在 UI 层硬编码桌面子进程或 Android JNI 细节，确保未来若为 `unified` 补齐 iOS 无需推翻前端架构。
2. **薄分发外壳与动态主入口**：
   - `flutter/apps/*` 仅保留 100–300 行装配代码，不含业务逻辑。
   - `flutter/apps/unified` 通过 `--dart-define=VENIRE_ENTRY=rossi|ptilo|fushi|prisma` 与运行期配置动态指定默认主入口，未激活模块保持 `dormant` 零驻留。
   - `rossi_standalone` / `ptilo_standalone` 仅依赖各自模块与公共 UI 包，编译产物自动剔除其他模块及原生库。
3. **统一 GPL-3.0 许可证与源码复用优先**：
   - Venire 根仓统一按 **GPL-3.0** 治理。
   - **硬原则**：代码质量与上游复用优先，禁止为了规避 GPL 而进行 Clean-Room 重写；凡可直接复用的上游源码一律直接复用。

# ADR-0021：移除 `rossi_standalone` 与 `ptilo_standalone` 并行壳，收敛至 `vendor` 单一真源

- **状态**：已采纳
- **日期**：2026-12-06
- **关联决策**：[ADR-0001](./0001-platform-distribution-license.md)、[ADR-0003](./0003-per-module-vendor-and-upstream-sync.md)、[ADR-0006](./0006-parity-and-verification-gates.md)、[ADR-0007](./0007-unified-widget-board-and-fushi-scope.md)、[ADR-0013](./0013-unified-app-icon-and-brand-assets.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)、[ADR-0019](./0019-freya-storage-and-breeze-compatibility.md)

## 决策背景

1. `flutter/apps/rossi_standalone` 历史上从 Rossi 复制了一整套 Flutter 源码，与真实 submodule `vendor/rossi` 形成两份并行代码并持续产生漂移。
2. `flutter/apps/ptilo_standalone` 仅包含 `pubspec.yaml` 与 28 行 `lib/main.dart` 薄启动壳，与 `flutter/apps/unified` 的 Ptilo 入口以及 `vendor/ptilo`（Compose Multiplatform）重复。
3. 同时维护两套独立壳徒增同步成本与分叉风险，违背单一真源原则。

## 核心决策

1. **彻底移除并行壳**：
   - 安全删除 `flutter/apps/rossi_standalone` 与 `flutter/apps/ptilo_standalone`，不再在 `flutter/apps/` 下新增 Rossi/Ptilo 独立分发壳或源码副本；
   - `flutter/apps/` 仅保留 `unified` 与 `venire_studio`。

2. **Rossi 单一真源（`vendor/rossi` `venire` 分支）**：
   - 将原 `rossi_standalone` 的有效改动三方合回 `vendor/rossi`（`venire` 分支）；
   - `vendor/rossi`（包名 `zephyr`）在 [pubspec.yaml](../../vendor/rossi/pubspec.yaml) 声明 `resolution: workspace` 并加入根 [pubspec.yaml](../../pubspec.yaml) 的 Pub Workspace，移除子目录 `pubspec.lock` 并在 [vendor/rossi/.gitignore](../../vendor/rossi/.gitignore) 中忽略，直接消费 `venire_design_system` 与 `../../flutter/packages/venire_media_player`；
   - `flutter/modules/module_rossi` 仅保留聚合适配层，独立运行（`task dev:rossi`）与聚合壳内嵌/阅读器复用共享同一份 `vendor/rossi` 源码；
   - 统一壳与 CI 引用路径统一切至 `vendor/rossi`：包括 `flutter/apps/unified/asset -> ../../../vendor/rossi/asset` 符号链接、[unified/android/app/build.gradle.kts](../../flutter/apps/unified/android/app/build.gradle.kts) 签名回退、[unified/macos/Runner.xcodeproj/project.pbxproj](../../flutter/apps/unified/macos/Runner.xcodeproj/project.pbxproj) 的 `build_macos_gpu_present.sh` 调用，以及 [.github/workflows/android.yml](../../.github/workflows/android.yml)。

3. **Ptilo 入口分工**：
   - 独立桌面版直接运行 `vendor/ptilo` 的 Compose Multiplatform 入口（`task dev:ptilo` → `./gradlew --no-daemon :desktopApp:run`，不覆盖 `/Applications` 现有安装）；
   - Venire Flutter 版 Ptilo 继续在 `flutter/modules/module_ptilo` 维护，通过 `flutter/apps/unified` 装配运行（`task dev ENTRY=ptilo` / 默认 `task`）。

4. **上游隔离与反补边界**：
   - `vendor/rossi` 的 `venire` 分支因参与根 Pub Workspace 且 [page_order.rs](../../vendor/rossi/rust/local_core/src/page_order.rs) 的扩展名同步校验指向 Venire 共享包 `venire_media_player`，须在 Venire checkout 根目录通过 `task pub` 构建；
   - 原仓库 `main` 分支保持独立构建不受污染；按 [ADR-0003](./0003-per-module-vendor-and-upstream-sync.md) 向 `main` 反补时仅挑选可脱离 Venire 工作区独立构建的提交，不整支合入 Venire 工作区接线。

## 安全删除核对与迁移证据

- **Rossi 源码合入**：`rossi_standalone` 的 91 处差异文件（含原有 18 个未提交改动）已 0 冲突三方合入 `vendor/rossi`（`venire` 分支），核对备份目录后无非缓存源码文件遗漏。
- **本机 gitignore 资产迁入**：`android/key.properties`、`android/Breeze-key.keystore`、`android/local.properties`、`.env.proxy`、`third_party/android_sysroot` 与 `rust/target -> /Volumes/BOX/rossi-target` 软链均已落位 `vendor/rossi` 并保持 gitignore，不污染版本库。
- **Ptilo 独立壳核对**：`ptilo_standalone` 仅含 `pubspec.yaml` 与 `lib/main.dart`（2 个薄壳文件），无独有业务逻辑。
- **临时备份清理**：迁移核对与测试完成后，已安全删除本地临时备份 `~/.venire-dedup.8yfu5OD5`。

## 影响与运维口径

- 开发者检出 Venire 后需初始化子模块并在仓库根执行 `task pub` 解析 Pub Workspace（含 `vendor/rossi`）。
- 日常开发与调试统一使用 [Taskfile.yml](../../Taskfile.yml) 入口：`task dev`（默认聚合壳 `ENTRY=ptilo`）、`task dev ENTRY=rossi`、`task dev:rossi`、`task dev:ptilo`。

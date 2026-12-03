# ADR-0002：Core 与 Flutter 物理分离、Rust-First、共享缓存与存储分治

- **状态**：已采纳（2026-12-03，替代早期 `upstreams/` 软链草稿）
- **决策背景**：为了方便未来将核心能力迁移到其他 UI 框架、CLI 或 MCP，同时避免 16 GB 内存设备出现多运行时膨胀和重复编译。

## 决策

1. **物理目录四域分离**：
   - `core/`：框架无关的 **Rust Workspace**（零 Flutter/UI 依赖）。
   - `core_jvm/`：Ptilo 的 Kotlin/JVM 核心（依赖 OkHttp/Retrofit 与 `vendor/pixiv-shaft`、`vendor/pipixiv` 源码直连同步），直接迁入 Venire 本仓维护。
   - `bridges/`：极薄的语言胶水层（`bridges/flutter_frb` 使用 FRB 2.12.0；`bridges/ptilo_jvm` 提供 Android JNIgen + 桌面懒启动本地 Daemon）。
   - `flutter/`：所有与 Flutter 框架绑定的 UI 包（`packages/`）、隔离业务模块（`modules/`）与分发外壳（`apps/`）。
2. **Rust-First 迁移边界**：
   - **已有 Rust 直接迁入 `core/`**：`windcore`、`local_core`、`ocr_core`、`gpu_present`、`operation_binding_core`。
   - **非 Rust 但纯逻辑且工程量小 → 迁入 `core/` Rust**：`venire_library`（统一 SQLite 索引库）、`venire_gesture_core`（`$1 Unistroke` 手势识别，汇入 `operation_binding_core`）、跨源标签匹配与查询工具。
   - **重度 JVM 上游绑定 → 保留在 `core_jvm/`**：Android 端走 Gradle `includeBuild` + JNIgen 同进程直调；桌面端走懒启动本地 Daemon（开发期 OpenJDK 21，发版期 `jlink` 精简运行时，未用时 0 内存）。
   - **高频帧内 UI 几何与控件 → 留在 `flutter/packages/`**：如 `venire_swimlane` 帧内布局计算，避免每帧跨 FFI 开销。
3. **跨项目共享构建缓存**：
   - **Rust**：终端 `cargo` 指向 `/Volumes/BOX/rossi-target`；FRB `hook/build.dart` 指向 `/Volumes/BOX/rossi-target/native-assets-hook`（保留 macFUSE `CARGO_BUILD_JOBS=1` 与 macOS `CARGO_PROFILE_RELEASE_STRIP=none` 保护）。
   - **Gradle**：共用本机 APFS `~/.gradle/caches` 与 `org.gradle.configuration-cache=true`（严禁将 `GRADLE_USER_HOME` 指向 `/Volumes/BOX` macfuse）。
4. **数据库分治 + 统一索引层**：
   - 各引擎保留自身底层库（Rossi SQLite/ObjectBox、Ptilo Room v14、Fushi Drift、Prisma 缓存），保证上游升级零 schema 冲突。
   - `core/venire_library`（Rust `rusqlite`）维护轻量统一索引表：`unified_favorites`、`unified_keeps`、`unified_reading_progress`、`unified_tag_aliases`、`workspace_bubbles_state`。

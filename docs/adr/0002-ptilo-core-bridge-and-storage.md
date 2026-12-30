# ADR-0002：Ptilo Kotlin Core 双端接入与三库分治策略

> 所属合集：[Venire 架构决策记录（ADR）索引](README.md) · v1.0 定稿  
> 适用仓库：`/Users/glow/Base/Code/Freya/Venire`

- **状态**：已采纳（Q3-A、Q4-A；Android 端传输方式已由 [ADR-0014](./0014-ptilo-bridge-event-stream-and-single-channel.md) 修订）
- **决策**：
  1. **Ptilo Kotlin Core 零重写双通道桥接**：
     - **Android 端**：通过 `gradle/shared-cache.gradle.kts` 使用 Gradle `includeBuild` 直接挂载 `vendor/ptilo` 的纯核心模块（`:core:domain`、`:core:application`、`:infrastructure:pixiv-network`、`:infrastructure:booru-network`、`:infrastructure:storage`）。~~早期设想经由 Flutter JNIgen 同进程直调~~，**已由 [ADR-0014](./0014-ptilo-bridge-event-stream-and-single-channel.md) 正式修订为单入口 `MethodChannel("org.venire.ptilo/bridge")` + `EventChannel("org.venire.ptilo/bridge_events")` 直接复用 `PtiloBridgeDispatcher`**，免去逐方法维护 JNIgen 绑定，与桌面端共享同一套 JSON 协议与 Dart `PtiloCoreClient`。
     - **Desktop 端（macOS / Windows / Linux）**：复用 Ptilo 现有 `:cli` / `:core:application` 边界，封装为**按需懒启动本地 Daemon**（Unix Domain Socket / localhost JSON-RPC）。开发期复用本机 OpenJDK 21，正式分发版打包 `jlink` 精简运行时；未激活 Ptilo 模块时进程不启动（0 内存）。
  2. **共享构建缓存**：
     - Rust（Cargo）：`.cargo/config.toml`、`nsh/workbench/.cargo/config.toml` 与 `Taskfile.yml` 统一指向 `nsh/workbench/target`（内盘）。
     - Gradle：共用本机 APFS `~/.gradle/caches` 与 `org.gradle.configuration-cache=true`（严禁将 `GRADLE_USER_HOME` 指向 `/Volumes/BOX` macfuse）。
  3. **数据库分治 + 统一索引层（`venire_library`）**：
     - **底层引擎各管各库**：Rossi 保留既有 SQLite/ObjectBox，Ptilo 保留 Room v14（含按需标签池 5 表），Fushi 保留 Drift，Prisma 保留自身缓存库——确保任何上游 schema 升级零冲突。
     - **顶层统一索引库 `venire_library`（SQLite）**：仅记录跨源统一状态：
       - `unified_favorites`（统一收藏 / 收藏夹分组）
       - `unified_keeps`（独立本地留存 Keep，无数字评分）
       - `unified_reading_progress`（跨源漫画/小说/视频阅读进度）
       - `unified_tag_aliases`（跨 Pixiv / Booru / Pawchive / Breeze 标签映射与黑名单）
       - `workspace_bubbles_state`（全局气泡栈持久化）

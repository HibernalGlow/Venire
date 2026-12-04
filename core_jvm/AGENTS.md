# `core_jvm/` Agent 规则（Ptilo 纯血 Kotlin 后端核心）

- **纯血 Kotlin / CMP 兼容与 Submodule 铁律（[ADR-0011](../docs/adr/0011-ptilo-pure-kotlin-cmp-compatibility.md)、[ADR-0003](../docs/adr/0003-per-module-vendor-and-upstream-sync.md)）**：
  1. 本目录及所引用的 Ptilo 核心模块（`:core:contracts`、`:core:domain`、`:core:application`、`:infrastructure:*`、`:gesture-engine:core`、`:cli`、`:mcp`）必须保持 **100% 纯 Kotlin（KMP / Compose Multiplatform 兼容）**。
  2. `core_jvm/ptilo_bridge` 通过 Gradle Composite Build（`includeBuild("../../vendor/ptilo")`）直接复用真实 git submodule `vendor/ptilo`（跟踪 `venire` 分支），禁止拷贝散落到 `core_jvm/ptilo_core` 或 Dart 层，也禁止硬编码外部同级路径。
  3. `core_jvm/ptilo_bridge` 只负责把 Ptilo 纯 Kotlin 用例、按需标签池、手势识别、统计与同步包装为无头 NDJSON JSON-RPC 守护进程（Desktop 懒启动）与 Android JNIgen 统一契约。
  4. 新增任何 Ptilo 业务能力，先在 `vendor/ptilo` 的 `venire` 分支落盘、补齐 JUnit4 测试并提交，再回 Venire 主仓更新 gitlink 指针并在 `ptilo_bridge` 暴露对应 RPC 方法。
- **单文件行数上限**：每个 `.kt` / `.kts` 文件严格 `<= 1000` 物理行。
- **构建规范**：使用 OpenJDK 21，Gradle 缓存使用本机 APFS，禁止指向 `/Volumes/BOX`。

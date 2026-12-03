# `core_jvm/` Agent 规则（Ptilo 纯血 Kotlin 后端核心）

- **纯血 Kotlin / CMP 兼容铁律（[ADR-0011](../docs/adr/0011-ptilo-pure-kotlin-cmp-compatibility.md)）**：
  1. 本目录及所引用的 Ptilo 核心模块（`:core:contracts`、`:core:domain`、`:core:application`、`:infrastructure:*`、`:gesture-engine:core`、`:cli`、`:mcp`）必须保持 **100% 纯 Kotlin（KMP / Compose Multiplatform 兼容）**。
  2. 通过 Gradle Composite Build（`includeBuild`）直接复用 Ptilo 纯 Kotlin 模块，禁止把上游或 Ptilo 业务逻辑拷贝散落到 Dart 层。
  3. `core_jvm/ptilo_bridge` 只负责把 Ptilo 纯 Kotlin 用例、按需标签池、手势识别、统计与同步包装为无头 NDJSON JSON-RPC 守护进程（Desktop 懒启动）与 Android JNIgen 统一契约。
  4. 新增任何 Ptilo 业务能力，先在纯 Kotlin 层落盘并补齐 JUnit4 测试，再在 `ptilo_bridge` 暴露对应 RPC 方法。
- **单文件行数上限**：每个 `.kt` / `.kts` 文件严格 `<= 1000` 物理行。
- **构建规范**：使用 OpenJDK 21，Gradle 缓存使用本机 APFS，禁止指向 `/Volumes/BOX`。

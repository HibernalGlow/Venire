# `bridges/ptilo_jvm/` Agent 规则（薄桥接层）

- **薄胶水边界（[ADR-0011](../../docs/adr/0011-ptilo-pure-kotlin-cmp-compatibility.md)）**：
  1. 本包是连接 Flutter 前端与 `core_jvm/ptilo_bridge`（纯血 Kotlin 后端）的**纯 Dart 薄桥接层**。
  2. 只允许包含：NDJSON JSON-RPC 传输、Desktop JVM Daemon 按需懒启停（未激活时 0 内存）、Android JNIgen 抽象通道、强类型 DTO 编解码与故障隔离降级。
  3. **严禁在本包中重写 Ptilo 后端业务算法**（如 Search V3 规则、标签池查询编译、手势识别算法等均留在纯 Kotlin 后端）。
- **零 Flutter 依赖**：本包保持纯 Dart（不依赖 `package:flutter`），方便 CLI/脚本测试与未来多端复用。
- **单文件行数上限**：每个 `.dart` 文件严格 `<= 1000` 物理行。

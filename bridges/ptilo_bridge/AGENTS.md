# `bridges/ptilo_bridge/` Agent 规则（薄桥接层）

- **薄胶水边界（[ADR-0018](../../docs/adr/0018-ptilo-rustification-and-dual-bindings.md)）**：
  1. `PtiloBackendRouter` 默认将 Rust 能力送往 `PtiloRustFrbTransport` 的异步 FRB 生成绑定；不要新增 `dart:ffi` 或手写动态库符号分发器。
  2. Desktop NDJSON Daemon 与 Android MethodChannel 只保留为独立的 Kotlin 兼容回退。改动路由需要测试实际命中的生成绑定，不能只测回退。
  3. 本包只做传输、JSON/DTO 转换和错误处理；不得重写 Rust core 的业务逻辑。
- **零 Flutter 依赖**：本包保持纯 Dart（不依赖 `package:flutter`），方便 CLI/脚本测试与未来多端复用。
- **单文件行数上限**：每个 `.dart` 文件严格 `<= 1000` 物理行。

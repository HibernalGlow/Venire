# Venire 架构总览（Core 与 Flutter 严格分离 · Rust-First · Vendor 治理）

Venire 是统一聚合与多端分发仓库：通过真实 git submodule 在 `vendor/` 下挂载 Rossi 与 Ptilo 子仓库并各自独立工作在 `venire` 分支上（[ADR-0003](adr/0003-per-module-vendor-and-upstream-sync.md)），确保互不撞车且随时可双向合并反补。

## 1. 顶层目录边界（框架无关核心 vs Flutter 专用层）

```text
Venire/
├── core/                  # 【框架无关 Rust 核心入口】零 Flutter/UI 依赖
│   ├── rossi_rust -> ../vendor/rossi/rust  # 相对软链直通 vendor/rossi 子模块 Rust Workspace（含 windcore/local_core/ocr_core/gpu_present/operation_binding_core）
│   └── ptilo_rust -> ../vendor/ptilo/rust  # 同一 Rust 核心供 Flutter 与 Kotlin/CMP 消费（ADR-0018）
│
├── core_jvm/              # 【Ptilo Kotlin/KMP 兼容桥接层】过渡回退（ADR-0011 / ADR-0014 / ADR-0018）
│   └── ptilo_bridge/      # 通过 includeBuild("../../vendor/ptilo") 直连 vendor/ptilo 子模块，提供 NDJSON JSON-RPC + event 推流守护桥
│
├── bridges/               # 【薄桥接层】只做语言胶水，不含业务逻辑
│   ├── flutter_frb/       # FRB 2.12.0 + hook/build.dart（复用 /Volumes/BOX/rossi-target/native-assets-hook）
│   └── ptilo_jvm/         # Ptilo 薄桥接客户端：FRB 为目标 Rust 通道，NDJSON / MethodChannel 保留 Kotlin 回退
│
├── flutter/               # 【Flutter 专用层】全部与框架绑定的 UI、状态壳与分发入口
│   ├── packages/          # 领域无关公共包（venire_contracts / runtime / shell_ui / swimlane / bubbles / bento / quick_review）
│   ├── modules/           # 隔离业务模块（module_rossi / module_ptilo / module_fushi / module_prisma）
│   └── apps/              # 薄分发外壳（unified / venire_studio）
│
└── vendor/                # 【真实 Git Submodule 层】自带独立 .git，各自在 venire 分支工作（ADR-0003）
    ├── rossi/             # HibernalGlow/rossi.git (branch: venire) + 嵌套 vendor/mimageviewer
    └── ptilo/             # HibernalGlow/Ptilo.git (branch: venire)；已移除全部嵌套 upstream submodule，仅保留普通目录 upstream/pixiv-api（Rust 本地 crate）
```

Rossi Flutter 代码以 `vendor/rossi` 为唯一维护点，既独立运行，也通过 `module_rossi` 接入聚合壳。Ptilo 独立版运行 `vendor/ptilo` 的 Compose 应用；Flutter 版保留在 `module_ptilo`，由聚合壳装配。开发入口分别为 `task dev:rossi`、`task dev:ptilo` 和 `task dev ENTRY=ptilo`。

## 2. Rust-First 迁移原则

| 类别 | 策略 | 具体模块 |
| :--- | :--- | :--- |
| **原本就是 Rust** | 直接迁入 `core/`，零重写 | `windcore`、`local_core`、`ocr_core`、`gpu_present`、`operation_binding_core` |
| **原非 Rust，但纯逻辑且工程量小** | 迁入 `core/` 成为框架无关 Rust crate | `venire_library`（统一 SQLite 索引）、`venire_gesture_core`（`$1 Unistroke` 手势识别）、跨源标签映射/查询引擎 |
| **重度绑定 JVM 上游同步** | 暂留 `core_jvm/` 直接在本仓维护 | Pixiv 网络/ECH/QUIC（直连 `vendor/pixiv-shaft`、`vendor/pipixiv`），避免破坏上游同步 |
| **高频帧内 UI 几何与动画** | 留在 `flutter/packages/` 纯 Dart | `venire_swimlane` 帧内 `LayoutBuilder` 计算、MD3E 弹簧动画、Flutter Widget 渲染 |

## 3. Ptilo 跨语言绑定

Ptilo 的领域逻辑以 `vendor/ptilo/rust/` 为单一真源，双端按 [ADR-0018](adr/0018-ptilo-rustification-and-dual-bindings.md) 收口：Flutter → Rust 优先经 `PtiloCoreClient` / `PtiloBackendRouter` 使用 **FRB 生成绑定**；Kotlin/CMP → Rust 优先使用 **Gobley + UniFFI 生成绑定**。业务层不直接使用手写 `dart:ffi`、JNI 或 JNA；网络、磁盘、数据库和耗时计算不得阻塞 UI isolate / 主线程。现有手写桥与纯 Kotlin 回退属于过渡路径，验收须单独证明运行时实际命中生成绑定。

## 4. 共享构建缓存

- **Rust**：`.cargo/config.toml` 与 `Taskfile.yml` 指向 `/Volumes/BOX/rossi-target`；`bridges/flutter_frb/hook/build.dart` 指向 `/Volumes/BOX/rossi-target/native-assets-hook`（含 macFUSE 串行防丢 rlib 与 macOS `STRIP=none` 保护）。
- **Gradle**：共用本机 APFS `~/.gradle/caches`（避免 `/Volumes/BOX` macfuse 锁冲突）。
- **Flutter**：锁定 `3.50.x` 与单一根 `pubspec.yaml` Pub Workspace。

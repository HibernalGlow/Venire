# Venire 架构总览（Core 与 Flutter 严格分离 · Rust-First · Vendor 治理）

Venire 是后续主力自维护仓库：Rossi 与 Ptilo 的自有业务源码直接迁入本仓演进，仅将真正的**外部第三方上游**放进 `vendor/`（与 Rossi 的 `vendor/mimageviewer` 同款模式）。

## 1. 顶层目录边界（框架无关核心 vs Flutter 专用层）

```text
Venire/
├── core/                  # 【框架无关 Rust 核心 Workspace】零 Flutter/UI 依赖，可被未来任意端/CLI/MCP 复用
│   ├── windcore/          # Breeze JS 插件沙箱（rquickjs）、网络、压缩包、同步
│   ├── local_core/        # 散图 / CBZ / CBR / JXL / AVIF 无损解码
│   ├── ocr_core/          # 漫画成品页六步 OCR + LaMa 擦字 + 翻译
│   ├── gpu_present/       # wgpu + Metal 零拷贝呈现引擎
│   ├── operation_binding_core/ # JSON v2 多设备键位映射
│   ├── venire_library/    # （新增 Rust）统一 SQLite 索引库（收藏/留存/进度/标签映射/气泡栈）
│   └── venire_gesture_core/    # （迁移 Rust）$1 Unistroke 单笔手势识别，接入 operation_binding_core
│
├── core_jvm/              # 【纯血 Kotlin/KMP 后端核心】100% 保持 Compose Multiplatform (Ptilo) 兼容，通过 Gradle includeBuild 零拷贝直连 Ptilo 纯 Kotlin 模块与桥接守护进程（ADR-0011）
│   └── ptilo_bridge/      # 纯 Kotlin NDJSON JSON-RPC 守护桥，暴露 Ptilo 全量用例、按需标签池与手势引擎
│
├── bridges/               # 【薄桥接层】只做语言胶水，不含业务逻辑
│   ├── flutter_frb/       # FRB 2.12.0 + hook/build.dart（复用 /Volumes/BOX/rossi-target/native-assets-hook）
│   └── ptilo_jvm/         # 纯 Dart 薄桥接客户端（Desktop 懒启动本地 Kotlin Daemon + Android JNIgen 契约）
│
├── flutter/               # 【Flutter 专用层】全部与框架绑定的 UI、状态壳与分发入口
│   ├── packages/          # 领域无关公共包（venire_contracts / runtime / shell_ui / swimlane / bubbles / bento / quick_review）
│   ├── modules/           # 隔离业务模块（module_rossi / module_ptilo / module_fushi / module_prisma）
│   └── apps/              # 薄分发外壳（unified / rossi_standalone / ptilo_standalone）
│
└── vendor/                # 【纯外部第三方上游】只放外部仓库（mimageviewer / pixiv-shaft / pipixiv / fushi / prisma）
```

## 2. Rust-First 迁移原则

| 类别 | 策略 | 具体模块 |
| :--- | :--- | :--- |
| **原本就是 Rust** | 直接迁入 `core/`，零重写 | `windcore`、`local_core`、`ocr_core`、`gpu_present`、`operation_binding_core` |
| **原非 Rust，但纯逻辑且工程量小** | 迁入 `core/` 成为框架无关 Rust crate | `venire_library`（统一 SQLite 索引）、`venire_gesture_core`（`$1 Unistroke` 手势识别）、跨源标签映射/查询引擎 |
| **重度绑定 JVM 上游同步** | 暂留 `core_jvm/` 直接在本仓维护 | Pixiv 网络/ECH/QUIC（直连 `vendor/pixiv-shaft`、`vendor/pipixiv`），避免破坏上游同步 |
| **高频帧内 UI 几何与动画** | 留在 `flutter/packages/` 纯 Dart | `venire_swimlane` 帧内 `LayoutBuilder` 计算、MD3E 弹簧动画、Flutter Widget 渲染 |

## 3. 共享构建缓存

- **Rust**：`.cargo/config.toml` 与 `Taskfile.yml` 指向 `/Volumes/BOX/rossi-target`；`bridges/flutter_frb/hook/build.dart` 指向 `/Volumes/BOX/rossi-target/native-assets-hook`（含 macFUSE 串行防丢 rlib 与 macOS `STRIP=none` 保护）。
- **Gradle**：共用本机 APFS `~/.gradle/caches`（避免 `/Volumes/BOX` macfuse 锁冲突）。
- **Flutter**：锁定 `3.50.x` 与单一根 `pubspec.yaml` Pub Workspace。

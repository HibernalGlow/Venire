# venire_unified（Venire 聚合壳）

Venire 的全量聚合分发外壳。按 ADR-0001 与 ADR-0007，本目录只做入口装配与平台工程，
不含业务逻辑。Flutter 模块由 `flutter/modules/` 装配，Rossi 的应用与阅读器源码位于 `vendor/rossi`。

## 应用标识

| 平台 | 标识 |
| --- | --- |
| Android `applicationId` / `namespace` | `com.hibernalglow.venire` |
| macOS `PRODUCT_BUNDLE_IDENTIFIER` | `com.hibernalglow.venire` |

与 `vendor/rossi`（`com.hibernalglow.rossi`）共用 `com.hibernalglow` 前缀。
包名一旦上架即永久不可改，新增平台时沿用同一串，不要再用 `flutter create` 的默认
`org` 生成新值 —— 那会得到 `dev.venire.*` 这类并未持有的域名。

### 三个 buildType 共用包名与签名

`debug` / `profile` / `release` 的 `applicationId` 完全相同，签名也统一指向同一把
key。文件末尾的 `afterEvaluate` 门禁会拦住任何 `applicationIdSuffix`：包名相同而
签名不同会让 debug 包装不到已安装的 release 包上，唯一出路是卸载重装，而卸载会连
`/data/user/0/com.hibernalglow.venire` 整个删掉。

## 应用图标

决策与验收判据见 [ADR-0013](../../../docs/adr/0013-unified-app-icon-and-brand-assets.md)。

- **唯一来源**：`branding/venire_icon.svg`（拱门 + 三个由远及近的形体，取自庄方宜色板；
  SVG 必须用 `tools/branding/gen_venire_icon_svg.py` 生成，不要手改）。
- **重新生成**（需 `rsvg-convert` 与 `magick`）：

  ```bash
  python3 tools/branding/gen_venire_icon_svg.py flutter/apps/unified/branding/venire_icon.svg
  python3 tools/branding/export_venire_icon.py
  ```

- **导出产物**：macOS 7 个尺寸写入 `macos/Runner/Assets.xcassets/AppIcon.appiconset/`；
  Android 旧式 `ic_launcher.png` 5 档与自适应前景/背景层写入 `android/app/src/main/res/`。
- **禁止写入 `asset/`**：`asset` 是指向 `vendor/rossi/asset` 的符号链接，导出脚本
  写进去会覆盖 Rossi 的图标。
- **运行时**：Flutter 侧没有任何界面读取图标位图；`pubspec.yaml` 里的
  `asset/image/app-icon.png` 仍解析到 Rossi 的猫头，新增应用内品牌位图时须另建独立
  资源目录。

## 数据目录

macOS 可按 [Freya 迁移操作手册](../../../docs/FREYA_MIGRATION.md) 激活同一份 Rossi/Ptilo
持久数据。激活后独立入口和本壳读取 `~/Library/Application Support/Freya/data/` 下对应业务域。
未激活时保留原有路径，先对账而不是在首次启动时覆盖旧库。Android 仍按原有私有路径运行，
共享目录门禁见 [ADR-0019](../../../docs/adr/0019-freya-storage-and-breeze-compatibility.md)。

## 主入口

独立 Rossi 与 Ptilo 分别运行 `task dev:rossi`（Flutter）和 `task dev:ptilo`（Compose Desktop）。
运行本壳里的 Flutter Ptilo 用 `task dev ENTRY=ptilo`。

通过 `--dart-define=VENIRE_ENTRY=rossi|ptilo` 指定默认主入口，默认 `rossi`。
Ptilo 通过 `VenireNovelReaderHost` 原地打开 Fushi 小说阅读器。Fushi 仅注册为内嵌能力，不设独立顶级 UI 入口（ADR-0007）。

## Ptilo Rust 绑定打包

- macOS 的 Runner 构建阶段将 `libptilo_uniffi.dylib` 放进应用 `Contents/Frameworks`；Android Gradle 为 Flutter 请求的 ABI 构建 `libptilo_uniffi.so`，并校验 FRB 导出再打包。两端使用同一个 Rust crate，不在 Dart 层查找业务符号。
- Android 需为目标 ABI 安装 Rust target：`aarch64-linux-android`（arm64）、`x86_64-linux-android`（x86_64 模拟器）、`armv7-linux-androideabi`（32 位 ARM）。构建 arm64 性能验收包可用 `flutter build apk --profile --target-platform android-arm64 --dart-define=VENIRE_ENTRY=ptilo`。
- Unified 同时编译 Rossi 的 native assets。若 Android 构建报 `E0463: can't find crate for core`，核对 `PATH` 中的 `rustc` 是否与 `vendor/rossi/rust/rust-toolchain.toml` 一致，以及 Android target 是否装在该工具链下；已安装 target 的 Rustup 工具链不等于 Homebrew 的 `rustc` 也有该 target。
- Android 用宿主 Context 初始化系统证书验证与应用私有 SQLite，随后所有 Ptilo Rust 业务 RPC 走异步 FRB；NDJSON / MethodChannel 的 Kotlin 业务回退仍单独保留。
- Android Gradle 从 rustls 官方仓库的固定 commit 下载证书验证器 AAR，校验 SHA-256 后打包；不依赖自定义 Maven 镜像或 CMP 的 QA 构建产物。

## 当前平台

已有 `android/` 与 `macos/`。ADR-0001 中列为二等平台的 Windows / Linux，以及预留的
iOS，平台工程尚未落地。

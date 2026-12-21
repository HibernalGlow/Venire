# Flutter 到 NSH 第一轮工程基底验证

日期为 2026-12-21。工作树位于 `/Users/glow/.paseo/worktrees/3vacoxfh/migrate-flutter-to-nsh`，分支是 `migrate-flutter-to-nsh`。所有修改均未提交。Venire 默认 unified、Rossi 独立及 Ptilo 独立三款都保留完整 Flutter 入口。NSH 开关默认关闭，只有显式调试构建才打开。本轮未改生产默认值或迁移账本。

## 日用回退基线与接线样例

三款 macOS Debug 产品分别使用原始 Flutter 入口构建，副本保留在 `build/nsh/baseline/`。验证器在独立临时 HOME 中分别启动三款 app，实际观察到 Rossi 的 2560×1440、Ptilo 与 unified 各自的 2560×1704 可见窗口，启动日志出现 Rust 初始化标记，启动 8 秒内未自动打开实验页。事件记录和窗口截图保留在 git 忽略的 `build/nsh/macos-baseline-4nwwmtly/`。没有将 Ptilo 默认站点内容截图写入仓库。

`build/nsh/Venire-e2e.app` 是本机使用的完整统一壳测试构建。实测点击 Rossi 路由内文件卡中的图片入口，取消后再次打开 NSH 原生选择器并选择临时生成的 `02.png`。它在同一窗口经过现有 FRB `fileManagerOpenEntry` 和携带 `entryHint=02.png` 的 `ComicReadRoute`，Reader 日志记录 `local=true hint=1`，定位到第 2/3 页。Reader 调度、缓存、旧呈现器和图片读取继续使用 Rossi 原实现。Esc 返回原文件卡。五张隔离合成图片证据见[截图目录](../screenshots/migrate-flutter-to-nsh/)。

在临时 E2E 副本上移除 NSH dylib 后，实际收到 `NSH host missing`，原文件卡仍可用。点击旧缩略图 `02.png` 同样在旧 Reader 看到第 2/3 页并回到原卡片。该场景验证缺库时面板不会遮住原卡，用户仍可手动点击原缩略图。

## 构建与可复现入口

```sh
task nsh:prepare
task nsh:baseline
tools/nsh/e2e --list
tools/nsh/e2e macos-baseline
task nsh:test
task nsh:macos
tools/nsh/e2e macos-daily
python3 tools/nsh/check_products.py macos
tools/nsh/run macos e2e
python3 tools/nsh/check_products.py macos e2e
tools/nsh/e2e macos-embed
tools/nsh/e2e macos-fallback
task nsh:android-baseline
task nsh:android
tools/nsh/run android e2e
python3 tools/nsh/check_products.py android
python3 tools/nsh/check_products.py android e2e
DEVICE="$DEVICE" tools/nsh/e2e android-embed
task verify:migration
task verify:ui-design-system
```

E2E 入口列出已注册场景，未知名称返回 1。macOS 输入只发给隔离启动子进程的窗口。Android 先检查物理设备序列、在线状态、已安装 APK SHA256。缺机或 offline 设备均返回失败，不伪造通过。首次构建固定 NSH 0.10.1 CLI 和 Android AAR SHA256。`task nsh:android-baseline` 逐款检查独立 applicationId、arm64、windcore、Ptilo 绑定以及无实验库/资源。三款均已通过构建和包内检查。已有 Android E2E APK 成功编译，aapt2 报告入口为 `com.hibernalglow.venire.MainActivity` 且仅含 `arm64-v8a`。当前设备 `192.168.168.24:5555` 离线，所以没有 Android 原生视图、返回键、旋转或真机图片行为证据。

## 代码边界

共享能力由 Dart 强类型协议负责版本和 capability 握手、请求票据和过期代次、单次回执、焦点和首帧就绪、取消/释放、安全失败恢复。四个编译开关为 `VENIRE_SKWIR_FILES`、`VENIRE_NSH_PICKER`、`VENIRE_NSH_READER`、`VENIRE_NSH_PRESENTER`。本轮只接入 picker 调试切片。完整 NSH 包与 `nshm` 装配位于 `nsh/`，Rossi 页面单一来源是 `vendor/rossi/nsh`。两个调用入口共享本地包、锁和运行 bundle，不横向导入 Flutter 业务模块。

Flutter 保管路径、来源、权限、FRB、Wulfperl Reader、缓存与最终选择合法性。TSX 只接收图片编号/名称、主题快照、事件和回执。Breeze QuickJS 未进入 NSH 原生视图。macOS 库只承载 AppKit 面板生命周期。Android AAR 只加入显式 `VENIRE_NSH_DEBUG=1` 的 debug source set。复核官方依赖后，移除了 debug AAR 中重复的 Rustls verifier 类，同时沿用 Ptilo 的 `0.2.0` verifier，不关闭 TLS 校验。

## 已运行与结果

| 命令或入口 | 结果 |
|---|---|
| `OFFLINE=1 tools/nsh/run prepare` | 通过。补齐缺失的生成文件，复核已跟踪的路由文件没有差异 |
| `tools/nsh/run bundle` | 两个 TSX 入口 check/release build、TSX 测试、各自锁文件无漂移、导出与模块来源相同、bundle.js 字节相同均通过 |
| `tools/nsh/run native` | NSH 0.10.1 AppKit 原生 adapter 的 `cargo --locked` 构建通过，导出检查未发现 QuickJS JS runtime 符号 |
| `task nsh:test` | 退出 0。TSX 3 项、Flutter 41 项通过，含公共层、桥与偏好 33 项，Rossi 卡片 2 项、Reader 3 项和 Ptilo 启动 3 项。日志为 `build/nsh/test-final.log` |
| `CARGO_TARGET_DIR="$PWD/build/nsh/core-target" CARGO_PROFILE_TEST_DEBUG=0 cargo test --manifest-path vendor/rossi/rust/Cargo.toml -p wulfperl --locked -j3` | 543 通过，0 失败，分组为 527、8、3、5。见 `build/nsh/core.log` |
| macOS 三款基线窗口 | `tools/nsh/e2e macos-baseline` 通过。追加普通启动标记断言后的最终结果见 `build/nsh/three.log` |
| macOS 新路径与故障回退 | `macos-embed` 和 `macos-fallback` 均通过。详细报告为 `build/nsh/flow-clean.log`、`build/nsh/fallback-clean.log`，截图链接见上文 |
| Android E2E APK | `tools/nsh/run android e2e` 产生 `build/nsh/Venire-e2e.apk`，检查到 `libnsh.so`、`libwindcore.so`、`libptilo_uniffi.so` 和 NSH bundle 资源 |
| Android 三款默认构建 | `task nsh:android-baseline` 通过，三个独立 applicationId，均仅 arm64-v8a。首次记录见 `build/nsh/android-baseline.log` |
| `DEVICE=192.168.168.24:5555 tools/nsh/e2e android-embed` | 正确失败。ADB offline |
| `tools/nsh/e2e missing-scenario` | 正确返回 1 |
| `task verify:migration` | 命令 exit 0。状态为 `0/483 VERIFIED`、483 PARTIAL、1 SOURCE_MISSING。没有升级迁移状态 |
| `task verify:ui-design-system` | 失败 457 项，按路径与本轮变更无交集，见 `build/nsh/design-failures.log` |
| Rossi Reader/UI 大套测试 | 1.2 所列命令初跑缺 windcore，822 通过、2 跳过、121 失败。指定 FRB 库后仍有工具栏和指示器等问题，933 通过、97 失败后停滞并终止。单独复试工作区页签与阅读设置，页签 13 项通过，设置报 MaterialLocalizations、ProviderScope、指示器尺寸等错误后停滞，已终止，不计通过。见 `build/nsh/{rossi-rerun,rossi-final,focused-regression}.log` |

补充复核。2026-12-21 由当前工作树重新执行 `OFFLINE=1 task nsh:test`，NSH bundle、公共契约、桥接、面板回退、统一壳偏好、Rossi 图片选择与 Reader 定位、Ptilo 启动调度/Keychain 的聚焦测试全部通过。`OFFLINE=1 tools/nsh/run macos` 成功生成 `build/nsh/Venire-picker.app`，`python3 tools/nsh/check_products.py macos picker` 检查三款基线资源仍被保留。`openspec validate migrate-flutter-to-nsh --strict` 通过。OpenSpec `tasks.md` 仍保持全部未勾选，以上结果只证明工程基底和聚焦回归，不代表 Android 真机或全量 UI 迁移已完成。

### 增量包复验

`task nsh:android` 初次在共享盘复制 windcore 时遇到 I/O 错误，改为让原生构建钩子管理自己的缓存，重试退出 0。日用包 `build/nsh/Venire-picker.apk` 的 SHA256 为 `acb832cfd26087be51dfdd26bbe580e0b6d96b811ad351f20583ad4f3a65cb72`。两平台分别用 `check_products.py` 比较日用、E2E 与默认统一包。Android 保留 986 项，macOS 保留 328 项旧资源、库等路径，NSH 仅声明 `panel.event`。路径保留不代表全量功能回归通过。macOS 日用包实际运行 `macos-daily` 退出 0，窗口 87928，2560×1704。各次构建的散列以当次报告为准。

`macos-embed` 的窗口 86608 命中 NshView，第一次 Esc 后释放，再次选取第二张，绿色主导区域约 3.81% → 46.42% → 3.81%。`macos-fallback` 的窗口 86635 同样返回原卡，约 3.81% → 41.99% → 3.81%。见[同窗记录](../screenshots/migrate-flutter-to-nsh/embed.json)与[故障记录](../screenshots/migrate-flutter-to-nsh/fallback.json)。输入限调试样本，不覆盖实际用户书库、归档或远端来源。

本轮独立 Ptilo 指 `vendor/ptilo/flutter`。另试 CMP 桌面打包受 Maven TLS 及离线缺失 `ComicStatsTracker.kt` 阻塞。未更改 CMP。分步启动、回退和后续验收见[中文指南](../../../nsh/README.md)。

### 最后一次复测

三款默认 APK 在调整缓存后再次构建，`build/nsh/android-baseline-hook.log` 记录三款成功。三款基线与两个调试变体共五份 APK 均通过 `apksigner verify --print-certs` 与 ZIP CRC 校验，本地调试证书一致。五份 macOS 应用通过 `codesign --verify`。三个产品的标识分别以 venire、ptilo、rossi 结尾。不要根据本地证书推断手机上已安装包的签名。

复测期间出现一次统一壳正常启动后 15 秒退出超时。已修正 E2E 在子进程退出超时时遗漏失败报告的问题。仅对脚本自己创建的子进程等待 30 秒，超时仍判失败。重跑三款基线、日用版、NSH 同窗和缺库回退均退出 0，见 `build/nsh/macos-{baseline,embed,fallback}-last.log`、`build/nsh/daily-recheck.log`。未定位首次退出延迟的根因。Android 无设备、离线与未知场景均退出 1。

## 后续小任务

| OpenSpec 任务 | 前置 | 可改目录 | 独立验收 |
|---|---|---|---|
| 1.5 Android 同窗 | 在线专用 arm64 设备、已构建并预装同 SHA 测试 APK | `flutter/packages/nsh_flutter_embed/native/android`、`tools/nsh` | `adb getprop` 确认真机型号。重复挂载、手势、系统返回、旋转、焦点和指定页实图通过。设备故障时失败退出 |
| 1.6 macOS 集成 | 当前同窗调试 app | `flutter/packages/nsh_flutter_embed/native/macos`、`tools/nsh` | 真实检查尺寸变更、跨屏、IME、焦点、Esc、拆装和旧路由恢复 |
| 2.2 主题同步 | 宿主可嵌入 | `nsh/packages/design-system`、`flutter/packages/nsh_flutter_embed` | Expressive/Energy 主题、动态色、方向、字号和冷启回退端到端一致 |
| 2.3 Runtime 隔离 | 双平台壳已运行 | `nsh/platform`、`tools/nsh` | 两种装载次序、20 次重挂的插件状态、回调与符号检查 |
| 3.1、3.4 Skwir 提取 | 确认上游许可与补丁 | `core/` 下共享 Rust crate 和生成绑定 | Android/macOS/iOS 依赖图无移动 GPUI。过滤、顺序、取消竞态、命令准入、一次回执通过后端单测 |
| 3.7、3.8 Skwir 接入 | 3.4 和 Rossi 卡片例子 | `vendor/rossi/nsh`、`vendor/rossi/lib/workspace`、`vendor/rossi/test` | 先验证 Rossi 子仓，再核对根仓装配。穿透/强制进目录、指定图、归档、相邻书、滚动恢复通过 |
| 4.1、4.4 新 Reader 页 | 4.3 旧路径基线 | `vendor/rossi/nsh`、`nsh/platform`、`flutter/packages/nsh_flutter_embed` | 旧选择器到新画布复用同一 Reader 会话，实际可见帧可证，关闭后原位回退 |
| 4.5 合成 POC | 原生同窗可用 | `nsh/platform` | macOS 首验 32BGRA/420f、遮挡、旋转和采样，禁止未验证 GPU 直写 |
| 4.9 Lumia 逻辑试验 | 设计 7.4 与 MIT 来源清单 | `vendor/rossi/rust` 中 Wulfperl 纯函数 | 可见范围和层级用例通过，保留许可和旧 Presenter |
| 6.1 视觉证据 | 两端真实宿主可用 | `docs/parity/reports`、`docs/parity/screenshots` | 同源内容、双主题和多平台截图按原规格逐项核对，保持账本状态 |

本轮未测 Android 真机、Skwir 原生取数、新 NSH Reader 画布、GPUI/GPU 性能与 Lumia 实码。未修改设计契约、迁移账本或 Ptilo 功能。

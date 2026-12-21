# 第一阶段增量验收 · 2.3 与 3.1

2026-12-21，`/Users/glow/.paseo/worktrees/3vacoxfh/migrate-flutter-to-nsh`，分支 `migrate-flutter-to-nsh`，HEAD `e18d7fb62331ac26f4a8c8998ae1c7769330b066` 加本树未提交改动。沿用[第一轮基底](migrate-flutter-to-nsh-2026-12-21.md)的完整 unified、Rossi 和 Ptilo 入口。分类为 ARCHITECTURE、INTEGRATION 及 AppKit 焦点 BUGFIX。无视觉契约改动。保留全部 57 项状态，未提升账本，未归档。

## 2.3 · macOS Debug 动态通过，跨端和发行验收未完成

从仓库根运行。每次 E2E 生成独立的 `build/nsh/runtime-isolation-*` 目录，含 report.json、符号输出和可用的进程日志。构建目录由 Git 忽略，以下表格及摘要供跨工作树复核。

```sh
tools/nsh/e2e --list
tools/nsh/e2e missing-scenario
NSH_TARGET=macos tools/nsh/e2e runtime-isolation
NSH_TARGET=android DEVICE=192.168.168.24:5555 tools/nsh/e2e runtime-isolation
NSH_TARGET=android DEVICE= tools/nsh/e2e runtime-isolation
```

Mac16,12，Darwin arm64，macOS 27.2.1。输入为已有 `build/nsh/Venire-e2e.app`。脚本在 APFS 私有副本中用当前 Flutter SDK、统一壳生成的插件注册表及 `tools/nsh/runtime_isolation.dart` 编译测试 kernel，重新签署副本。逐一比对 Runner debug dylib、两个运行库和 NSH bundle，使用独立 HOME 和本窗口 AppKit 输入。原 app 未替换。真实 NSH v0.10.1 面板和 Breeze rquickjs 在同进程执行，测试插件仅作调试，走 RossiQjsPluginHost 和生成的 FRB。首个视图先选中 id 1，后续 20 次经统一壳 Rossi 实际文件卡打开并点 TSX 取消，每次都让插件回调跨过视图重建与释放。

| 新目录尾缀 | 进程与 dyld 实际装载顺序 | 观察值 | 退出 |
| --- | --- | --- | --- |
| `j3s6rxbo/plugin-first.log` | 16999，windcore → libvenire_nsh_view.dylib | 21 个不同视图，21 次释放，42 条 UI 事件，21 次插件确认 | 0 |
| `j3s6rxbo/ui-first.log` | 17382，libvenire_nsh_view.dylib → windcore | 21 个不同视图，21 次释放，42 条 UI 事件，21 次插件确认 | 0 |
| `9a7nbdnc` | 此前两组独立复跑通过，最终版另加逐代事件及视图 ID 断言 | 每组 20 次重建 | 0 |
| `wzf4zjd0` | Android 17 真机 24129PN74C 在线，安装包不匹配 | 只读核对已安装包，本地 debug APK 符号检查通过 | 1 |
| `55dou4z2` | Android 未指定 DEVICE | physical DEVICE required | 1 |

`--list` 列出 6 个场景，含 runtime-isolation。未知场景退出 1。macOS 的 `nm -gU` 核对面板 create/theme/drop 和 FRB primary/sync/deliver，无交叉导出或公开 JS 入口。两库 `nm` 各见本地 JS_NewContext 与 JS_FreeRuntime。每轮验证插件私有计数器、返回值、作用域、bundle、fs 关闭及在途与跟踪任务和该运行时宿主缓存归零。释放后旧代次 focus 必须得到 MissingPluginException，最终首次 drop 成功、快照未初始化、二次 drop 返回 false。未测堆与 GPU 泄漏，未对任意第三方插件或分发构建作推论。曾复现 AppKit 注册视图后首次焦点失败，见 `t4185gft`。现仅在 macOS 有界再试三帧，持续失败释放并回退。

| 样本 | SHA-256 |
| --- | --- |
| macOS NSH dylib | `ec2b6984489cc25032bb1f8592f24173f3991671621c66310acc751584bc2222` |
| macOS windcore | `d43c201dee6a6e9fd16e7d5e037e3783220771a855387ef8bb875faf84d5cc78` |
| macOS bundle.js | `0ac6b7cb2a809e7a94bb74b0a4c6594fd4382460e92a932a029e899616ddfd41` |
| macOS 最终测试 kernel | `4bb591f75f270718c2e49db86a199218a81fe2fa88408fb822227500d6090c29` |
| 本地 Venire-e2e.apk | `9ae3c09449a207d2883d146424f490c85de9b12e614063c1ea29498e4853cafc` |
| 真机 Venire 1.0.0 (2002) | `94f6687cc47c4ca6f94737f9a1a3dea118fe89c8f79f22d60c838853ec55f477` |

Android 上 `com.hibernalglow.venire` 未标 DEBUGGABLE。设备端 APK 有 libwindcore.so，未见 libnsh.so 或 NSH bundle。未启动、停止、覆盖安装、卸载或重建 APK。对本地 APK 使用 NDK 29.0.14206865 的 `llvm-nm -D --defined-only` 核对 JNI create/load/destroy 及 FRB 入口和 JS 导出。已有本地 e2e APK 也缺这次新增的冷启动探针。仅在后续获准构建时，`tools/nsh/run android isolation` 可生成专用 `Venire-isolation.apk`，该变体与冷启动驱动尚未实机验证。需在专用测试机安装匹配包，避免覆盖日用同包名应用。驱动核对哈希，分别经 MainActivity 与 RossiActivity 冷启动，用自身进程库映射和真实事件判断装载顺序。禁止将热重启、旧截图、Lab 或单库检测算作通过。

iOS 缺双运行时宿主产物。发行组合仍关闭，macOS 工厂限 DEBUG，Android AAR 限显式 debugImplementation，Dart 入口限 kDebugMode。按 distribution 增量规格，各目标仍须用实际分发构建和已装 Breeze 插件复核隔离与字节码边界。2.3 保留 Unknown/Needs Verification。

## 3.1 · 本工作树独立提取并实测

`core/venire_skwir_core` 来自 Skwir v0.10.0 的 `99c78599e57ee0db323910857eb208cd2cb86339`。上游标签解引用和下载归档 Git 提交相符。见[许可证、逐项补丁和升级步骤](../../../core/venire_skwir_core/UPSTREAM.md)。原始 LICENSE 及 7 个上游源码摘要已核对。保留 Apache-2.0 来源，未引入上游工作区。三端 cargo metadata 显示外部依赖均提供 MIT 或 Apache-2.0 选项。Cargo.lock 的 SHA-256 为 `03d7c7c6ad3b546ceb554512f9c2bf3d46e0589de2c49a948688fa78abb68ba1`。

```sh
export PATH=/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin:$PATH
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target/venire-nsh-skwir
export CARGO_BUILD_JOBS=1
IO=core/venire_skwir_core/Cargo.toml
tools/nsh/run skwir
cargo fmt --manifest-path "$IO" --check
cargo clippy --offline --locked --manifest-path "$IO" --all-targets -- -D warnings
```

rustup stable rustc 1.100.1，cargo 1.100.1。入口对每端执行 `cargo tree --manifest-path "$IO" --locked --offline --target "$TARGET"` 与同参数 `cargo check`，再执行宿主 `cargo test --manifest-path "$IO" --locked --offline`。证据为 `build/nsh/skwir-check-p2z3s8pw/` 的各端 .tree、.check、host.txt、test.log 及 result.txt。

| 目标 | tree | check | 外部包数与差异 |
| --- | --- | --- | --- |
| aarch64-apple-darwin | 0 | 0 | 12 |
| aarch64-linux-android | 0 | 0 | 13，rustix 多 linux-raw-sys 0.12.1 |
| aarch64-apple-ios | 0 | 0 | 12，与 macOS 一致 |

三端均无 GPUI、trash、完整 Skwir 工作区。直接依赖为 rustix 1.1.6、crossbeam-channel 0.5.17、parking_lot 0.12.5。Rust 原取消测试 4 项和本地集成测试 7 项通过。覆盖硬链接、祖先改名、打开文件、旧身份拒绝、链接、监听增改名删、等待取消及队列顺序与容量。APFS 拒绝非法 UTF-8 文件名，路径原始字节仅验证内存往返，链接单独在真实目录验证。监听为轮询，仍缺原生事件、移动实机 I/O 和大目录增量。三端 check 未链接宿主。当前产品继续使用 Rossi 文件读取和 Reader，未改任何默认开关。按本轮约束保留 3.1 原复选框。

## 复测与接手

```sh
dart analyze tools/nsh/runtime_isolation.dart flutter/packages/nsh_flutter_embed
flutter test --no-pub -r expanded flutter/packages/venire_runtime/test/module_registry_test.dart flutter/packages/nsh_flutter_embed/test bridges/ptilo_bridge/test/ptilo_backend_router_test.dart flutter/apps/unified/test/unified_preferences_test.dart
openspec validate migrate-flutter-to-nsh --strict
git diff --check
```

分析无问题，Flutter 34 项通过，包含面板 11 项。OpenSpec 严格校验与 diff 检查通过。退出调试副本即回到普通入口。无需安装运行库或迁移日用数据。本轮没有重新构建三款独立或聚合产品。

| 任务 | 前置和可改范围 | 验收断言 |
| --- | --- | --- |
| 2.3 Android | 获准构建和专用设备，限 tools/nsh 与 debug 嵌入层 | 冷启动 PID 不同，先后映射互换，各 20 次重建，旧通道失效，插件状态连续。另行核对发行候选。 |
| 3.2 | 以 tests/local.rs 为例，限 core/venire_skwir_core 与已有公共读取契约 | 分批枚举和可见项补全，积压可取消，关闭无晚到结果，覆盖卷离线、超时与同名替换。 |
| 3.3 | 接续位置契约，限 Freya 既有根与授权层 | SAF、MediaStore、授权撤销和重授权可回放，不新增根注册表。 |
| 3.4 | 有受限位置引用后，限无窗口 Rust 选择会话及测试 | 过滤、选择顺序、取消竞争及隐藏命令准入均有负例，回执至多一次。 |

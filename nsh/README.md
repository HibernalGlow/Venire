# Venire 渐进迁移接手

从三个完整 Flutter 应用开始。默认 Venire 保留模块选择和启动偏好，Rossi 与 Ptilo 继续使用各自子仓的独立入口。这里的 standalone 仅用来核对 TSX 模块装配，没有新的产品壳。实测范围见[本轮报告](../docs/parity/reports/migrate-flutter-to-nsh-2026-12-21.md)。

## 第一次运行

从根目录执行。当前锁定 Apple Silicon、Flutter 3.50.0、NSH 0.10.1。按仓库要求初始化到 gitlink 的子模块，先确认本地没有冲突。首次需联网，Rust 缓存按仓库配置指向 `/Volumes/BOX/rossi-target`，准备 Xcode、CocoaPods、Rust、Python 3.11+、ImageMagick 和 Task。Android 另需 JDK 21、SDK/NDK、adb 与 Rossi 工具链。

```sh
task nsh:prepare                  # 补 Rossi 缺失的生成文件，再解析根工作区
task nsh:baseline                 # 串行构建三个完整默认 macOS Debug 包
tools/nsh/e2e macos-baseline      # 隔离数据目录，逐个检查原生库、窗口和非空截图
task nsh:test                     # 双入口 check/build、锁、TSX、桥、偏好、卡片与页定位
task nsh:macos                    # 完整统一壳，只加调试选择器
python3 tools/nsh/check_products.py macos
tools/nsh/e2e macos-daily         # 检查 Rust 初始化、窗口和没有自动进入测试面板
build/nsh/Venire-picker.app/Contents/MacOS/venire_unified
```

在 Rossi 文件管理卡进入有散图的目录，点面包屑下的图片按钮，选一张图。原有卡片的文件操作继续可用。实验包与默认包使用原应用标识，手动使用前先正常退出同名应用。回退可直接运行下面任一完整副本，不需要清数据。

```sh
build/nsh/baseline/venire_unified.app/Contents/MacOS/venire_unified
build/nsh/baseline/Rossi.app/Contents/MacOS/Rossi
build/nsh/baseline/Ptilo.app/Contents/MacOS/Ptilo
```

## 真宿主复验

```sh
tools/nsh/e2e --list
tools/nsh/e2e missing-scenario     # 应退出 1
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
export PATH="$JAVA_HOME/bin:$PATH"
rustup toolchain install 1.96.1 1.98.1 --profile minimal --target aarch64-linux-android
task nsh:android-baseline         # 三个默认 arm64 APK，检查包名、核心库、无 NSH
task nsh:android                  # 完整 Venire-picker.apk，arm64
tools/nsh/run android e2e         # 另存 Venire-e2e.apk
python3 tools/nsh/check_products.py android
python3 tools/nsh/check_products.py android e2e
adb devices -l
DEVICE="$DEVICE" tools/nsh/e2e android-embed
DEVICE="$DEVICE" tools/nsh/e2e picker-touch  # 真机竖屏，面板宽度小于 520 逻辑像素
tools/nsh/run macos e2e
python3 tools/nsh/check_products.py macos e2e
tools/nsh/e2e macos-embed
tools/nsh/e2e macos-fallback      # 临时副本去掉动态库，检查原缩略图仍可读
```

每次替换后先执行对应平台的三包基线、选择器构建与 `check_products.py`。检查默认包无 NSH、原生库和资源路径未丢失、实验包只开放 `panel.event`，再重跑 `task nsh:test` 和真宿主场景。只比较路径无法证明所有功能正常。日用版不指定 `VENIRE_ENTRY`，只有 `e2e` 构建会强选 Rossi。若共享盘在链接 windcore 时出现 I/O error，确认 Android 脚本沿用 Rossi 的 `native-assets-hook` 缓存，不要清理并行构建的共享目录。

Rust 阅读核心可从根目录单独复验。本轮曾使用工作树下的 `build/nsh/core-target`，常规构建使用仓库缓存。

```sh
CARGO_PROFILE_TEST_DEBUG=0 cargo test --manifest-path vendor/rossi/rust/Cargo.toml -p wulfperl --locked -j1
```

Android 默认产物为 `build/nsh/baseline/{venire_unified,Ptilo,Rossi}.apk`，日用调试入口为 `build/nsh/Venire-picker.apk`。回退时仅使用同签名、兼容版本的默认 APK。签名不符时保持当前安装与数据，不要卸载。

仅在专用物理设备上用测试包。确认该包名没有已有安装后可用 `adb -s "$DEVICE" install build/nsh/Venire-e2e.apk`。测试检查设备、安装包散列和前台进程，缺设备或已运行会失败。不要覆盖日用安装。macOS 需允许截图。E2E 专用编译选项在 Rossi 导航就绪后创建红绿蓝三张临时散图，经过真实文件卡、FRB、选择器、Reader。输出在 `build/nsh/<场景>-*/`。测试不修改系统默认安装。Android 和 macOS 构建共享 native-assets 锁，串行运行。

`picker-touch` 使用本轮 `tools/nsh/run android e2e` 生成的专包。驱动按当前面板代次的控件实测坐标点击，检查取消重开、筛选无结果和清空、网格预览确认、进入原 Reader 第 2 页和返回。缺少坐标、代次变化或面板已释放都会失败。旧专包缺少坐标事件，需要先重新构建。此场景用三张本地图片，不能替代长列表、实体键盘或 SAF 授权恢复验收。

Android 调试面板可在 v1 参数里声明 `checkAccess`。选择时通过 `panel.event` 传编号和请求序号，由 Rossi 文件卡从当前快照解析路径，宿主尝试打开本地文件。读取失败后点重试只复查可读性，成功后仍需重新选择。此操作不会申请目录授权。只有 E2E 包启用 `probe` 坐标回报。未声明这两个参数的宿主沿用原事件流程。

## 示例及扩展边界

1. 子仓 `vendor/rossi/lib/workspace/widgets/cards/file_manager_card.dart` 从当前快照取编号和名称，调用 `service/venire_workspace_scope.dart` 的可空 `VenireImagePicker`。旧包不注入。返回前再次检查快照、请求序号和可见性，走 `_openEntry` → 生成的 `fileManagerOpenEntry` → `ComicReadRoute` 的 `entryHint`。文件读取、Wulfperl 页序、Rossi 调度缓存和呈现都沿用原路径。
2. `flutter/modules/module_rossi/lib/module_rossi.dart` 只接线。`flutter/packages/venire_contracts/lib/src/embedded_panel.dart` 定义版本、能力、票据、图片和阅读引用，`venire_runtime/lib/src/panel_session.dart` 管代次、取消和焦点。`nsh_flutter_embed` 持有路由、原生视图、超时、返回和释放。只允许一次有效回执。禁用、失配、超时或焦点失败时回到原卡，禁止重放写入。
3. 新增一页按 `vendor/rossi/nsh/features/picker/pages/Picker.tsx` 写视图，子仓 `index.tsx` 公开导出，`standalone` 与根 `nsh/modules/rossi` 各消费同一导出。共用 `nsh/packages/{contracts,design-system,shell-ui}` 与 `nsh/base`，主题从宿主传 Expressive 或 Energy 令牌。用 `dart tools/nsh/protocol.dart --write` 从 Dart 更新 TS 票据、版本、事件和能力表，构建会检测漂移。新能力先在两侧契约与测试中显式声明，再加模块装配、成功、取消和迟到回执断言。不要让 TSX 获取路径、图片字节、原生句柄或业务服务。
4. 替换适配器时先在 Rust 真源实现能力和取消，再生成绑定，公共分派调用 `MigrationFlags.resolve`，仅在开关、版本和能力同时满足时选候选。四个独立 Dart define 为 `VENIRE_SKWIR_FILES`、`VENIRE_NSH_PICKER`、`VENIRE_NSH_READER`、`VENIRE_NSH_PRESENTER`。当前仅 picker 有候选，且限调试。移除对应 define 重新构建即可退回。每次合入前重复三包基线、默认路由与当前切片的双向回归。
5. 业务模块间禁止横向 import。Breeze rquickjs 保持原插件进程内生命周期，NSH 只收 `panel.event` 授权。macOS `nsh/platform/macos` 只负责 AppKit 视图，锁压缩保存，`tools/nsh/run native` 解开后使用 `--locked`。Android 仅调试 source set 加载 AAR，`tools/nsh/prepare_android.py` 复用壳内固定的 rustls verifier，升级须复核 JNI 和状态码。不要依赖仓外 Lab，不复制子仓，不将 GPUI 放入移动核心。所有自有源码和配置每份最多 1000 行。

## 后续分派

下表每行是任务的一小步。完整门槛仍按 [OpenSpec](../openspec/changes/migrate-flutter-to-nsh/tasks.md) 验收。

| 任务 | 前置 | 可改目录 | 本步验收 |
|---|---|---|---|
| 1.5 真机 | 在线 arm64 测试机、同散列 APK | `flutter/packages/nsh_flutter_embed/native/android`、`tools/nsh` | 记录机型与合成方式，重复挂载、旋转、系统返回和指定页截图均匹配 |
| 1.6 同窗 | macOS 调试包 | `flutter/packages/nsh_flutter_embed/native/macos`、`tools/nsh` | 同一窗口缩放、跨屏、IME、焦点、Esc、重挂释放无残留 |
| 2.2 主题 | 宿主可挂载 | `nsh/packages/design-system`、`flutter/packages/nsh_flutter_embed` | 双主题深浅、RTL、字体缩放、切回与冷启同值，原图不染色 |
| 2.3 运行时 | 两端可启动 | `nsh/platform`、`tools/nsh` | 两种装载顺序与 20 次重挂后插件状态、回调、释放及符号检查通过 |
| 3.1、3.4 Skwir | 固定来源许可及补丁，先 3.1 | `core/` 下独立 Rust 适配包与生成绑定 | 三端依赖图无移动 GPUI，验证过滤、顺序、取消竞态、命令准入、仅答复一次 |
| 3.7、3.8 接卡 | 3.4、现有卡片示例 | `vendor/rossi/nsh`、`vendor/rossi/lib/workspace`、对应测试 | 先子后主，穿透、强制进目录、指定图、归档、相邻书、返回位置不变 |
| 4.1、4.4 新阅读页 | 先 4.3 旧路径基线 | `vendor/rossi/nsh`、`nsh/platform`、`flutter/packages/nsh_flutter_embed` | 旧选择器下复用单一阅读会话，实测可见画布、六模式、同页回退 |
| 4.9 裁剪 | 4.3、设计 7.4、保留 Lumia MIT 与来源 | `vendor/rossi/rust` 的 Wulfperl 与测试 | 只试纯 Rust 可见块与层级，1025×769、旋转、非整数缩放无共边重绘和漏绘 |
| 2.7、4.11 桌面 | 独立桌面适配器 | `nsh/platform` 桌面包 | GPUI Component / Base 复用同一 GPUI Fast，ImageCache 区分 Resource 与旁路、变体和回收 |

4.5 先验证 macOS 原生视图合成，禁止假定 32BGRA 可直交 420f 的 `surface()`。P1/P2 仅参考，POC-4 另派。不要用构建成功代替真机、GPU 或账本截图验收。

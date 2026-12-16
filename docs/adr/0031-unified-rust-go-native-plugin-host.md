# ADR-0031：Rutis Rust 宿主与单 Go Hub 的跨平台原生插件架构

- **状态**：2026-12-16 移除根级 xsh 子模块，Go Hub 构建继续暂停。保留历史设计、验证证据及实机和发布门禁
- **日期**：2026-12-14，2026-12-15 补充基础验证
- **关联决策**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0004](./0004-source-contracts-prisma-and-engines.md)、[ADR-0017](./0017-composable-rust-cli-architecture.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)、[ADR-0020](./0020-ptilo-native-source-and-rust-download-transport.md)
- **关联规格**：[unified-plugin-host](../../openspec/changes/unified-plugin-host/proposal.md)、[add-x-social-provider](../../openspec/changes/add-x-social-provider/specs/social-provider/spec.md)、`backend-contracts`、`module-integration`、`distribution`

## 当前构建边界

暂停期间，`add-x-social-provider` 中的 xsh 装配和 `unified-plugin-host` 中的 Go 任务均挂起。下文的平台表与 Go 验证命令记录暂停前的设计和实验。已有任务的勾选状态不代表当前发行包包含 Go。

- `core/venire_social_core` 和 `core/venire_plugin_host` 在 Cargo 清单中显式设置 `build = false`，阻止自动发现 `build.rs`。即使启用全部特性，两个 crate 也不会编译或链接 Go。`mobile-go-hub` 暂时无效。独立 Rust 宿主仍可运行 Rust 插件，注册 Go 插件返回 `DriverUnavailable`。
- Android 的 Ptilo 原生构建任务只暂存 `libptilo_uniffi.so`。构建脚本会移除旧的 `libvenire_xsh.so` 和 `libvenire_go_hub.so`，统一版和 Ptilo 独立版的 Gradle 打包规则也排除这两个库。Rust 不加载旧的 xsh 动态库。三个应用 CI 工作流不再拉取 xsh 或为它安装 Go。
- X 本地会话功能保留。`x.capabilities` 返回 `transport = "none"`、`available = false`，即使已有本地会话，搜索、时间线、点赞和关注也均不可用。携带有效会话的合法请求返回不可重试的 `X_UNAVAILABLE`，不会切换到其他实现。Telegram 和现有 QuickJS 插件保持原路径。
- `core/venire_twikit_adapter` 使用独立的 Cargo 工作区和锁文件，只做离线页面解析，复用社交核心的数据模型。它不会把 Twikit、Boa 或其 ICU 版本约束带入 CLI 和 Ptilo 的生产依赖图。移动端应用装配和真实服务可用性仍待验证。

2026-12-15 用 NDK 29、API 26 构建 Android arm64 的 Ptilo release 原生库，构建过程未调用 Go。用 `llvm-nm` 和 `llvm-readelf` 核对产物，未发现 xsh 或 Go Hub 的符号和动态依赖。暂存目录中预置的两份旧 Go 库已清除，其他文件保留。此项验证仅覆盖原生库和暂存目录，APK、签名及设备运行仍待验收。

恢复前先决定由哪一个组件拥有 Go 运行时，禁止在同一进程内同时启用独立 xsh 与 Go Hub。恢复选定组件的构建脚本、对应平台的依赖与打包入口后，重新验证产物、ABI、签名、实机调用和并发信号。恢复 xsh 还需显式接回 transport、Android 加载器和 CI 工具链。保留现有移动端验证脚本供恢复后使用。

## 背景与问题

Venire 已有 Rust 核心与 FRB 2.12.0 生成绑定、Rossi QuickJS 站点插件宿主、Rust `NativeSourceDriver`，此前还单独构建过 Go xsh。统一宿主需要管理 Rust 与 Go 插件的依赖和资源，保持现有业务调用边界。

单独进程或每插件一个 Go 动态库不能作为移动端统一模型。五端目标需要单一 Go runtime、随应用构建的原生代码，以及能保持 Rust 插件生命周期语义的语言桥接层。rutis、rust2go 与 Go Hub 的平台和 ABI 能力须以实际构建和运行证据为准。

## 暂停前的架构决策

采用 **Rutis Rust 内核 + Venire-owned `PluginRuntimeDriver` + Single Go Plugin Hub + FRB Flutter 边界** 的架构方向：

1. **Rutis 是宿主生命周期内核**：在 `core/venire_plugin_host` 封装 rutis，管理插件注册、依赖就绪门控、服务发现、失败回滚、事件和逆序资源清理。初始阶段使用上游 crate，不 fork。
2. **插件身份由 Rust 宿主持有**：Rust 原生插件实现 Venire 的 `NativePlugin`，由 `RuntimePluginAdapter` 实现 Rutis 的 `DynPlugin`。每个 Go 插件以独立 manifest 身份映射为 Rutis adapter；适配器共享同一 GoHubDriver，不为插件重复加载 Go runtime。
3. **Go Hub 是唯一 Go runtime**：`core_go/venire_go_hub` 在构建时聚合 Go 模块和注册表。Hub 暴露版本化 C ABI 与请求/响应/事件帧，覆盖发现、启动、调用、取消和停止。Go panic 在导出边界转为结构化错误；不得声称 `recover` 能隔离 Go runtime fatal、进程 abort 或内存破坏。
4. **驱动协议由 Venire 维护**：`PluginRuntimeDriver` 定义版本化帧、相关 ID、插件 ID、capability、取消、事件与错误语义。协议不直接暴露 Rutis 内部类型，避免 Go ABI 随 Rutis 内部重构漂移。
5. **首期采用同一 Go Hub 的薄 C ABI**。按任务 3.4 保留默认 Go 指针检查，使用 Tokio 异步调度和显式取消。rust2go 的生成式通道保留为候选，启用前须证明目标覆盖、取消与所有权安全。Rust 到 Go 的桥位于宿主内部，Flutter 仍只使用生成的 FRB。
6. **Cargo 编排构建，工具链仍需安装**：`build.rs` 将 Go Hub 归档或共享库、链接信息和变更监听接入 Cargo。开发者仍需 Go、C linker、Android NDK 和 Xcode 等对应目标工具链。产物写入 Cargo `OUT_DIR`，Rust 缓存仍按 ADR-0002 使用 `/Volumes/BOX/rossi-target`。
7. **移动原生代码随 App 分发**：Android 与 iOS 只运行随应用构建并签名的原生插件代码。Android 保持现有 ABI 裁剪规则。安装后不下载或执行新的原生二进制。
8. **现有 QuickJS 与 NativeSource 并存**：不改变 `VenireQjsPluginHost`、Breeze 插件 ABI、Cookie 凭据隔离或 `NativeSourceDriver` 路由。QuickJS 迁移须另有兼容性和安全提案。FRB 继续是 Flutter 调用 Rust 的生成边界，不新增 Dart 手写 FFI、Android JNI 业务层或 iOS Swift 业务层。

## 暂停前的平台接入基线

每个进程只装配一个 Go Hub。移动目标显式启用 `mobile-go-hub` 才构建 Hub，关闭时注册 Go 插件返回 `DriverUnavailable`。

| 平台 | Go Hub 产物 | 已验证范围 | 待验收 |
| --- | --- | --- | --- |
| macOS arm64 | 单份 `c-archive` | Rust 宿主与 Go 插件同进程执行 | unified 装配、FRB |
| Android arm64 | NDK 编译单份 `c-shared`，库名 `libvenire_go_hub.so` | NDK 28.2.13676358 和 29.0.14206865，API 24 独立测试程序链接。NDK 29 另通过隔离 Rust `cdylib` 链接 | 实际 Rust 库、随包分发、APK ABI 裁剪、签名及设备运行 |
| iOS arm64 真机及模拟器 | 各目标一份 `c-archive` | 两种 Mach-O 测试程序均包含 8 个 Hub 定义 | unified iOS 壳、App 链接、签名及运行 |
| Linux | 单份 `c-archive` | 未验证 | 链接、运行及分发 |
| Windows MSVC | 单份 `c-shared` Hub DLL | 未验证 | 装载、错误传播、关闭和分发 |

本机 Go 1.27.5 对 `GOOS=android GOARCH=arm64` 报 `-buildmode=c-archive not supported on android/arm64`。Android 改用按库名链接的共享库，随签名 APK 发布，仅保留请求的 ABI。Rust 的 `DT_NEEDED` 必须与 Hub 的 `DT_SONAME` 一致。禁止安装后下载原生插件或从可写目录加载。

暂停前，`core/venire_social_core/build.rs` 在部分平台单独链接 xsh，Android 构建另有 `tools/ptilo_native/build_xsh_android.sh`。独立探针没有改变应用装配。

## Rutis 生命周期与调用边界

- 固定 `rutis = 0.25.2`。应用传入 Tokio `Handle`，宿主通过 `Ctx::root_with` 创建根，用 `ctx.plugin` 挂载逐插件 adapter。注册返回 `FiberView`，等待就绪与登记成功分开。依赖缺失可保持等待，重复 ID、重复能力、依赖环会在注册时拒绝。
- `DynPlugin::injects` 声明依赖，`require_at` 与 `provide_at` 以 `Key::dynamic` 绑定插件服务。唯一 Hub provider 使用 `Key::named` 和进程内独占权。依赖失效时停止消费者，重新提供后可恢复。第二个根不能关闭已被占用的 Hub。
- 启动前通过 `ctx.effect` 登记清理，释放返回的句柄后清理仍归作用域持有。Rust 启动失败会回滚，Go 在 Hub 内回滚自己的失败启动。卸载先取消该代请求，等待在途调用退出，再执行停止。插件内资源按后进先出释放。
- 提供者重注册后注册顺序可能晚于消费者。关闭时先按逆依赖拓扑调用 `FiberView::dispose`，最后调用 `CtxHost::shutdown`。并发或重复关闭共享同一结果。应用需要等关闭结束才可销毁 Tokio runtime。
- v1 JSON 帧上限 1 MiB，请求按插件 ID 与请求 ID 关联。事件随响应返回。权限字段目前用于清单声明，消费方授权、秘密隔离和 FRB 接线仍须单独验收。取消要求 Go 插件配合 `context` 退出，无法强制终止失控的原生代码。

## Rust 与 Go 桥接评估

本轮检查 `rust2go 0.4.3`、`rust2go-cli 0.4.2`、`rust2go-common 0.4.1`、`rust2go-macro 0.4.1` 和 `cgo 0.5.0`。在仓库根可复现生成代码检查。

```sh
probe=$(mktemp -d /Volumes/BOX/rossi-target/rust2go-probe.XXXXXX)
CARGO_TARGET_DIR="$probe/build" cargo install rust2go-cli --version '=0.4.2' --locked --root "$probe"
cat > "$probe/api.rs" <<'RUST'
#[rust2go::r2g]
pub trait Probe {
    #[drop_safe]
    async fn invoke(payload: Vec<u8>) -> Vec<u8>;
}
RUST
"$probe/bin/rust2go-cli" --src "$probe/api.rs" --dst "$probe/generated.go"
grep -nE 'go func|ProbeImpl.invoke|CallFuncG0P2|KeepAlive|cancel' "$probe/generated.go"
```

1. 生成样例使用 goroutine 和 `asmcall.CallFuncG0P2` 回传结果。样例中没有按请求 ID 取消 Go 工作的入口。`#[drop_safe]` 不能作为业务取消证据。未实测这条生成路径在 Android/iOS 的运行，未判定其不可用。对上游说明中的 `GODEBUG=invalidptr=0,cgocheck=0` 路径，尚无关闭进程级检查的安全依据。
2. `cgo` 的 `Build::try_build` 可编排 Go 编译和 Cargo 链接，支持 `CArchive`、`CShared`。仍需维护目标编译器、SDK、库名、内存所有权、消息协议和取消逻辑。当前用 `build.rs` 直接调用固定版本的 Go，按目标设置这些参数。
3. 选用的桥在 `tokio::task::spawn_blocking` 上调用 Go。输入由 `C.GoBytes` 复制，输出由 `C.CString` 分配，Rust 复制后调用 `VenireGoHubFree`。调用按 `BeginRequest → Request` 执行，`Cancel` 可在两者之间或执行中生效。调用方丢弃 future 也会触发取消。保持 Go 检查默认值，未引入跨语言长期持有的回调指针。

## 暂停前的复现命令与证据边界

```sh
export CARGO_TARGET_DIR="$(mktemp -d /Volumes/BOX/rossi-target/venire-host.XXXXXX)"
(cd core/venire_plugin_host && cargo fmt --check && cargo test --locked && cargo test --locked -v && cargo clippy --locked --all-targets -- -D warnings)
(cd core_go/venire_go_hub && go test ./... && go vet ./... && go test -race -count=5 ./...)
python3 tools/verify_plugin_host_mobile.py
```

- macOS arm64 的 Rust 测试 11 项通过，Go 测试 7 项通过，竞态检测 5 轮通过。全新构建后再次构建复用了归档。`go.mod` 固定 Go 1.27.5，`build.rs` 监听模块目录和目标工具链环境，Hub 输出只写入 Cargo `OUT_DIR`。
- 移动检查需 rustup stable 的三个 arm64 目标、NDK、Xcode 和对应 SDK。脚本默认使用 unified 的 NDK，可用 `ANDROID_NDK_HOME` 覆盖。Android 的 8 个导入与导出一致，Hub 的 LOAD 段最小对齐为 `0x4000`。iOS 检查目标类型、架构及静态符号。默认执行 `cargo test --no-run`，没有运行移动端程序。
- 后续以 `python3 tools/verify_plugin_host_mobile.py --apk "$APK" --rust-lib "$RUST_LIB_NAME"` 检查 arm64 单架构包内的两份库及依赖。用隔离 Rust 动态库和 Hub 组成的 ZIP 测试检查逻辑，缺库、重复库、混入其他 ABI、独立 xsh 或缺少 Rust 导入都会失败。此检查不证明 APK 签名或设备运行成功。
- 旧路径回归通过。Flutter `qjs_plugin_host_test.dart` 1 项，Rossi `sourcemap_inline_resolves_real_bundle_error` 1 项，`venire_source_core` 4 项。最后一组因原锁文件待更新，使用临时清单与锁文件，软链实际源码与 vendor，未更新仓库锁文件。
- **Out of scope**。本阶段不迁移 xsh、Telegram、QuickJS 业务，不修改用户数据。真实 App、FRB、设备信号压力、Linux 和 Windows 验收继续由变更任务跟踪。

## 分阶段实施与验收

1. **M0 — 契约和桌面最小闭环**：建立 `core/venire_plugin_host` 与 `core_go/venire_go_hub`；验证一个 Rust 插件、两个 Go 插件共用一个 Hub，覆盖依赖启动、请求、取消、失败回滚和逆序清理。
2. **M1 — Android 与 iOS 风险门禁**：用真实 Flutter/Rust 构建链分别验证 Android arm64、iOS device 和 simulator 的 Go 构建、最终链接与 FRB 调用；设备或模拟器压测多线程、信号、取消和重复关闭。任何目标失败时，不将其声明为支持。
3. **M2 — Linux 与 Windows**：验证 Linux 静态归档，以及 Windows MSVC 宿主加载随包 DLL、结构化错误和清理。
4. **M3 — 首个业务 Go 插件**：通用宿主完成平台门禁后，另行评估 xsh 或其他 Go 模块的拆分与许可证边界，并通过独立 OpenSpec change 接入。
5. **M4 — 选择性 QuickJS 互操作**：仅当单独提案定义迁移对象、权限和 Breeze 兼容证据后，才考虑把脚本能力注册到统一宿主。

## 回退策略

若 Rutis 与 FRB 生命周期无法稳定协作，可替换 `core/venire_plugin_host` 内部内核而保留 Venire-owned manifest、帧和 driver 契约。若 rust2go 不能构建某目标，可在同一 Go Hub 上替换桥接实现。若 Go Hub 某移动目标未通过门禁，该目标停用 Go 插件注册，继续使用既有 Rust/QuickJS 路径，不提供运行时下载二进制作为回退。

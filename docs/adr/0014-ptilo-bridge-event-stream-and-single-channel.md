# ADR-0014：Ptilo 桥接协议 `event` 推流帧与 Android 单入口 `MethodChannel` 收口

- **状态**：已采纳
- **日期**：2026-12-05
- **关联决策**：[ADR-0002](./0002-ptilo-core-bridge-and-storage.md)（修订 Android 端传输方案）、[ADR-0011](./0011-ptilo-pure-kotlin-cmp-compatibility.md)（扩展协议至 v1.1 事件推流）

## 背景与动机

1. **前端轮询成本高且状态易失步**：当前 `core_jvm/ptilo_bridge` 与 `bridges/ptilo_jvm` 的 NDJSON 协议（v1.0）仅支持请求-响应模式（`BridgeRequest` ↔ `BridgeResponse`）。当下载任务在 Kotlin 后端持续更新字节进度，或收藏（Bookmark）/ 留存（Keep）在多窗口、MCP 工具或后台任务中发生变更时，Flutter 侧只能靠定时轮询或每次操作后全量重拉，既浪费 I/O 又难以做到即时响应。
2. **JNIgen 逐方法绑定维护成本过高**：早期 [ADR-0002](./0002-ptilo-core-bridge-and-storage.md) 曾计划在 Android 端使用 Flutter JNIgen 绑定 Kotlin 核心。但在实际演进中，`PtiloBridgeDispatcher` 已覆盖近 70 个业务 RPC 方法；若逐个维护 JNIgen 绑定，任何 DTO/方法签名微调都会同时破坏 Android 胶水层与桌面端协议一致性，产生双套调用链与高昂维护负担。
3. **Android 端已验证单入口 `MethodChannel` 可行性**：`PtiloAndroidBridgeHost` + `PtiloAndroidChannelTransport` 通过单入口 `MethodChannel("org.venire.ptilo/bridge")` 直接复用 `PtiloBridgeDispatcher`，已经跑通真实 APK 编译与进程内 KMP/Room3 调用，应正式确立为 Android 唯一权威方案并补齐事件推流通道。

## 决策内容

### 1. NDJSON 协议升级至 v1.1：引入单向 `event` 推流帧

在保持既有 `BridgeRequest` / `BridgeResponse` 完全向后兼容的前提下，新增服务端主动推送帧 `BridgeEvent`：

- **帧类型区分（Discriminator）**：
  - 请求帧：`{ "id": "...", "method": "...", "params": { ... } }`（保持不变）
  - 响应帧：`BridgeResponse` 新增可选字段 `"type": "response"`（默认 `"response"`；消费端按 `type == "event"` 识别事件帧，缺省 `type` 仍按响应帧解析，确保 100% 向后兼容）
  - 事件帧（`BridgeEvent`）：
    ```json
    {
      "type": "event",
      "seq": 42,
      "topic": "download.progress",
      "timestampMs": 1764920000123,
      "payload": { ... }
    }
    ```
- **首批必需覆盖的 3 类事件主题（Topic）**：
  1. **`download.progress`**：下载任务入队、进度推进、暂停/恢复、完成、失败、取消时主动推送（含 `taskId`、`workId`、`title`、`status`、`progress`、`downloadedBytes`、`totalBytes`、`outputPath`、`error`）。高频字节进度在 Kotlin 侧做节流（每任务最小间隔 150ms 或进度步进 >= 2%，终态/状态切换立即无节流推送）。
  2. **`bookmark.changed`**：收藏增删成功时推送（含 `workId`、`bookmarked`、`source`）。
  3. **`keep.changed`**：独立本地留存（Keep）增/删/切换时推送（含 `artworkId`、`kept`、`source`）。
- **Desktop 传输（`PtiloDaemonMain`）**：
  - `PtiloBridgeDispatcher` 接收统一的 `onEvent: (BridgeEvent) -> Unit` 回调（或共享 `MutableSharedFlow<BridgeEvent>`）；
  - `PtiloDaemonMain` 复用现有 `stdoutLock` 将序列化后的单行 `BridgeEvent` JSON 线程安全写入 `stdout` 并立即 `flush()`，保证与并发 `BridgeResponse` 行永不交错撕裂；
  - Dart 侧 `PtiloNdjsonDaemonTransport._onLine` 按 `decoded['type'] == 'event'` 分流至广播流 `Stream<PtiloBridgeEvent>`，不进入 `_pending` 请求表。

### 2. Android 端正式收口为单入口 `MethodChannel` + `EventChannel`（废弃 JNIgen 方案）

- **明确废弃 JNIgen 逐方法绑定**：不再为 Ptilo 业务方法生成或维护任何 JNIgen 绑定代码。
- **双端统一协议与统一 Dart 客户端**：
  - **RPC 请求通道**：固定使用单入口 `MethodChannel("org.venire.ptilo/bridge")`，仅暴露 `ping` 与 `invoke(requestJson)`，由 `PtiloAndroidBridgeHost` 交给共享的 `PtiloBridgeDispatcher` 分发，Android 与 Desktop 共享 100% 相同的 JSON 协议、DTO 与 Dart `PtiloCoreClient`。
  - **事件推流通道**：在 `PtiloAndroidBridgeHost` 上同级注册 `EventChannel("org.venire.ptilo/bridge_events")`，将 `PtiloBridgeDispatcher` 产出的 `BridgeEvent` 序列化为与桌面端完全一致的 JSON 字符串，切回主线程（`Dispatchers.Main`）调用 `EventSink.success(eventJson)` 推给 Flutter。
  - **Dart 侧统一抽象**：`PtiloCoreTransport` 暴露 `Stream<PtiloBridgeEvent> get events`，由 `PtiloNdjsonDaemonTransport`、`PtiloAndroidChannelTransport` 与 `LoopbackPtiloTransport` 统一实现；`PtiloCoreClient` 暴露强类型 `events` 流供 `PtiloWorkspaceController` 订阅，移除前端轮询逻辑。

### 3. 架构边界与约束

- 事件触发点全部位于纯 Kotlin 层（`core_jvm/ptilo_bridge` / `vendor/ptilo`），不破坏 Compose Multiplatform 兼容性（ADR-0011）。
- `PtiloAndroidBridgeHost` 与 `PtiloDaemonMain` 只负责传输层编解码与线程切换，不得包含业务判断。
- 所有自有源文件保持单文件 `<= 1000` 物理行；若 `PtiloWorkspaceController` 或 `PtiloBridgeDispatcher` 接近上限，按职责拆分后再提交。

## 验收要求

1. **Kotlin 协议与事件单测**：`core_jvm/ptilo_bridge` JUnit4 测试覆盖 `BridgeEvent` 序列化/反序列化，以及 `bookmark.add/remove`、`keep.toggle/add/remove`、`download.illust/tasks.cancel` 触发对应事件帧与 `seq` 单调递增。
2. **Dart 传输与客户端单测**：`bridges/ptilo_jvm` 测试覆盖 `PtiloNdjsonDaemonTransport` 在 `BridgeResponse` 与 `BridgeEvent` 混流交错输出时准确分流，且向后兼容无 `type` 字段的旧版 `BridgeResponse`；`LoopbackPtiloTransport` 同步发出三类事件。
3. **Android 编译与通道接线**：`:app:compileReleaseKotlin` 通过，`PtiloAndroidBridgeHost` 同时挂载 `org.venire.ptilo/bridge` 与 `org.venire.ptilo/bridge_events`，无任何 JNIgen 依赖残留。
4. **前端去轮询验证**：`module_ptilo` 订阅 `PtiloCoreClient.events` 后，收到外部/后端推送的 `download.progress`、`bookmark.changed`、`keep.changed` 能直接更新 UI 状态，无需前端定时轮询。

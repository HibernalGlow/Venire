# 交接文档：Venire Ptilo 桥接协议 `event` 推流帧与 Android 单入口通道收口

- **日期**：2026-12-05
- **权威依据**：[ADR-0014](../adr/0014-ptilo-bridge-event-stream-and-single-channel.md)、[ADR-0011](../adr/0011-ptilo-pure-kotlin-cmp-compatibility.md)
- **目标仓库**：`/Users/glow/Base/Code/Freya/Venire`
- **交接对象**：负责代码落地的开发 Agent

---

## 1. 任务目标

1. **为 Venire NDJSON 协议（v1.0 → v1.1）新增 `event` 推流帧**：当 Kotlin 后端发生**下载进度变更**、**收藏变更**、**留存（Keep）变更**时，主动向 Flutter 推送单行事件帧，消除前端轮询。
2. **保持并完善 Android 单入口通道架构（零 JNIgen）**：Android 端继续通过单入口 `MethodChannel("org.venire.ptilo/bridge")` 复用 `PtiloBridgeDispatcher`，并新增对称的 `EventChannel("org.venire.ptilo/bridge_events")` 推送与桌面端完全同构的 `BridgeEvent` JSON，使 Android 与 Desktop 100% 共享同一套 JSON 协议与 Dart `PtiloCoreClient`。

---

## 2. 当前代码基线（已就绪 vs 待实现）

| 模块 / 文件 | 当前状态 | 待实现工作 |
| :--- | :--- | :--- |
| `core_jvm/ptilo_bridge/src/shared/kotlin/org/venire/ptilo/bridge/PtiloBridgeProtocol.kt` | 仅有 `BridgeRequest` / `BridgeResponse`（v1.0），注释仍提及 JNIgen | 新增 `BridgeEvent` 与 3 类事件 Payload DTO；`BridgeResponse` 补 `type: String = "response"`；`protocolVersion` 升至 `"1.1"`；清理 JNIgen 注释 |
| `core_jvm/ptilo_bridge/src/shared/kotlin/org/venire/ptilo/bridge/PtiloBridgeDispatcher.kt` | 仅请求-响应 `dispatch(req)`，无事件发布能力 | 注入事件回调/发射器（如 `eventEmitter: (BridgeEvent) -> Unit` 或内部 `SharedFlow`），在收藏、留存、下载状态/进度变更处发射事件 |
| `core_jvm/ptilo_bridge/src/main/kotlin/org/venire/ptilo/bridge/PtiloDaemonMain.kt` | 已有 `stdoutLock` 串行写 `BridgeResponse` | 订阅/接入事件发射器，复用 `stdoutLock` 将 `BridgeEvent` 序列化为单行 NDJSON 写入 `stdout` 并 `flush()` |
| `flutter/apps/unified/android/app/src/main/kotlin/com/hibernalglow/venire/PtiloAndroidBridgeHost.kt` | 已实现单入口 `MethodChannel("org.venire.ptilo/bridge")` 复用 `PtiloBridgeDispatcher` | 同级注册 `EventChannel("org.venire.ptilo/bridge_events")`，把 `BridgeEvent` JSON 切 `Dispatchers.Main` 推给 `EventSink`；处理 `onListen` / `onCancel` 生命周期 |
| `bridges/ptilo_jvm/lib/src/ptilo_bridge_models.dart` | 仅有 `PtiloBridgeResponse` / `PtiloBridgeError` | 新增 `PtiloBridgeEvent` 及强类型解析（`PtiloDownloadProgressEvent`、`PtiloBookmarkChangedEvent`、`PtiloKeepChangedEvent`） |
| `bridges/ptilo_jvm/lib/src/ptilo_core_transport.dart` | `PtiloCoreTransport` 无事件流；`PtiloNdjsonDaemonTransport._onLine` 把所有行都按 Response 解析 | 在 `PtiloCoreTransport` 接口新增 `Stream<PtiloBridgeEvent> get events`；`_onLine` 按 `type == 'event'` 分流至广播流；`LoopbackPtiloTransport` 在对应方法调用时发事件；清理 JNIgen 注释 |
| `bridges/ptilo_jvm/lib/src/ptilo_core_client.dart` | 仅提供 RPC 方法 | 透传 `Stream<PtiloBridgeEvent> get events` 及按类型过滤的便捷流 |
| `flutter/modules/module_ptilo/lib/src/ptilo_android_channel_transport.dart` | 仅实现 `MethodChannel` RPC | 接入 `EventChannel('org.venire.ptilo/bridge_events')`，实现 `events` 流（自动解析 `PtiloBridgeEvent`） |
| `flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart` | 994 行（逼近 1000 行红线！） | 订阅 `client.events` 实时更新 `downloadTasks`、`bookmarkedIds`、`keptIds` 并 `notifyListeners()`；**务必先拆分出事件订阅 mixin 或 helper，严禁突破 1000 行** |

---

## 3. 协议契约规范（v1.1）

### 3.1 帧格式与向后兼容

- **响应帧（`BridgeResponse`）**：
  ```json
  {"type":"response","id":"req_1","ok":true,"result":{...},"backend":"kotlin-cmp-core"}
  ```
  > 兼容规则：Dart 端解析时若 `decoded['type'] == 'event'` 则走事件分支，否则（含 `type == 'response'` 或旧版无 `type` 字段）一律走 `PtiloBridgeResponse` 分支。

- **事件帧（`BridgeEvent`）**：
  ```json
  {
    "type": "event",
    "seq": 1,
    "topic": "download.progress",
    "timestampMs": 1764920000123,
    "payload": { ... }
  }
  ```
  - `seq`：当前进程生命周期内单调递增 `Long`（`AtomicLong(0).incrementAndGet()`），便于前端去重或检测乱序。
  - `timestampMs`：`System.currentTimeMillis()`。

### 3.2 首批 3 类事件 Topic 与 Payload

1. **`download.progress`**
   ```json
   {
     "taskId": "dl_123",
     "workId": 120001,
     "title": "作品标题",
     "status": "downloading",
     "progress": 0.42,
     "downloadedBytes": 420000,
     "totalBytes": 1000000,
     "outputPath": "/path/to/file.png",
     "error": null
   }
   ```
   - `status` 取值与 `DownloadTaskState` 对齐（小写：`queued` / `downloading` / `paused` / `completed` / `failed` / `cancelled`）。
   - **节流要求**：同一 `taskId` 在 `downloading` 状态下的高频进度上报做节流（最小间隔 `150ms` 或 `progress` 增量 `>= 0.02`）；状态切换（入队、暂停、恢复、完成、失败、取消）**立即推送不节流**。

2. **`bookmark.changed`**
   ```json
   {
     "workId": 120001,
     "bookmarked": true,
     "source": "pixiv"
   }
   ```
   - 触发点：`bookmark.add`、`bookmark.remove`（以及 MCP 或其他调用经同一 UseCase/Dispatcher 修改收藏时）。

3. **`keep.changed`**
   ```json
   {
     "artworkId": 120002,
     "kept": true,
     "source": "local"
   }
   ```
   - 触发点：`keep.add`、`keep.remove`、`keep.toggle`。

---

## 4. 推荐实施步骤

### Step 1：Kotlin 共享协议与事件发射（`core_jvm/ptilo_bridge`）
1. 在 `PtiloBridgeProtocol.kt` 新增 `BridgeEvent`、`DownloadProgressEventPayload`、`BookmarkChangedEventPayload`、`KeepChangedEventPayload`，为 `BridgeResponse` 增加 `val type: String = "response"`，将 `BridgeCapabilitiesDto.protocolVersion` 改为 `"1.1"`。
2. 在 `PtiloBridgeDispatcher` 构造函数中增加可选参数：
   ```kotlin
   private val onEvent: (BridgeEvent) -> Unit = {},
   ```
   并新增轻量 `PtiloBridgeEventBus`（或独立文件 `PtiloBridgeEventEmitter.kt`，避免 `PtiloBridgeDispatcher.kt` 膨胀），提供 `emitBookmarkChanged`、`emitKeepChanged`、`emitDownloadProgress`（内置 `seq` 与下载进度节流）。
3. 在 `PtiloBridgeDispatcher` 的 `bookmark.add/remove`、`keep.add/remove/toggle`、`download.illust`、`tasks.cancel` 中触发事件；若 `DownloadAndTaskUseCases` / `taskRepository` 提供后台任务流（`Flow<List<DownloadTask>>`），优先在 `PtiloDaemonMain` 和 `PtiloAndroidBridgeHost` 订阅该 Flow 转发 `download.progress`，彻底覆盖异步后台下载进度。

### Step 2：Desktop 守护进程推流（`PtiloDaemonMain.kt`）
1. 提取统一的线程安全写出函数 `writeLine(rawJson: String)`（共用 `stdoutLock`），`writeResponse` 和 `writeEvent` 都走同一个锁，确保单行 NDJSON 原子输出。
2. 将 `onEvent = { event -> writeEvent(event) }` 传入 `PtiloBridgeDispatcher`（并连接后台下载进度观察协程，进程退出时随 `scope.cancel()` 清理）。

### Step 3：Android 端 `EventChannel` 推流（`PtiloAndroidBridgeHost.kt`）
1. 保持单入口 `MethodChannel("org.venire.ptilo/bridge")` 不变。
2. 新增常量 `const val EVENT_CHANNEL_NAME = "org.venire.ptilo/bridge_events"`，在 `attachTo(flutterEngine)` 注册 `EventChannel`。
3. 维护 `@Volatile private var eventSink: EventChannel.EventSink? = null`：
   - `onListen` 时保存 `events`；`onCancel` 时置 `null`。
   - 收到 `BridgeEvent` 时，若 `eventSink != null`，先在 IO 线程序列化为 JSON 字符串，再通过 `scope.launch(Dispatchers.Main) { eventSink?.success(eventJson) }` 推送给 Flutter（注意处理 FlutterEngine 销毁时的异常吞并）。

### Step 4：Dart 薄传输层与客户端（`bridges/ptilo_jvm`）
1. 在 `ptilo_bridge_models.dart` 新增 `PtiloBridgeEvent`（字段：`seq`、`topic`、`timestampMs`、`payload`）以及便捷类型转换方法。
2. 在 `PtiloCoreTransport` 新增 `Stream<PtiloBridgeEvent> get events;`。
3. 在 `PtiloNdjsonDaemonTransport` 中：
   - 持有 `final _eventController = StreamController<PtiloBridgeEvent>.broadcast();`
   - `_onLine` 检查 `if (decoded['type'] == 'event') { _eventController.add(PtiloBridgeEvent.fromJson(decoded)); return; }`
   - `disconnect()` 时注意不要过早永久关闭广播流（或者允许重连后继续收事件，在 `dispose()` 时关闭）。
4. 在 `LoopbackPtiloTransport` 中同步持有广播流，在 `bookmark.add/remove`、`keep.toggle/add/remove`、`download.illust/tasks.cancel` 时发出对应 `PtiloBridgeEvent`，方便离线与 Widget 测试。
5. 在 `PtiloCoreClient` 中透传 `Stream<PtiloBridgeEvent> get events => _transport.events;`。

### Step 5：Android Dart 传输层与前端订阅（`flutter/modules/module_ptilo`）
1. 在 `PtiloAndroidChannelTransport` 中新增 `EventChannel('org.venire.ptilo/bridge_events')`，懒订阅 `receiveBroadcastStream()`，将每条 String JSON 解码为 `PtiloBridgeEvent` 暴露在 `events` 上（捕获 `MissingPluginException` 避免测试环境崩溃）。
2. 在 `module_ptilo` 中新增 `ptilo_workspace_events_mixin.dart`（**不要直接往已 994 行的 `ptilo_workspace_controller.dart` 里塞代码**），订阅 `client.events`：
   - `download.progress` → 原地 upsert / 更新 `downloadTasks`；
   - `bookmark.changed` → 同步 `bookmarkedIds`；
   - `keep.changed` → 同步 `keptIds`；
   - 统一在 `dispose()` 取消订阅。

---

## 5. 架构红线与避坑提醒

1. **纯血 Kotlin 原则（ADR-0011）**：任何下载调度、收藏/留存状态判定不得在 Dart 侧重写平行逻辑，Flutter 只消费事件更新 UI 状态。
2. **单文件 `<= 1000` 行红线**：
   - `ptilo_workspace_controller.dart` 当前已有 **994 行**，新增事件订阅逻辑务必拆成独立 mixin 文件。
   - `PtiloBridgeDispatcher.kt` 若接近 1000 行，同样将事件发射器拆至同包独立文件 `PtiloBridgeEventEmitter.kt`。
3. **Submodule 隔离（ADR-0003）**：如无必要尽量只改 Venire 仓内的 `core_jvm/`、`bridges/`、`flutter/`；若确需改动 `vendor/ptilo`（例如暴露进度 Flow），必须确认 `vendor/ptilo` 当前位于 `venire` 分支，先在子模块提交并推送后再更新父仓指针。
4. **不要触碰 JNIgen**：Android 端严禁引入 `jnigen` 依赖或生成 JNI 绑定，一切走 `MethodChannel("org.venire.ptilo/bridge")` + `EventChannel("org.venire.ptilo/bridge_events")`。

---

## 6. 验收测试与门禁命令

1. **Kotlin 桥接单测**（在 `core_jvm/ptilo_bridge` 新增事件推流用例）：
   ```bash
   cd core_jvm/ptilo_bridge && ./gradlew test
   ```
   验证：`bookmark.add/remove`、`keep.toggle`、`download.illust/tasks.cancel` 产出正确 `topic`、`payload` 与递增 `seq`；下载进度节流生效且终态必达。
2. **Dart 桥接单测**（在 `bridges/ptilo_jvm/test/` 补充 NDJSON 混流测试）：
   ```bash
   dart test bridges/ptilo_jvm
   ```
   验证：`stdout` 同时交错输出 `BridgeResponse` 与 `BridgeEvent` 时不串单、不丢事件；无 `type` 的旧响应帧仍可正常解析。
3. **Flutter 静态分析与 Ptilo UI 回归**：
   ```bash
   task analyze
   task test:ptilo-ui
   ```
4. **Android 编译验收**（确认 `PtiloAndroidBridgeHost` 的 `EventChannel` 与共享 `PtiloBridgeProtocol` 真实编进 APK）：
   ```bash
   cd flutter/apps/unified/android && ./gradlew :app:compileReleaseKotlin
   ```

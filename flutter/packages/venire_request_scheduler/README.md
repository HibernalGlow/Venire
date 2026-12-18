# venire_request_scheduler

各模块在同一个 Dart isolate 内使用 `VenireRequestScheduler.shared` 协调网络请求。调度器决定何时调用加载函数。连接、超时、重试和结果缓存由调用方管理。

默认同时执行最多 10 个加载函数，其中 2 个名额留给 `focused`。当前作品正在加载时，已启动的请求自然结束，其他请求减少到 2 个以内才继续补位。可以通过构造函数配置独立的并发预算。

| 优先级 | 适用场景 |
| --- | --- |
| `focused` | 用户当前选中的详情数据和主图 |
| `high` | 邻页、评论和相关推荐 |
| `normal` | 列表缩略图 |
| `background` | 保活的隐藏页和预取 |

同级按进入该优先级的顺序执行。焦点请求优先。次要队列竞争时，较早的请求被跳过四次后，下一个次要名额交给等待最久的队首。

## 接入

按资源类型长期持有一个 `VenireRequestGroup`，让缩略图与详情能复用同一资源。每个可独立失焦的视图持有自己的 `VenireRequestScope`。

```dart
import 'package:venire_request_scheduler/venire_request_scheduler.dart';

final images = VenireRequestGroup<(String, Uri), List<int>>();

Future<List<int>?> loadImage(
  String account,
  Uri url,
  VenireRequestScope view,
  Future<List<int>> Function() fetch,
) async {
  try {
    return await images.run(
      (account, url),
      fetch,
      priority: VenireRequestPriority.focused,
      scope: view,
    );
  } on VenireRequestCancelled {
    return null;
  }
}
```

- 创建视图时用 `VenireRequestScope(ceiling: VenireRequestPriority.normal)` 限制列表请求。成为主图时调到 `focused`，切到后台时调到 `background`。返回时恢复原来的上限。
- 视图退出或切换资源时调用 `view.dispose()`。最后一个消费者退出后，排队请求以 `VenireRequestCancelled` 结束。共享或已经启动的请求仍可返回，更新界面前要检查视图是否还在等待该资源。
- 同组同键只执行第一个加载函数。键需要包含影响结果的来源、账号、请求头和目标目录等信息。避免在加载函数里访问已经退出的视图。需要独立执行时直接用 `VenireRequestScheduler.shared.run`。
- `forget` 和 `clear` 使后续调用重新加载。已有调用仍可结束，调用方要防止旧结果回写已失效的缓存。
- 只调度最终的 I/O 操作。在已占用名额的函数内等待同一调度器的新任务可能造成死锁。

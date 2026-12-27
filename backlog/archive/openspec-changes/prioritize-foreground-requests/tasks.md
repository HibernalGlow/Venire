## 1. 调度与接入

- [x] 1.1 Rust 图片预取和画师数据共享安全等待，运行 `cargo test -p ptilo-engine --lib` 筛选 media_pipeline、response_cache 和 singleflight。Unknown 为真实站点时延。
- [x] 1.2 增加通用调度包及并发、共享、升降级、撤回和公平性测试，运行包内 `dart test` 和 `dart analyze`。Unknown 为设备最优并发。
- [x] 1.3 接入 Ptilo 图片、首屏数据和附属请求，运行 `flutter test --no-pub` 的图片、详情和缓存回归及 `openspec validate --specs --strict`。Needs Verification 为真机弱网。

out of scope 为截图迁移验收和未接入模块。

## 验证记录

- 公共包 8 项、Rust 引擎 6 项、真实 FRB 5 项通过。公共包与 Ptilo 本次接入文件静态检查通过。
- Flutter 在独立测试目录复用现有资源与工作区源码。合并回归 90 项通过，8 项失败。保留并行改动并剔除调度改动的对照版本同样复现画师滚动 2 项、详情转场 3 项、侧栏切换 1 项和搜索 2 项失败。
- 上述回归包含新增的 6 项测试。Live 和 Bento 在 8 个列表请求被阻塞时可以启动详情及主图。真实本地 HTTP 测试验证同图只下载一次，原图先落盘并可再次命中。外站模拟慢评论时详情可先发布。
- 本变更严格校验通过。长期规格普通校验 10/10，严格校验 9/10。现有 `ptilo-reader-auto-save` 的 Purpose 太短，未修改。未同步或归档，公网弱网与真实设备上的调度参数仍待验证。

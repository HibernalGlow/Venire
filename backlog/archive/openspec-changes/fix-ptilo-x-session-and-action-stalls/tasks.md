# Tasks

## 1. Freya X 会话持久化

- [x] 1.1 在 Ptilo Rust engine 增加 Freya config 会话文件读写/删除 RPC，覆盖原子写入、权限和无效数据错误；运行 Rust storage 单元测试。
- [ ] 1.2 更新 Ptilo Flutter X client，优先恢复 Freya 文件，仅在文件缺失时迁移旧 Secure Storage；验证迁移只读旧项一次、撤销清理两处存储的 client 测试。

## 2. X 请求有界完成

- [x] 2.1 为共享 Rust XService 读取与写入 future 添加独立硬时限；运行慢 transport 单元测试，确认读取超时与写入未知结果映射正确。
- [ ] 2.2 补充 Ptilo Flutter X 页面点赞超时测试，确认 busy 状态释放、显示 `X_RESULT_UNKNOWN` 且不自动重放；运行 X 页面定向测试。

## 3. 集成验证

- [ ] 3.1 运行 `cargo test --offline -p venire-social-core`、`cargo test --offline -p ptilo-engine x_session_storage`、X 客户端和页面 Flutter 定向测试。
- [x] 3.2 运行 `openspec validate --specs --strict` 和本 change 严格校验，核对文件 diff 不触及 X RPC 周边未授权功能。

## Workflow follow-up

- 规格与实现验收后再同步长期规格并归档本变更。

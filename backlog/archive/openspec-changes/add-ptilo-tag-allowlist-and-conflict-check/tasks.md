# Tasks

## 1. OpenSpec 与架构契约
- [x] 1.1 创建 `add-ptilo-tag-allowlist-and-conflict-check` 变更目录并编写 `proposal.md`、`design.md` 与 delta specs
- [x] 1.2 运行 `openspec validate add-ptilo-tag-allowlist-and-conflict-check --strict` 校验通过

## 2. Rust 核心模块实现（`vendor/ptilo/rust/crates/ptilo-engine`）
- [x] 2.1 新增 `src/tag_allowlist_and_conflict.rs`：表结构初始化、安全正则编译、两层冲突判定（`HitsEachOther` / `SharedTopic`）、改名自排除与 `mute.allow_tags.*` / `mute.check_conflicts` RPC 派发
- [x] 2.2 接入 `local_store/support.rs`（建表）与 `local_store/dispatch.rs`（`system.capabilities` 能力注册、RPC 派发、`mute.list` 附带 `allowTags`）
- [x] 2.3 接入 `reader_and_mute.rs` 与 `collection_filter.rs`，落实「作品/作者屏蔽 > 标签白名单放行 > 标签黑名单」优先级
- [x] 2.4 接入 `sync_backup_domains.rs` 与 `ptilo_compat_sync/envelope.rs`，以独立 `allowTags` 字段实现向后兼容云同步与剪枝

## 3. 验证与测试
- [x] 3.1 为 `tag_allowlist_and_conflict` 编写覆盖 CRUD、无效正则容错、过滤优先级、多站点隔离、冲突判定、改名自排除及同步往返的 Rust 单元测试
- [x] 3.2 运行 `cargo test -p ptilo-engine` 验证新增及既有相关单测全部通过

## 4. Flutter UI 接入
- [x] 4.1 Flutter 标签屏蔽页接入黑白二级分段与写前冲突裁决弹窗

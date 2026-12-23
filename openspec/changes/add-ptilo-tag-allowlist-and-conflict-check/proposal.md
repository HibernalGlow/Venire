# Ptilo 标签白名单与规则冲突判定

## Why

用户在跨站（Pixiv / Booru / X / Telegram）使用标签屏蔽时，经常需要“屏蔽宽泛大类标签，但放行特定子标签或特定角色”。目前 Ptilo 只有单向屏蔽表 `ptilo_muted_tags` 与站点屏蔽集，缺少白名单短路机制与写入前的黑白规则冲突检测，容易出现“静默互相抵消”或“正则语法错误拖垮信息流”的问题。参考上游 `Pixiv-Shaft` PR #1466（`c9578443f`..`e80a22cd9`）的双层判定与向后兼容同步设计，将其抽象为 Venire 的跨站 Rust 真源能力。

## What Changes

- FEATURE / BEHAVIOR / INTEGRATION。在 `vendor/ptilo/rust/crates/ptilo-engine` 新增跨站标签白名单表 `ptilo_allow_tags`、安全正则缓存、两层规则冲突判定（`HitsEachOther` / `SharedTopic`）与 `mute.allow_tags.*` / `mute.check_conflicts` RPC。
- BEHAVIOR。在 `reader_and_mute.rs` 与 `collection_filter.rs` 中确立严格优先级：**作品/作者直接屏蔽 > 标签白名单放行 > 标签黑名单屏蔽**。
- INTEGRATION。在 `sync_backup_domains.rs` 与 `ptilo_compat_sync/envelope.rs` 中将白名单以独立字段 `allowTags` 参与云同步与剪枝，避免旧客户端将其误写为黑名单。

## Capabilities

### New Capabilities

- `ptilo-tag-filtering`：定义 Ptilo 跨站标签白名单存储、短路过滤优先级、两层冲突判定与向后兼容云同步契约。

### Modified Capabilities

- `backend-contracts`：将 `mute.allow_tags.*` 与 `mute.check_conflicts` 纳入 Rust 优先（Rust-only）能力契约。

## Impact

- 涉及 `vendor/ptilo/rust/crates/ptilo-engine`（新增 `tag_allowlist_and_conflict.rs`，最小化接入 `local_store.rs`、`local_store/dispatch.rs`、`reader_and_mute.rs`、`collection_filter.rs`、`sync_backup_domains.rs`、`ptilo_compat_sync/envelope.rs`）。
- Out of scope：本次先完成 OpenSpec 规格与 Rust 引擎/同步/单测真源落地；Flutter 侧标签屏蔽页黑白分段 UI 与冲突弹窗接入留作后续任务项。

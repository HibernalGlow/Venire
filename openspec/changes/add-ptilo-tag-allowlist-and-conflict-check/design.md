# Design: Ptilo 标签白名单与规则冲突判定

## 上游参考与解耦边界

- 上游基线：`CeuiLiSA/Pixiv-Shaft` `origin/classic` PR #1466（`c9578443f`, `18977a7d4`, `1a9d8ad5b`, `b4db200f7`, `e80a22cd9`）。
- 解耦策略：不直接修改上游 `pixiv-shaft` 或引入 JVM `dregex` 依赖；在 `vendor/ptilo/rust/crates/ptilo-engine/src/tag_allowlist_and_conflict.rs` 独立实现纯 Rust 真源模块，通过最小化钩子接入现有 `local_store`、`reader_and_mute`、`collection_filter` 与同步域。

## 数据模型

新增独立 SQLite 表（不修改既有 `ptilo_muted_tags` 结构，保持 Room v14 与历史迁移兼容）：

```sql
CREATE TABLE IF NOT EXISTS ptilo_allow_tags (
    sourceId TEXT NOT NULL DEFAULT 'pixiv',
    tagName TEXT NOT NULL,
    filterMode INTEGER NOT NULL DEFAULT 0, -- 0 = 精确文本, 1 = 正则
    enabled INTEGER NOT NULL DEFAULT 1,
    createdAt INTEGER NOT NULL,
    PRIMARY KEY (sourceId, tagName, filterMode)
);
```

## 过滤优先级

对每条待过滤作品（按 `sourceId` 隔离，默认 `pixiv`）：

1. **直接屏蔽优先**：命中 `ptilo_muted_works` 或 `ptilo_muted_users` → 立即隐藏（白名单不能绕过已拉黑画师或单作品）。
2. **标签白名单短路**：命中任一条 `enabled = 1` 的当前站点 `ptilo_allow_tags`（精确忽略大小写，或安全正则 `Regex::is_match`）→ 立即放行（返回未屏蔽）。
3. **标签黑名单判定**：命中当前站点 `ptilo_muted_tags` / `ptilo_site_tags(kind='muted')` → 隐藏。

## 两层冲突判定

- `is_same_rule(a, b)`：`filterMode` 相同且（正则区分大小写 / 文本忽略大小写）名字相同。同名单内视为“已存在”跳过冲突弹窗；跨名单不跳过。
- 第一层 `hits_each_other`（真实对抗）：
  - 文本 vs. 文本：跨名单精确同名（忽略大小写）。
  - 正则 vs. 文本：用编译通过的 `regex::Regex` 对文本名做 `is_match`。
  - 正则 vs. 正则：双向用一方正则测试另一方字面串（后续可扩展 `regex-automata` DFA 交集并保留长度/括号深度/量词预算闸门）。
- 第二层 `shared_topic`（语义重叠）：忽略大小写互为子串。
- 改名场景 `find_rename_conflicts`：先按 `is_same_rule` 从同名单摘除 `oldRule`，再复用 `find_incoming_conflicts`。
- 按钮方向 `recommended_left_keep`：同名单左按钮保留 `incoming`；跨名单左按钮恒定代表“保留黑名单”（当 `incomingAllow == true` 时为 `existing`，否则为 `incoming`）。

## 云同步向后兼容

- `load_mutes_value` 在返回对象中新增独立数组 `allowTags`（不动原有 `tags`、`users`、`works` 结构）。
- `build_cmp_sync_envelope_value` 仅在非空时写出顶层 `allowTags` 字段，**绝不写入 `mutedTags`**，确保旧版本客户端同步时静默忽略而不会反向落库为黑名单。

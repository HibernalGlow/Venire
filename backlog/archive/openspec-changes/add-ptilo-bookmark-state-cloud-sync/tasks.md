## 1. Rust 同步域

- [x] 1.1 新增 `bookmarkStates` 读取/恢复函数，保留取消收藏墓碑并按 `updatedAt` 防回退。
- [x] 1.2 注册到本地快照、域过滤、旧 CMP 三路合并与 delta 域列表。
- [x] 1.3 云同步落库后应用合并结果，并在同步期间本地编辑时重新合并。

## 2. 前端回灌

- [x] 2.1 桥接读取 `bookmark_state.list`。
- [x] 2.2 云同步完成后回灌 `bookmarkedIds` 并同步 Crux 影子状态，覆盖手动与静默同步路径。

## 3. 验证

- [x] 3.1 运行 `cargo test -p ptilo-engine bookmark_states_are_synced_and_merged_by_updated_at`（通过）。
- [x] 3.2 Dart 静态分析（改动文件无新增问题）与 `openspec validate --specs --strict`（8/8 通过）。
- [ ] 3.3 真机双端验证：PC 收藏后移动端执行云同步，未打开收藏页即可在详情页看到已收藏；反向取消收藏同样生效。

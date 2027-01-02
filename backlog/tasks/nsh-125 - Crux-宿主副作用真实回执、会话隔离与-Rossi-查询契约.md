---
id: NSH-125
title: Crux 宿主副作用真实回执、会话隔离与 Rossi 查询契约
status: In Progress
assignee: []
created_date: '2027-01-02T04:09:36Z'
labels: []
dependencies: []
ordinal: 124000
workflow_history:
  - at: '2027-01-02T04:09:36Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
延续 NSH-124，避免无条件成功和重复 I/O，收窄运行时锁。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Rossi 同步及备份由单一执行路径完成，真实结果回填 Crux，失败可观察
- [x] #2 三类会话共用注册表，释放后忽略晚到事件，序列化与 I/O 不占全局锁
- [x] #3 Rossi 查询契约由 Rust 生成并接入 TS，兼容订阅有回归测试
- [x] #4 更新架构规则及无界面验证记录
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2027-01-02（V29-R244AQ-HEL-IMP-NSH125）：
- `host.rs` 已实现 `RunRossiCloudSync` / `RunRossiBackupExport` / `RunRossiBackupRestore` 单一有界工作线程执行路径与真实回执（拒绝伪造 `HostAck` / `FinishCloudSync` / `FinishBackup` 及并发忙提交，非 Rossi 操作使用 `HostAck::Delegated` 不覆盖既有 `last_host_error`）。
- 扩展 `sessions.rs` `SessionRegistry<T>`（新增 `insert`、`dispose_checked`、`with_session`），将 `quick_review.rs` 由独立 `Mutex<BTreeMap<u64, QuickReviewState>>` 迁入共用 `SessionRegistry<QuickReviewState>`。
- 新增 `nsh/workbench/src/rossiQueryClient.test.ts`，覆盖 `{ ok: true, op, data }` 信封解包、失败/错 op/缺 data/非法 JSON、旧版裸响应兼容、`subscribeDelta` 与旧 `subscribe(sinceRevision)` 回退。
- 验证通过：`bun test`（`rossiQueryClient.test.ts`、`rossiCruxBridge.test.ts`、`wulfperlSessionKeepAlive.test.ts`）`19 pass, 0 fail, 178 expect()`（exit `0`）；`npx --prefix tools/state-contracts tsc -p tools/state-contracts/tsconfig.json --noEmit` `TSC OK`（exit `0`）。
- 沙箱阻塞（待无沙箱终端补跑，未标 `VERIFIED`）：`client:run_command` 拒绝访问 `/Users/glow/.rustup`、`/Users/glow/.cargo`、`/Users/glow/.local/paseo-cli`；`zeron status` 显示 `Engine: running (pid 82803)`、`IPC: not listening on 127.0.0.1:27654`。待补跑 `cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib --tests` 与 `npm --prefix tools/state-contracts run check`。
- 交接文件：`nsh/migration/handoffs/20270102-r244aq_hel-to-coordinator_nsh125-crux-host-sessions-query.md`。
<!-- SECTION:NOTES:END -->

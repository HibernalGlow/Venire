# [V29-R244BB-HEL-IMP-NSH58] NSH-58 同步体系原版兼容移植（磁盘告警阻塞与源码级状态核验）

- **From**: `hel` (`[V29-R244BB-HEL-IMP-NSH58]`)
- **To**: `coordinator`
- **Card**: `NSH-58`（`backlog/tasks/nsh-58 - 同步体系原版兼容移植-一致字段-扩展JSON合并-单数据目录.md`）
- **Task Marker**: `[V29-R244BB-HEL-IMP-NSH58]`
- **Status**: **`BLOCKED / NOT VERIFIED`**（宿主数据卷 `/System/Volumes/Data` 可用空间仅 **`2.0Gi` / `100%`** 且 Zeron IPC `127.0.0.1:27654` 未监听；严守禁令未删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo`，未执行 Cargo / `nsh test` 构建或截图采样，严禁标为 `VERIFIED`）
- **Date**: `2027-01-02 03:22 PST`（宿主机时钟 `2027-01-02 19:22:41 CST`）
- **Write Scope**: 仅新增本独立 append-only 交接文件；未修改源码、任务卡、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`、系统设置或原生 Telegram/Quill 会话，未执行 `git commit`。

## 1. 磁盘告警与环境实测（原样输出）

```text
2027-01-02 19:22:41 CST
Filesystem      Size    Used   Avail Capacity iused ifree %iused  Mounted on
/dev/disk3s5   460Gi   427Gi   2.0Gi   100%    7.4M   21M   26%   /System/Volumes/Data
```

```text
Data dir: /Users/glow/.zeron
Edge:     https://edge.zeron.sh
Mode:     synced
Auth:     signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)
Engine:   running (pid 82803)
IPC:      not listening on 127.0.0.1:27654
```

- **本轮未执行的动作（原因：磁盘 `2.0Gi` / `100%` 紧急告警）**：
  - 未运行 `cargo test` / `nsh test`（避免触发 `no space left on device` 或构建目录锁阻塞）。
  - 未新采集 Flutter / NSH 截图或生成新四联图（未伪造截图或 `MAE`/`Match`）。
  - 严禁删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo` 等大目录（已完全遵守）。

## 2. 源码级现状核验（基于本轮实读文件）

| 文件 | 行数 | 当前实测状态 |
| --- | ---: | --- |
| `core/venire_sync_core/src/lib.rs` | 37 | 已导出 `is_private_sync_key`、`strip_cloud_credentials`、`is_valid_freya_data_root`、`ManagedRoots`、`WebDavClient` 及路径/XML 规范化纯函数。 |
| `core/venire_sync_core/src/privacy.rs` | 167 | 已落地零 IO 单一真源脱敏：精确拦截 `ptiloaccount`/`authorization`/`sessionid`/`syncsecrets`/`syncconfig`/`cookie`/`cookies`，后缀拦截 `password`/`apikey`/`secret`/`secretvalue`/`cookie`/`cookies`/`token`（豁免 `shapetoken`），豁免 `haswebdavpassword`/`hasgithubtoken`，支持深度上限 `128` 与 `{`/`[` 内嵌 JSON 字符串递归脱敏（未变更字符串字节级不变），含 3 项单元测试。 |
| `core/venire_sync_core/src/path.rs` | 174 | 已落地 `is_valid_freya_data_root`（拒绝空路径、`..` 穿越、`.venire-nsh`、`.freya2`），含单测。 |
| `nsh/workbench/src/ptiloSyncClient.ts` | 364 | `r244ac` 已落地 canonical `SyncProvider` (`NONE \| WEBDAV \| GITHUB`)、`SyncConflictPolicy`、`toCanonicalSyncProvider` / `fromCanonicalSyncProvider`、`parseSyncStatusPayload`（优先读 canonical 键并保留未知非敏感 `extraFields`）、`saveSyncPreferencePatch`（规范化输出 + 夹紧 `intervalMinutes` 15..360）及 `retrySyncNow`（保留 `error`/`canRetry`）。 |
| `nsh/workbench/src/syncCompatHelpers.ts` | 341 | 已与 Rust `privacy.rs` 同步补齐 `*cookie`/`*cookies`/`*secretvalue` 后缀拦截。 |
| `nsh/workbench/src/syncCompat.ts` | 426 | 仍未见直接运行时组件 import（仅内部与注释引用，延续 `r244a` 结论）。 |
| `core/venire_state_core/src/domain/skwir_settings_sync.rs` | 1,479 | **超 `<=1,000L` 红线**，且尚未接入 `app.rs` / `effect.rs` / `venire-state-nshm/src/rossi.rs`。 |

## 3. 已知历史验证结果（引用既有交接，本轮未重跑）

- `r244ac`（`2027-01-02 00:45`）记录：`cargo test --manifest-path core/venire_sync_core/Cargo.toml --offline` `11 passed; 0 failed`；`bun test`（`Nsh58PtiloSyncClient.test.ts` / `Nsh58SyncFieldParity.test.ts` / `SyncCompat.test.tsx` / `SyncMergeEdge.test.tsx`）`25 pass, 0 fail`。
- `r244ac` 阻塞项仍未解除：`nsh test --target macos --offline` 链接阶段缺离线 `libonnxruntime`（`_OrtGetApiBase`）；`core/venire_state_core` 无关文件 `connected_group.rs` / `bubbles/tests.rs` 编译错误阻塞 `rossi_sync_config` 测试。

## 4. 真实剩余缺口（解除阻塞后按序推进）

1. **前置条件**：宿主机清理非受保护空间至 **`>=10Gi`** 可用，并恢复 Zeron IPC（`127.0.0.1:27654`）。
2. **补跑构建与单测**（注：使用 `/Users/glow/.local/bin/nsh` `0.12.0`，不要用仓库内 `build/nsh/nsh-latest/bin/nsh` `0.11.1`）：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_sync_core/Cargo.toml --offline`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.local/bin/nsh test --target macos --offline SyncCompat.test.tsx SyncMergeEdge.test.tsx SyncSettingsParity.test.tsx VenireSyncStatusCard.test.tsx Nsh58SyncFieldParity.test.ts Nsh58PtiloSyncClient.test.ts`（需配置离线 `ORT_LIB_PATH` / `libonnxruntime`）
   - 在 `connected_group.rs` / `bubbles/tests.rs` 修复后补跑 `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline rossi_sync_config`
3. **代码收敛缺口**：
   - 将 `core/venire_state_core/src/domain/skwir_settings_sync.rs`（`1,479L`）拆分至 `<=1,000L` 并接入 `app.rs` / `effect.rs` / `venire-state-nshm/src/rossi.rs`（协同 `NSH-114`）。
   - 核查并打通 `VenireSyncStatusCard.tsx` 对 `ptiloSyncClient` / `syncCompat` 的真实运行时数据绑定。
4. **视觉四联图验收**：采集 `ptilo_sync_settings_pane` / `VenireSyncStatusCard` 真实 Flutter vs NSH 截图，执行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_png> <title>` 记录实测 MAE / Match(`<=12`)。

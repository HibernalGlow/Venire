# [V29-R240G-HEL-VERIFY-PAGE-CONT] reader-page-continuity 核验与差异修复交接

- **任务标记**: `[V29-R240G-HEL-VERIFY-PAGE-CONT]`
- **基准 Spec**: `vendor/rossi/openspec/changes/fix-reader-sharp-turn-and-history/specs/reader-page-continuity/spec.md`
- **日期**: 2027-01-01
- **工作区**: `/Users/glow/Base/Code/Freya/Venire`
- **结论状态**: `PARTIAL_FIXED`（UI 开关、默认值与 Rust `LocalReadCopy` 生命周期已修复并通过单测；跨任务 `native_primitives.rs` 编译阻塞导致 `image-viewport` 特性下的 `archive_frames` 单测暂未通过编译；且缺少 Rossi 独立版阅读器设置弹窗的 Flutter 同状态基线 PNG，严禁标为 `VERIFIED`）

---

## 1. 磁盘与执行环境检查

- `df -h`: `/dev/disk3s5` 可用 `35Gi`（容量 92%）；`/Volumes/VenireBuild` 可用 `153Gi`（未触发 `no space left on device`）。
- `/Users/glow/.local/zeron-cli/zeron status`:
  - `Engine: running (pid 69143)`
  - `IPC: not listening on 127.0.0.1:27654`
- **Paseo 独立终端兜底**: 已在当前会话创建专用工作区 `V29-R240G Reader Page Continuity` 与终端标签页 `verify-page-cont`、`verify-nsh-ui` 执行全部 Cargo 构建、Rust 单测与 NSH 截图测试。

---

## 2. 逐项核验矩阵（对齐 `reader-page-continuity/spec.md`）

| 规格条目 | 核验结果 | 证据 / 本轮修复 |
|---|---|---|
| **1. 本地邻页按显示分辨率准备** | 代码已实现；`image-viewport` 单测被跨任务文件阻塞 | `nsh/workbench/ext/venire-reader/src/archive_frames.rs` 已按物理显示尺寸计算 `predict()`（含双页分摊、旋转、缩放）、前景优先 (`begin_interactive_decode`)、代次取消 (`generation += 1`)、`reusable()` 避免重复解码、超限仅预读编码字节 (`width = 0`)；但 `cargo test --lib --no-default-features --features image-viewport archive_frames --offline -j2` 被无关并行任务 `core/venire_state_core/src/domain/native_primitives.rs:226` 编译错误（`variant field name kind conflicts with internal tag`）阻塞（退出码 `101`）。未改动他人 WIP 文件。 |
| **2. 续读使用最后保存的位置** | **存在差距（待后续收口）** | `core/venire_state_core/src/domain/rossi_reader_session.rs` 已有 `session_epoch`、`active_book_key`、`current_page_index` 与 `resolve_quick_read`，但 `nsh/workbench/ext/venire-reader` 尚未接入等价于 Flutter `ReaderHistoryService` 的周期保存幂等锁、退出时 `stop()/flush()` 等待在途写入及条漫重排视口忽略机制。 |
| **3. 本地阅读可选临时副本（开关 + 生命周期）** | **已修复并通过单测** | ① **偏好与 UI 补齐**：在 `rossi_reader_preferences.ts` 新增 `localReadCopyEnabled?: boolean`；在 `rossi_reader_settings_types.ts` 新增 `localReadCopyEnabled: boolean`（未设置默认 `true`）；在 `RossiSettingsReadTab.tsx` 新增 `testID="rossi-settings-local-read-copy"` 开关，严格复用 `vendor/rossi/lib/i18n/zh_CN.i18n.json` 文案（标题「复制到内置盘后读取」，副标题「下次打开本地漫画时先复制到本机缓存，适合慢速外接盘。进度仍记在原书，退出阅读后清理副本。」）。<br>② **Rust 副本生命周期落地**：新增 `nsh/workbench/ext/venire-reader/src/local_read_copy.rs` 并在 `lib.rs` 注册 `mod local_read_copy;`（对应 `reader-feature-ledger.json` `rossi-91`），实现独立 `session-*` 临时目录、1 MiB 分块复制、逐块 `cancelled` 检查、复制前后大小与修改时间校验、目录仅复制枚举页表并拒绝 `..`/绝对路径、`Drop`/出错自动清理、以及 24 小时遗留目录回收。 |

---

## 3. 验证命令、退出码与实测输出

1. **TS 单元与契约测试**
   - 命令: `bun test nsh/packages/reader-kit/src/rossi/settings/rossi_reader_settings_sheet.test.ts`
   - 退出码: `0`
   - 结果: `5 pass, 0 fail, 62 expect() calls`（覆盖默认 `true`、覆盖 `false`、文案一致性、零硬编码颜色检查）
2. **Rust `LocalReadCopy` 生命周期单测**
   - 命令: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib local_read_copy --offline -j2`
   - 退出码: `0`
   - 结果: `3 passed; 0 failed`（`archive_copy_verifies_and_cleans_up_on_drop`、`folder_copy_copies_only_listed_pages_and_rejects_traversal`、`cancel_mid_copy_cleans_partial_directory`）
3. **Rust `archive_frames` 邻页预取单测**
   - 命令: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib --no-default-features --features image-viewport archive_frames --offline -j2`
   - 退出码: `101`
   - 阻塞原因: 跨任务文件 `core/venire_state_core/src/domain/native_primitives.rs:226` 报错 `variant field name kind conflicts with internal tag`（且 `native_primitives` 模块重复定义）。
4. **NSH UI 截图测试（修复 `nsh-m3-icons.shim.ts` 缺失图标导出后通过）**
   - 命令: `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsParity.test.tsx`（目录 `nsh/migration/screenshots/rossi_reader_settings_parity`）
   - 退出码: `0`
   - 结果: `2 tests: 2 passed, 0 failed (7.3s)`
   - 新产出现实截图:
     - `nsh/migration/screenshots/rossi_reader_settings_parity/nsh/tab_read_tier1_072.png` (`173691` bytes)
     - `nsh/migration/screenshots/rossi_reader_settings_parity/nsh/desktop_sidebar_read.png` (`234961` bytes)
5. **四联对照图（`compare_parity.py`）**
   - Mobile:
     - Flutter 基线: `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-reader.png`
     - NSH 截图: `nsh/migration/screenshots/rossi_reader_settings_parity/nsh/tab_read_tier1_072.png`
     - 四联图: `nsh/migration/screenshots/r240g_hel_verify_page_cont/parity/mobile_reader_settings_read_4panel.png`
     - 退出码: `0`
     - 实测值: **`MAE=22.45, Match(<=12)=59.7%`**
   - Desktop:
     - Flutter 基线: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-reader.png`
     - NSH 截图: `nsh/migration/screenshots/rossi_reader_settings_parity/nsh/desktop_sidebar_read.png`
     - 四联图: `nsh/migration/screenshots/r240g_hel_verify_page_cont/parity/desktop_reader_settings_read_4panel.png`
     - 退出码: `0`
     - 实测值: **`MAE=19.92, Match(<=12)=51.0%`**
   - **差异说明**: 上述 `MAE`/`Match` 偏低系基线页面不对齐所致（`flutter_latest/ptilo/*/settings-reader.png` 为 Ptilo 全局设置「阅读」页，而 `rossi_reader_settings_parity` 为 Rossi 阅读器内「阅读设置弹窗」的 `read` 标签页）。仓库内暂无 Rossi 阅读器内设置弹窗的 Flutter 同尺寸同状态基线 PNG，故不标 `VERIFIED`。

---

## 4. 变更文件清单

- `nsh/packages/reader-kit/src/rossi/rossi_reader_preferences.ts`
- `nsh/packages/reader-kit/src/rossi/settings/rossi_reader_settings_types.ts`
- `nsh/packages/reader-kit/src/rossi/settings/RossiSettingsReadTab.tsx`
- `nsh/packages/reader-kit/src/rossi/settings/rossi_reader_settings_sheet.test.ts`
- `nsh/workbench/ext/venire-reader/src/local_read_copy.rs`（新增）
- `nsh/workbench/ext/venire-reader/src/lib.rs`（新增 `mod local_read_copy;`）
- `nsh/migration/screenshots/rossi_reader_settings_parity/nsh-m3-icons.shim.ts`（补齐测试 shim 缺失的大写图标导出）
- `nsh/migration/handoffs/20270101-1259_hel-to-coordinator_v29-r240g-reader-page-continuity.md`（本交接文件）

未触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`native_primitives.rs`）。

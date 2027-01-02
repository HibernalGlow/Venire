# Handoff: V29-R244BB-HEL-IMP-NSH24 (`NSH-24` Safebooru Rust Crux 切片与 R244BB UI 对齐迭代)

- **时间**: 2027-01-02 03:25 (-08:00)
- **轮次标记**: `V29-R244BB-HEL-IMP-NSH24`
- **方向**: worker (`@group-safebooru`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-24 - 多站点适配-Safebooru-UI-适配与基准截图验收.md`（`ordinal: 24000`，依赖 `NSH-13` / `NSH-14`）
- **状态**: **`PARTIAL`**（已完成纯 Rust Crux 领域切片 `safebooru_site.rs` 落地并导出、独立 `group_safebooru_r244bb/` 移动端顶部垂直偏移与底部 Dock 高亮胶囊修复，并完成 `compare_parity.py` 实测复核；因沙箱拦截 `~/.local/paseo-cli`、`~/.nsh/bin/nsh` 与 `~/.rustup`，且 Zeron IPC 未监听，本轮未能产出新的 NSH 实机截图或完成 `cargo test` 实跑，严格**不标 `VERIFIED`**）

## 1. 环境与磁盘检查

- `df -h /System/Volumes/Data` → **`427Gi / 460Gi Used, 2.1Gi Avail, 100%`**（严格未删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo` 等大目录）。
- `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 82803)`，**`IPC: not listening on 127.0.0.1:27654`**。
- 沙箱执行限制：
  - `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo` → `Operation not permitted`
  - `/Users/glow/.nsh/bin/nsh` → `Operation not permitted`
  - `cargo test`（`RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo`）→ `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（退出码 `1`）

## 2. 本轮实际代码变更

1. **新增纯 Rust Crux 领域切片**: `core/venire_state_core/src/domain/safebooru_site.rs`
   - 1:1 承接 `safebooru_contract.ts` 与 Flutter `ptilo_site_archetype.dart` / `ptilo_direct_site_catalog.dart`：
     - `SafebooruRating`：强制全年龄 `General`（`normalize` 恒返回 `General`，`is_r18() == false`）。
     - `SafebooruSort`：`DateDesc` (`sort:id:desc`)、`DateAsc` (`sort:id:asc`)、`ScoreDesc` (`sort:score:desc`)、`UpdatedDesc` (`sort:change:desc`)。
     - `build_dapi_query()`：自动剥离输入中的外部 `rating:`/`sort:` 限定符，强制注入 `rating:general` 与当前排序 qualifier。
     - `SafebooruState` / `SafebooruEvent` / `SafebooruViewModel`：单调递增 `revision`、分类/关键词筛选、布局切换、分页边界钳制、空态/错误态与 `RetryLoad`/`ResetFilters`，含 2 个确定性单元测试。
2. **导出切片**: `core/venire_state_core/src/domain/mod.rs`
   - 增加 `pub mod safebooru_site;`。
3. **新增独立 R244BB 对齐验证目录**: `nsh/migration/screenshots/group_safebooru_r244bb/`
   - `SafebooruSearchParityView.tsx`：基于 R240G 移动端 4 联差异图目检结果（顶部整体偏上导致粉红重影、底部高亮胶囊偏小且色值过亮），修正移动端 `paddingTop: 5 -> 11`、`rowGap: 5 -> 7`、顶栏 `height: 30 -> 32`、底部 Dock `width: 214 -> 222`、`height: 46 -> 48`、激活胶囊 `primaryContainer`/`onPrimaryContainer` 柔化配色并加宽至 `paddingHorizontal: 16`。
   - `SafebooruParityR244BB.test.tsx`：独立双端空态对齐截图测试用例。

## 3. 执行命令、退出码与实测结果

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `df -h /System/Volumes/Data` | `0` | **`2.1Gi Avail`（100%）** |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 82803)`，`IPC: not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib safebooru_site --offline` | `1` | 沙箱限制：`could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（Desktop: Flutter vs R240G NSH） | **`0`** | **`MAE=5.71, Match(<=12)=91.6%`** |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（Mobile: Flutter vs R240G NSH） | **`0`** | **`MAE=6.40, Match(<=12)=90.3%`** |

## 4. 原图与四联图路径

- **Flutter 真实基线**：
  - Desktop: `nsh/migration/screenshots/flutter_latest/safebooru/desktop/safebooru_dark_latest.png`（`1920×1209`）
  - Mobile: `nsh/migration/screenshots/flutter_latest/safebooru/mobile/safebooru_dark_latest.png`（`585×1209`）
- **本轮 `compare_parity.py` 实测复核四联图（对照 R240G 最新 NSH 截图）**：
  - Desktop: `nsh/migration/screenshots/group_safebooru_r244bb/compare/r244bb_safebooru_desktop_ref_4panel.png`（`MAE=5.71, Match(<=12)=91.6%`）
  - Mobile: `nsh/migration/screenshots/group_safebooru_r244bb/compare/r244bb_safebooru_mobile_ref_4panel.png`（`MAE=6.40, Match(<=12)=90.3%`）

## 5. 剩余阻塞与下一步（需无沙箱终端执行）

1. 在无沙箱 Paseo 终端或已恢复 IPC 的 Zeron 会话中执行：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --manifest-path core/venire_state_core/Cargo.toml --lib safebooru_site --offline
   cd nsh/migration/screenshots/group_safebooru_r244bb && \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SafebooruParityR244BB.test.tsx
   ```
2. 用新产出的 `nsh/safebooru_r244bb_{desktop,mobile}_empty_parity.png` 重跑 `compare_parity.py`，确认桌面与移动端 `Match(<=12)` 是否跨越 `95%` 门禁。

## 6. 边界核查

- 未删除任何大目录（`nsh/workbench/target`、`~/Library/Caches`、`~/.cargo` 均保留）。
- 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未覆盖 `group_safebooru/` 或 `group_safebooru_r240g/`，未执行 `git commit`。

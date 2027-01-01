# V29-R239Z-HEL-FEAT-ME-PAGE — NSH-76「我的」页登录态下沉 Rust Core 与视觉对照交接

- **Task Marker**: `[V29-R239Z-HEL-FEAT-ME-PAGE]`
- **Task Card**: `backlog/tasks/nsh-76 - 视觉对照修复-我的页登录态未透传、双未登录标签重复与引导卡冗余.md` (`ordinal: 76000`, `dependencies: []`)
- **Date**: `2027-01-01`
- **Status**: `PARTIAL / NOT VERIFIED`（已完成 Rust Core Crux 切片下沉与源码/视觉对照审计；受沙盒 `os error 17`、`nsh 0.11.1` 版本不匹配及 `~/.nsh/bin`/`~/.local/paseo-cli` `Operation not permitted` 阻塞，本轮未运行通过 Cargo/NSH 测试与新四联图重采）
- **Git Commit**: 未执行 `git add` 或提交
- **Hotspot Isolation**: 未触碰 `nsh/workbench/ext/venire-state-nshm/src/lib.rs`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`.nsh/`、Telegram 会话。

## 1. 本轮新增与变更文件

| 文件路径 | 操作 | 说明 |
| --- | --- | --- |
| `core/venire_state_core/src/domain/me_auth_header.rs` | 新增 (`22,829 B`) | 纯框架无关 Crux 切片（`MeAuthHeader` / `MeAuthHeaderRuntime`，`Revisioned<MeAuthHeaderView>` 单调递增 `revision`，无变化不触发 `render()`），下沉四态登录判断（`Authenticated` / `Unauthenticated` / `Expired` / `BackendUninitialized` + `loading`）、双「未登录」标签去重（`should_show_status_chip`）、底部冗余引导卡抑制（`show_signed_out_empty_card: false`）与 Android-only Freya 凭据导入引导显隐（`should_show_freya_import_guide`），内置 5 个 Rust 单元测试。 |
| `core/venire_state_core/src/domain/mod.rs` | 修改（+1 行） | 新增 `pub mod me_auth_header;` 导出。 |
| `nsh/migration/handoffs/20270101-r239z_hel-feat-me-page.md` | 新增 | 本轮独立交接文件。 |

## 2. 既有 TSX 修复与视觉对照核查结论

经核查现有源码（`PtiloMeAccountHeader.tsx`、`ptilo_me_page_parts.tsx`、`ptilo_me_page_sections_parts.tsx`、`Nsh76MeAuthState.test.ts`）与实图：
- **登录态透传**：`20261230-r213d_hel-nsh76-me-login.md` 已记录 `appBackendController.ts` → `AppWorkspacePages.tsx` → `PtiloMePage.tsx` 透传 `activeAccount`、`authAuthenticated`、`authSessionExpired`、`backendReady`；本轮确认 `ptilo_me_page_parts.tsx` 已实现四态映射（`DISCONNECTED_PROFILE.displayName = tr("me.signed_out_account")`）。
- **双「未登录」去重**：`PtiloMeAccountHeader.tsx` 已通过 `shouldShowMeAuthStatusChip()` 在标题已表达未登录时隐藏重复「未登录」胶囊。
- **引导卡冗余消除**：`ptilo_me_page_sections_parts.tsx` 已无 `me_signed_out_empty_card` / `me_signed_out_login_btn`，保留下载队列状态条。
- **实图对照（既有图片直接核阅，未重采）**：
  - Flutter 桌面基线 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png` (`1920x1209`, DARK)：左侧 Navigation Rail + 顶部 `我的` + 账号卡（`canwang`、绿色 `已登录`、`@user_hzas2448 · UID 29371886`、`设置` / `主页` / `切换账号`）+ 右侧 `推荐历史` / `收藏查重` + 4 个统计卡 + `我的工作台`。
  - Flutter 移动基线 `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png` (`585x1209`, DARK)：单列账号卡 + `个人主页` / `切换账号` 双列按钮 + 快捷入口 + 4 统计卡 + 底部导航栏。
  - NSH 既有桌面暗色 `nsh/migration/screenshots/group_me_shell_real/nsh/me_shell_dark.png` (`2560x1600`, DARK)：已显示 `明澈` + 绿色 `已登录` 胶囊 + `@hibernalglow · UID 102488` + `设置` / `主页` / `切换账号`，无双「未登录」，无底部 `me_signed_out_empty_card`；与基线主要差异在于独立 harness 缺左侧 Navigation Rail、mock 数据与缩略图为空、以及下载进度条与状态徽章导致纵向整体下移。

## 3. 本轮实测命令与退出码

| 命令 | 退出码 | 实测结果 / 阻塞原因 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire_state_core me_auth_header -- --nocapture` | `1` | 沙盒 `HOME` 指向 `/Users/glow/.gemini/users/user1`，DNS 无法拉取 `channel-rust-stable.toml.sha256` |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline -p venire_state_core me_auth_header -- --nocapture` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh76MeAuthState.test.ts`（`cwd: nsh/workbench`） | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/.nsh/bin/nsh --version` & `ls -la /Users/glow/.local/paseo-cli/` | `0`（子命令失败） | 沙盒返回 `Operation not permitted` |
| `python3 -c "from PIL import Image; print('PIL', ...)"` | `0` | `PIL 13.0.0`（可用） |
| `compare_parity.py` 四联图生成 | 未执行 | 未能采集本轮新 NSH 实图（历史参考 `r213d_hel_nsh76_me_login/compare/me_desktop_dark_4panel.png` 为 `MAE=32.06`, `Match(<=12)=51.4%`） |

## 4. Shared-File Request 与剩余验证步骤

1. **给 `coordinator` 的 `shared-file-request`**：请在 `nsh/workbench/ext/venire-state-nshm/src/lib.rs` 中新增 `me_auth_header` 模块桥接（参照 `scroll_chrome.rs` 导出 `MeAuthHeaderRuntime`），随后将 `ptilo_me_page_parts.tsx` 的 `profileFromAccount` 与 `PtiloMeAccountHeader.tsx` 的 `resolveMeAuthState` / `shouldShowMeAuthStatusChip` / `shouldShowMeFreyaImportGuide` 切换为直接消费 Rust Core 快照。
2. **在具备无沙盒权限及 `nsh 0.12.0` 的终端执行**：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --offline -p venire_state_core me_auth_header -- --nocapture

   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     nsh test --target macos --offline Nsh76MeAuthState.test.ts

   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     nsh test --target macos --offline MeSuiteR216b.test.tsx
   ```
3. **四联图生成与门禁**：用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 对比桌面暗色 (`1920x1209`) 与移动暗色 (`585x1209`)，输出至独立目录 `nsh/migration/screenshots/r239z_hel_nsh76_me_page/compare/` 并记录实测 `MAE` / `Match(<=12)` 后再评估是否标为 `VERIFIED`。
4. **已知缺口**：`flutter_latest/ptilo/` 仍缺失浅色 `tab-me` 桌面/移动基线，补采前不进行跨主题混比。

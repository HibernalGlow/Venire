# V29-R237Q-HEL-NSH-57 交接回执

- **唯一标记**: `V29-R237Q-HEL-NSH-57`
- **任务卡**: `NSH-57`（`backlog/tasks/nsh-57 - 翻译功能完整闭环复原-路由编辑器-凭据安全与后端直连.md`）
- **依赖**: `NSH-48`（状态 `To Do`）
- **状态**: **已复跑通过 `6/6` NSH 0.11 运行时翻译闭环单测并修复凭据测试断言；未标记 `VERIFIED`**（macOS XPC 沙箱拦截 `nsh-macos-host` GUI 连接，缺真实 NSH 截图与 `compare_parity.py` 四联图）
- **Git / 边界**: 未执行 `git add` 或提交；未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`、`nsh/migration/ledger/`、`vendor/` 或 `flutter/`。

## 1. 本轮变更

- 修复过期断言：`nsh/packages/venire-ui/src/components/detail/translation/translation_theme_and_credentials.test.tsx`（第 121–122 行），将 `setAccount("")` / `setSecret("")` 更新为 `account.set("")` / `secret.set("")`，与 `r234` 迁移至 NSH 0.11 `signal` API 后的 `ptilo_detail_translation_credentials.tsx` 保持一致。
- 新建本轮隔离验证目录：`nsh/migration/screenshots/r237q_hel_nsh57_translation/`（从 `r234_hel_nsh57_translation` 独立复制，不覆盖并行轮次输出）。

## 2. 实际执行命令、退出码与结果

| 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :--- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine `running (pid 695)`，Auth `synced`，IPC `not listening on 127.0.0.1:27654` |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target PATH="/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin:/opt/homebrew/bin:$PATH" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh57TranslationLoop.test.ts`（cwd `nsh/migration/screenshots/r234_hel_nsh57_translation`） | `0` | **6/6 passed, 0 failed (46ms)** |
| 同上（cwd `nsh/migration/screenshots/r237q_hel_nsh57_translation`） | `0` | **6/6 passed, 0 failed (43ms)** |
| `nsh test --target macos --offline TranslationParity.test.tsx`（cwd `r237q_hel_nsh57_translation`，无回环权限） | `1` | `open("./TranslationParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（142ms） |
| `nsh test --target macos --offline TranslationParity.test.tsx`（cwd `r237q_hel_nsh57_translation`，`RequiresNetworkAccess: true`） | `1` | `open("./TranslationParity.tsx"): the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice` |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target PATH="/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin:/opt/homebrew/bin:$PATH" cargo test --offline --manifest-path core/venire_translation_core/Cargo.toml` | `127` | `cargo: command not found`（本会话未关联 `~/.rustup`、`~/.cargo` 目录，`ls` 返回 `Operation not permitted`） |
| `grep -rn "translate" nsh/workbench/ext/venire-state-nshm/src/ nsh/workbench/ext/venire-ptilo-native/src/` | `0` | 仅命中 `prisma_facade.rs` 的 `translate_prisma_query`；**翻译核心 `nshm` RPC 接线仍为 0** |

## 3. 基线截图与视觉结构核对

- Flutter 基线文件确认存在：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-aiTranslate.png`（`1920×1209`，`363992` bytes）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-aiTranslate.png`（`585×1209`，`154663` bytes）
- 结构差异提示：Flutter `settings-aiTranslate.png` 展示的是完整的「翻译与 AI」设置页面（左侧导航、Bento 实时预览卡片、右侧设置卡片与编号引线），而当前 `TranslationParity.tsx` 挂载的是 `PtiloTranslationSettingsDialog` / `PtiloCloudCredentialsDialog` 弹窗。后续宿主端解除 GUI 拦截后，建议补齐页面级 harness 以对齐真实基线。
- NSH 原图与 `compare_parity.py` 四联图：**本轮未产出**，无 `MAE` / `Match(<=12)` 数值，故**不标 `VERIFIED`**。

## 4. 剩余阻塞与下一步

1. 在非沙箱宿主终端（或恢复监听的 Zeron MCP IPC `127.0.0.1:27654`）执行 `TranslationParity.test.tsx`，再用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成桌面 `1920×1209` 与移动 `585×1209` 四联图并记录 `MAE` / `Match(<=12)`。
2. 在可访问 `~/.rustup` / `~/.cargo` 且允许 loopback TCP 的宿主终端复跑 `cargo test --offline --manifest-path core/venire_translation_core/Cargo.toml`（使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）。
3. 待 `NSH-48` 解阻后，在 `venire-state-nshm` / `venire-ptilo-native` 中接入 `venire_translation_core` RPC（凭据仅走安全存储通道，禁止写入普通设置 JSON 或日志）。

# V29-R215D-HEL-NSH57-TRANSLATION 交接回执

- **任务卡**: `NSH-57`（`backlog/tasks/nsh-57 - 翻译功能完整闭环复原-路由编辑器-凭据安全与后端直连.md`）
- **依赖**: `NSH-48`（状态 `To Do`）
- **优先级 / 标签**: `medium` / `nsh`, `translation`, `security`, `parity`, `p1`
- **状态**: 测试断言核对通过（**未标记 `VERIFIED`**，`nsh test` 受 `.nsh/rust/.describe.lock` 并发锁阻塞，且无 UI 四联图）
- **Git**: 未提交；未修改任何产品源码（`Nsh57TranslationLoop.test.ts` 与 `venire_translation_state.ts` 均无 API 偏差，无需改动）

## 1. 核对文件清单

- `backlog/tasks/nsh-57 - 翻译功能完整闭环复原-路由编辑器-凭据安全与后端直连.md`
- `nsh/workbench/Nsh57TranslationLoop.test.ts`（实际文件名 `.ts`，非 `.tsx`；共 **6** 条 `test(...)` 用例）
- `nsh/packages/venire-ui/src/components/detail/translation/venire_translation_state.ts`
- `nsh/migration/handoffs/20261230-r213e_hel-nsh57-translation.md`

## 2. 实际执行命令、退出码与用例数

| 命令 | 退出码 | 用例数 / 结果 |
| :--- | :--- | :--- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (`pid 695`), Auth signed in (`synced`), IPC `not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh57TranslationLoop.test.ts`（未显式传 `HOME`） | `1` | 沙箱默认 `HOME=/Users/glow/.gemini/users/user1`，无法读取 `nsh-m3/0.3.3/Cargo.toml` 且无网络解析 `nightly` |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh57TranslationLoop.test.ts`（目录授权前） | `1` | `error File exists (os error 17)`（当时 `~/.nsh` / `~/.rustup` / `~/.cargo` / `/Volumes/BOX/rossi-target` 返回 `Operation not permitted`） |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh57TranslationLoop.test.ts`（补齐 4 个目录授权后） | `9`（主动终止） | 持续输出 `→ waiting for another nsh using .nsh/rust/.describe.lock`，为避免干等或破坏并行任务锁文件，等待后主动终止 |
| `/opt/homebrew/bin/bun` + 临时 `nsh/test` 垫片（`node:util` `isDeepStrictEqual`）直接加载 `Nsh57TranslationLoop.test.ts` | `0` | **6/6 passed, 0 failed**（临时 `/tmp/nsh57_*.ts` 已清理） |

### 6/6 用例明细（Bun 垫片直跑 `Nsh57TranslationLoop.test.ts`）

1. `PASS: NSH-57 preferences match Flutter ptiloExtensions.detailTranslation schema`
2. `PASS: NSH-57 strips stray credential fields and rejects embedded URL credentials`
3. `PASS: NSH-57 route lookup respects priority order and pending barriers`
4. `PASS: NSH-57 display formatting and preferred engine override match Flutter`
5. `PASS: NSH-57 LRU cache batches missing texts, records failures, and retries cleanly`
6. `PASS: NSH-57 RustTextTranslator builds exact provider wire payloads`

> 注：首个简易垫片使用 `JSON.stringify` 比较对象时，用例 #6 仅因 `source`/`target` 与 `model`/`enableThinking` 键顺序不同误报；切换为 `node:util` 的 `isDeepStrictEqual` 后 6/6 全部通过，确认 **无真实 API 偏差**。

## 3. 阻塞项与剩余步骤

1. **`nsh test --target macos --offline Nsh57TranslationLoop.test.ts` 实跑未出结果**：阻塞于 `nsh/workbench/.nsh/rust/.describe.lock` 被并行 `nsh` 进程持有；待锁释放后可直接复跑上述完整命令获取原生 `nsh test` 退出码。
2. **AC #3 / 视觉四联图**：`NSH-48` 依赖仍为 `To Do`，本轮未采集 Flutter 与 NSH 翻译界面同尺寸同主题截图及 `compare_parity.py` 四联图（`MAE`、`Match(<=12)`），故不标 `VERIFIED`。

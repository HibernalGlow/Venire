# V29-R234-HEL-NSH57 交接回执

- **唯一标记**: `V29-R234-HEL-NSH57`
- **任务卡**: `NSH-57`（`backlog/tasks/nsh-57 - 翻译功能完整闭环复原-路由编辑器-凭据安全与后端直连.md`）
- **依赖**: `NSH-48`（状态 `To Do`）
- **状态**: **已修复真实 NSH 0.11 编译阻塞并实跑通过 `6/6` 核心 `nsh/test` 断言；未标记 `VERIFIED`**（macOS 沙箱拦截 `com.apple.hiservices-xpcservice` 导致 `nsh-macos-host` 无法连接采集真实截图与四联图）
- **Git / 边界**: 未执行 `git add` 或提交；未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`、`nsh/migration/ledger/`、`vendor/` 或 `flutter/`。

## 1. 本轮发现并修复的真实缺陷（`detail/translation/` 此前无法被 NSH 0.11 编译）

在独立无 native 依赖 harness（`nsh/migration/screenshots/r234_hel_nsh57_translation/`）使用真实 `nsh 0.11.1 (9b9260c)` 打包时，发现 `detail/translation/` 下全部 6 个 `.tsx` 组件存在 SolidJS/旧版 API 误用：
- `nsh` 无导出 `createSignal`（应为 `signal` + `.set(...)`）
- `nsh` 无导出 `Show`（应为 JSX 原生三元条件渲染 `{cond ? (...) : null}`）
- `nsh` 无导出 `Scroll`（改用 `<View style={{ maxHeight: ..., overflow: "scroll" }}>`）

已原地修复全部 6 个组件，保留原有凭据安全不变量（零明文落盘、提交/取消即清空内存信号、URL 内嵌凭据拦截）：
- `nsh/packages/venire-ui/src/components/detail/translation/ptilo_content_translation.tsx`
- `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_action.tsx`
- `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_credentials.tsx`
- `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_scope.tsx`
- `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_settings.tsx`
- `nsh/packages/venire-ui/src/components/detail/translation/ptilo_translation_route_editor.tsx`

## 2. 实际执行命令、退出码与结果

| 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :--- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine `running (pid 695)`，Auth `synced`，IPC `not listening on 127.0.0.1:27654` |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target PATH="/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin:/opt/homebrew/bin:$PATH" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh57TranslationLoop.test.ts`（cwd `nsh/migration/screenshots/r234_hel_nsh57_translation`） | `0` | **6/6 passed, 0 failed (31ms)**（真实 NSH 0.11 运行时执行，不再依赖 Bun 垫片） |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target PATH="/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin:/opt/homebrew/bin:$PATH" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TranslationParity.test.tsx`（无回环权限） | `1` | 6 个组件全部编译通过；仅因 `cannot start a dev server: Operation not permitted (os error 1)` 阻断 |
| 同上（`RequiresNetworkAccess: true`） | `1` | `open("./TranslationParity.tsx"): the host did not connect in 60 s`；日志报 `IORegisterForSystemPower failed` 与 `Connection Invalid error for service com.apple.hiservices-xpcservice` |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target PATH="/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin:/opt/homebrew/bin:$PATH" cargo test --offline --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_translation_core/Cargo.toml` | `101`（经 `tail` 管道返回 `0`） | **10 passed, 6 failed**；6 个失败均为沙箱拦截 loopback mock TCP listener（`Os { code: 1, kind: PermissionDenied, message: "Operation not permitted" }`），无编译或逻辑错误 |
| 安全与 `.gen.tsx` 静态核查 | `0` | `detail/translation/` 下 `*.gen.tsx` 为 `0`；业务源码无 `console.`、`localStorage`、`sessionStorage`、`indexedDB`、`writeFile`、`appendFile`、`fs.`、`JSON.stringify`、`fetch(`、`createSignal`、`<Show`、`<Scroll` |
| `grep -rn "translate" nsh/workbench/ext/venire-state-nshm/src/ nsh/workbench/ext/venire-ptilo-native/src/` | `0` | **0 命中**（后端 `nshm` 翻译直连 RPC 尚未接线） |

### 环境根因备忘
- `/Users/glow/.cargo/bin/cargo` 不存在；需显式加入 `PATH="/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin:/opt/homebrew/bin:$PATH"`。
- `nsh/workbench/target` 下 `venire_translation_core` 可正常离线编译（此前 r213e 用 `/Volumes/BOX/rossi-target` 缺少离线依赖）。

## 3. 截图与四联图状态
- 基线已核对存在：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-aiTranslate.png`（1920×1209）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-aiTranslate.png`（585×1209）
- NSH 截图与 `compare_parity.py` 四联图：**本轮未产出**（受 macOS 沙箱拦截 `com.apple.hiservices-xpcservice` 阻断 `nsh-macos-host` GUI 启动连接）。因此**不标 `VERIFIED`**，无 `MAE` / `Match(<=12)` 数值。

## 4. 变更与新增文件
- 修改：`nsh/packages/venire-ui/src/components/detail/translation/{ptilo_content_translation,ptilo_detail_translation_action,ptilo_detail_translation_credentials,ptilo_detail_translation_scope,ptilo_detail_translation_settings,ptilo_translation_route_editor}.tsx`
- 新增独立验证 harness：`nsh/migration/screenshots/r234_hel_nsh57_translation/`（含 `nsh.json`、`tsconfig.json`、`App.tsx`、`TranslationParity.tsx`、`TranslationParity.test.tsx`、`Nsh57TranslationLoop.test.ts`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`）
- 新增交接：`nsh/migration/handoffs/20261231-r234_hel-nsh57-translation.md`

## 5. 剩余步骤
1. 在非沙箱宿主终端（或恢复监听后的 Zeron MCP IPC `127.0.0.1:27654`）执行 `TranslationParity.test.tsx` 生成桌面/移动端截图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图与 `MAE` / `Match(<=12)`。
2. 在宿主终端复跑 `core/venire_translation_core` 6 个 loopback TCP 测试用例。
3. 待 `NSH-48` 解阻后，在 `venire-state-nshm` / `venire-ptilo-native` 暴露翻译 RPC（凭据走平台安全存储通道，严禁经普通设置 JSON 传输），完成宿主直连。

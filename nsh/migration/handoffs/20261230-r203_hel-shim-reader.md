# V29-R203-HEL-SHIM-READER 回执

- **状态**: `BUNDLED` / `SANDBOX_XPC_BLOCKED`（零依赖打包通过；macOS host 截图因沙箱 XPC 阻断未落盘 PNG）
- **目录**: `nsh/migration/screenshots/group_novel_reader_shell_real/`
- **目标截图**: `nsh/novel_reader_dark.png`, `nsh/novel_reader_light.png`（待宿主终端复跑产出）

## 产出文件
- `nsh.json`（零依赖，仅 `resolve.alias`；无 `dependencies: { "nsh-m3": "0.3.3" }`）
- `nsh-m3.shim.tsx`（复用 `group_me_shell_real/`，补充 `LoadingIndicator` 与 `setShimAppearance`）
- `nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`venire-reader.mock.tsx`、`venire-state-nshm.mock.ts`
- `NovelReaderShellRealParity.tsx`（挂载真实 `workbench/src/flutter_parity/venire_novel_reader/controller_and_view.tsx` 的 `NovelReaderView`，含 `[chapter:...]`、`[newpage]`、`[uploadedimage:...]`、`[[rb:...]]`、顶栏胶囊、工具条、进度浮岛及可交互目录/搜索面板）
- `App.tsx`（1 行 re-export `NovelReaderShellRealParity`）
- `NovelReaderShellRealParity.test.tsx`（断言正文、打开 `novel_reader_toc_btn` -> `目录（3）` 截 dark、打开 `novel_reader_search_btn` -> `搜索正文` + 切 light 截 light）

## 验证证据
1. **打包验证**（`exit_code: 0`）：
   - 命令: `PATH="/Users/glow/.nsh/bin:/opt/homebrew/bin:$PATH" CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh build ./NovelReaderShellRealParity.tsx`
   - 结果: `Built NovelReaderShellRealParity.tsx into .nsh/out (194.0 KB js, 379.5 KB bytecode, 370ms)`
2. **截图测试尝试**（`exit_code: 1`，沙箱 XPC 阻断）：
   - 首次无回环权限: `cannot start a dev server: Operation not permitted (os error 1)`
   - 开启回环权限后: `nsh-macos-host` 在 60s 内无法连接（`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.`）

## 宿主机直接复跑命令
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real
PATH="/Users/glow/.nsh/bin:/opt/homebrew/bin:$PATH" CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --target macos
```

## 约束合规
- 未跑 `cargo`，未碰 `nsh/workbench/target`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 及其他禁止修改文件。

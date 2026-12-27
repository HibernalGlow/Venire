# NSH-34 顶部自定义 harness 补采与截图（R2）

- **状态**：`PARTIAL`（新增独立 harness 截图与 3/3 测试；仍无真实 Flutter 4-Panel，不标 VERIFIED）
- **来源**：接续 `20261227-0935_group-p0-topcustom-to-coordinator_nsh34-topcustom-r1.md` 的遗留项 1（Gemini 会话因 Zeron IPC 未监听 / XPC 沙盒失败无法采图）。
- **执行者**：worker，官方 CLI `run_command`（glow-air）；`owner=supervisor`、`page=p7` 未动，未提交。

## 修复的 harness 问题（仅独立 harness 目录）

1. `nsh/migration/screenshots/group_p0_topcustom/App.tsx`：补 `import { mount } from "nsh"` 与末尾 `mount(App);`（此前导出 `App` 未挂载，导致 `desktop.texts()` 为空）。
2. 新建 `nsh/migration/screenshots/group_p0_topcustom/nsh/` 目录（此前 `screenshot()` 报 `No such file or directory`）。
3. `TopCustom.test.tsx`：将越界不可点的 `topcustom-rule-refresh-overflow` 改为视口内可见的 `topcustom-rule-settings-overflow`；其余交互与断言不变。

## 实测命令与结果

```
cwd=/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_p0_topcustom
export PATH="/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH"
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
nsh check --offline && nsh build --offline && nsh test --offline --target macos TopCustom.test.tsx
```

- `exitCode=0`：`✓ No type errors in .`、`✓ Built App.tsx into .nsh/out (207.0 KB js, 436.4 KB bytecode, 22ms)`、`3 tests: 3 passed, 0 failed (1.8s)`。
- 补采截图：`nsh/topcustom_desktop.png` 1920×1210、`nsh/topcustom_mobile.png` 1920×1210（同一桌面窗口中切换移动预览布局），目视确认实时预览、搜索框写回、溢出规则与形状切换正常。

## 剩余项

- 用真实 Flutter 基线（`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png`）做同尺寸同主题四联图 `compare_parity.py`，记录 `MAE` / `Match(<=12)`；未达 95% 前不标 VERIFIED。
- 真实页面 `App.tsx` 集成由 NSH-35 单一 owner 串行合入。

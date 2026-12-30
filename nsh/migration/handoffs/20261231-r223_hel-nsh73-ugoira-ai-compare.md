---
id: 20261231-r223_hel-nsh73-ugoira-ai-compare
from: hel
to: coordinator
task: NSH-73
type: handoff
status: open
created: 2026-12-31
---

# V29-R223-HEL-NSH73：Ugoira Player & AI Compare Viewer 验证与 `Show` 编译修复

- **任务唯一标记**：`V29-R223-HEL-NSH73`
- **承接上游**：`20261230-r103_neon-nsh73-ugoira-close.md`
- **工作目录**：`/Users/glow/Base/Code/Freya/Venire`
- **构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **验证状态**：**单测/契约测试通过（未标为 VERIFIED，缺真实双端同状态四联图）**

---

## 1. 核查与关键修复

在 `glow-air` 通过 Zeron CLI（`/Users/glow/.local/zeron-cli/zeron`，`status` 正常）实际运行 `nsh test --target macos --offline` 时，发现 `nsh 0.11.1 (9b9260c)` 并不导出 `Show` 组件：

```text
error Nsh73ComponentsR223.test.tsx: building .nsh/test/Nsh73ComponentsR223.test.tsx.run.js failed
  /Users/glow/Base/Code/Freya/Venire/nsh/packages/venire-ui/src/components/detail/ptilo_context_menu_and_ugoira.tsx
    x `nsh` has no export `Show`
```

已按 NSH 0.11 JSX 条件渲染规范，移除以下 4 个组件文件中的 `Show` 导入并将 `<Show>` 全部改为原生三元表达式（零硬编码 `#RRGGBB`、继续复用 `nsh-m3 0.3.3` 的 `Card` / `Button`）：

1. `nsh/packages/venire-ui/src/components/detail/ptilo_context_menu_and_ugoira.tsx`
2. `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx`
3. `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer_parts.tsx`
4. `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer_extra.tsx`

---

## 2. 新增独立测试文件

- `nsh/workbench/Nsh73ComponentsR223.test.tsx`：放在 `nsh/workbench/` 下以规避 `nsh/packages/venire-ui/src/components/detail/` 无 `nsh.json` / `App.tsx` 导致 `nsh test` 报 `no app around it` 的限制，直接导入真实组件实现与纯函数进行验证。

---

## 3. 执行命令与退出码（均在 `glow-air` 通过 Zeron CLI 执行）

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../bin/nsh test --target macos --offline Nsh73UgoiraContract.test.ts` | `0` | `8 tests: 8 passed, 0 failed (352ms)` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../bin/nsh test --target macos --offline Nsh73ComponentsR223.test.tsx`（修复前） | `1` | 暴露 `` `nsh` has no export `Show` `` 编译阻塞 |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../bin/nsh test --target macos --offline Nsh73ComponentsR223.test.tsx`（修复后） | `0` | `3 tests: 3 passed, 0 failed (330ms)` |
| `grep -nE '\bShow\b\|#[0-9a-fA-F]{6}' <7个NSH-73组件文件>` | `0` | `CLEAN_ZERO_SHOW_ZERO_HEX` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../bin/nsh check --offline` | 超时 | `CLIENT_TIMEOUT`（未复跑，避免阻塞） |

---

## 4. 边界遵守与未完成项

- 未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/venire-ui/src/components/detail/index.ts`、`nsh/workbench/App.tsx`、`nsh/migration/ledger/`、`vendor/`）。
- 未执行 `git commit` / 重启应用 / 修改系统设置。
- **剩余待办（因此未标 `VERIFIED`）**：
  - 需补齐 `Ugoira Player` 与 `AI Compare Viewer` 的真实 Flutter/NSH 同尺寸同主题同状态截图及 `compare_parity.py` 四联图（`MAE` / `Match(<=12)`）；目前仓内仅存在 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/shaft-ugoira.png` 两张实机页面基线，尚无 AI Compare 独立基线图。
  - 待 `coordinator` 在轻载窗口复跑全量 `nsh check --offline` 并合入热点导出。

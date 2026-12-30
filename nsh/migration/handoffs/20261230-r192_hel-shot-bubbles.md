# 20261230-r192_hel-shot-bubbles

## 任务与结果
- 任务：`NSH-11` 把 `VenireWorkspaceSwitcherPopover.tsx` 分组工作区列表行接入 `resolveVenireInteractiveSurfaceState`，并重跑 `BubblesRealParity.test.tsx`。
- 状态：**代码返工已完成；macOS 真截图因环境缺少 `nsh-macos-host` 阻断，未生成新 PNG / 4-Panel**。

## 代码改动
- 文件：`nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx`
- 导入：`./types` 新增 `lerpHex`、`resolveVenireInteractiveSurfaceState`。
- 分组行（约 L333-L376）：
  - 调用 `resolveVenireInteractiveSurfaceState({ selected: isCurrent(), focused: !isCurrent() && isFocused(), radius: count <= 1 ? 16 : 4, pressedRadius: 12, scheme: scheme() })`。
  - `onPress` 增加 `surfaceState().interactive` 守卫。
  - 样式接入 `opacity: surfaceState().contentOpacity`、state-layer 背景混色（`lerpHex(tonal().container, scheme().primary, st.stateLayerAlpha)`）、单层边框（`borderWidth: surfaceState().borderAlpha > 0 ? surfaceState().borderWidth : 0`、`borderColor: surfaceState().borderAlpha > 0 ? tonal().outline ?? surfaceState().borderColor : "transparent"`）。
- 边界检查：仅修改上述 1 个文件，未触碰 `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `done_queue.jsonl` / `vendor/` / 受保护文件。

## 截图与对比执行记录
- 环境参数：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1`
- Zeron CLI：`/Users/glow/.local/zeron-cli/zeron tool list` → exit `1`（`could not connect to Zeron local MCP socket: Operation not permitted (os error 1)`，沙箱限制回环 IPC）。
- 直跑命令：`/Users/glow/.nsh/bin/nsh test --target macos BubblesRealParity.test.tsx`（目录 `nsh/migration/screenshots/group_b_bubbles_real`）→ exit `1`：
  - `error nsh-macos-host for macos not found at /Users/glow/.nsh/bin/nsh-macos-host`
  - 已核查 `/Users/glow/.nsh/bin/` 仅含 `nsh`（Dec 26），`/Volumes/BOX/rossi-target/debug/nsh-macos-host` 与 `/Volumes/BOX/nsh-target/debug/nsh-macos-host` 均不存在。
- `compare_parity.py`：因未产出新 PNG，未重跑；目录内既有 PNG 仍为 Dec 27 版本，未伪造新 MAE/Match。

## 额外发现（供后续跟进）
- `nsh/migration/screenshots/group_b_bubbles_real/BubblesRealParity.tsx` 当前渲染的是硬编码 `RAIL` Canvas（`RealLeftRailCanvas`，80×614，仅产出 `nsh/ptilo_real_left_rail_framed.png`），尚未挂载真实导出的 `VenireWorkspaceSwitcherPopover` 或输出 Dark/Light 双色截图。
- 解除阻断建议：在宿主终端安装/构建 `nsh-macos-host` 至 `/Users/glow/.nsh/bin/nsh-macos-host` 后，再经 `zeron` 重跑 `BubblesRealParity.test.tsx` 与 `compare_parity.py`。

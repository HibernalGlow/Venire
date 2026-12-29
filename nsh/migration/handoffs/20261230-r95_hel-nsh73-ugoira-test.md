---
id: 20261230-r95_hel-nsh73-ugoira-test
from: group-test-r95-hel
to: coordinator
task: NSH-73
type: handoff
status: open
created: 2026-12-30
---

# V29-R95-HEL / NSH-73 Ugoira & AI Compare 纯契约单测

- **任务编号**：`V29-R95-HEL-NSH73-UGOIRA-TEST`
- **承接上游**：`nsh/migration/handoffs/20261229-r78_hel-nsh73-ugoira-slice.md`
- **额度与执行策略**：当前 5h Neon 额度 0%（00:57 重置），本任务使用可用 Helium（`--neon-limited`）完成纯契约单测核验与 handoff 落盘，供 `00:57` 后 Neon 实施切片 N1–N3 时验真。
- **边界与约束**：严守 `AGENTS.md` —— **未修改任何源码**；未触碰 `nsh/workbench/App.tsx`（437 行，`<= 600`）、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；**未执行 `git commit`**；未写 `done_queue.jsonl`。
- **目标文件**：`nsh/workbench/Nsh73UgoiraContract.test.ts`（工作区已存在未跟踪文件，**333 行**，零 `node:*` 导入，仅 `import { expect, test } from "nsh/test";`，本次核对与源码完全一致，无需重写）。
- **验收状态**：纯契约单测已就绪；当前会话未连接 `/Users/glow/.nsh/bin`（`exit 126: Operation not permitted`），无法在本会话直接执行 `nsh test --offline`，待宿主或 `00:57` 后 Neon 运行复验，**不标为 `VERIFIED`**。

---

## 1. 锁定契约范围（`Nsh73UgoiraContract.test.ts`，共 8 个用例）

| 域 / 测试块 | 锁定契约 | 源码核对依据 |
| --- | --- | --- |
| **Ugoira 时间表**<br>`buildUgoiraTimetable` | 逐帧延迟读取 `delay ?? delayMs ?? 60`，钳位 `10..5000ms`，累加 `startMs` 与 `totalDurationMs`，空数组安全返回 | `core/ptilo_rust/crates/ptilo-engine/src/p1_domains.rs`（`illustration.ugoira_frames`） |
| **Ugoira 倍速缩放**<br>`computeUgoiraFrameDelayMs` | 倍速档位 `[0.5, 1, 1.5, 2]`；`<=0` 或非有限延迟回退 `100ms`；非法倍速回退 `1x`；结果 `max(1, round(baseMs / speed))` | `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx` |
| **Ugoira 帧钳位 / 步进 / 循环**<br>`clampUgoiraFrame` / `stepUgoiraFrame` / `nextUgoiraLoopFrame` | 负数/越界/`NaN`/`frameCount <= 0` 安全钳位；单帧步进钳位 `0..total-1`；循环播放在末帧回绕到 `0` | `nsh/packages/venire-ui/src/components/detail/ptilo_context_menu_and_ugoira.tsx` |
| **Ugoira 控制与生命周期**<br>`cycleUgoiraSpeed` / `resolveUgoiraPlaybackTick` / `createUgoiraRetryState` | 倍速循环 `0.5 -> 1 -> 1.5 -> 2 -> 0.5`；不可见/暂停/无帧不调度 tick；重试复位 `{ failed: false, playing: true, speed: 1 }`；设置键锁定 `ptiloExtensions.detail.ugoiraProgressOverlay` | `ptilo_context_menu_and_ugoira.tsx`、`ptilo_ugoira_settings.tsx` |
| **AI Compare 分屏钳位**<br>`clampAiCompareSplit` | 强制钳位 `[0.05, 0.95]`，非有限值（`NaN`/`±Infinity`）回退 `0.5` | `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer.tsx` |
| **AI Compare 拖拽计算**<br>`computeAiCompareSplitFromDrag` | 正常拖移按 `(startX + deltaX) / width` 归一化并钳位 `[0.05, 0.95]`；宽度 `<= 0` 或非有限值回退 `0.5` | `ptilo_ai_compare_viewer.tsx` / `r78` N3 |
| **AI Compare 几何边界**<br>`computeAiCompareGeometry` | 3px 分割线居中（`splitX - 1.5`），36px 手柄钳位在 `[0, w - 36]` 不越出容器，`clipWidth` 与 `splitX` 一致 | `r78` §一.3 / §二.N3 |
| **AI Compare 快捷预设**<br>`matchActiveAiComparePreset` | 预设 `[0.25, 0.5, 0.75]`，激活容差 `< 0.03`（如 `0.279` 命中 `0.25`，`0.281` 不命中） | `ptilo_ai_compare_viewer.tsx` |

---

## 2. 本轮自主验证记录

| 检查项 | 命令 / 动作 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| 技能与规范 | 读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md`、`20261229-r78_hel-nsh73-ugoira-slice.md` | — | 已阅读并遵循全部边界约束 |
| 目录关联 | `client:connect_folders` 关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` | — | 均 `NEWLY_CONNECTED` |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Auth: signed in`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 源码契约核对 | 读取 `ptilo_detail_ugoira_player.tsx`、`ptilo_ai_compare_viewer.tsx`、`ptilo_ugoira_settings.tsx`、`ptilo_context_menu_and_ugoira.tsx`、`p1_domains.rs` | — | 与 `Nsh73UgoiraContract.test.ts` 全部常量与边界一致 |
| 行数与零 `node:*` 检查 | `wc -l Nsh73UgoiraContract.test.ts` + `grep -n "import "` + `grep -nE "node:|require\("` | `0` | `333` 行（`<= 1000`）；仅第 1 行 `import { expect, test } from "nsh/test";`；无 `node:*` 导入与 `require(` |
| `App.tsx` 与 Git 状态 | `wc -l nsh/workbench/App.tsx` + `git status --short` | `0` | `App.tsx` 为 `437` 行；`?? nsh/workbench/Nsh73UgoiraContract.test.ts`；未改源码、未 `git commit` |
| `nsh test --offline` | `/Users/glow/.nsh/bin/nsh test --offline Nsh73UgoiraContract.test.ts` | `126` | 当前会话未连接 `/Users/glow/.nsh/bin`（`Operation not permitted`），待宿主复验 |

---

## 3. `00:57` 后 Neon / 宿主复验命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
/Users/glow/.nsh/bin/nsh test --offline Nsh73UgoiraContract.test.ts
```

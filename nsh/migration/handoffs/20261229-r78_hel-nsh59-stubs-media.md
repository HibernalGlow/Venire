---
id: 20261229-r78_hel-nsh59-stubs-media
from: group-stubs-media-r78-hel
to: coordinator
task: NSH-59
type: handoff
status: open
created: 2026-12-29
---

# V29-R78-HEL-NSH59-STUBS-MEDIA：`PtiloNovelExternalOpenAdapter.tsx` 与 `PtiloWebMediaAdapter.tsx` 最小明确提示修复

- **任务编号**：`V29-R78-HEL-NSH59-STUBS-MEDIA`
- **基线报告**：`nsh/migration/handoffs/20261229-r77_hel-unwired-stubs.md`（§2.3、§2.4）
- **当前仓库 HEAD**：`a983c61f`（`2026-12-29 22:58:07 +0800 test(nsh): add R77 bubble, media controls, and tile planner tests`）
- **边界与约束核验**：
  - 未触碰 `media_player_controls_contract.ts`。
  - 未触碰 `nsh/workbench/App.tsx`（当前 `437` 行，符合 `AGENTS.md` `<= 600` 行红线）。
  - 未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
  - 未执行 `git commit`。
- **自主验证**：
  - 已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md` 与 `20261229-r77_hel-unwired-stubs.md`。
  - 已主动关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。
  - `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
  - **沙箱阻塞**：`~/.nsh/bin` 被会话沙箱边界拦截（`Operation not permitted`），无法在此会话执行 `nsh test`；待宿主环境复跑以下测试命令：
    - `nsh test nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.test.tsx`
    - `nsh test nsh/migration/ptilo_ast/lanes/B/App.test.tsx`
- **验收状态**：本轮仅完成最小明确提示修复并保留既有契约与测试断言，因 `~/.nsh/bin` 受限尚未跑通测试与四联图，**不标为 `VERIFIED`**。

## 1. 逐项判定与最小修复汇总

| 文件 | 原行号 / 位置 | R77 判定 | 本轮最小修复 | 修改后行数 |
| --- | --- | --- | --- | --- |
| `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx` | L204（`openPtiloNovelWithSystem`） | **真功能缺口**（缺 `ensureBody` 仅报 `"未接入 novel.read"`） | 补齐明确可操作提示：`"未接入 novel.read，请先加载小说正文或在宿主中注入 ensureBody 回调"`（保留 `未接入 novel.read` 子串兼容） | `532`（`<= 1000`） |
| `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx` | L323（`openNovelUrl`） | 合法降级提示（伴随宿主接线缺口） | 保持不变（已含明确提示 `"未接入 webLauncher，请在宿主中提供网页打开回调"`） | 同上 |
| `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx` | L354（`pickProgram`） | 顺带发现：缺 `programPicker` 时静默返回 `null` 无反馈 | 补齐缺省回调防御提示：`title: "无法选择外部程序"`，`message: "未接入 programPicker，请在宿主中提供程序选择回调"`，`tone: "error"`（不影响测试传入 `programPicker: async () => null` 的取消分支） | 同上 |
| `nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx` | L58（`DEFAULT_OTOBAN_HOST_PROBE`）与 L145（`resolveOtobanUnavailableCopy`） | 合法降级文案（端到端为真功能缺口） | 保持既有结构化返回值与文案不变（`PtiloWebMediaAdapter.test.tsx` 已断言 `reason: "extension_not_integrated"`、`supportsExternalOpen: true` 及 4 种徽章文案） | `535`（`<= 1000`） |
| `nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx` | L276（`PtiloBrowserUnavailableStateAdapter`） | 顺带发现：当宿主未注入 `onRetryProbe` 且未注入 `onOpenExternal`（如 `PtiloBrowserBubbleAdapter.tsx:179`）时，卡片文案提示“可通过系统浏览器打开”但无任何按钮 | 补齐显式提示 `Text`（`testID="web_media_browser_no_host_actions"`）：`"当前宿主未注入重新检测或系统浏览器打开回调"` | 同上 |

## 2. 生产接线现状与后续建议

1. **`PtiloNovelExternalOpenAdapter.tsx`**：全仓 `nsh/packages/`、`nsh/workbench/` 仍无生产调用方；`nsh/workbench/src/ptilo/catalog.gen.ts:225` 已有 `"novel.read": { "novelId": number }` 契约。后续需统一 `PtiloNovelExternalOpenAdapter.tsx` 与同名 `ptilo_novel_external_open.tsx`（`NSH-46` / `NSH-60`），在详情页由宿主注入真实 `ensureBody`、`fileLauncher`、`webLauncher`、`programPicker`。
2. **`PtiloWebMediaAdapter.tsx`**：仅 `PtiloBrowserBubbleAdapter.tsx:179` 调用 `<PtiloBrowserUnavailableStateAdapter isDark={props.isDark} />`，无生产宿主注入 `hostProbe` / `renderBrowser` / `onOpenExternal`。待平台集成 Otoban WebView 扩展时，在 `PtiloBrowserTabViewAdapter` 与气泡宿主处注入真实探测与外开回调。
3. **待宿主复跑**：
   - `nsh test nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.test.tsx`
   - `nsh test nsh/migration/ptilo_ast/lanes/B/App.test.tsx`

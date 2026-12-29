---
id: 20261229-r86_hel-fix-nsh67-test
from: helium-r86
to: coordinator
task: NSH-67
type: handoff
status: open
created: 2026-12-29 07:45
---

## 摘要

修复宿主 `nsh test Nsh67DynamicColorContract.test.ts` 构建失败（`nsh has no module 'node:assert/strict'`）。仅修改 `nsh/workbench/Nsh67DynamicColorContract.test.ts`（零源码改动、零 `vendor/` 改动、零共享热点改动）：移除全部 `node:*` 导入（`node:assert/strict`、`node:fs`、`node:path`、`node:test`、`node:url`），切换为 `nsh/test`（`expect`、`test`），去掉 `detail_tokens.ts` 显式 `.ts` 后缀以对齐同目录 NSH 测试规范（参考 `Nsh66MasonryStyleContract.test.ts` / `Nsh68MotionTokensGuard.test.ts`）。

## 变更详情

- 测试 #1–#6：完整保留 `getDetailScheme` 矩阵、`applyDetailAmoledOverride` 纯度/幂等/仅暗色、`detailSchemeFromExpressiveColors` 投影与 `errorContainer` 回退及 AMOLED 覆写、`detailParseHex`/`detailHexAlpha`/`detailAlphaBlend` 色彩工具、`resolveDetailBentoStyle` 7 种变体及 `getDetailThumbnailFallbackTints`/`detailHeartBounceScale` 断言，全部迁移为 `expect(...)`。
- 测试 #7：将原 `node:fs` 读取 `expressive_theme.tsx` 的正则快照检查替换为运行时契约断言（导入 `VENIRE_PALETTE_PRESETS`、`resolveVenireThemeSeed`、`buildVenireM3ThemeOptions`、`resolveVenireM3ThemeSafe`、`resolveVenireThemeColors`），校验 `ptiloSage` 种子回退优先级与 AMOLED 暗色表面覆写（`#000000` / `#000000` / `#0A0C0E`）。
- 测试 #8：因 `nsh test` 运行时无 `node:fs`/`node:path`/`node:url`，移除原 `fs.readdirSync` 遍历 `detail/` + `detail_real/` 的静态正则审计，并在文件头注释中注明。

## 实测与验收证据

- 约束核对：已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`；已主动关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`；未改动源码、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 与 `App.tsx`。未执行 `git commit`，未写 `done_queue.jsonl`。
- `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 695)`、`Data dir: /Users/glow/.zeron`、`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`。
- `ls -la /Users/glow/.nsh/bin/nsh` 与 `nsh test Nsh67DynamicColorContract.test.ts` → `Operation not permitted`（沙箱拦截 `~/.nsh`，待宿主复跑）。
- 静态检查：`grep -nE "node:|assert\.|fileURLToPath|readFileSync|readdirSync" nsh/workbench/Nsh67DynamicColorContract.test.ts` 仅命中文件头注释说明，代码体零 `node:*` / `assert.` 残留。
- 语法与模块解析检查：`/opt/homebrew/bin/bun build nsh/workbench/Nsh67DynamicColorContract.test.ts --target=node --external=nsh --external=nsh-m3 --external=nsh/test --external=react/jsx-dev-runtime --outfile=/tmp/nsh67_check.mjs` → `Bundled 4 modules in 33ms`（`BUN_BUILD_OK`），已删除临时输出 `/tmp/nsh67_check.mjs`。

## 涉及改动文件

- `nsh/workbench/Nsh67DynamicColorContract.test.ts`（修改，仅测试文件）
- `nsh/migration/handoffs/20261229-r86_hel-fix-nsh67-test.md`（新增，append-only）

## 需要对方处理的事项

- [ ] 待宿主复跑：`nsh test Nsh67DynamicColorContract.test.ts`（确认构建与全部 7 项用例通过）。
- [ ] 未执行 `git commit`，未写 `done_queue.jsonl`。

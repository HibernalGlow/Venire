# Handoff: `V28-FIX-GLYPH-TS-R1` — `GlyphShowcase.tsx` 与 `GlyphShowcase.test.tsx` 最小 TS 修复

- **From**: `group-page-following`
- **To**: `coordinator`
- **Date**: `2026-12-27 20:40 -08:00`
- **Task**: `【V28-FIX-GLYPH-TS-R1】`
- **Status**: `FIXED (sandbox blocked on cargo metadata for full workbench nsh check)`

## 1. 改动文件（严格限定）

- 修改：
  - `nsh/workbench/GlyphShowcase.tsx`（第 56 行：移除 `<Text>` 不支持的 `numberOfLines={1}` 属性）
  - `nsh/workbench/GlyphShowcase.test.tsx`（改为 `import { expect, open, test } from "nsh/test";`，移除 `test(({ open }) => ...)` 参数解构与不存在的 `app.expect(app.find(...)).toBeVisible()` / `size: [960, 720]`，对齐 `App.test.tsx` 与 `.nsh/types/nsh/test.d.ts` 签名：`open("./GlyphShowcase.tsx", { width: 960, height: 720 })`、`expect(app.texts()).toContain(...)`、`await app.press("id:toggle-fill")`）
- 新增：
  - `nsh/migration/handoffs/20261227-2040_group-page-following-to-coordinator_v28-fix-glyph-ts-r1.md`（本文件）
- **未触碰**：`expressive/index.ts` 及其他任何源码；**未执行 `git commit`**。

## 2. 实际命令与退出码

| 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline` | `nsh/workbench` | `1` | 沙箱无 `/Users/glow/.cargo/bin` 执行权限，报 `error run cargo metadata: No such file or directory (os error 2)`（`nsh` 在执行 TS 检查前先调用 `cargo metadata`）。 |
| `git diff nsh/workbench/GlyphShowcase.tsx nsh/workbench/GlyphShowcase.test.tsx` | `/Users/glow/Base/Code/Freya/Venire` | `0` | 已核对仅改动上述两处报错位置，无多余修改。 |

## 3. 宿主机验证建议

请在宿主机（可访问 `/Users/glow/.cargo/bin/cargo` 的终端）重跑：

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
```

---
id: 20261228-r56_nsh46-novel-font
from: r56-nsh46-novel-font
to: coordinator
task: NSH-46
type: handoff
status: open
created: 2026-12-28 03:30
---

## 摘要

完成 `V28-R56-NSH46-NOVEL-FONT-ADAPTER`：在 `nsh/packages/reader-kit/` 编写「Rust 请求测量 → NSH 真实字体测量 → Rust 生成 Page/Line/Anchor」的薄适配契约 `novel_font_adapter.ts`，并在 `nsh/workbench/NovelFontAdapter.test.tsx` 编写对应单元测试，严格对接既有 `venire-novel-nshm`（`NovelFacade` 自动生成 `.d.ts`）与 `core/venire_novel_core`。

严格遵守 `AGENTS.md` 与并行认领边界：未在 TSX/TS 中重写分页、换行、孤行或图片整页算法；未修改 `vendor/`、`flutter/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。

## 任务卡与依赖核对

- **卡名**: `NSH-46` — `小说阅读器 Rust Core 接入 NSH（Rust 分页与解析 + 宿主字体测量，兼容 Flutter）`
- **路径**: `backlog/tasks/nsh-46 - 小说阅读器-Rust-Core-接入-NSH-Rust-分页与解析-宿主字体测量-兼容-Flutter.md`
- **依赖**: `NSH-43`、`NSH-44`（均已有前置交接：`20261228-r53_neon-nsh44-state-nshm-impl.md`、`20261228-r54_neon-nsh60-real-core.md`）
- **历史交接衔接**: 复用 `20261228-r54_neon-nsh60-real-core.md` 已落地的 `venire-novel-nshm` 真实 `core/venire_novel_core` 桥接（`default-features = false`，零 FRB 依赖，保留老版 Flutter 默认 `frb` 特性兼容）。

## 新增文件清单

| 文件 | 说明 |
| --- | --- |
| `nsh/packages/reader-kit/src/novel_font_adapter.ts` | 薄适配契约：导出 `NovelFacadePort`、`NovelLayoutPreferences`、`NovelViewport`、`NovelMeasureRequest`、`NovelHostMeasureResult`、`NovelLine`、`NovelPage`、`NovelAnchor`、`NovelProgressCruxEvent`、`filterHostMeasureResults`、`runNovelFontPaginationCycle`、`syncNovelAnchorProgress` |
| `nsh/workbench/NovelFontAdapter.test.tsx` | 单元测试：覆盖冷缓存测量→分页闭环、连续 `[0, total_utf16)` 覆盖、非排版偏好（`theme`/`brightness`）命中 Rust 缓存跳过宿主测量、字号变更 `style_key` 失效与 UTF-16 `Anchor` 零漂移恢复、`syncNovelAnchorProgress` Crux 投影、`filterHostMeasureResults` 过滤未知块与非法视口拦截 |

## 契约设计要点

1. **零重复分页算法**：`novel_font_adapter.ts` 只做协议编排（`computeStyleKey` → `requestMeasurements` → 仅当 `requests.length > 0` 调用宿主 `NovelFontMeasurer` → `commitMeasurementsAndPaginate` → `setDocumentProgress`），所有 `Page`/`Line` 切分、孤行规则、图片独占整页、恶意测量钳制与 `Anchor::resolve` 全部留在 `core/venire_novel_core`。
2. **解耦 `workbench/.nsh/types/`**：使用结构兼容接口 `NovelFacadePort` 匹配自动生成的 `NovelFacadeModule`，避免 `reader-kit` 硬依赖 `workbench/.nsh/` 相对路径。
3. **严格错误与视口校验**：在跨 FFI 前校验 `viewport.width`/`height` 必须为有限正数，并对 Rust 返回 JSON 执行 `ok === true` 显式检查。

## 实测命令与结果（如实记录阻塞）

1. **`/Users/glow/.local/zeron-cli/zeron status`**
   - 退出码：`0`
   - 输出：`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`、`Data dir: /Users/glow/.zeron`、`Mode: synced`。
2. **查找并执行 `nsh test --offline NovelFontAdapter.test.tsx` 与 `cargo test -p venire_novel_core`**
   - `ls /Users/glow/.cargo/bin /Users/glow/.local/bin /Users/glow/.nsh /Users/glow/.nsh/bin` 返回：
     - `Operation not permitted`（当前终端沙箱仅获准访问 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`）。
   - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/.cargo/bin/cargo test --manifest-path core/venire_novel_core/Cargo.toml --no-default-features`
     - 退出码：`127`（`/bin/sh: /Users/glow/.cargo/bin/cargo: No such file or directory`）。
   - `/opt/homebrew/bin/bun -e "..."` 本地模拟校验脚本：客户端执行超时（`REMOTE_TOOL_TIMEOUT` 60s），未取得退出码。
3. **截图与四联图（`compare_parity.py`）说明**
   - 本轮任务仅编写 `reader-kit` 非 UI 薄适配契约与单元测试，不涉及 Flutter vs NSH 页面视觉渲染，无原图与四联图产物。
   - **状态结论**：按要求缺执行证据不得标为 `VERIFIED`，`NSH-46` 保持非 `VERIFIED`。

## 剩余待办（供调度者 / 非沙箱 runner 补跑）

1. 在可访问 `~/.nsh` 与 `~/.cargo` 的本地终端（或 Zeron 恢复 IPC `127.0.0.1:27654` 后）执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test --offline NovelFontAdapter.test.tsx
   ```
2. 补跑 Rust 双模式单测确认无回归：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_novel_core/Cargo.toml
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_novel_core/Cargo.toml --no-default-features
   ```
3. 后续小说阅读器 TSX 界面接入 `runNovelFontPaginationCycle` 后，再采集桌面/移动端 Flutter 与 NSH 原图并使用 `nsh/migration/tools/compare_parity.py` 生成四联图验收（`Match(<=12) >= 95%`）。

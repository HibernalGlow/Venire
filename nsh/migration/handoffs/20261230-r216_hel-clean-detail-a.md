# Handoff: V29-R216-HEL-CLEAN-DETAIL-A

- **Batch / Card**: `【V29-R216-HEL-CLEAN-DETAIL-A】详情组件禁用 NSH API 闭环清理 A（前 8 文件）`
- **Date**: 2026-12-30
- **Status**: `STATIC_CLEAN_TEST_BLOCKED`（静态扫描零残留；定向测试受沙箱与 Zeron IPC 阻塞，**未标为 VERIFIED**）
- **Commit**: 未提交（按要求仅写回执）

## 1. 本批认领范围（`nsh/packages/venire-ui/src/components/detail/` 字母序前 8 文件）

1. `DetailGlyph.test.ts`（82 行）
2. `DetailGlyph.tsx`（41 行）
3. `DetailLaneBPrimitives.tsx`（656 行）
4. `PtiloAiCompareViewer.test.tsx`（138 行）
5. `PtiloArtistMangaSeriesSectionAdapter.tsx`（221 行）
6. `PtiloArtistNovelSeriesSectionAdapter.tsx`（483 行）
7. `PtiloArtistWorkspaceProfileAdapter.tsx`（436 行）
8. `PtiloComicChaptersModule.tsx`（189 行）

## 2. 静态扫描结果（零残留，无需改动源码）

扫描项：`<Each>` / `</Each>` / `<If>` / `</If>` / `<Pressable>` / `</Pressable>` / `<ScrollView>` / `</ScrollView>` / `accessibilityRole` / `id=` / `errorContainer` / `onErrorContainer` / `outline` / `<Image ... fit=>` / 裸 color token 字符串 / 非 string `accessibilityLabel`。

- **禁用 API 总命中数**：`0`
- **各文件 `nsh` 导入**：
  - `DetailGlyph.test.ts`：`[]`
  - `DetailGlyph.tsx`：`[]`
  - `DetailLaneBPrimitives.tsx`：`['Canvas', 'Text', 'View']`
  - `PtiloAiCompareViewer.test.tsx`：`[]`
  - `PtiloArtistMangaSeriesSectionAdapter.tsx`：`['Image', 'Scroll', 'Text', 'View']`
  - `PtiloArtistNovelSeriesSectionAdapter.tsx`：`['Image', 'Scroll', 'Text', 'View']`
  - `PtiloArtistWorkspaceProfileAdapter.tsx`：`['Image', 'signal', 'Text', 'View']`
  - `PtiloComicChaptersModule.tsx`：`['signal', 'Text', 'View']`
- **`<Image>` 核查（3 处）**：
  - `PtiloArtistMangaSeriesSectionAdapter.tsx:142` — `style={{ width: 58, height: 82, objectFit: "cover" }}`（无 `fit=`）
  - `PtiloArtistNovelSeriesSectionAdapter.tsx:357` — `style={{ width: 40, height: 52, objectFit: "cover" }}`（无 `fit=`）
  - `PtiloArtistWorkspaceProfileAdapter.tsx:123` — `style={{ width: 60, height: 60, objectFit: "cover" }}`（无 `fit=`）
- **`accessibilityLabel` 核查（14 处）**：全部为 `string` 字面量、模板字符串或返回 `string` 的函数/三元表达式（`DetailLaneBPrimitives.tsx` 6 处、`PtiloArtistMangaSeriesSectionAdapter.tsx` 1 处、`PtiloArtistNovelSeriesSectionAdapter.tsx` 4 处、`PtiloArtistWorkspaceProfileAdapter.tsx` 3 处）。
- **裸色值 / token 核查**：无裸颜色 token 字符串（`DetailLaneBPrimitives.tsx` 仅存在语义联合类型 `tone: () => "neutral" | "error"`）。
- **源码改动**：0 文件（`git status --short` 针对上述 8 文件输出为空）。

## 3. 执行命令与退出码

| 命令 | 退出码 | 结果 / 错误 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| Python 静态扫描脚本（本批 8 文件） | `0` | `TOTAL BANNED HITS: 0` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx` | `1` | `error nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx: no app around it (an App.tsx or nsh.json)` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/DetailShowcase.test.tsx` | `1` | `error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`（沙箱改写了 `HOME`） |
| `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailCustomizerPreviewShowcase.test.tsx`（`cwd: nsh/workbench`） | `1` | `error File exists (os error 17)`（`DetailCustomizerPreviewShowcase.test.tsx` 直接引用了 `DetailLaneBPrimitives`） |
| `ls -ld /Volumes/BOX/rossi-target /Users/glow/.nsh/nshms/nsh-m3/0.3.3` | `1` | 两处均返回 `Operation not permitted`（当前执行沙箱无读取权限） |
| `/opt/homebrew/bin/bun test nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx` | `1` | `Cannot find module 'nsh/test'`（需由 NSH test runner 运行） |

## 4. 阻塞与剩余步骤

1. **阻塞原因**：
   - Zeron Engine 虽在运行（`pid 695`），但 `IPC: not listening on 127.0.0.1:27654`，无法通过 Zeron MCP/IPC 借用非沙箱终端执行测试。
   - 当前 `client:run_command` 沙箱对 `/Volumes/BOX/rossi-target` 与 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3` 报 `Operation not permitted`，导致 `nsh test --target macos --offline` 失败（`os error 17`）。
2. **剩余步骤**（待调度者或在非沙箱终端 / 开启 Zeron IPC 后补跑）：
   - 在非沙箱终端运行：
     ```bash
     cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && \
     CARGO_TARGET_DIR=/Volumes/BOX/rossi-target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
     DetailCustomizerPreviewShowcase.test.tsx DetailShowcase.test.tsx
     ```
   - 确认退出码为 `0` 后再由 `coordinator` 标记本批闭环状态。
   - 注：本批为纯禁用 API 静态清理批次，源码零改动，故未产生新的 UI 截图或四联图对比文件。

## 5. R217 复核记录（`V29-R217-HEL-CLEAN-DETAIL-A`）

- **复核时间**：2026-12-30（本地复核）
- **状态**：`STATIC_CLEAN_TEST_BLOCKED`（未标为 `VERIFIED`）
- **静态扫描复核**：`LC_ALL=C ls -1` 与 Python `sorted()` 确认前 8 文件与第 1 节一致；禁用 API 总命中 `0`，3 处 `<Image>` 均为 `objectFit: "cover"` 且无 `fit=`，8 文件 `git status --short` 为空（零源码改动）。
- **命令与退出码**：
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）
  - `ls -ld /Volumes/BOX/rossi-target /Users/glow/.nsh/nshms/nsh-m3/0.3.3` → 退出码 `0`（两处均在 stderr 报 `Operation not permitted`）
  - `cd nsh/workbench && HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailCustomizerPreviewShowcase.test.tsx` → 退出码 `1`（`error File exists (os error 17)`）
- **剩余步骤**：在非沙箱终端或开启 Zeron IPC 后补跑定向测试（如 `DetailCustomizerPreviewShowcase.test.tsx` / `DetailShowcase.test.tsx`），通过后再更新为 `VERIFIED`。

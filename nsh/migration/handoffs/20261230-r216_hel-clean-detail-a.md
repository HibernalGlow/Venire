# 20261230-r216_hel-clean-detail-a

- **任务卡**: `【V29-R217E-HEL-CLEAN-DETAIL-A】详情组件禁用 NSH API 闭环清理 A（前 8 文件）`
- **状态**: `BLOCKED_TEST_ENV`（静态清理与复扫零残留已完成；`nsh test` 因沙盒环境阻塞未产出通过证据，未标为 `VERIFIED`）
- **提交状态**: 未提交（仅改本批文件与本回执）

## 本批 8 文件（`LC_ALL=C` 字母序前 8 个）

1. `nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts` — 扫描零残留，未改动
2. `nsh/packages/venire-ui/src/components/detail/DetailGlyph.tsx` — 扫描零残留，未改动
3. `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx` — **已修改**：`LaneBStatusNotice` 中 2 处可点击 `<View>` 移除 `role="button"`、`onPress` 改为 `onClick`、样式补 `cursor: "pointer"`
4. `nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx` — 扫描零残留，未改动
5. `nsh/packages/venire-ui/src/components/detail/PtiloArtistMangaSeriesSectionAdapter.tsx` — 扫描零残留（`<Image>` 已使用 `style={{ width: 58, height: 82, objectFit: "cover" }}`），未改动
6. `nsh/packages/venire-ui/src/components/detail/PtiloArtistNovelSeriesSectionAdapter.tsx` — 扫描零残留（`<Image>` 已使用 `style={{ width: 40, height: 52, objectFit: "cover" }}`），未改动
7. `nsh/packages/venire-ui/src/components/detail/PtiloArtistWorkspaceProfileAdapter.tsx` — 扫描零残留（`<Image>` 已使用 `style={{ width: 60, height: 60, objectFit: "cover" }}`），未改动
8. `nsh/packages/venire-ui/src/components/detail/PtiloComicChaptersModule.tsx` — 扫描零残留（`Button`/`Chip` 来自 `nsh-m3`），未改动

## 静态复扫结果（零残留）

执行命令（`exit_code: 0`）：
- 禁用 API 扫描（`<Each>`/`<If>`/`<Pressable>`/`<ScrollView>`/`accessibilityRole`/`id=`/`errorContainer`/`onErrorContainer`/`outline`/`fit=`/`role=`）→ `ZERO_RESIDUE`
- 裸 token 色值字符串扫描 → `ZERO_BARE_TOKENS`
- `accessibilityLabel` 均为 `string`；`<View>` 上零 `onPress=`（`onPress=` 仅存在于 `nsh/base` 或 `nsh-m3` 的 `<Button>`/`<Chip>`）

## 定向测试与环境阻塞记录

1. `zeron status`
   - 命令: `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码: `0`
   - 输出: `Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`（无法通过 `zeron mcp` 调用宿主终端）
2. 仓库根目录直接跑 `DetailGlyph.test.ts` 与 `PtiloAiCompareViewer.test.tsx`
   - 命令: `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx`
   - 退出码: `1`
   - 错误: `error nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts: no app around it (an App.tsx or nsh.json)`
3. `nsh/workbench` 目录跑 `DetailShowcase.test.tsx`（未覆写 `HOME`）
   - 命令: `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx`
   - 退出码: `1`
   - 错误: `error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml`（沙盒 `HOME` 指向 `/Users/glow/.gemini/users/user1`，并触发 rustup 联网失败）
4. `nsh/workbench` 目录跑 `DetailShowcase.test.tsx`（显式 `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup`）
   - 退出码: `1`
   - 错误: `error File exists (os error 17)`（另实测 `ls /Volumes/BOX/rossi-target` 返回 `Operation not permitted`；即使改用 `CARGO_TARGET_DIR=/tmp/venire-nsh-check` 执行 `nsh check` 仍返回 `error File exists (os error 17)`）

## 剩余步骤（待宿主终端/调度者补跑）

在无沙盒限制的宿主终端执行：
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx
```
确认退出码 `0` 后再由协调者核验并决定是否标为 `VERIFIED`。

## V29-R217G 复核记录（2026-12-30）

- **状态**: `BLOCKED_TEST_ENV`（本批 8 文件复扫零残留；未提交；无 `nsh test` 通过证据，未标为 `VERIFIED`）
- **本批 8 文件核查**:
  1. `DetailGlyph.test.ts` — 0 残留，未改动
  2. `DetailGlyph.tsx` — 0 残留，未改动
  3. `DetailLaneBPrimitives.tsx` — 0 残留（工作区已有 R217E 未提交改动：移除 `role="button"`、`onPress` → `onClick`、补 `cursor: "pointer"`）；`"error"` 仅为组件 `tone` 联合类型字面量 `"neutral" | "error"`，非裸颜色 token
  4. `PtiloAiCompareViewer.test.tsx` — 0 残留，未改动
  5. `PtiloArtistMangaSeriesSectionAdapter.tsx` — 0 残留（L142 `<Image>` 使用 `style={{ width: 58, height: 82, objectFit: "cover" }}`），未改动
  6. `PtiloArtistNovelSeriesSectionAdapter.tsx` — 0 残留（L357 `<Image>` 使用 `style={{ width: 40, height: 52, objectFit: "cover" }}`），未改动
  7. `PtiloArtistWorkspaceProfileAdapter.tsx` — 0 残留（L123 `<Image>` 使用 `style={{ width: 60, height: 60, objectFit: "cover" }}`），未改动
  8. `PtiloComicChaptersModule.tsx` — 0 残留，未改动
- **命令与退出码**:
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`）
  - `/Users/glow/.local/zeron-cli/zeron tool list` → `exit_code: 0`（报错：`could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)`）
  - `ls -la /Volumes/BOX/rossi-target` → 沙盒返回 `Operation not permitted`
  - `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx`（Cwd: `nsh/workbench`）→ `exit_code: 1`，stderr: `error File exists (os error 17)`
  - 同命令改用 `CARGO_TARGET_DIR=/tmp/venire-nsh-detail-a RUST_BACKTRACE=1` → 仍输出 `error File exists (os error 17)`
- **备注**: 本任务为禁用 NSH API 静态闭环清理，不涉及 Flutter/NSH 页面截图对比，未生成四联图；待宿主终端补跑 `DetailShowcase.test.tsx` 通过后再决定是否标为 `VERIFIED`。

## V29-R217J 复核记录（2026-12-30）

- **状态**: `BLOCKED_TEST_ENV`（本批 8 文件复扫零残留；未提交；无 `nsh test` 通过证据，未标为 `VERIFIED`）
- **本批 8 文件（`LC_ALL=C` 字母序前 8 个）复扫结果**:
  1. `DetailGlyph.test.ts` (82 lines) — 0 残留，未改动
  2. `DetailGlyph.tsx` (41 lines) — 0 残留，未改动
  3. `DetailLaneBPrimitives.tsx` (656 lines) — 0 残留（保留 R217E 改动）；`"error"` 仅作 `tone` 联合类型字面量 `"neutral" | "error"`
  4. `PtiloAiCompareViewer.test.tsx` (138 lines) — 0 残留，未改动
  5. `PtiloArtistMangaSeriesSectionAdapter.tsx` (221 lines) — 0 残留，未改动
  6. `PtiloArtistNovelSeriesSectionAdapter.tsx` (483 lines) — 0 残留，未改动
  7. `PtiloArtistWorkspaceProfileAdapter.tsx` (436 lines) — 0 残留，未改动
  8. `PtiloComicChaptersModule.tsx` (189 lines) — 0 残留，未改动
  - 所有 `<Each>`/`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`id=`、`errorContainer`/`onErrorContainer`、精确 `outline`、`fit=`、裸色值 token 均为 0；`accessibilityLabel` 均为 `string`（字面量/模板字符串/字符串三元）。
- **命令与退出码**:
  - `client:connect_folders` 申请 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` → `NEWLY_CONNECTED`
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）
  - `/Users/glow/.local/zeron-cli/zeron tool list` → `Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)`
  - `ls -la /Volumes/BOX/rossi-target` → `Operation not permitted`
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx`（仓库根目录）→ `exit_code: 1`，`error nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts: no app around it (an App.tsx or nsh.json)`
  - `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx`（Cwd: `nsh/workbench`）→ `exit_code: 1`，`error File exists (os error 17)`
- **剩余步骤（待宿主终端/调度者执行）**:
  - 在无沙盒限制的宿主终端运行：
    ```bash
    cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
    CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx
    ```
  - 退出码 `0` 后再由协调者决定是否标为 `VERIFIED`。
- **备注**: 本任务为禁用 API 静态清理，不涉及 Flutter/NSH 页面截图对比，未生成四联图。

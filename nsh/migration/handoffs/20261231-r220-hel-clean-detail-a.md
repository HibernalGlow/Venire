# 20261231-r220-hel-clean-detail-a

- **任务卡**: `【V29-R220-HEL-CLEAN-DETAIL-A】详情组件禁用 NSH API 闭环清理 A（前 8 文件）`
- **状态**: `BLOCKED_TEST_ENV`（本批 8 文件已完成修复与静态复扫零残留；`nsh test` 在当前环境返回 `error File exists (os error 17)`，缺通过证据，未标为 `VERIFIED`）
- **提交状态**: 未提交（仅修改 `DetailLaneBPrimitives.tsx` 与新增本回执，未触碰其他文件）

## 本批 8 文件（按文件名字母序前 8 个，与批次 B 不重叠）

1. `nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts` — 静态扫描 0 命中，未改动
2. `nsh/packages/venire-ui/src/components/detail/DetailGlyph.tsx` — 静态扫描 0 命中，未改动
3. `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx` — **已修复**：L518 `<View onPress={props.onDismiss}>` → `onClick={props.onDismiss}`、L566 `<View onPress={props.onAction}>` → `onClick={props.onAction}`（两处均已带 `cursor: "pointer"`）；修复后 `git diff --stat` 与 `HEAD` 一致，静态复扫 0 命中
4. `nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx` — 静态扫描 0 命中（L125 仅为测试断言 `expect(viewerSource).toContain("accessibilityLabel")`），未改动
5. `nsh/packages/venire-ui/src/components/detail/PtiloArtistMangaSeriesSectionAdapter.tsx` — 静态扫描 0 命中（`<Scroll>` 来自 `"nsh"`，`<Image>` 使用 `style={{ width: 58, height: 82, objectFit: "cover" }}`，L108 `onPress` 位于 `Button` 组件上），未改动
6. `nsh/packages/venire-ui/src/components/detail/PtiloArtistNovelSeriesSectionAdapter.tsx` — 静态扫描 0 命中（`<Scroll>` 来自 `"nsh"`，`<Image>` 使用 `style={{ width: 40, height: 52, objectFit: "cover" }}`，L167/229/381/410 `onPress` 均位于 `Button` 组件上），未改动
7. `nsh/packages/venire-ui/src/components/detail/PtiloArtistWorkspaceProfileAdapter.tsx` — 静态扫描 0 命中（`<Image>` 使用 `style={{ width: 60, height: 60, objectFit: "cover" }}`，L243/408 `onPress` 位于 `Button` 组件上），未改动
8. `nsh/packages/venire-ui/src/components/detail/PtiloComicChaptersModule.tsx` — 静态扫描 0 命中（L99/106/123/138/151/178 `onPress` 均位于 `Button` / `Chip` 组件上），未改动

## 静态扫描结果（零残留）

扫描规则：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`role=`、`id=`、`errorContainer`、`onErrorContainer`、`outline`、`fit=`、`token()`、`<View>` 上 `onPress`、裸 color token 字符串。

- `TOTAL BANNED HITS: 0`
- `DetailLaneBPrimitives.tsx` L440/451/645 的 `"error"` 仅为组件 `tone` 联合类型字面量 `"neutral" | "error"`，非裸颜色 token。
- `accessibilityLabel` 在本批文件中均为 `string`。
- `<Image>` 均使用 `style={{ ..., objectFit: "cover" }}`，无 `fit=`。

## 目录关联、Zeron 状态与定向测试

1. **目录关联**:
   - `client:connect_folders` 已连接 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均为 `NEWLY_CONNECTED`）。
2. **Zeron CLI**:
   - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`）
   - `/Users/glow/.local/zeron-cli/zeron tool list` → `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`
3. **定向 NSH 测试**:
   - `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts` → `exit_code: 1`（`error ...: no app around it (an App.tsx or nsh.json)`）
   - `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx` → `exit_code: 1`（`error ...: no app around it (an App.tsx or nsh.json)`）
   - 在 `nsh/workbench` 目录执行 `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx` → `exit_code: 1`（`error run cargo metadata: No such file or directory (os error 2)`）
   - 显式传入 `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"`（含及不含独立 `TMPDIR=/tmp/nsh-test-r220-detail-a`）重跑 `DetailShowcase.test.tsx` → `exit_code: 1`（`error File exists (os error 17)`）

## 备注与剩余步骤

- 本卡为禁用 NSH API 静态闭环清理，未改动视觉布局，无 Flutter/NSH 截图与四联图产出。
- 需调度者或宿主终端补跑并通过定向测试后，再决定是否标为 `VERIFIED`：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx
  ```

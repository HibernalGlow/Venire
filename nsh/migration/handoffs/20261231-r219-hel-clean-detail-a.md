# 20261231-r219-hel-clean-detail-a

- **任务卡**: `【V29-R219-HEL-CLEAN-DETAIL-A】详情组件禁用 NSH API 闭环清理 A（前 8 文件）`
- **状态**: `BLOCKED_TEST_ENV`（本批 8 文件静态复扫零残留已完成；`nsh test` 在当前沙盒环境返回 `error File exists (os error 17)` 未产出通过证据，未标为 `VERIFIED`）
- **提交状态**: 未提交（仅保留既有未提交改动 `DetailLaneBPrimitives.tsx` 与新增本回执，未修改其他文件）

## 本批 8 文件（`ls -1` / `LC_ALL=C` 字母序前 8 个，与批次 B 不重叠）

1. `nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts` — 静态扫描零残留，未改动
2. `nsh/packages/venire-ui/src/components/detail/DetailGlyph.tsx` — 静态扫描零残留，未改动
3. `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx` — 静态扫描零残留（保留工作区既有 `M` 改动：移除 `role="button"`、`onPress` → `onClick`、补 `cursor: "pointer"`）；3 处 `"error"` 仅为组件 `tone` 联合类型字面量 `"neutral" | "error"`，非裸颜色 token
4. `nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx` — 静态扫描零残留，未改动
5. `nsh/packages/venire-ui/src/components/detail/PtiloArtistMangaSeriesSectionAdapter.tsx` — 静态扫描零残留（L142 `<Image>` 使用 `style={{ width: 58, height: 82, objectFit: "cover" }}`，无 `fit=`），未改动
6. `nsh/packages/venire-ui/src/components/detail/PtiloArtistNovelSeriesSectionAdapter.tsx` — 静态扫描零残留（L357 `<Image>` 使用 `style={{ width: 40, height: 52, objectFit: "cover" }}`，无 `fit=`），未改动
7. `nsh/packages/venire-ui/src/components/detail/PtiloArtistWorkspaceProfileAdapter.tsx` — 静态扫描零残留（L123 `<Image>` 使用 `style={{ width: 60, height: 60, objectFit: "cover" }}`，无 `fit=`），未改动
8. `nsh/packages/venire-ui/src/components/detail/PtiloComicChaptersModule.tsx` — 静态扫描零残留，未改动

## 静态扫描结果（零残留）

扫描规则：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`role=`、`id=`、`errorContainer`、`onErrorContainer`、`outline`、`fit=`、`<View>` 上 `onPress`、裸 color token 字符串、`accessibilityLabel` 类型。
- 禁用 API 命中：**0**
- 裸 color token 命中：**0**（`DetailLaneBPrimitives.tsx` 中 `"error"` 仅作 `tone` 枚举值）
- `<View>` 上 `onPress` 命中：**0**
- `<Image>` 均使用 `style={{ ..., objectFit: "cover" }}`，`fit=` 命中：**0**
- `accessibilityLabel` 均为 string（字面量/字符串 props/字符串三元或格式化函数返回值）

## 定向测试与环境阻塞记录

1. **目录关联**:
   - `client:connect_folders` 申请 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` → 均为 `NEWLY_CONNECTED`
2. **Zeron CLI 检查**:
   - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`）
   - `/Users/glow/.local/zeron-cli/zeron tool list` → `exit_code: 1`（`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`）
3. **定向 NSH 测试（`nsh/workbench` 目录）**:
   - `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx`
     → `exit_code: 1`，stderr: `error File exists (os error 17)`
   - 同命令显式指定独立 `TMPDIR=/tmp/nsh-tmp-detail-a`
     → `exit_code: 1`，stderr: `error File exists (os error 17)`

## 备注与剩余步骤

- 本卡为禁用 NSH API 静态闭环清理，不涉及 Flutter/NSH 页面视觉截图对比，未生成四联图。
- 工作区 `git status --short -- nsh/packages/venire-ui/src/components/detail/` 另见 `ptilo_detail_download_feedback.tsx` 为他人/他轮既有改动，本轮未触碰。
- **待调度者/宿主终端补跑验证**：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx
  ```
  退出码 `0` 后再由协调者决定是否标为 `VERIFIED`。

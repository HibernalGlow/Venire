# V28-NSH38-HARNESS-R2 Handoff

- **Time**: 2026-12-28 12:46 PST
- **Task**: `[V28-NSH38-HARNESS-R2]` `group_p0_masonry` 补齐连续圆角并核对共享本地离线缩略图
- **Status**: `PARTIAL`（`MasonryHarness.tsx` 连续圆角与共享离线缩略图已完成，`nsh check --offline` 与 `nsh build --offline` 均为 `exitCode: 0`；待在无沙箱终端/Zeron 重跑 `nsh test --offline --target macos --headless` 刷新截图与对比差异）

## 1. 改动文件（仅限 `nsh/migration/screenshots/group_p0_masonry/`）

| 文件 | 说明 |
|---|---|
| `nsh/migration/screenshots/group_p0_masonry/MasonryHarness.tsx` | 1. 为 `SampleCard` 外层 `<View>` 补齐 `borderCurve: "continuous"`（已核对 `.nsh/types/nsh/types.d.ts:420` 原生支持），对齐 Flutter `RoundedSuperellipseBorder` 连续圆角。<br>2. 引入 `./assets/FeedCardsShowcase_*.png` 并通过 `<Image src={art.thumb} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover" }} />` 渲染真实离线缩略图，保留底部渐变遮罩 `<Canvas>`。 |
| `nsh/migration/screenshots/group_p0_masonry/assets/FeedCardsShowcase_*.png` | 与 `group_d_cards_real/assets/` SHA-256 完全一致的 4 张离线 PNG 缩略图。 |

## 2. `group_p0_masonry` / `group_d_cards_real` 共享缩略图核对结论

- **打包限制**：直接跨目录 `import ... from "../group_d_cards_real/assets/..."` 在 `nsh build --offline` 中会报错退出（`exitCode: 1`）：
  `outside the app's directory ...: the files an app imports ship with it, so move it inside`。
- **实际方案**：将 `group_d_cards_real/assets/` 下的 4 张 PNG 原样复制到 `group_p0_masonry/assets/`，保持字节级一致（SHA-256 核对全匹配）：
  - `FeedCardsShowcase_cover_main.png`: `dfdced54dd6741cbad1f995a1d1199cc3e7518bd920188fc72722ef212d4f657`
  - `FeedCardsShowcase_tag_a.png`: `5487b3e6c89799741897c14839ff3ad49f1e593980fa9727a4570e7ece6638d5`
  - `FeedCardsShowcase_tag_b.png`: `87eb3f4607d1c325f9521ad69b49b1844c8120ef27234087c4dc9ccd5f51f8ee`
  - `FeedCardsShowcase_tag_c.png`: `50a26f6a9cbda2dc2acece9afe0469d7323fbe893d89db78f8cfd494d72edaf8`
- **与旧版差异**：旧版 `MasonryHarness.tsx` 使用纯色 `<Canvas>` 填充背景（`art.color`），无真实图片纹理且缺少 `borderCurve: "continuous"`；新版改为与 `group_d_cards_real` 一致的 4 张真实离线 PNG + `objectFit: "cover"` + 底部渐变 scrim + `borderCurve: "continuous"`。

## 3. 验证命令与退出码

- `nsh check --offline`（跨目录 import 首次检查）：`exitCode: 0`（`✓ No type errors in .`），但 `nsh build --offline` 失败（`exitCode: 1`，越界资产错误）。
- `cp ... && shasum -a 256 ...`：`exitCode: 0`（4 张 PNG 哈希完全一致）。
- `nsh check --offline && nsh build --offline`（改为 `./assets/` 后）：`exitCode: 0`
  - `✓ No type errors in .`
  - `✓ Built App.tsx into .nsh/out (11.3 KB js, 21.2 KB bytecode, 4 assets, 20ms)`

## 4. 禁改边界与待办

- **禁改核验**：未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`、`group_d_cards_real/`；未执行 `git commit`。
- **待办**：本轮未执行 `nsh test --offline --target macos --headless` 重采截图，需在无沙箱终端或 Zeron (`glow-air`) 复跑以更新 `group_p0_masonry/nsh/` 截图及四联对比差异。

# 20261231 r238d NSH-7 PtiloSpotlightArticleCard 真实导入基线重采与验收回执

- **任务唯一标记**：`[V29-R238D-HEL-NSH-7]`
- **关联任务卡**：`backlog/tasks/nsh-7 - Tag-Article-PtiloSpotlightArticleCard-真实导入基线重采与验收.md`（`ordinal: 7000`, `milestone: m-0`, `assignee: @group-tag-article`, `dependencies: []`）
- **状态**：`PARTIAL` / `REAL_BASELINE_MISSING`（缺匹配尺寸与真实素材的 NSH 运行时截图及 4-Panel 实测数值，**未标记 `VERIFIED`，未伪造 MAE/Match**）
- **边界核查**：未修改源码、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`；未修改系统设置或重启应用。

## 1. 源码与工作台核对

- **行数与规范（`AGENTS.md`）**：
  - `nsh/workbench/App.tsx`: `555` 行（`<= 600`）
  - `nsh/packages/venire-ui/src/components/tag_article_cards/PtiloSpotlightArticleCard.tsx`: `160` 行（复用 `nsh-m3` `Badge`、`VenireSuperellipseSurface`、`useVenireExpressiveTheme`）
  - `nsh/packages/venire-ui/src/components/tag_article_cards/PtiloTagArticleMotion.ts`: `63` 行
  - `nsh/packages/venire-ui/src/components/tag_article_cards/index.ts`: `20` 行
  - `nsh/workbench/TagArticleCardsShowcase.tsx`: `302` 行
  - `nsh/workbench/TagArticleCardsShowcase.test.tsx`: `103` 行
- **禁用 API 扫描**：`NO_FORBIDDEN_API_FOUND`（exit `0`）。
- **版本与提交新鲜度**：
  - NSH：`nsh 0.11.1 (9b9260c)`
  - `vendor/ptilo`：`2026-12-26 13:16:31 +0800 27bc6bf9c (HEAD -> venire, origin/venire) feat(workspace): 全屏分段、气泡与工作区导航`
  - `tag_article_cards/` & `TagArticleCardsShowcase.tsx`：`2026-12-31 03:52:28 +0800 133a8254 feat(nsh-motion): align motion tokens and expressive surfaces`

## 2. 现有截图与视觉差异核查

### Flutter 真实基线原图
| 文件路径 | 尺寸 | 模式 | 时间戳 |
|---|---|---|---|
| `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png` | `1920×1209` | `RGBA` | `2026-12-27 18:18:21` |
| `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png` | `585×1209` | `RGBA` | `2026-12-27 18:18:21` |
| `nsh/migration/screenshots/r215c_hel_nsh7_spotlight/flutter/spotlight_desktop_card_crop.png` | `525×520` | `RGBA` | `2026-12-30 22:46:57` |

### 现有 NSH 截图（不可作为 1:1 真实基线对比）
- `nsh/migration/screenshots/nsh_latest/ptilo_tag_article_{dark,light,expressive_dark,expressive_light,empty,error,motion_t*}.png`（13 张，`1080×760`，`RGBA`，`2026-12-31 08:27:06–10`）
- 这些截图来自 `TagArticleCardsShowcase.tsx` 占位图 harness（`FeedCardsShowcase_cover_main.png` 月夜山脉图），包含 `PtiloHotTagClusterCard` + `PtiloSpotlightArticleCard`（`精选特辑` / `画师访谈`），尺寸和素材均与 Flutter 真实截图不匹配，因此不强行生成伪对比四联图。

### 目视差异（`spotlight_desktop_card_crop.png` vs `ptilo_tag_article_expressive_dark.png`）
1. **角标视觉与配色**：Flutter 真实卡片左上角为深绿底色「PIXIVISION 特辑」胶囊，左侧叠有浅绿图标方标；NSH `PtiloSpotlightArticleCard.tsx` 使用 `nsh-m3` `Badge` + `theme().colors.tertiaryContainer`，在深色模式下呈粉红/鲑鱼色，且文案为「精选特辑」/「画师访谈」。
2. **素材与标题**：Flutter 真实基线为雪之插画少女实图与「轻盈飘落的纯白——雪之插画特辑——」「2026-12-27」；`TagArticleCardsShowcase.tsx` 仍使用占位图与演示文案。

## 3. 执行命令、退出码与阻塞

| 命令 | 退出码 | 关键结果 |
|---|---|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo ok"}'` | `0` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SpotlightParity.test.tsx`（无回环） | `1` | `open("./SpotlightParityDesktop.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| 同上（允许回环网络） | `1` | 桌面与移动均 60s 超时（总 2m 0s）：`IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice.`、`Error received in message reply handler: Connection invalid` |
| `grep -rnE "className\|onClick\|..." nsh/packages/venire-ui/src/components/tag_article_cards/` | `0` | `NO_FORBIDDEN_API_FOUND` |
| `wc -l nsh/workbench/App.tsx nsh/packages/venire-ui/src/components/tag_article_cards/* nsh/workbench/TagArticleCardsShowcase.tsx nsh/workbench/TagArticleCardsShowcase.test.tsx` | `0` | `App.tsx` `555` 行（`<= 600`） |

## 4. 四联图与对比指标

- **本轮新产 NSH 原图**：无（`r215c_hel_nsh7_spotlight/nsh/` 为空，WindowServer/HIServices 沙盒阻塞）
- **4-Panel 四联图**：无（`r215c_hel_nsh7_spotlight/compare/` 为空）
- **MAE / Match(<=12)**：`REAL_BASELINE_MISSING`（不伪造数值）

## 5. 剩余步骤（需具备 WindowServer 的非沙盒runner / Zeron 会话）

1. 在具备 macOS WindowServer 的非沙盒终端或 Zeron 会话执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r215c_hel_nsh7_spotlight
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SpotlightParity.test.tsx
   ```
2. 核对 `nsh/spotlight_desktop_dark.png`（`1920×1209`）与 `nsh/spotlight_mobile_dark.png`（`585×1209`）生成后，调用 `compare_parity.py` 产出桌面与移动端四联图（`uv run --no-project --with pillow python` 或 managed `python3`）：
   ```bash
   python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png \
     nsh/spotlight_desktop_dark.png \
     compare/spotlight_desktop_4panel.png \
     "NSH-7 PtiloSpotlightArticleCard Desktop"
   ```
3. 按需将 `PtiloSpotlightArticleCard` 分类角标色板与真实 Flutter「PIXIVISION 特辑」胶囊对齐，或重采不含占位图的单卡 1:1 真实基线后再评估是否标记 `VERIFIED`。

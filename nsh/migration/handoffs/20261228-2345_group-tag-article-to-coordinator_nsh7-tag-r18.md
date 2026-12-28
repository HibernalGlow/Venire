# Handoff: `[V28-CORE-NSH7-TAG-R18]` `PtiloSpotlightArticleCard` 升级 `nsh-m3@0.3.3` `Badge` 与 `VenireSuperellipseSurface`

- **From**: `@group-tag-article`
- **To**: `@coordinator`
- **Task**: `NSH-7`（`backlog/tasks/nsh-7 - Tag-Article-PtiloSpotlightArticleCard-真实导入基线重采与验收.md`）
- **Status**: `In Progress` / `PARTIAL`（未达 95% 真实导入基线对比，未标 `VERIFIED`）
- **Date**: 2026-12-28 23:45

## 1. 改动文件（严格在白名单内）

- `nsh/packages/venire-ui/src/components/tag_article_cards/PtiloSpotlightArticleCard.tsx`
  - 引入 `{ Badge }`（`"nsh-m3"`）替换原手写分类角标 `<View>` + `<Text>`，使用语义 `ColorRole`：`inline`, `label={props.article.categoryLabel}`, `containerColor="tertiaryContainer"`, `contentColor="onTertiaryContainer"`，定位保持 `position: "absolute", top: 8, left: 8`。
  - 移除不再使用的 `badgeBg`、`badgeFg` 局部函数。
  - 引入 `{ VenireSuperellipseSurface }`（`"../expressive/VenireSuperellipse"`），以 `radius={20}`, `fillColor={cardBg()}`, `style={{ width: w, overflow: "hidden", flexDirection: "column" }}` 包裹卡片内容，替代原外层手写 `borderRadius: 20, borderCurve: "continuous", backgroundColor: cardBg(), overflow: "hidden"`。
  - 外层 `<View role="button" testID={...} onPress={...} style={{ width: w, cursor: "pointer", transform: [{ translateY: liftY() }] }}>` 完整保留点击语义与悬停位移动画。
  - 其余 props、16:9 封面比例、`dateOnly`、`title`（`14px / 700 / lh 20`）、`publishDate`（`11px / 500 / lh 16`）保持不变。
- `backlog/tasks/nsh-7 - Tag-Article-PtiloSpotlightArticleCard-真实导入基线重采与验收.md`
  - 追加 R18 进度与沙盒阻塞记录，保持 `In Progress` 与 AC 未勾选。
- `nsh/migration/handoffs/20261228-2345_group-tag-article-to-coordinator_nsh7-tag-r18.md`（本文件，只追加）。

## 2. 未改动但已核对

- `nsh/packages/venire-ui/src/components/tag_article_cards/` 同目录仅含 `PtiloSpotlightArticleCard.tsx`、`PtiloTagArticleMotion.ts`、`index.ts`（无其他卡片组件）。
- `nsh/workbench/TagArticleCardsShowcase.test.tsx`：窗口 `540×380`、`platform: "macos"`；文本断言 `"星海幻境"` / `"星海ファンタジー"` / `"薄暮光影"` / `"精选特辑"` / `"画师访谈"` / `"2026-12-20"` / `"2026-12-24"` 及亮/暗/悬停关键帧截图逻辑均与当前改动兼容，未修改测试文件。

## 3. 命令与退出码

- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup RUSTFLAGS="" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless ./TagArticleCardsShowcase.test.tsx`（cwd: `nsh/workbench`）
  - **Exit code**: `1`
  - **Stderr**: `error run cargo metadata: No such file or directory (os error 2)`
- 同命令补充 `PATH="/Users/glow/.cargo/bin:$PATH"` 重试：
  - **Exit code**: `1`
  - **Stderr**: `error run cargo metadata: No such file or directory (os error 2)`

## 4. 阻塞与后续

- 沙盒内 `nsh test --offline` 无法执行 `cargo metadata`（`os error 2`），需宿主机/非沙盒终端（Zeron / Paseo）复跑 `nsh test ./TagArticleCardsShowcase.test.tsx` 与 `nsh check --offline` 验证 `Badge` 与 `VenireSuperellipseSurface` 的真实渲染、暗/亮模式对比色与悬停关键帧。
- AC #1 / #2 仍受限于真实 Dart 导入基线采集（此前宿主机 `flutter test` 阻塞于 `cnativeapi-0.6.3` native hook 超时），暂保持 `PARTIAL` / `In Progress`。

## 5. 约束核查

- 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。

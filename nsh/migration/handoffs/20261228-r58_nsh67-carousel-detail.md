---
id: 20261228-r58_nsh67-carousel-detail
from: gemini-r58
to: coordinator
task: NSH-67
type: handoff
status: open
created: 2026-12-28 04:05
---

# V28-R58-NSH67-CAROUSEL-IN-DETAIL Handoff

## 摘要

核验并补齐 `nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModules.tsx` 的多图轮播复用（统一复用 `VenireGlobalCarousel`：动态语义色、键盘/手势切换、缩略图联动、预加载与错误/重试态，零硬编码纯黑/旧绿）；导出 `toCarouselItems` 并新增单元测试 `PtiloDetailMediaModules.test.tsx`。未改动 `App.tsx` 与 `vendor/`，未执行 `git commit`。

因当前沙盒对 `/Users/glow/.local/bin/nsh` 返回 `Operation not permitted`（退出码 `126`），且 Zeron 引擎 IPC 未监听 `127.0.0.1:27654`，本轮未完成 `nsh check --offline`、`nsh test --offline` 及四联图截图对比，状态维持 **`PARTIAL`（缺运行与截图证据，不标为 `VERIFIED`）**。

## 1. 任务卡与依赖核对

- **任务卡**：`NSH-67` — `详情页动态颜色全量接入与全功能闭环修复（消除乱色与空壳功能）`（`backlog/tasks/nsh-67 - 详情页动态颜色全量接入与全功能闭环修复.md`）
  - Status: `To Do`（本轮未越权改写为 `Done`/`VERIFIED`）
  - Dependencies: `NSH-53`（`VenireGlobalCarousel`）、`NSH-37`
  - Related Handoffs: `20261228-r57_nsh67-detail-color.md`、`20261228-r57_nsh67-detail-wiring.md`

## 2. 本轮改动清单

1. **`nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModules.tsx`**（761 行，`<= 1000`）
   - 将内部函数 `toCarouselItems` 导出，供单测直接验证多图数据转换契约。
   - 确认多图（`artwork.pageCount > 1`）已统一复用 `VenireGlobalCarousel`：
     - `items={toCarouselItems(artwork)}`
     - `activeIndex={props.safePageIndex()}`
     - `indicatorMode="dots"`（避免与自定义 `renderPageCanvas` 内置动态页码胶囊重复）
     - `showArrows={true}`、`showThumbnails={true}`（缩略图联动 + 左右箭头 + 键盘 `ArrowLeft`/`ArrowRight`/`Home`/`End`/`Enter`/`Space` + 指针滑动手势）
     - `onIndexChange={(idx) => props.onSelectPage(idx)}`、`onPreloadIndices={props.onPreloadPageIndices}`、`onRetry={props.onRetryCover}`
     - 封面/占位背景色全部来自 `getDetailThumbnailFallbackTints(props.scheme())` 与 `detailHexAlpha(props.scheme().surfaceContainerHighest, 0.88)`，不再使用已废弃的静态 `DETAIL_THUMBNAIL_FALLBACK_TINTS`。
2. **`nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModules.test.tsx`**（新增，122 行）
   - 覆盖 `toCarouselItems`（多图 URL、缺失图、非字符串 `ImageAsset`、`pageCount <= 0` 与 a11y 文案）。
   - 覆盖 `VenireGlobalCarousel` 复用辅助函数（键盘映射、边界/循环步进、页码文本、邻页预加载）。
   - 覆盖 `getDetailThumbnailFallbackTints` 在暗色、亮色及自定义动态种子色（`detailSchemeFromExpressiveColors`）下的动态语义色派生。
   - 覆盖 `formatCompactCount` 与 `PtiloDetailMediaStage` 导出契约。

## 3. 实测命令与结果

| 命令 | 退出码 | 结果 |
| --- | :---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| `wc -l PtiloDetailMediaModules.tsx PtiloDetailMediaModules.test.tsx VenireGlobalCarousel.tsx App.tsx` | `0` | `761` / `122` / `498` / `421`（均满足约束，`App.tsx <= 600`） |
| `grep -rnE "#[0-9a-fA-F]{3,8}\|rgb\(\|rgba\(\|hsl\(\|black\|white\|DETAIL_THUMBNAIL_FALLBACK_TINTS" PtiloDetailMediaModules.tsx VenireGlobalCarousel.tsx` | `0` | `PASS: 0 hardcoded colors or deprecated tints` |
| `git -C vendor/ptilo status --short` | `0` | 仅存在既有未跟踪文件 `flutter/test/_tmp_real_expressive_baselines_test.dart`，本轮未修改 `vendor/` |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.local/bin/nsh --version && ... nsh test --offline ../packages/venire-ui/src/components/detail/PtiloDetailMediaModules.test.tsx` | `126` | 阻塞：`/bin/sh: /Users/glow/.local/bin/nsh: Operation not permitted`（沙盒目录访问边界） |

- **4-Panel Parity / Motion Keyframe Filmstrip**：未生成（Zeron IPC 未监听 `127.0.0.1:27654` 且 `nsh` 被沙盒限制），故无 MAE / Match(<=12) 实测数据。

## 4. 非沙盒终端复验步骤

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test --offline ../packages/venire-ui/src/components/detail/PtiloDetailMediaModules.test.tsx
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test --offline ../packages/venire-ui/src/components/carousel/VenireGlobalCarousel.test.tsx
```

随后在桌面与移动端同尺寸/同主题/同状态（多图轮播第 1/2 页）采集真实 Flutter 与 NSH 截图，并用 `nsh/migration/tools/compare_parity.py` 生成四联图核验 `Match(<=12) >= 95%`。

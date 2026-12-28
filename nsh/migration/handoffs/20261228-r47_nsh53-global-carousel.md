# R47 Handoff: 【V28-NSH53-GLOBAL-CAROUSEL-R47】

- **时间**：2026-12-28
- **状态**：`PARTIAL`（4 个新文件创建完成且静态审计 `4/4 OK`；因 `zeron` IPC 未监听及离线沙盒无本地 `tsc` / `nsh check`，需宿主机复跑验证）
- **卡片**：`NSH-53` 全局通用轮播图组件
- **参考 Dart 源码（只读）**：
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_modes.dart`
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_discover_shelf_list.dart`

## 新建文件清单（4/4 `[OK]`）

| 文件路径 | 职责与核心能力 |
| --- | --- |
| `nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarousel.tsx` | 全站可复用轮播图原语：左右滑动手势（pointer 阈值）、键盘切换（`ArrowLeft`/`ArrowRight`/`Home`/`End`/`Enter`/`Space`）、前后箭头按钮、圆点/数字页码指示器（`dots`/`counter`/`both`/`none`）、底部缩略图联动条、邻近页预加载回调（`onPreloadIndices`）、空态/加载态/错误态占位与重试、`useVenireExpressiveTheme()` 动态语义色与 `nsh-m3` 原语复用 |
| `nsh/packages/venire-ui/src/components/carousel/index.ts` | 模块导出入口（组件、类型、纯函数 helper 与 Showcase） |
| `nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarouselShowcase.tsx` | 多状态演示（正常多图 / 加载态 / 错误态 / 空态 + 预加载邻近页反馈） |
| `nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarousel.test.tsx` | 纯函数单元测试（越界夹取、有界/循环步进、邻近预加载去重、页码文案格式化、键盘键位映射） |

## 边界与校验

- 全部 4 个文件单文件 `<= 1000` 行，零硬编码 hex，零 `<svg>`，零 `props.scope` / `⟦nX⟧`。
- 未执行 `git commit`；未改动 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 本轮未重写或删除任何 `.gen.tsx`，未触碰 `*.gen.ts` Rust RPC 绑定。

## 宿主机复跑验证命令

```bash
cd /Users/glow/Base/Code/Freya/Venire
npx tsc --noEmit -p nsh/workbench/tsconfig.json 2>&1 | grep "components/carousel/"
cd nsh/workbench && nsh check --offline
```

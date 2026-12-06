# Track 3「我的 / 收藏 / 下载 / 数据」截图对账：视口复核

- 对账日期：2026-12-06
- 原版来源：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloVisualAuditHarness.kt` 的 `VisualAuditViewports.DESKTOP_AND_MOBILE`，场景由同目录 `PtiloVisualAuditMainScreensTest.kt` 与 `PtiloVisualAuditSettingsAndOverlaysTest.kt` 采集。
- Venire 来源：`flutter/modules/module_ptilo/test/ptilo_me_library_golden_test.dart`，`zh_CN`，保留 `12b` 手机深色场景。直接按目标布局尺寸渲染，使用 `RepaintBoundary` 以对应 DPR 采集；没有缩放旧图，没有改动原版 PNG。
- 原图：`docs/parity/screenshots/me_library_slice/`，同名槽位按 `baseline_` / `venire_` 配对。

| 场景 | CMP 与 Flutter 逻辑尺寸 | DPR | 双侧 PNG 物理尺寸 | 对数 |
| --- | --- | ---: | --- | ---: |
| 桌面 | 1280 × 840 | 1 | 1280 × 840 | 13 |
| 手机 | 400 × 890 | 3 | 1200 × 2670 | 14 |

桌面和手机均覆盖 `12`–`18`、`22`–`24`、`56`–`58`；手机另有 `12b` 深色图。逐槽检查了 CMP PNG 像素尺寸、Flutter 根布局尺寸、采集像素尺寸，以及采集时没有 Flutter 抛出的渲染异常。`390 × 844 @1` 仅用于独立行为测试：滚动收藏分区条，切换「留存」和「稍后再看」，检查按钮可点、选中态和无渲染异常；不会输出对账图。

## 复拍与并排核查

```sh
cd flutter/modules/module_ptilo
mise exec flutter@3.50.0 -- flutter test test/ptilo_me_library_golden_test.dart --update-goldens
mise exec flutter@3.50.0 -- flutter test test/ptilo_me_library_golden_test.dart test/ptilo_library_controls_test.dart
```

从仓库根目录生成无缩放的并排图（左 CMP，右 Flutter），例如数据中心手机场景：

```sh
root=docs/parity/screenshots/me_library_slice
magick "$root/baseline_mobile_22_statistics.png" "$root/venire_mobile_22_statistics.png" +append /tmp/ptilo_mobile_22_statistics_side_by_side.png
```

## 验收边界

本轮仅通过双端视口、DPR 与 Flutter 截图回归检查。相同尺寸不证明同主题色值、业务样本、内容密度或交互状态等价；例如 CMP「我的」测试直接传入插画、历史和下载样本，Flutter 走独立 fixture。表面层级、几何比例、主视觉、排版、动效及端侧布局仍需逐场景视觉核对，真实后端行为需另验。本记录不作为 `VERIFIED` 晋升依据。

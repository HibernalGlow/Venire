## 1. Yoin 参考帧采集

- [x] 1.1 在 `ref/Yoin/harmony` 临时运行参考帧提取脚本，输出 13 组序列共 222 帧 RGBA PNG（暗/亮双主题）
- [x] 1.2 删除临时脚本并确认 `git -C ref/Yoin status --short` 无残留未跟踪临时文件

## 2. 动效等级与响应光效实现

- [x] 2.1 在 `VenireMotionTier` 新增 `enableActionGlow`、`enableActionGlowParticles`、`enableActionGlowAmbient` 能力 getter 并更新 `VenireUiStrings` 英文描述
- [x] 2.2 新增 `venire_action_glow_models.dart`（19 种光效枚举、调色板、交接队列、`VenirePlaySettle` 状态机与 `VenireActionGlowSignal`）
- [x] 2.3 新增 `venire_action_glow_painter.dart`（`VenireDotLayers` 与全部纯函数绘制原语）
- [x] 2.4 新增 `venire_action_glow_layer.dart`（等级门控、临界阻尼弹簧包络、惰性 `Ticker`、`VenireActionGlowScope`、`VenireReportGlowBounds`、`VenireActionGlowTrigger`）并从 `venire_design_system.dart` 导出

## 3. 共享播放器接线

- [x] 3.1 新增 `parts/video_overlay_glow_part.dart`，接入 `VideoControlOverlay`、`parts/video_overlay_scrub_part.dart`（三段传输键、拖动蓄力与松手闪光、置顶、循环模式、截图）
- [x] 3.2 在 `VenireMediaPlayerShell` 与 `VideoPageSurface` 挂载 `VenireActionGlowLayer` 并接入分区域点按光效

## 4. 逐帧像素对账、动图与可视化验收

- [x] 4.1 逐帧比对 Venire 与 Yoin 13 组 222 帧像素误差，确认全部 `MAE == 0.0000` / `exact == 100.000%`
- [x] 4.2 通过 `venire_action_glow_test.dart`、`action_glow_player_visual_verify_test.dart` 与 `media_player_ui_test.dart`，覆盖紧凑外置底栏、画面分区、菜单、减少动效与取消手势
- [x] 4.3 生成联系表与并排对比 GIF，核对四张播放器基准图及 222 帧参考像素摘要

## 5. 规格与契约记录

- [x] 5.1 同步 OpenSpec specs 至 `openspec/specs/motion-tier-system/spec.md` 与 `openspec/specs/reactive-action-glow/spec.md`
- [x] 5.2 增量更新 `venire.DESIGN`（`0.2.0` → `0.3.0`，零触碰 `locked` 路径）
- [x] 5.3 在 `openspec/ids.yaml` 注册 `system.design_system.motion_tier` 与 `component.design_system.reactive_action_glow`
- [x] 5.4 更新 `docs/adr/0022-prism-rossi-base-and-multi-style-dock.md` §10 与 `docs/design/gpo-yoin-pilipaw-design-language.md`
- [x] 5.5 运行 `flutter analyze`、`openspec validate --specs --strict` 并核对文件行数与 `ref/Yoin` 状态

## 复验记录

- 设计系统 30/30，覆盖动作模型、动效等级、取消手势、静止停表、重开丢弃旧事件和逐帧摘要。
- 共享播放器 31/31，覆盖光效交互、播放器 UI、控制器、视频门户与非模态抽屉。复验未使用 `--update-goldens`。
- 聚焦静态分析无错误或警告，9 条 Flutter Material 导入弃用提示。涉及的 Dart 文件均不超过 1000 行。
- 变更自身严格校验通过。全仓规格普通校验通过，全仓严格校验仍受 `ptilo-reader-auto-save` 的 Purpose 长度限制。
- 既有硬编码检查有 4 项失败，涉及中文文案、动效时长、曲线与原生对话框，报告没有指向本次光效实现。

## Unknown / Needs Verification

- 尚未在真机播放真实视频核验合成效果和性能。播放器截图使用模拟后端，逐帧数据限于指定序列。未做迁移账本升级或归档。

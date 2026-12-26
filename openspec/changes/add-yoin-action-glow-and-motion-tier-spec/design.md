# Design

## Context

`venire_design_system` 已提供 `VenireMotionTier` 与 `VenireMotionScope`，但尚未形成正式 OpenSpec capability 与 `venire.DESIGN` 契约；共享播放器 `venire_media_player` 缺少与 Yoin 同源的点击响应光效与点阵波纹反馈。通过对 `ref/Yoin/harmony` 与 `ref/Yoin/app` 源码的逐行核对（`action_glow.dart`、`edge_dot_band.dart`、`now_playing_background.dart`、`transport_pulse.dart`、`ActionGlow.kt`），本设计在 `venire_design_system` 中提供可复用绘制器，按动效等级接入共享播放器，空闲时停止调度动画帧。

## Decisions

1. **四级动效等级统一真源（`system.design_system.motion_tier`）**
   - 在 `VenireMotionTier` 新增三个能力判定 getter（`enableActionGlow`、`enableActionGlowParticles`、`enableActionGlowAmbient`），完整能力矩阵以 `venire.DESIGN` 的 `tokens.motion.tiers` 为准。
   - 低等级（`off` / `reduced`）遵循「真不挂载」原则：在 `build` 层跳过 `_VenireActionGlowEngine`、`Ticker`、`CustomPaint` 与 `VenireDotLayers` 的创建，而不是把时长设为零。
   - 当系统 `MediaQuery.disableAnimationsOf(context)` 为真且 `respectSystemDisableAnimations` 未关闭时，自动钳制至 `off` 档。

2. **三模块解耦架构（`component.design_system.reactive_action_glow`）**
   - `venire_action_glow_models.dart`：定义 19 种 `VenireActionGlowKind`、队列与同族交接（`addVenireActionGlowHandingOver`）、`VenireGlowPalette`（精确 HSL 派生）、`VenireTransportPulse` 与 `resolveVenireTransportPulse` 状态机（含 `VenirePlaySettle` 缓冲吸收）、`VenireGlowRectProbe` 与零重建 `VenireActionGlowSignal`。
   - `venire_action_glow_painter.dart`：定义 `VenireDotLayers`（8 桶 `Float32List` 批量 `drawRawPoints`）与纯函数绘制入口（`paintVenireActionGlow`、`paintVenireTapDots`、`paintVenirePlayGather`、`paintVenireTransportBurst`、`paintVenireGlowHold`、`paintVenireGlowWait`、`paintVenireLineBand`、`paintVenireSideFlow`、`paintVenireFlowLight`），便于逐帧像素对账直接复用真实绘制路径。
   - `venire_action_glow_layer.dart`：提供 `VenireActionGlowScope`、`VenireReportGlowBounds`、`VenireActionGlowLayer`（内置惰性 `Ticker` 与临界阻尼零过冲 `SpringSimulation` 包络）及透明无阻塞 `VenireActionGlowTrigger`。
   - 参数引用 `venire.DESIGN` 的 `tokens.action_glow` 与 `components.action_glow_layer`，不另建平行设计系统。

3. **共享播放器非侵入接线（`venire_media_player`）**
   - 在 `VenireMediaPlayerShell` 播放页签与 `VideoPageSurface` 播放画布中挂载 `VenireActionGlowLayer`（`placement: foreground`，位于画面与浮层之上且 `IgnorePointer`，确保不透明视频帧上同样清晰可见且不阻塞交互）。
   - 在 `parts/video_overlay_glow_part.dart` 新增 `_GlowTransportGroupHook`（根据三个实际按钮的全局边界定位快退、播放暂停和快进，按下时蓄力，按钮确认后才提交点阵）。`video_control_overlay.dart` 中的置顶、循环和截图动作使用图标锚点，`_PopoverMenuButton` 独立到 `parts/video_overlay_popover_part.dart`。
   - 在 `parts/video_overlay_scrub_part.dart` 接入拖动 `VenireGlowHold` 与松手 `seekRelease` + `recordSeek`。
   - 在 `VideoPageSurface._tapZones` 接入中心点按播放/暂停点阵环与左右点按快退/快进 `seekRelease` 光效。
   - `parts/video_page_controls_part.dart` 的 `_publishBottomControls` 向阅读器外置控制栏提供同一信号，`_buildVideoPage` 按当前视频活动状态、宿主和视频减少动效设置控制绘制层。切换到低动效时保留内容，丢弃未消费的点击。
   - 接线全部位于 Venire 共享包。上游补丁清单为空，无 vendor、业务模块或参考仓库源码变更。

4. **逐帧验证范围**
   - 从 `ref/Yoin/harmony` 原源码导出固定输入下的 13 组动画序列共 222 帧 RGBA PNG（导出后立即清除临时测试文件，零污染 `ref/Yoin/`）。
   - 固定输入下比较播放、暂停、收藏的深浅两套主题，以及下一项、加入、满分、定位、保存笔记、设备接力和随机播放的深色序列。其余动作验证绘制和时长，未做全量逐帧比对。
   - `test/fixtures/yoin_action_glow_rgba_sha256.json` 保存 Yoin `4de5a6e9` 原始参考帧解码后的 RGBA 摘要。`venire_action_glow_parity_visual_test.dart` 在普通测试中直接核对像素摘要，无需本机临时目录。更新截图不会改变摘要。
   - `action_glow_player_visual_verify_test.dart` 使用模拟播放后端测试交互。存在 macOS 参考字体时，对比深浅主题播放与暂停共四张播放器截图。

## Risks / Trade-offs

- 逐帧基准覆盖固定配色和画布。实际设备的合成、帧率和视频背景对比度仍需实机确认。
- 共享主题仍使用 Flutter Material 类型，单独替换为 material_ui 会导致 ThemeData 类型不兼容。保留现有导入，等待共享主题统一迁移。
